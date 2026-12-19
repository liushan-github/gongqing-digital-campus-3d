#!/usr/bin/env python3
"""Generate centralized image assets and visual-dashboard-scaffold layout config."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import shutil
import sys
from pathlib import Path
from typing import Any


# Keep this allowlist aligned with ChartBlockConfig and MiddleSectionConfig.
# Per-block font weight/family/spacing/alignment are NOT supported by Scaffold;
# deprecated titlePadding/titleMargin shorthands no longer affect rendering.
BLOCK_TITLE_FIELDS = {
    "titleFontSize": "positive",
    "titleColor": "string",
    **{f"titlePadding{side}": "nonnegative" for side in ("Top", "Right", "Bottom", "Left")},
    **{f"titleMargin{side}": "finite" for side in ("Top", "Right", "Bottom", "Left")},
}
MIDDLE_TITLE_FIELDS = {
    "cardTitleFontSize": "positive",
    "cardTitleColor": "string",
    "cardTitleFontFamily": "string",
    "cardTitleFontWeight": "weight",
    "cardTitleLetterSpacing": "finite",
    "cardTitleAlign": "alignment",
    **{f"cardTitlePadding{side}": "nonnegative" for side in ("Top", "Right", "Bottom", "Left")},
    **{f"cardTitleMargin{side}": "finite" for side in ("Top", "Right", "Bottom", "Left")},
}


def validate_title_fields(values: dict[str, Any], fields: dict[str, str], context: str) -> list[str]:
    """Validate types and numeric bounds; CSS string parsing belongs to browser QA."""
    errors: list[str] = []
    for key, rule in fields.items():
        if key not in values:
            continue
        value = values[key]
        if rule == "string":
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{context}.{key} must be a non-empty string")
        elif rule == "alignment":
            if value not in ("left", "center", "right"):
                errors.append(f"{context}.{key} must be left, center, or right")
        else:
            try:
                finite_number = not isinstance(value, bool) and isinstance(value, (int, float)) and math.isfinite(value)
            except OverflowError:
                finite_number = False
            if not finite_number:
                errors.append(f"{context}.{key} must be a finite number (not a boolean)")
            elif rule == "positive" and value <= 0:
                errors.append(f"{context}.{key} must be greater than 0")
            elif rule == "nonnegative" and value < 0:
                errors.append(f"{context}.{key} must be at least 0")
            elif rule == "weight" and not 1 <= value <= 1000:
                errors.append(f"{context}.{key} must be between 1 and 1000")
    return errors


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def attach_library(spec: dict[str, Any], root: Path) -> None:
    """Use checked library coordinates, without allocating dummy frame images."""
    from library_containers import check, local
    source = spec["containerLibrary"]
    lock = read_json(local(root, source["lock"]))
    check(lock, local(root, source["catalog"]), local(root, source["runtimeDir"] + "/package.json").parent)
    page = spec["page"]
    if lock["canvas"] != [page["width"], page["height"]]:
        raise ValueError("container library canvas must match the page")
    offset = page.get("headerHeight", 0)
    for slot in lock["slots"]:
        x, y, w, h = slot["rect"]
        if y < offset or y - offset + h > page["middleHeight"]:
            raise ValueError("library slot outside middle area: " + slot["id"])
        spec.setdefault("blocks", []).append({
            "id": slot["id"], "libraryComponentId": slot["componentId"],
            "rect": dict(x=x, y=y-offset, width=w, height=h),
            "zIndex": source.get("zIndex", 10),
        })
    spec.setdefault("folders", [])
    spec.setdefault("resources", {})


def validate(spec: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if spec.get("schemaVersion") != 1:
        errors.append("schemaVersion must be 1")
    page = spec.get("page")
    if not isinstance(page, dict) or not isinstance(page.get("background"), str) or not page["background"].strip():
        errors.append("page.background must be an explicit non-empty string (transparent is allowed)")
    if isinstance(page, dict):
        middle = page.get("middle", {})
        if not isinstance(middle, dict):
            errors.append("page.middle must be an object containing supported cardTitle* typography fields")
        else:
            for key in middle:
                if key not in MIDDLE_TITLE_FIELDS:
                    errors.append(f"page.middle.{key}: unsupported typography field")
            errors.extend(validate_title_fields(middle, MIDDLE_TITLE_FIELDS, "page.middle"))
        for key in page:
            if key.startswith("cardTitle"):
                errors.append(f"page.{key}: place global title typography under page.middle")
    resources = spec.get("resources", {})
    folders = {item.get("key") for item in spec.get("folders", [])}
    if not isinstance(resources, dict) or (not resources and not spec.get("containerLibrary")):
        errors.append("resources must be a non-empty object")
    block_ids: set[str] = set()
    for resource_id, resource in resources.items():
        if resource.get("folder") not in folders:
            errors.append(f"resource {resource_id}: unknown folder {resource.get('folder')}")
        if not resource.get("file"):
            errors.append(f"resource {resource_id}: file is required")
    for block in spec.get("blocks", []):
        block_id = block.get("id")
        if not block_id or block_id in block_ids:
            errors.append(f"duplicate or missing block id: {block_id}")
            continue
        block_ids.add(block_id)
        for key in block:
            if key.startswith("cardTitle"):
                errors.append(f"block {block_id}.{key}: place global title typography under page.middle")
            if key.startswith("title") and key not in BLOCK_TITLE_FIELDS and key not in {
                "title", "titleOwner", "titleHeight", "titleResourceId",
            }:
                message = f"block {block_id}.{key}: unsupported per-block title field"
                global_key = "card" + key[0].upper() + key[1:]
                if global_key in MIDDLE_TITLE_FIELDS:
                    message += f"; use page.middle.{global_key} for a page-wide value"
                elif key in {"titlePadding", "titleMargin"}:
                    message += "; deprecated shorthand does not render; use numeric Top/Right/Bottom/Left fields"
                errors.append(message)
        errors.extend(validate_title_fields(block, {"titleHeight": "nonnegative", **BLOCK_TITLE_FIELDS}, f"block {block_id}"))
        rect = block.get("rect", {})
        if any(not isinstance(rect.get(key), (int, float)) for key in ("x", "y", "width", "height")):
            errors.append(f"block {block_id}: rect must contain numeric x/y/width/height")
            continue
        if rect["width"] <= 0 or rect["height"] <= 0:
            errors.append(f"block {block_id}: rect size must be positive")
        if block.get("title") and block.get("titleOwner") != "SCAFFOLD":
            errors.append(f"block {block_id}: visible title must be owned by SCAFFOLD")
        for key in ("blockResourceId", "titleResourceId"):
            resource_id = block.get(key)
            if resource_id and resource_id not in resources:
                errors.append(f"block {block_id}: unknown {key} {resource_id}")
        frame_id = block.get("blockResourceId")
        if frame_id:
            frame = resources.get(frame_id, {})
            if frame.get("exactFrame") and (frame.get("width") != rect["width"] or frame.get("height") != rect["height"]):
                errors.append(f"block {block_id}: exact frame {frame_id} must match {rect['width']}x{rect['height']}")
        title_id = block.get("titleResourceId")
        if title_id:
            title = resources.get(title_id, {})
            title_height = block.get("titleHeight", 0)
            if title.get("exactFrame") and (title.get("width") != rect["width"] or title.get("height") != title_height):
                errors.append(f"block {block_id}: exact title {title_id} must match {rect['width']}x{title_height}")
    return errors


def public_resource(resource: dict[str, Any]) -> dict[str, str]:
    return {"folder": resource["folder"], "file": resource["file"]}


def write_image_assets(spec: dict[str, Any], output_dir: Path) -> None:
    resources = {key: public_resource(value) for key, value in spec["resources"].items()}
    folder_files: dict[str, list[str]] = {folder["key"]: [] for folder in spec["folders"]}
    for resource in resources.values():
        folder_files[resource["folder"]].append(resource["file"])
    folders = [
        {**folder, "files": sorted(set(folder_files[folder["key"]]))}
        for folder in spec["folders"]
    ]
    image_spec = {"schemaVersion": 2, "namespace": f"{spec['projectId']}-{spec.get('version', 'v1')}", "projectFilePrefix": f"{spec['projectId']}-", "basePath": spec.get("basePath", "/images"), "folders": folders, "resources": resources}
    if "containerLibrary" in spec:
        image_spec["containerLibrary"] = spec["containerLibrary"]
    (output_dir / "imageAssets.generated.json").write_text(
        json.dumps(image_spec, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    module = """import { configureImageAssets, toImagePath, type FolderMeta } from '@lius1314/visual-dashboard-scaffold'\nimport spec from './imageAssets.generated.json'\n\nconst assets = Object.fromEntries(spec.folders.map((folder) => [folder.key, folder.files]))\nconst folders: FolderMeta[] = spec.folders.map(({ key, label, hint }) => ({ key, label, hint }))\nconfigureImageAssets({ basePath: spec.basePath, assets, folders })\n\nexport type GeneratedImageId = keyof typeof spec.resources\nexport const DASHBOARD_IMAGES = Object.fromEntries(\n  Object.entries(spec.resources).map(([id, resource]) => [id, toImagePath(resource.folder, resource.file)]),\n) as Record<GeneratedImageId, string>\n\nexport const GENERATED_IMAGES = DASHBOARD_IMAGES\nexport const generatedImage = (id: GeneratedImageId) => DASHBOARD_IMAGES[id]\n"""
    if not resources:
        module = """import { configureImageAssets } from '@lius1314/visual-dashboard-scaffold'
import spec from './imageAssets.generated.json'
configureImageAssets({ basePath: spec.basePath, assets: {}, folders: [] })
export const DASHBOARD_IMAGES = {} as const
export const GENERATED_IMAGES = DASHBOARD_IMAGES
export type GeneratedImageId = keyof typeof DASHBOARD_IMAGES
export const generatedImage = (id: GeneratedImageId) => DASHBOARD_IMAGES[id]
"""
    (output_dir / "imageAssets.generated.ts").write_text(module, encoding="utf-8")


def image_path(spec: dict[str, Any], resource_id: str | None) -> str:
    if not resource_id:
        return "transparent"
    resource = spec["resources"][resource_id]
    base_path = spec.get("basePath", "/images").rstrip("/")
    return f"{base_path}/{resource['folder']}/{resource['file']}"


def block_config(spec: dict[str, Any], block: dict[str, Any]) -> dict[str, Any]:
    rect = block["rect"]
    return {
        "id": block["id"] + "-instance",
        "title": block.get("title", ""),
        "titleHeight": block.get("titleHeight", 0),
        "titleBackground": image_path(spec, block.get("titleResourceId")),
        "contentBackground": "transparent",
        "blockBackground": image_path(spec, block.get("blockResourceId")),
        "blockBackgroundSize": "100% 100%",
        "useCustomBackground": True,
        **{key: block[key] for key in BLOCK_TITLE_FIELDS if key in block},
        "layout": {
            "i": block["id"], "x": rect["x"], "y": rect["y"],
            "w": rect["width"], "h": rect["height"],
            "zIndex": block.get("zIndex", 1), "minW": 1, "minH": 1,
        },
    }


def write_dashboard_config(spec: dict[str, Any], output_dir: Path) -> None:
    page = spec["page"]
    background = page["background"]
    dashboard_config = {
        "editMode": False,
        "globalBackground": background,
        "outer": {
            "width": page["width"], "height": page["height"], "background": background,
            "autofit": {
                "enabled": True, "resize": True, "transition": 0, "delay": 0,
                "designWidth": page["width"], "designHeight": page["height"],
            },
        },
        "activePageId": page["id"],
        "header": {
            "height": page.get("headerHeight", 0),
            "visible": page.get("headerHeight", 0) > 0,
            "background": "transparent",
            "title": {
                "text": "", "fontSize": 1, "color": "transparent", "fontWeight": 400,
                "letterSpacing": 0, "fontFamily": "sans-serif", "textAlign": "center",
                "useGradient": False, "gradientCss": "",
                "paddingTop": 0, "paddingRight": 0, "paddingBottom": 0, "paddingLeft": 0,
                "marginTop": 0, "marginRight": 0, "marginBottom": 0, "marginLeft": 0,
            },
            "panels": [],
        },
        "footer": {"height": 0, "visible": False, "background": "transparent", "items": []},
        "pages": [{
            "id": page["id"], "name": page["name"], "keepAlive": True,
            "transition": "none", "params": {},
            "middle": {
                "height": page["middleHeight"], "visible": True, "background": "transparent",
                "cardBlockBackground": "transparent", "cardTitleBackground": "transparent",
                "cardTitleColor": "#ffffff", "cardTitleFontSize": 18,
                "cardTitleFontWeight": 600, "cardTitleLetterSpacing": 0,
                "cardTitleFontFamily": "sans-serif",
                **page.get("middle", {}),
            },
            "chartBlocks": [block_config(spec, block) for block in spec.get("blocks", [])],
        }],
        "cols": page["width"],
        "rowHeight": 1,
    }
    (output_dir / "defaultDashboardConfig.generated.json").write_text(
        json.dumps(dashboard_config, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def publish_assets(spec_path: Path, spec: dict[str, Any], project_root: Path, overwrite: bool) -> list[str]:
    published: list[str] = []
    for resource_id, resource in spec["resources"].items():
        if not resource.get("source"):
            continue
        source = Path(resource["source"])
        if not source.is_absolute():
            source = spec_path.parent / source
        if not source.is_file():
            raise ValueError(f"resource {resource_id}: source missing: {source}")
        target = project_root / "public" / "images" / resource["folder"] / resource["file"]
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and sha256(target) != sha256(source) and not overwrite:
            raise ValueError(f"resource {resource_id}: refusing to overwrite different file: {target}")
        if not target.exists() or sha256(target) != sha256(source):
            shutil.copy2(source, target)
        published.append(str(target.relative_to(project_root)))
    return published


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spec")
    parser.add_argument("--project-root", required=True)
    parser.add_argument("--output-dir", default="src/config/generated")
    parser.add_argument("--publish-assets", action="store_true")
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()

    spec_path = Path(args.spec).resolve()
    project_root = Path(args.project_root).resolve()
    spec = read_json(spec_path)
    if "containerLibrary" in spec:
        try:
            attach_library(spec, project_root)
        except (KeyError, OSError, TypeError, AttributeError, ValueError) as error:
            parser.error(f"invalid container library: {error}")
    errors = validate(spec)
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        return 1
    output_dir = project_root / args.output_dir
    output_dir.mkdir(parents=True, exist_ok=True)
    write_image_assets(spec, output_dir)
    write_dashboard_config(spec, output_dir)
    published = publish_assets(spec_path, spec, project_root, args.overwrite) if args.publish_assets else []
    report = {"ok": True, "projectId": spec["projectId"], "blocks": len(spec.get("blocks", [])), "resources": len(spec["resources"]), "published": published}
    (output_dir / "scaffold-generation-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
