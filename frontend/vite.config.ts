import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from 'node:path'

export default defineConfig(({mode}) => {
  if (mode === 'hall' || mode === 'menu') {
    const hall = mode === 'hall'
    return {build: {
      target:'esnext', outDir:'../web/v8', emptyOutDir:false,
      rollupOptions:{
        input:resolve(hall?'../web/v8/hall.js':'bridge.js'),
        external:(path:string)=>path.includes('landmark-engine.js') || path.includes('three.module.js'),
        output:{
          format:hall?'es':'iife', entryFileNames:hall?'hall50.js':'bridge.js',
          inlineDynamicImports:true,
          paths:(id:string)=>id.includes('landmark-engine.js')?'../v34/landmark-engine.js':id.includes('three.module.js')?'../vendor/three.module.js':id
        }
      }
    }}
  }
  const target = process.env.CHANGAN_SERVER || 'http://127.0.0.1:8916'
  return {plugins:[vue()],base:'./',build:{outDir:'../web/v50',emptyOutDir:true},
    server:{host:'127.0.0.1',proxy:{'^/(api/|v8/|长安|%E9)':{target,changeOrigin:true,
      configure(proxy){proxy.on('proxyReq',req=>req.setHeader('origin',target))}}}}}
})
