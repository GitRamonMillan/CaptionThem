import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {VitePWA} from 'vite-plugin-pwa'
export default defineConfig({
  base:'./',
  plugins:[react(),VitePWA({
    manifest:{name:'CaptionThem',short_name:'CaptionThem',lang:'es-CL',display:'standalone',
      theme_color:'#000000',background_color:'#000000',start_url:'./',
      icons:[192,512].map(n=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))},
    workbox:{globPatterns:['**/*.{js,css,html,png}']}
  })]
})
