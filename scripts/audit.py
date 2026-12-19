#!/usr/bin/env python3
"""Offline checks for the selected design, native containers and scaffold files."""
from __future__ import annotations

from contextlib import redirect_stderr, redirect_stdout
from datetime import datetime, timedelta, timezone
from io import StringIO
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

sys.dont_write_bytecode = True
import audit_frontend_images as images
import audit_scaffold_usage as scaffold
import generate_scaffold_config as generator
import library_containers as library
from library_containers import digest, local, read, require

ROOT = Path(__file__).resolve().parents[1]
GENERATED = Path("src/config/generated")
QA = ROOT / "qa"


def design():
    manifest = ROOT / "container-manifest.json"
    selection = read(ROOT / "inputs/selection.json")
    source = local(ROOT, selection["reference"])
    meta, files, _ = library.inputs(manifest, ROOT)
    lock, proof = read(files["lock"]), read(files["proof"])
    require(selection["sha256"] == meta["sourceSha256"], "selection SHA mismatch")
    require(selection["candidateId"] == proof["candidateId"], "wrong design proof")
    require((proof["library"], proof["revision"], proof["canvas"]) ==
            (lock["repository"], lock["revision"], lock["canvas"]), "proof revision or canvas mismatch")
    try:
        errors = library.audit(manifest, source, selection["candidateId"], ROOT)
        require(not errors, ", ".join(errors))
        decoder = "Pillow"
    except ModuleNotFoundError as exc:
        if exc.name != "PIL":
            raise
        # A clean Python install can still verify the pinned PNG by SHA and IHDR.
        require(meta["candidateId"] == selection["candidateId"], "candidate mismatch")
        require(digest(source) == meta["sourceSha256"] == proof["sourceSha256"], "design SHA mismatch")
        require(images.read_png_size(source) == tuple(lock["canvas"]), "canvas mismatch")
        slots = [{k: s[k] for k in ("id", "componentId", "variant", "rect")} for s in lock["slots"]]
        require(slots == proof["slots"], "design proof differs from lock")
        decoder = "PNG IHDR (Pillow unavailable)"

    runtime = meta["runtimeDir"]
    plan = read(ROOT / "design/plan.json")
    require(library.resolve(plan, files["catalog"], ROOT / runtime, lock["revision"]) == lock,
            "design/plan.json differs from the selected lock")
    package = lock["package"]
    deps = read(ROOT / "package.json")["dependencies"]
    packages = read(ROOT / "package-lock.json")["packages"]
    require(deps[package] == "file:" + runtime and packages["node_modules/" + package]["resolved"] == runtime
            and packages[runtime]["version"] == lock["version"], "npm does not use the pinned library")

    spec = read(ROOT / "design/ownership.json")
    ref = spec["containerLibrary"]
    require(ref["lock"] == meta["lock"]["path"] and ref["catalog"] == meta["catalog"]["path"]
            and ref["runtimeDir"] == runtime, "scaffold and design use different libraries")
    scene = spec["resources"]["campus-poster"]
    path = local(ROOT, f"public/images/{scene['folder']}/{scene['file']}")
    require(digest(path) == proof["sceneSha256"], "scene texture SHA mismatch")
    print(f"{selection['candidateId']} · {decoder} · SHA-256 {digest(source)}")
    print(f"{lock['repository']}@{lock['revision']} · {len(lock['slots'])} 个原生容器")


def layout():
    spec = read(ROOT / "design/ownership.json")
    generator.attach_library(spec, ROOT)
    errors = generator.validate(spec)
    require(not errors, ", ".join(errors))
    # Rebuild in isolation so stale files are reported without replacing them.
    with TemporaryDirectory(dir=QA) as tmp:
        generator.write_dashboard_config(spec, Path(tmp))
        generator.write_image_assets(spec, Path(tmp))
        for expected in sorted(Path(tmp).iterdir()):
            actual = ROOT / GENERATED / expected.name
            require(actual.read_text(encoding="utf-8") == expected.read_text(encoding="utf-8"),
                    f"{GENERATED / expected.name} differs from npm run layout")
    print(f"布局与资源配置一致，共 {len(spec['blocks'])} 个区块和 {len(spec['resources'])} 张场景纹理")


def main():
    QA.mkdir(exist_ok=True)
    checks = {
        "design": design,
        "layout": layout,
        "scaffold": lambda: scaffold.main([str(ROOT)]),
        "images": lambda: images.main([str(ROOT), "--spec", str(GENERATED / "imageAssets.generated.json"),
                                       "--config", str(GENERATED / "imageAssets.generated.ts")]),
    }
    results = {}
    for name, check in checks.items():
        stream = StringIO()
        with redirect_stdout(stream), redirect_stderr(stream):
            try:
                ok = check() in (None, 0)
            except (ValueError, OSError, TypeError, LookupError, AttributeError, ImportError) as error:
                print(f"{type(error).__name__} {error}")
                ok = False
        detail = stream.getvalue().strip().replace(str(ROOT), ".")
        status = "通过" if ok else "阻塞"
        results[name] = {"status": status, "details": detail.splitlines()}
        print(f"[{status}] {name}\n{detail}")
    passed = all(item["status"] == "通过" for item in results.values())
    now = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds")
    report = {"status": "通过" if passed else "阻塞", "testedAt": now, "timezone": "Asia/Shanghai", "checks": results}
    (QA / "audit.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
