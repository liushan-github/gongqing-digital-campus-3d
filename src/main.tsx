import {textureURL} from './resources'
import {prepareSchoolMark,showSchoolMark} from './schoolMark'
import {createRoot} from 'react-dom/client'
import {App as VisualDashboardApp,registerBlock,useDashboardStore,type DashboardConfig,type ChartBlockConfig} from '@lius1314/visual-dashboard-scaffold'
import '@lius1314/visual-dashboard-scaffold/style.css'
import '@aether-dv/ui/style.css'
import './config/generated/imageAssets.generated'
import defaultDashboardConfig from './config/generated/defaultDashboardConfig.generated.json'
import {Provider,World,Container} from './Dashboard'
import lock from '../design/containers.lock.json'
import './styles.css'
import './controls.css'
import './transfer.css'

const params=new URLSearchParams(location.search)
const frameOnly=params.has('frames')
const design=params.has('design')||frameOnly
if(design||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('pause')
function checkLayout(value:unknown):asserts value is DashboardConfig{
  const page=(value as DashboardConfig).pages[0]
  const blocks:ChartBlockConfig[]=page.chartBlocks
  if(page.transition!=='none'||page.id!=='campus')throw Error('页面配置有误')
  for(const {id,rect} of lock.slots){
    const block=blocks.find(block=>block.layout.i===id)
    const r=block?.layout
    if(!block||!r||block.titleHeight||[r.x,r.y,r.w,r.h].some((v,i)=>v!==rect[i]))throw Error('请按容器清单重新生成布局 '+id)
  }
}
checkLayout(defaultDashboardConfig)
// Read-only presentation. Keep other scaffold dashboards' local settings intact.
const {persist}=useDashboardStore
persist.setOptions({name:'gongqing-digital-campus-3d-v1',storage:{
  getItem:()=>null,setItem:()=>{},removeItem:()=>{}
}})
function loadSnapshot(){
  useDashboardStore.getState().importConfig(JSON.stringify(defaultDashboardConfig))
}
if(!design){
  if(persist.hasHydrated())loadSnapshot()
  else persist.onFinishHydration(loadSnapshot)
  // The host scales X and Y separately. Compensate for non-16:9 screens.
  const fit=()=>{
    const x=innerWidth/lock.canvas[0],y=innerHeight/lock.canvas[1],s=Math.min(x,y)
    document.getElementById('root')!.style.transform='scale('+(s/x)+','+(s/y)+')'
  }
  fit()
  addEventListener('resize',fit)
}
registerBlock('campus',World)
for(const slot of lock.slots)registerBlock(slot.id,()=> <Container slot={slot}/>)
function Artboard(){
  return <main className="artboard">
    {!frameOnly&&<World/>}
    {lock.slots.map(slot=>{
      const [left,top,width,height]=slot.rect
      return <div key={slot.id} style={{position:'absolute',left,top,width,height}}><Container slot={slot}/></div>
    })}
  </main>
}
if(showSchoolMark)await prepareSchoolMark(textureURL('school-mark'))
createRoot(document.getElementById('root')!).render(<Provider>{design?<Artboard/>:<VisualDashboardApp editable={false} defaultEditMode={false} initialConfig={defaultDashboardConfig}/>}</Provider>)
