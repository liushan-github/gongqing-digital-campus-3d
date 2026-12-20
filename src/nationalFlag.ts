// The flag at the administration building. The red field begins at the
// outside of the white sleeve, which is separate from the 3:2 design.
export const mast={x:-7.6,z:29,top:13,sleeveRadius:.085}
export const field={width:2.88,height:1.92}
export const flagBounds={sway:.85,drop:1,rise:.31}
export const hoistX=mast.x+mast.sleeveRadius-.006

// 国旗制法说明（中华人民共和国国旗法附件）. Coordinates are measured
// from the upper hoist corner on a 30 by 20 grid, with y increasing down.
export function drawNationalFlag(ctx:CanvasRenderingContext2D){
  ctx.scale(32,32)
  ctx.fillStyle='#ee1c25'
  ctx.fillRect(0,0,30,20)
  ctx.fillStyle='#ffde00'
  const inner=(3-Math.sqrt(5))/2
  function star(cx:number,cy:number,r:number,angle:number){
    ctx.beginPath()
    for(let i=0;i<10;i++){
      const theta=angle+i*Math.PI/5
      const radius=i%2===0?r:r*inner
      const x=cx+radius*Math.cos(theta),y=cy+radius*Math.sin(theta)
      if(i===0)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    }
    ctx.closePath()
    ctx.fill()
  }
  star(5,5,3,-Math.PI/2)
  for(const [x,y] of [[10,2],[12,4],[12,7],[10,9]])star(x,y,1,Math.atan2(5-y,5-x))
}
