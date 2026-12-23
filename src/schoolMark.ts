// Compile out the lockup and its derived lettering from hosted builds.
declare const __CAMPUS_PAGES__:boolean
export const showSchoolMark=typeof __CAMPUS_PAGES__==='undefined'||!__CAMPUS_PAGES__

// Source design/ownership.json, school-mark
// The official 800 x 200 transparent lockup includes the seal, original
// calligraphy and the English name. Decode once before painting any atlases.
let white:HTMLImageElement|undefined
const inks=new Map<string,HTMLCanvasElement>()
export async function prepareSchoolMark(source:string){
  const image=new Image()
  image.src=source
  await image.decode()
  white=image
}
export function schoolMark(c:CanvasRenderingContext2D,x:number,y:number,w:number,ink='#ffffff'){
  if(!white)return
  if(ink==='#ffffff'){c.drawImage(white,x,y,w,w/4);return}
  let plate=inks.get(ink)
  if(!plate){
    plate=document.createElement('canvas')
    plate.width=800;plate.height=200
    const ctx=plate.getContext('2d')!
    ctx.drawImage(white,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle=ink;ctx.fillRect(0,0,800,200)
    inks.set(ink,plate)
  }
  c.drawImage(plate,x,y,w,w/4)
}
