import {defineConfig} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
import {readFileSync} from 'node:fs'
import spec from './src/config/generated/imageAssets.generated.json'

export default defineConfig(({command})=>{
  const inline=command==='build'?Object.fromEntries(Object.entries(spec.resources).map(([key,img])=>{
    const path='public'+spec.basePath+'/'+img.folder+'/'+img.file
    const mime=img.file.endsWith('.jpg')?'image/jpeg':'image/png'
    return [key,'data:'+mime+';base64,'+readFileSync(path).toString('base64')]
  })):{} 
  return {base:'./',plugins:[viteSingleFile(),{
    name:'campus-system-fonts',enforce:'pre',
    transform(css,id){
      if(id.endsWith('/visual-dashboard-scaffold.css'))return css.replace(/@font-face\s*\{[^}]+\}/g,'')
    }
  }],define:{__CAMPUS_IMAGES__:JSON.stringify(inline)},esbuild:{jsx:'automatic'},build:{target:'es2022',copyPublicDir:false},server:{host:'127.0.0.1',port:5347,strictPort:true}}
})
