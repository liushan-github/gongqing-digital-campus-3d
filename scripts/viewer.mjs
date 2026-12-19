import {build} from 'vite'
import {viteSingleFile} from 'vite-plugin-singlefile'
await build({configFile:false,root:'viewer',base:'./',define:{__CAMPUS_IMAGES__:'{}'},plugins:[viteSingleFile()],build:{target:'es2022',outDir:'../dist/characters',emptyOutDir:false}})
