import {test,expect} from '@playwright/test'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'

test('una versión nueva se activa sin cerrar las otras pestañas ni recargar la sesión',async({context})=>{
  let previous=true
  const server=createServer((req,res)=>{
    const path=new URL(req.url!, 'http://localhost').pathname.slice(1)||'index.html'
    if(!/^(assets\/)?[\w.-]+$/.test(path)||basename(path).startsWith('.'))return res.writeHead(404).end()
    const mime:Record<string,string>={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'}
    res.setHeader('Content-Type',mime[path.split('.').pop()!]||'text/plain')
    res.setHeader('Cache-Control','no-store')
    if(previous&&path==='index.html')return res.end('<title>Anterior</title>')
    if(previous&&path==='sw.js')return res.end("self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(new Response('<title>Anterior</title>',{headers:{'Content-Type':'text/html'}}))})")
    try{res.end(readFileSync('dist/'+path))}catch{res.writeHead(404).end()}
  })
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  try{
    const address=server.address()
    if(!address||typeof address==='string')throw Error('Puerto no disponible')
    const url='http://127.0.0.1:'+address.port
    const page=await context.newPage()
    await page.goto(url)
    await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready})
    await page.reload()
    const other=await context.newPage()
    await other.goto(url)
    previous=false
    await page.evaluate(async()=>{
      const changed=new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}))
      await (await navigator.serviceWorker.ready).update()
      await changed
    })
    await expect(page).toHaveTitle('Anterior')
    await page.reload()
    await expect(page.getByLabel('Girar pantalla')).toBeVisible()
    await expect(other).toHaveTitle('Anterior')
  }finally{server.close()}
})
