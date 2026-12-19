#!/usr/bin/env python3
"""Audit scaffold image registration and reject image literals outside central config."""

from __future__ import annotations

import argparse
import json
import re
import struct
import sys
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple


IMAGE_EXTENSIONS = {".png", ".webp", ".jpg", ".jpeg", ".avif", ".gif", ".svg"}
SOURCE_EXTENSIONS = {".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".less"}
NAMESPACE_PATTERN = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
FOLDER_PATTERN = NAMESPACE_PATTERN
FILE_PREFIX_PATTERN = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*-")
RESOURCE_ID_PATTERN = re.compile(r"[a-z][A-Za-z0-9]*(?:-[a-z][a-z0-9]*)*")
PNG_SIZE_SUFFIX_PATTERN = re.compile(r"-(\d+)x(\d+)\.png$", re.IGNORECASE)

IMAGE_LITERAL_PATTERNS = (
    (
        "public image path",
        re.compile(
            r"(?:/images/|public/images/|/assets/)[^\s'\"`)]+"
            r"(?:\.png|\.webp|\.jpe?g|\.avif|\.gif|\.svg)\b",
            re.IGNORECASE,
        ),
    ),
    ("embedded image data", re.compile(r"data:image/", re.IGNORECASE)),
    (
        "image filename literal",
        re.compile(
            r"(['\"`])[^\n'\"`]*"
            r"(?:\.png|\.webp|\.jpe?g|\.avif|\.gif|\.svg)"
            r"(?:\?[^\n'\"`]*)?\1",
            re.IGNORECASE,
        ),
    ),
    (
        "CSS image url",
        re.compile(
            r"url\([^)]*(?:\.png|\.webp|\.jpe?g|\.avif|\.gif|\.svg)[^)]*\)",
            re.IGNORECASE,
        ),
    ),
)


class Audit:
    def __init__(self) -> None:
        self.errors: List[str] = []
        self.reports: List[str] = []

    def error(self, location: str, message: str) -> None:
        self.errors.append(f"{location}: {message}")

    def report(self, message: str) -> None:
        self.reports.append(message)


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Audit public/images project assets, visual-dashboard-scaffold registration, "
            "semantic resource IDs, and image literals in frontend source."
        )
    )
    parser.add_argument("project", type=Path, help="Frontend project root")
    parser.add_argument(
        "--spec",
        type=Path,
        default=Path("src/config/imageAssets.json"),
        help="Image asset JSON path relative to project root",
    )
    parser.add_argument(
        "--config",
        type=Path,
        default=Path("src/config/imageAssets.ts"),
        help="Scaffold image registration module relative to project root",
    )
    parser.add_argument(
        "--scan-root",
        type=Path,
        default=Path("src"),
        help="Source tree scanned for forbidden image literals",
    )
    parser.add_argument("--quiet", action="store_true", help="Print only failures and final status")
    return parser.parse_args(argv)


def resolve_under(audit: Audit, root: Path, value: Path, location: str) -> Optional[Path]:
    candidate = value if value.is_absolute() else root / value
    candidate = candidate.resolve()
    try:
        candidate.relative_to(root)
    except ValueError:
        audit.error(location, "must resolve inside the project root")
        return None
    return candidate


def require_mapping(audit: Audit, value: Any, location: str) -> Optional[Dict[str, Any]]:
    if not isinstance(value, dict):
        audit.error(location, "must be an object")
        return None
    return value


def require_list(audit: Audit, value: Any, location: str) -> Optional[List[Any]]:
    if not isinstance(value, list):
        audit.error(location, "must be an array")
        return None
    return value


def require_text(audit: Audit, value: Any, location: str) -> Optional[str]:
    if not isinstance(value, str) or not value.strip():
        audit.error(location, "must be a non-empty string")
        return None
    return value.strip()


def load_json(audit: Audit, path: Path, location: str) -> Optional[Dict[str, Any]]:
    if not path.is_file():
        audit.error(location, f"file does not exist: {path}")
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        audit.error(location, f"cannot read JSON: {exc}")
        return None
    return require_mapping(audit, data, location)


def read_png_size(path: Path) -> Optional[Tuple[int, int]]:
    try:
        with path.open("rb") as handle:
            header = handle.read(24)
    except OSError:
        return None
    if len(header) != 24 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
        return None
    return struct.unpack(">II", header[16:24])


def validate_library(audit: Audit, project: Path, spec: Dict[str, Any]) -> bool:
    """Allow zero images only for a verified library layout without bitmap sources."""
    if "containerLibrary" not in spec:
        return False
    from library_containers import check, local, read
    try:
        source = spec["containerLibrary"]
        lock = read(local(project, source["lock"]))
        check(lock, local(project, source["catalog"]), local(project, source["runtimeDir"] + "/package.json").parent)
        audit.report(f"verified {len(lock['slots'])} library occurrences at {lock['revision']}")
        if spec.get("folders") != [] or spec.get("resources") != {}:
            return False
        for file in (project / "public/images").rglob("*"):
            if file.is_file() and file.suffix.lower() in IMAGE_EXTENSIONS:
                audit.error("public images", f"undeclared image: {file}")
        return True
    except (ValueError, TypeError, KeyError, AttributeError, OSError) as error:
        audit.error("containerLibrary", str(error))
        return False


def validate_spec(
    audit: Audit,
    project: Path,
    spec: Dict[str, Any],
    library_only: bool = False,
) -> Tuple[Optional[Path], Set[Tuple[str, str]], Set[Tuple[str, str]]]:
    if spec.get("schemaVersion") != 2:
        audit.error("spec.schemaVersion", "must equal 2")

    namespace = require_text(audit, spec.get("namespace"), "spec.namespace")
    if namespace is not None and NAMESPACE_PATTERN.fullmatch(namespace) is None:
        audit.error("spec.namespace", "must be lowercase kebab-case")

    project_prefix = require_text(audit, spec.get("projectFilePrefix"), "spec.projectFilePrefix")
    if project_prefix is not None and FILE_PREFIX_PATTERN.fullmatch(project_prefix) is None:
        audit.error(
            "spec.projectFilePrefix",
            "must be a lowercase kebab-case filename prefix ending in '-'",
        )

    base_path = require_text(audit, spec.get("basePath"), "spec.basePath")
    if base_path is not None and base_path != "/images":
        audit.error("spec.basePath", "must equal '/images' so scaffold folders map to public/images/<folder>")

    public_root: Optional[Path] = None
    public_root = (project / "public" / "images").resolve()
    if not library_only and not public_root.is_dir():
        audit.error("public images", f"directory does not exist: {public_root}")

    folders = require_list(audit, spec.get("folders"), "spec.folders") or []
    if not library_only and not folders:
        audit.error("spec.folders", "must not be empty")

    declared: Set[Tuple[str, str]] = set()
    folder_keys: Set[str] = set()
    for index, raw in enumerate(folders):
        location = f"spec.folders[{index}]"
        folder = require_mapping(audit, raw, location)
        if folder is None:
            continue
        key = require_text(audit, folder.get("key"), f"{location}.key")
        require_text(audit, folder.get("label"), f"{location}.label")
        files = require_list(audit, folder.get("files"), f"{location}.files") or []
        if key is None:
            continue
        if FOLDER_PATTERN.fullmatch(key) is None:
            audit.error(f"{location}.key", "must be lowercase kebab-case")
        if key in folder_keys:
            audit.error(f"{location}.key", f"duplicate folder {key!r}")
        folder_keys.add(key)
        if not files:
            audit.error(f"{location}.files", "must not be empty; omit unused folders")
        for file_index, raw_file in enumerate(files):
            file_location = f"{location}.files[{file_index}]"
            filename = require_text(audit, raw_file, file_location)
            if filename is None:
                continue
            if Path(filename).name != filename or filename in {".", ".."}:
                audit.error(file_location, "must be one filename without path separators")
                continue
            if Path(filename).suffix.lower() not in IMAGE_EXTENSIONS:
                audit.error(file_location, f"unsupported image extension: {filename}")
            target = (key, filename)
            if target in declared:
                audit.error(file_location, f"duplicate declared file {key}/{filename}")
            declared.add(target)
            public_file = public_root / key / filename
            if not public_file.is_file():
                audit.error(file_location, f"missing public image: {public_file}")
                continue
            declared_size = PNG_SIZE_SUFFIX_PATTERN.search(filename)
            if declared_size:
                expected_size = (int(declared_size.group(1)), int(declared_size.group(2)))
                actual_size = read_png_size(public_file)
                if actual_size is None:
                    audit.error(file_location, f"cannot read PNG dimensions: {public_file}")
                elif actual_size != expected_size:
                    audit.error(
                        file_location,
                        f"filename declares {expected_size[0]}x{expected_size[1]} but PNG is "
                        f"{actual_size[0]}x{actual_size[1]}",
                    )

    resources = require_mapping(audit, spec.get("resources"), "spec.resources") or {}
    if not library_only and not resources:
        audit.error("spec.resources", "must not be empty")
    referenced: Set[Tuple[str, str]] = set()
    for resource_id, raw in resources.items():
        location = f"spec.resources.{resource_id}"
        if not isinstance(resource_id, str) or RESOURCE_ID_PATTERN.fullmatch(resource_id) is None:
            audit.error(location, "resource id must be lowerCamelCase or semantic kebab-case")
        resource = require_mapping(audit, raw, location)
        if resource is None:
            continue
        folder = require_text(audit, resource.get("folder"), f"{location}.folder")
        filename = require_text(audit, resource.get("file"), f"{location}.file")
        if folder is None or filename is None:
            continue
        target = (folder, filename)
        referenced.add(target)
        if target not in declared:
            audit.error(location, f"resource points to undeclared file {folder}/{filename}")

    unreferenced = sorted(
        target
        for target in declared - referenced
        if project_prefix is not None and target[1].startswith(project_prefix)
    )
    for folder, filename in unreferenced:
        audit.error(
            "spec.resources",
            f"project image has no semantic resource id: {folder}/{filename}",
        )

    actual: Set[Tuple[str, str]] = set()
    if public_root.is_dir():
        for folder in folder_keys:
            folder_root = public_root / folder
            if not folder_root.is_dir():
                audit.error("public images", f"registered folder does not exist: {folder_root}")
                continue
            for path in folder_root.iterdir():
                if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
                    continue
                actual.add((folder, path.name))
        for folder, filename in sorted(actual - declared):
            audit.error("public images", f"image is not declared in imageAssets.json: {folder}/{filename}")

    audit.report(
        f"namespace={namespace or 'invalid'} prefix={project_prefix or 'invalid'} folders={len(folder_keys)} "
        f"declared={len(declared)} resources={len(resources)} public={len(actual)}"
    )
    return public_root, declared, referenced


def validate_config_module(audit: Audit, path: Path, spec_name: str, library_only: bool = False) -> None:
    if not path.is_file():
        audit.error("config", f"file does not exist: {path}")
        return
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as exc:
        audit.error("config", f"cannot read: {exc}")
        return
    required = {
        "configureImageAssets()": r"\bconfigureImageAssets\s*\(",
        "toImagePath()": r"\btoImagePath\s*\(",
        "semantic DASHBOARD_IMAGES export": r"\bDASHBOARD_IMAGES\b",
        f"{spec_name} import": re.escape(spec_name),
    }
    if library_only:
        del required["toImagePath()"]
    for label, pattern in required.items():
        if re.search(pattern, text) is None:
            audit.error("config", f"missing {label}")


def iter_source_files(root: Path, exclusions: Set[Path]) -> Iterable[Path]:
    if not root.is_dir():
        return
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SOURCE_EXTENSIONS:
            continue
        if path.resolve() in exclusions:
            continue
        if any(part in {"node_modules", "dist", "coverage", "__tests__"} for part in path.parts):
            continue
        if path.name.endswith((".test.ts", ".test.tsx", ".spec.ts", ".spec.tsx", ".d.ts")):
            continue
        yield path


def scan_source(audit: Audit, project: Path, scan_root: Path, exclusions: Set[Path]) -> None:
    scanned = 0
    findings = 0
    for path in iter_source_files(scan_root, exclusions):
        scanned += 1
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as exc:
            audit.error(str(path.relative_to(project)), f"cannot read source: {exc}")
            continue
        matched_ranges: List[Tuple[int, int]] = []
        for label, pattern in IMAGE_LITERAL_PATTERNS:
            for match in pattern.finditer(text):
                if any(match.start() < end and match.end() > start for start, end in matched_ranges):
                    continue
                matched_ranges.append((match.start(), match.end()))
                line = text.count("\n", 0, match.start()) + 1
                snippet = match.group(0).replace("\n", " ")[:140]
                audit.error(
                    f"{path.relative_to(project)}:{line}",
                    f"forbidden {label}; use centralized scaffold image resource id: {snippet!r}",
                )
                findings += 1
    audit.report(f"source files scanned={scanned} forbidden literals={findings}")


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    project = args.project.expanduser().resolve()
    if not project.is_dir():
        print(f"ERROR: project root does not exist: {project}", file=sys.stderr)
        return 1

    audit = Audit()
    spec_path = resolve_under(audit, project, args.spec, "--spec")
    config_path = resolve_under(audit, project, args.config, "--config")
    scan_root = resolve_under(audit, project, args.scan_root, "--scan-root")

    library_only = False
    if spec_path is not None:
        spec = load_json(audit, spec_path, "spec")
        if spec is not None:
            library_only = validate_library(audit, project, spec)
            validate_spec(audit, project, spec, library_only)
    if config_path is not None:
        validate_config_module(audit, config_path, args.spec.name, library_only)
    if scan_root is not None:
        exclusions = {path for path in (spec_path, config_path) if path is not None}
        scan_source(audit, project, scan_root, exclusions)

    if not args.quiet:
        for report in audit.reports:
            print(f"REPORT {report}")
    for error in audit.errors:
        print(f"ERROR {error}", file=sys.stderr)
    if audit.errors:
        print(f"FAIL: {len(audit.errors)} frontend image asset error(s)", file=sys.stderr)
        return 1
    print("PASS: scaffold image config, public files, resource IDs, and source literals audited")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
