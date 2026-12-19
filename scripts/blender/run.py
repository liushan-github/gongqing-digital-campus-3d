"""Drive the installed BlenderMCP add-on on an isolated Blender main thread."""
import bpy
import hashlib
import importlib.util
import json
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
root = here.parent.parent
os.chdir(root)
sys.path.insert(0,str(here))
addon = Path(os.environ.get("BLENDER_MCP_ADDON",str(Path(bpy.utils.user_resource('SCRIPTS'))/'addons'/'blender-mcp-main'/'addon.py')))
spec = importlib.util.spec_from_file_location("campus_blendermcp",addon)
mod = importlib.util.module_from_spec(spec)
sys.modules[spec.name]=mod
spec.loader.exec_module(mod)
mod.register()
server = mod.BlenderMCPServer()
def run(method,**args):
    response=server.execute_command({'type':method,'params':args})
    if response['status']!='success': raise RuntimeError(response)
    return response['result']

print(run("get_scene_info"))
probe=run("execute_code",code='print(bpy.app.version_string,bpy.data.filepath or "unsaved",bpy.context.scene.name,len(bpy.data.collections),len(bpy.data.objects),bpy.context.scene.render.engine)')
print(probe)
def now():
    return datetime.now(timezone(timedelta(hours=8))).isoformat(timespec='seconds')
for name in sys.argv[sys.argv.index('--')+1:]:
    if name=="probe":continue
    assert name in {'build','render','check','export','landscape','forest'}
    path=here/(name+'.py')
    source=path.read_bytes()
    entry=dict(script=path.relative_to(root).as_posix(),sha256=hashlib.sha256(source).hexdigest(),start=now(),timezone='Asia/Shanghai',status='阻塞')
    try:
        res=run('execute_code',code=f'__file__={str(path)!r}\nexec(compile(open(__file__, "rb").read(),__file__, "exec"))')
        print(res['result'][-1200:])
        entry.update(status='通过',objects=len(bpy.data.objects),collections=len(bpy.data.collections))
    finally:
        entry.update(end=now())
        with (root/'qa'/'blender.log').open('a') as stream:
            print(json.dumps(entry,ensure_ascii=False),file=stream)
mod.unregister()
