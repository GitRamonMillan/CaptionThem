import {test,expect} from '@playwright/test'
test('Web Speech y controles',async({page})=>{
  await page.addInitScript(()=>{
    class Fake {
      onstart!:()=>void
      onend!:()=>void
      onresult!:(event:unknown)=>void
      start(){
        this.onstart()
        this.onresult({resultIndex:0,results:[{0:{transcript:'Buenos días'},isFinal:true},{0:{transcript:'Chile'},isFinal:false}]})
      }
      stop(){this.onend()}
    }
    Object.assign(window,{SpeechRecognition:Fake})
  })
  await page.goto('/')
  await page.screenshot({path:'test-results/mobile.png'})
  await page.getByLabel('Iniciar').click()
  await expect(page.locator('.draft')).toHaveText('Chile')
  await page.getByLabel('Ampliar texto').click()
  await expect(page.locator('article')).toHaveCSS('font-size','38px')
  await page.getByLabel('Detener').click()
  await expect(page.locator('article')).toHaveText('Buenos días')
  await page.reload()
  await expect(page.locator('article')).toHaveCount(0)
})
test('Deepgram con audio sintético y socket simulado',async({page})=>{
  let frames=0
  await page.routeWebSocket('wss://api.deepgram.com/**',ws=>{
    expect(ws.url()).toContain('diarize_model=latest')
    ws.onMessage(data=>{
      if(typeof data==='string')return ws.close()
      if(++frames===1)ws.send(JSON.stringify({type:'Results',is_final:true,channel:{alternatives:[{words:[{word:'Hola',speaker:0},{word:'Bien',speaker:1}]}]}}))
    })
  })
  await page.goto('/')
  await page.getByLabel('Configuración').first().click()
  await page.getByLabel('Motor de voz').selectOption('dg')
  await page.getByLabel('API Key de Deepgram').fill('fake-secret')
  await page.getByLabel('Contraseña').fill('password123')
  await page.getByText('Guardar cifrada').click()
  await expect(page.getByRole('status')).toContainText('cifrada')
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('fake-secret')
  await page.getByLabel('Distinguir hablantes').check()
  await page.reload()
  await page.getByLabel('Iniciar').click()
  await page.getByLabel('Contraseña').fill('password123')
  await page.getByRole('button',{name:'Desbloquear'}).click()
  await expect(page.getByRole('status')).toContainText('desbloqueada')
  await page.getByRole('button',{name:'Listo'}).click()
  await page.getByLabel('Iniciar').click()
  await expect(page.locator('article')).toContainText('Persona 2')
  await page.getByLabel('Detener').click()
  await expect(page.getByLabel('Iniciar')).toBeVisible()
})

test('Web Speech orienta al usuario si el servicio falla al iniciar',async({page})=>{
  await page.addInitScript(()=>{
    Object.assign(window,{SpeechRecognition:class {
      onerror!:(event:{error:string})=>void
      onend!:()=>void
      start(){this.onerror({error:'network'});this.onend()}
    }})
  })
  await page.goto('/')
  await page.getByLabel('Iniciar').click()
  await expect(page.getByRole('alert')).toContainText('Google Chrome')
  await expect(page.getByText('Copiar enlace')).toBeVisible()
  await expect(page.getByLabel('Iniciar')).toBeEnabled()
})
test('reintenta una sola vez tras perder una sesión activa',async({page})=>{
  await page.addInitScript(()=>{
    Object.assign(window,{SpeechRecognition:class {
      onerror!:(event:{error:string})=>void
      onend!:()=>void
      onresult!:(event:unknown)=>void
      count=0
      start(){
        if(!this.count++)this.onresult({resultIndex:0,results:[{0:{transcript:'Hola'},isFinal:true}]})
        this.onerror({error:'network'})
        this.onend()
      }
    }})
  })
  await page.goto('/')
  await page.getByLabel('Iniciar').click()
  await expect(page.locator('.provider')).toContainText('Reconectando')
  await expect(page.getByRole('alert')).toContainText('Web Speech')
  await expect(page.locator('article')).toHaveText('Hola')
})
