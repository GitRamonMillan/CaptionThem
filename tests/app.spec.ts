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
  const clear=page.getByLabel('Limpiar texto')
  page.once('dialog',dialog=>dialog.dismiss())
  await clear.click()
  await expect(page.locator('article')).toHaveText('Buenos días')
  page.once('dialog',dialog=>dialog.accept())
  await clear.click()
  await expect(clear).toBeDisabled()
  await expect(page.locator('article')).toHaveCount(0)
  await page.getByLabel('Iniciar').click()
  await expect(clear).toBeDisabled()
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

test('Web Speech recibe la pista con el filtro elegido y la libera al parar',async({page})=>{
  await page.addInitScript(()=>{
    Object.assign(window,{SpeechRecognition:class {
      onstart!:()=>void
      onend!:()=>void
      start(track:MediaStreamTrack){
        document.body.dataset.noise=String(track.getSettings().noiseSuppression)
        Object.assign(window,{testTrack:track})
        this.onstart()
      }
      stop(){this.onend()}
    }})
  })
  await page.goto('/')
  for(const expected of ['false','true']){
    if(expected==='true'){
      await page.getByLabel('Configuración').first().click()
      await page.getByLabel('Supresión de ruido').selectOption('on')
      await page.reload()
    }
    await page.getByLabel('Iniciar').click()
    await expect(page.locator('body')).toHaveAttribute('data-noise',expected)
    await page.getByLabel('Detener').click()
    expect(await page.evaluate(()=>Reflect.get(window,'testTrack').readyState)).toBe('ended')
  }
})

test('gira los controles y los ajustes sin reiniciar la escucha',async({page})=>{
  await page.addInitScript(()=>{
    Object.assign(window,{SpeechRecognition:class {
      onstart!:()=>void
      onend!:()=>void
      start(){this.onstart()}
      stop(){this.onend()}
    }})
  })
  await page.goto('/')
  await page.getByLabel('Iniciar').click()
  await expect(page.locator('.provider')).toContainText('Escuchando')
  const rotate=page.getByLabel('Girar pantalla')
  await rotate.click()
  await expect(rotate).toHaveAttribute('aria-pressed','true')
  await page.getByLabel('Configuración').first().click()
  await expect(page.locator('dialog')).toHaveCSS('transform','matrix(-1, 0, 0, -1, 0, 0)')
  await page.getByLabel('Cerrar').click()
  await rotate.click()
  await expect(rotate).toHaveAttribute('aria-pressed','false')
  await page.getByLabel('Detener').click()
})

test('giro automático estable con el teléfono plano y cambio a manual',async({page})=>{
  await page.goto('/')
  await page.getByLabel('Configuración').first().click()
  const automatic = page.getByLabel('Giro automático')
  await automatic.click()
  await expect(automatic).toBeChecked()
  await page.getByLabel('Cerrar').click()
  await page.reload()
  const rotate=page.getByLabel('Girar pantalla')
  await expect(rotate).toBeVisible()
  const tilt=(beta:number)=>page.evaluate(value=>{
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:value,gamma:0}))
  },beta)
  await tilt(-70)
  await expect(rotate).toHaveAttribute('aria-pressed','true')
  await tilt(3)
  await expect(rotate).toHaveAttribute('aria-pressed','true')
  await tilt(65)
  await expect(rotate).toHaveAttribute('aria-pressed','false')
  await rotate.click()
  await tilt(-70)
  await tilt(70)
  await expect(rotate).toHaveAttribute('aria-pressed','true')
  await page.getByLabel('Configuración').first().click()
  await expect(page.getByLabel('Giro automático')).not.toBeChecked()
})

test('colores experimentales de Web Speech, retorno de voz y fallo del analizador',async({page})=>{
  await page.addInitScript(()=>{
    let hz=120
    AnalyserNode.prototype.getFloatTimeDomainData=function(buffer){
      for(let i=0;i<buffer.length;i++)buffer[i]=.2*Math.sin(2*Math.PI*hz*i/16000)
    }
    Object.assign(window,{SpeechRecognition:class {
      onstart!:()=>void
      onend!:()=>void
      onresult!:(event:unknown)=>void
      start(){
        Object.assign(window,{say:(text:string,next:number)=>{
          this.onresult({resultIndex:0,results:[{0:{transcript:text},isFinal:true}]})
          hz=next
        }})
        this.onstart()
      }
      stop(){this.onend()}
    }})
  })
  await page.goto('/')
  await page.getByLabel('Configuración').first().click()
  const option=page.getByLabel('Distinguir hablantes (experimental)')
  await expect(option).not.toBeChecked()
  await option.check()
  await page.getByLabel('Motor de voz').selectOption('dg')
  await expect(option).toHaveCount(0)
  await expect(page.getByLabel('Distinguir hablantes (coste extra)')).not.toBeChecked()
  await page.getByLabel('Motor de voz').selectOption('web')
  await page.reload()
  await page.getByLabel('Iniciar').click()
  await expect(page.getByText(/Escuchando ·/)).toBeVisible()
  for(const [text,next] of [['Hola',220],['Buenas',121],['Volví',0],['Sin voz',0]] as const){
    await page.waitForTimeout(750)
    await page.evaluate(args=>Reflect.get(window,'say')(...args),[text,next])
  }
  await expect(page.locator('article strong')).toHaveText(['Persona 1','Persona 2','Persona 1'])
  const colors=await page.locator('article div').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).color))
  expect(colors[0]).toBe(colors[2])
  expect(colors[0]).not.toBe(colors[1])
  expect(colors[3]).toBe('rgb(255, 255, 255)')
  await page.getByLabel('Detener').click()
  await page.evaluate(()=>{Object.assign(window,{AudioContext:undefined})})
  await page.getByLabel('Iniciar').click()
  await expect(page.getByText(/Se transcribe sin colores/)).toBeVisible()
  await page.evaluate(()=>Reflect.get(window,'say')('Sin filtro',0))
  await expect(page.locator('article div').last()).toHaveText('Sin filtro')
  await page.getByLabel('Detener').click()
})
