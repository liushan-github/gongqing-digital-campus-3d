"""Compare only the initial camera at the native resolution."""
import json
from pathlib import Path
from hashlib import sha256
from datetime import datetime
from zoneinfo import ZoneInfo
from PIL import Image, ImageChops, ImageStat

root = Path(__file__).resolve().parents[1]
reference = root / "design/approved/design-source-native.png"
render = root / "qa/overview.png"
a = Image.open(reference).convert("RGB")
b = Image.open(render).convert("RGB")
assert a.size == b.size == (1920,1080)
delta = ImageChops.difference(a, b)

def measure(box):
    stat = ImageStat.Stat(delta.crop(box))
    return {"rectangle":box,"meanAbsoluteErrorRGB":round(sum(stat.mean)/3,4),
            "rmsByChannel":[round(n,4) for n in stat.rms]}

def digest(path):
    return sha256(path.read_bytes()).hexdigest()

report = {"view":"默认视角，整屏 RGB 每通道 0 至 255，含新增的漫游与全息控件",
          "source":digest(reference),"runtime":digest(render),"singleFile":digest(root/"dist/index.html"),
          "testedAt":datetime.now(ZoneInfo("Asia/Shanghai")).isoformat(timespec="seconds"),
          "screen":measure((0,0,1920,1080)),"center":measure((470,244,1405,916)),"slots":{}}
for item in json.loads((root/"design/containers.lock.json").read_text())["slots"]:
    x,y,w,h = item["rect"]
    report["slots"][item["id"]] = measure((x,y,x+w,y+h))
(root/"qa/parity.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(report["screen"])

