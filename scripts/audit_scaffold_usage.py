#!/usr/bin/env python3
"""Audit that a dashboard project actually runs on visual-dashboard-scaffold."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Iterable, Optional, Sequence


PACKAGE = "@lius1314/visual-dashboard-scaffold"
SOURCE_EXTENSIONS = {".ts", ".tsx", ".js", ".jsx"}


class Audit:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.reports: list[str] = []

    def error(self, location: str, message: str) -> None:
        self.errors.append(f"{location}: {message}")

    def report(self, message: str) -> None:
        self.reports.append(message)


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, help="Frontend project root")
    parser.add_argument(
        "--scan-root",
        type=Path,
        default=Path("src"),
        help="Source tree relative to the project root",
    )
    parser.add_argument("--quiet", action="store_true", help="Print only failures and final status")
    return parser.parse_args(argv)


def load_package_json(audit: Audit, project: Path) -> dict:
    path = project / "package.json"
    if not path.is_file():
        audit.error("package.json", "file does not exist")
        return {}
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        audit.error("package.json", f"cannot read JSON: {exc}")
        return {}
    if not isinstance(value, dict):
        audit.error("package.json", "root must be an object")
        return {}
    return value


def validate_dependency(audit: Audit, project: Path, package_json: dict) -> None:
    dependencies = package_json.get("dependencies")
    dev_dependencies = package_json.get("devDependencies")
    dependencies = dependencies if isinstance(dependencies, dict) else {}
    dev_dependencies = dev_dependencies if isinstance(dev_dependencies, dict) else {}

    version = dependencies.get(PACKAGE)
    if not isinstance(version, str) or not version.strip():
        if PACKAGE in dev_dependencies:
            audit.error(
                "package.json.dependencies",
                f"{PACKAGE} is a runtime dependency and must not exist only in devDependencies",
            )
        else:
            audit.error("package.json.dependencies", f"missing runtime dependency {PACKAGE}")
    else:
        audit.report(f"runtime dependency {PACKAGE}={version}")

    lockfiles = [
        project / "package-lock.json",
        project / "pnpm-lock.yaml",
        project / "yarn.lock",
        project / "bun.lock",
        project / "bun.lockb",
    ]
    existing = [path for path in lockfiles if path.is_file()]
    if not existing:
        audit.error("lockfile", "missing package-manager lockfile")
        return
    if not any(PACKAGE in path.read_text(encoding="utf-8", errors="ignore") for path in existing):
        audit.error("lockfile", f"no lockfile records {PACKAGE}")
    else:
        audit.report("lockfile records the scaffold package")


def iter_source_files(root: Path) -> Iterable[Path]:
    if not root.is_dir():
        return
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SOURCE_EXTENSIONS:
            continue
        if any(part in {"node_modules", "dist", "coverage", "__tests__"} for part in path.parts):
            continue
        if path.name.endswith((".test.ts", ".test.tsx", ".spec.ts", ".spec.tsx", ".d.ts")):
            continue
        yield path


def imported_alias(import_body: str, exported_name: str) -> Optional[str]:
    for raw in import_body.split(","):
        item = raw.strip()
        if not item or item.startswith("type "):
            continue
        match = re.fullmatch(r"([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?", item)
        if match and match.group(1) == exported_name:
            return match.group(2) or match.group(1)
    return None


def imported_names(import_body: str) -> tuple[set[str], set[str]]:
    """Return (all named exports, runtime named exports) from one import body."""
    all_names: set[str] = set()
    runtime_names: set[str] = set()
    for raw in import_body.split(","):
        item = raw.strip()
        if not item:
            continue
        type_only = item.startswith("type ")
        if type_only:
            item = item[5:].strip()
        match = re.fullmatch(r"([A-Za-z_$][\w$]*)(?:\s+as\s+[A-Za-z_$][\w$]*)?", item)
        if not match:
            continue
        name = match.group(1)
        all_names.add(name)
        if not type_only:
            runtime_names.add(name)
    return all_names, runtime_names


def validate_runtime_usage(audit: Audit, project: Path, scan_root: Path) -> None:
    if not scan_root.is_dir():
        audit.error("source", f"scan root does not exist: {scan_root}")
        return

    package_pattern = re.escape(PACKAGE)
    named_import = re.compile(
        rf"import\s*\{{(?P<body>[^{{}}]*)\}}\s*from\s*['\"]{package_pattern}['\"]",
        re.DOTALL,
    )
    style_import = re.compile(
        rf"import\s*['\"]{package_pattern}/style\.css['\"]"
    )
    files: list[tuple[Path, str]] = []
    for path in iter_source_files(scan_root):
        try:
            files.append((path, path.read_text(encoding="utf-8")))
        except (OSError, UnicodeError) as exc:
            audit.error(str(path.relative_to(project)), f"cannot read source: {exc}")

    if not files:
        audit.error("source", "no frontend source files found")
        return

    all_source = "\n".join(text for _, text in files)
    runtime_files: list[Path] = []
    package_exports: set[str] = set()
    package_runtime_exports: set[str] = set()
    for path, text in files:
        has_runtime_named_import = False
        for match in named_import.finditer(text):
            all_names, runtime_names = imported_names(match.group("body"))
            package_exports.update(all_names)
            package_runtime_exports.update(runtime_names)
            if runtime_names:
                has_runtime_named_import = True
        if has_runtime_named_import:
            runtime_files.append(path)
    if not runtime_files:
        audit.error("source", f"no runtime import from {PACKAGE}; type-only imports do not count")

    if not any(style_import.search(text) for _, text in files):
        audit.error("source", f"missing import of {PACKAGE}/style.css")

    for name in ("App", "registerBlock", "configureImageAssets"):
        if name not in package_runtime_exports:
            audit.error("source", f"must import runtime export {name} from {PACKAGE}")
    for name in ("DashboardConfig", "ChartBlockConfig"):
        if name not in package_exports:
            audit.error("source", f"must import contract {name} from {PACKAGE}")

    rendered_app = False
    app_file: Optional[Path] = None
    for path, text in files:
        for match in named_import.finditer(text):
            alias = imported_alias(match.group("body"), "App")
            if alias and re.search(rf"<\s*{re.escape(alias)}(?:\s|/|>)", text):
                rendered_app = True
                app_file = path
                break
        if rendered_app:
            break

    if not rendered_app:
        audit.error(
            "source",
            f"must import the package App component and render it as the dashboard shell",
        )
    else:
        audit.report(f"scaffold App rendered in {app_file.relative_to(project)}")
        app_text = app_file.read_text(encoding="utf-8")
        required_app_props = {
            "editable={false}": r"\beditable\s*=\s*\{\s*false\s*\}",
            "defaultEditMode={false}": r"\bdefaultEditMode\s*=\s*\{\s*false\s*\}",
            "initialConfig={defaultDashboardConfig}": r"\binitialConfig\s*=\s*\{\s*defaultDashboardConfig\s*\}",
        }
        for label, pattern in required_app_props.items():
            if re.search(pattern, app_text) is None:
                audit.error(str(app_file.relative_to(project)), f"scaffold App is missing {label}")

        json_import = re.search(
            r"import\s+defaultDashboardConfig\s+from\s+['\"](?P<path>[^'\"]+\.json)['\"]",
            app_text,
        )
        if json_import is None:
            audit.error(
                str(app_file.relative_to(project)),
                "defaultDashboardConfig must be a default import from a .json file; inline TS/TSX config is forbidden",
            )
        else:
            config_path = (app_file.parent / json_import.group("path")).resolve()
            try:
                config_path.relative_to(project)
            except ValueError:
                audit.error(str(app_file.relative_to(project)), "defaultDashboardConfig JSON must resolve inside the project")
            else:
                if not config_path.is_file():
                    audit.error(str(config_path), "defaultDashboardConfig JSON file does not exist")
                else:
                    try:
                        config = json.loads(config_path.read_text(encoding="utf-8"))
                    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
                        audit.error(str(config_path.relative_to(project)), f"cannot read defaultDashboardConfig JSON: {exc}")
                    else:
                        if not isinstance(config, dict):
                            audit.error(str(config_path.relative_to(project)), "defaultDashboardConfig JSON root must be an object")
                        elif config.get("editMode") is not False:
                            audit.error(str(config_path.relative_to(project)), "defaultDashboardConfig JSON must set editMode to false")
                        else:
                            audit.report(f"defaultDashboardConfig imported from JSON {config_path.relative_to(project)}")

    required_contracts = {
        "registerBlock() custom block registration": r"\bregisterBlock\s*\(",
        "configureImageAssets() image registration": r"\bconfigureImageAssets\s*\(",
        "DashboardConfig contract": r"\bDashboardConfig\b",
        "ChartBlockConfig contract": r"\bChartBlockConfig\b",
    }
    for label, pattern in required_contracts.items():
        if re.search(pattern, all_source) is None:
            audit.error("source", f"missing {label}")

    audit.report(f"source files scanned={len(files)} runtime imports={len(runtime_files)}")


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    project = args.project.expanduser().resolve()
    if not project.is_dir():
        print(f"ERROR: project root does not exist: {project}", file=sys.stderr)
        return 1

    scan_root = args.scan_root if args.scan_root.is_absolute() else project / args.scan_root
    try:
        scan_root.resolve().relative_to(project)
    except ValueError:
        print("ERROR: --scan-root must resolve inside the project", file=sys.stderr)
        return 1

    audit = Audit()
    package_json = load_package_json(audit, project)
    validate_dependency(audit, project, package_json)
    validate_runtime_usage(audit, project, scan_root.resolve())

    if not args.quiet:
        for report in audit.reports:
            print(f"REPORT {report}")
    for error in audit.errors:
        print(f"ERROR {error}", file=sys.stderr)
    if audit.errors:
        print(f"FAIL: {len(audit.errors)} scaffold usage error(s)", file=sys.stderr)
        return 1
    print(f"PASS: {PACKAGE} is installed, configured, and rendered at runtime")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
