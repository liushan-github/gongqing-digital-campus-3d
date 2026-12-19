// npm run model, with Blender 5 on PATH or BLENDER_BIN; set BLENDER_MCP_ADDON
// to the BlenderMCP addon.py location when installed outside the add-ons folder.
import {execFileSync} from 'node:child_process'
const run=(command,...args)=>execFileSync(command,args,{stdio:'inherit'})
const blender=(...steps)=>run(process.env.BLENDER_BIN||'blender','-b','--factory-startup','--python-exit-code','1','-P','scripts/blender/run.py','--',...steps)
const script=(name,...args)=>run(process.execPath,'scripts/blender/'+name+'.mjs',...args)
blender('probe')
script('decode-trees','.dashboard-workflow/blender/trees')
script('site')
script('footprints')
blender('build','export','landscape','check')
script('pack')

