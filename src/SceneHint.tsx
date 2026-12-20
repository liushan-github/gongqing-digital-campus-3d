import {useEffect,useId,useRef} from 'react'

// One tooltip in the stage's own coordinate space, including when the
// dashboard is scaled or letterboxed. No position work during scene frames.
export function SceneHint({panel,mode}:{panel:string,mode:string}){
  const id=useId()
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const hint=ref.current!,stage=hint.parentElement!
    const label=hint.querySelector('span')!,key=hint.querySelector('kbd')!
    let owner:HTMLButtonElement|undefined,timer=0
    function hide(){
      window.clearTimeout(timer)
      owner?.removeAttribute('aria-describedby')
      owner=undefined
      hint.hidden=true
    }
    function show(button:HTMLButtonElement){
      if(!button.isConnected||!button.offsetWidth||button!==owner)return
      const text=button.dataset.tip??button.getAttribute('aria-label')
      if(!text)return
      const shortcut=button.getAttribute('aria-keyshortcuts')
      label.textContent=text
      key.hidden=!shortcut
      key.textContent=shortcut==='Space'?'空格':shortcut==='Escape'?'Esc':shortcut
      hint.hidden=false
      button.setAttribute('aria-describedby',id)
      const bounds=stage.getBoundingClientRect(),r=button.getBoundingClientRect()
      const sx=stage.offsetWidth/bounds.width,sy=stage.offsetHeight/bounds.height
      const x=(r.x+r.width/2-bounds.left)*sx
      const center=Math.max(hint.offsetWidth/2+8,Math.min(stage.offsetWidth-hint.offsetWidth/2-8,x))
      let top=(r.top-bounds.top)*sy,bottom=(r.bottom-bounds.top)*sy
      // Keep the help bubble clear of the open panel's click targets.
      if(button.closest('.scene-rail,.tourbar')&&!button.closest('.instruments')){
        const open=stage.querySelector<HTMLElement>('.atmosphere:not([hidden]),.instruments:not([hidden])')
        if(open){
          const p=open.getBoundingClientRect()
          if(r.right>p.left&&r.left<p.right){
            top=Math.min(top,(p.top-bounds.top)*sy)
            bottom=Math.max(bottom,(p.bottom-bounds.top)*sy)
          }
        }
      }
      const below=top<154
      hint.style.left=Math.round(center-hint.offsetWidth/2)+'px'
      hint.style.top=Math.round(below?bottom+11:top-hint.offsetHeight-11)+'px'
    }
    function enter(e:PointerEvent|FocusEvent){
      if(e instanceof PointerEvent&&e.pointerType!=='mouse')return
      const button=(e.target as Element).closest<HTMLButtonElement>('button[data-tip],button[aria-label]')
      if(!button||owner===button||e.type==='focusin'&&!button.matches(':focus-visible'))return
      hide()
      owner=button
      if(e.type==='focusin')show(button)
      else timer=window.setTimeout(()=>show(button),150)
    }
    function leave(e:PointerEvent|FocusEvent){
      if(owner&&owner.contains(e.target as Node)&&!(e.relatedTarget instanceof Node&&owner.contains(e.relatedTarget)))hide()
    }
    const controller=new AbortController(),opts={signal:controller.signal}
    stage.addEventListener('pointerover',enter,opts)
    stage.addEventListener('pointerout',leave,opts)
    stage.addEventListener('pointerdown',hide,opts)
    stage.addEventListener('focusin',enter,opts)
    stage.addEventListener('focusout',leave,opts)
    window.addEventListener('blur',hide,opts)
    window.addEventListener('keydown',hide,{...opts,capture:true})
    return ()=>{controller.abort();hide()}
  },[id,mode,panel])
  return <div ref={ref} role="tooltip" id={id} className="stage-hint" hidden><span/><kbd hidden/></div>
}
