import {defineConfig,type Plugin} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
import {readFileSync} from 'node:fs'
import spec from './src/config/generated/imageAssets.generated.json'

const imagePath=(img:{folder:string,file:string})=>spec.basePath+'/'+img.folder+'/'+img.file

function pagesAssets(resources:Record<string,{folder:string,file:string}>):Plugin{
  return {
    name:'campus-pages',enforce:'pre',
    load(id){
      if(id.endsWith('/src/config/generated/imageAssets.generated.json')){
        return JSON.stringify({...spec,resources,folders:spec.folders.filter(f=>f.key!=='identity')})
      }
    },
    generateBundle(){
      // Publish only the runtime images. Never copy public/, design drafts or the offline build.
      for(const img of Object.values(resources)){
        const path=imagePath(img)
        this.emitFile({type:'asset',fileName:path.slice(1),source:readFileSync('public'+path)})
      }
      this.emitFile({type:'asset',fileName:'.nojekyll',source:''})
      const notices=['model/sign/Noto.LICENSE','model/lecture/MeloTTS.LICENSE','vendor/aether-ui/THIRD-PARTY-NOTICES.txt',
        'node_modules/react/LICENSE','node_modules/react-dom/LICENSE','node_modules/react-router/LICENSE.md',
        'node_modules/react-router-dom/LICENSE.md','node_modules/three/LICENSE','node_modules/meshoptimizer/LICENSE.md']
      this.emitFile({type:'asset',fileName:'THIRD-PARTY-NOTICES.txt',
        source:notices.map(file=>file.split('/')[1]+'\n\n'+readFileSync(file,'utf8')).join('\n\n')})
    }
  }
}

export default defineConfig(({command,mode})=>{
  const pages=mode==='pages'
  const entries=Object.entries(spec.resources).filter(([,img])=>!pages||img.folder!=='identity')
  const images=command==='build'?Object.fromEntries(entries.map(([key,img])=>{
    const path=imagePath(img)
    if(pages)return [key,'.'+path]
    const mime=img.file.endsWith('.jpg')?'image/jpeg':'image/png'
    return [key,'data:'+mime+';base64,'+readFileSync('public'+path).toString('base64')]
  })):{}
  return {
    base:'./',
    plugins:[pages?pagesAssets(Object.fromEntries(entries)):viteSingleFile(),{
      name:'campus-system-fonts',enforce:'pre',
      transform(css,id){
        if(id.endsWith('/visual-dashboard-scaffold.css'))return css.replace(/@font-face\s*\{[^}]+\}/g,'')
      }
    }],
    define:{__CAMPUS_PAGES__:pages,__CAMPUS_IMAGES__:JSON.stringify(images)},
    esbuild:{jsx:'automatic'},
    build:{target:'es2022',copyPublicDir:false,outDir:pages?'dist-pages':'dist'},
    server:{host:'127.0.0.1',port:5347,strictPort:true}
  }
})
