#!/usr/bin/env python3
"""Resolve Aether DV containers before authoring and replay their exact IDs offline."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re

REPO = "liushan-github/liushan-visual-assets"
COMPONENTS = {"DvHeaderFrame", "DvChartFrame", "DvDecoration"}
RUNTIME = ("package.json", "index.js", "style.css")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def local(root, name):
    require(isinstance(name, str) and name and not Path(name).is_absolute(), "expected relative path")
    path = (root / name).resolve()
    require(root.resolve() in path.parents and path.is_file(), f"missing or external file: {name}")
    return path


def resolve(plan, catalog, ui, revision):
    require(re.fullmatch("[a-f0-9]{40}", revision), "pin the full source commit")
    source = read(catalog)
    entries = {c["id"]: c for c in source["components"]}
    themes = {t["id"]: t for t in source["themes"]}
    require(plan["theme"] in themes, "unknown theme")
    size = plan["canvas"]
    require(isinstance(size, list) and len(size) == 2 and
            all(type(n) is int and n > 0 for n in size), "invalid canvas")
    pkg = read(ui / "package.json")
    require(pkg["name"] == "@aether-dv/ui", "wrong library")
    slots, seen = [], set()
    require(isinstance(plan["slots"], list) and plan["slots"], "empty selection")
    for item in plan["slots"]:
        key, cid, rect = item["id"], item["componentId"], item["rect"]
        require(isinstance(key, str) and key.strip() and key not in seen, "invalid or duplicate slot id")
        seen.add(key)
        component = entries.get(cid)
        require(component and component["componentName"] in COMPONENTS and
                component.get("portable") is True, f"unavailable container: {cid}")
        require(isinstance(rect, list) and len(rect) == 4 and all(type(i) is int for i in rect),
                f"expected integer rect for {key}")
        x, y, w, h = rect
        require(0 <= x < x+w <= size[0] and 0 <= y < y+h <= size[1], f"invalid bounds: {key}")
        config = item.get("config", {})
        require(isinstance(config, dict), f"invalid config: {key}")
        slots.append(dict(id=key, componentId=cid, component=component["componentName"],
                          variant=component["variant"], rect=rect, config=config,
                          source="LIBRARY_COMPONENT"))
    return dict(schemaVersion=1, repository=REPO, revision=revision, package=pkg["name"],
                version=pkg["version"], catalogSha256=digest(catalog),
                runtime={name:digest(ui / name) for name in RUNTIME},
                canvas=size, theme=themes[plan["theme"]], slots=slots)


def check(lock, catalog, ui):
    plan = dict(canvas=lock["canvas"], theme=lock["theme"]["id"], slots=lock["slots"])
    require(resolve(plan, catalog, ui, lock["revision"]) == lock,
            "ID, variant, theme, catalog or runtime mismatch")


def inputs(path, project_root):
    data = read(path)
    require(data["authoringMethod"] == "LIBRARY_COMPOSITE", "invalid authoring method")
    files = {}
    for key in ("lock", "catalog", "entry", "proof"):
        record = data[key]
        files[key] = local(project_root, record["path"])
        require(digest(files[key]) == record["sha256"], f"{key} SHA mismatch")
    ui = local(project_root, data["runtimeDir"] + "/package.json").parent
    runtime = [local(project_root, data["runtimeDir"] + "/" + name) for name in RUNTIME]
    check(read(files["lock"]), files["catalog"], ui)
    return data, files, runtime


def audit(path, source, candidate_id, project_root):
    try:
        root = Path(project_root).resolve() if project_root else path.parent.resolve()
        require(root == path.resolve().parent, "place manifest at project root")
        data, files, _ = inputs(path, root)
        require(candidate_id and data["candidateId"] == candidate_id, "candidate mismatch")
        require(source and digest(source) == data["sourceSha256"], "design SHA mismatch")
        from PIL import Image
        lock, proof = read(files["lock"]), read(files["proof"])
        with Image.open(source) as im:
            require(list(im.size) == lock["canvas"], "canvas mismatch")
        expected = [{k:item[k] for k in ("id", "componentId", "variant", "rect")} for item in lock["slots"]]
        require(proof["slots"] == expected and proof["sourceSha256"] == digest(source),
                "browser occurrences differ from design lock")
        return []
    except (KeyError, ValueError, TypeError, OSError, AttributeError) as error:
        return [f"library manifest: {error}"]


def bound_files(path, root):
    _, files, runtime = inputs(path, root)
    return [path, *files.values(), *runtime]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("resolve", "check"))
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument("--ui", type=Path, required=True)
    parser.add_argument("--plan", type=Path)
    parser.add_argument("--revision")
    parser.add_argument("--lock", type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.action == "resolve":
            if not args.plan or not args.revision:
                parser.error("resolve requires --plan and --revision")
            value = resolve(read(args.plan), args.catalog, args.ui, args.revision)
            with args.lock.open("x", encoding="utf-8") as out:
                json.dump(value, out, indent=2, ensure_ascii=False)
                out.write("\n")
        lock = read(args.lock)
        check(lock, args.catalog, args.ui)
        for item in lock["slots"]:
            print(item["id"], item["componentId"], item["component"], item["variant"], item["rect"])
    except (KeyError, ValueError, TypeError, OSError, AttributeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
