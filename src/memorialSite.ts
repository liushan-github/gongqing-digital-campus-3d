// Metre-scale reconstruction from the campus photograph. The two end walls
// stand east of the sculpture. Use a single local frame for every part of
// the installation, including the planting bed, contact masks and collision.
export const site={x:25,z:100.6,angle:1.02,viewX:15.54,viewZ:100.6,heading:1.376}
export const c=Math.cos(site.angle),s=Math.sin(site.angle)
export const atMemorial=(u:number,v:number):[number,number]=>[site.x+c*u-s*v,site.z+s*u+c*v]
export const artCentre=atMemorial(0,.4)
