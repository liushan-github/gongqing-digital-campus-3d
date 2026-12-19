import {generatedImage,type GeneratedImageId} from './config/generated/imageAssets.generated'
declare const __CAMPUS_IMAGES__:Record<string,string>
const packed=__CAMPUS_IMAGES__
export const textureURL=(id:GeneratedImageId)=>packed[id]||generatedImage(id)
