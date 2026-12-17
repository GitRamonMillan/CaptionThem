import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {version} from "../package.json"
import {AudioLines,Settings2,Mic,Square,X,Copy,Download,Eraser,Trash2,ChevronDown,ArrowDown,Heart,RotateCw} from 'lucide-react'
import {browser,deepgram,Recognition,trackInput,canSetNoise,type Noise,type Line} from './speech'
import {save,unlock} from './vault'
import {useRotation} from './useRotation'
import './style.css'

const colors=['#bfa5ff','#66e0cd','#ffb995','#8dcaff','#ffa6d4','#d3ed82']
const defaults={webVoices:false,automatic:false,dg:false,noise:'off' as Noise,lang:'es-CL',group:false,size:34,yellow:false,wake:true}
function initial(){
  try{return {...defaults,...JSON.parse(localStorage.getItem('preferences')||'{}')} as typeof defaults}
  catch{return defaults}
}
function Wave(){
  return <svg className="wave" viewBox="0 0 540 134" aria-hidden>
    <defs><linearGradient id="lavender" gradientUnits="userSpaceOnUse" x2="540"><stop stopColor="#7851ff"/><stop offset=".5" stopColor="#e2ccff"/><stop offset="1" stopColor="#8768ff"/></linearGradient></defs>
    <g fill="url(#lavender)">{Array.from({length:89},(_,i)=>{
      const x=i-44
      const h=4+Math.exp(-x*x/530)*(22+64*Math.cos(x*.25)**4+38*Math.sin(i*7.33)**4)
      return <rect key={i} x={4+i*6} y={67-h/2} width={4} height={h} rx={2} opacity={1-(x/46)**2}/>
    })}</g></svg>
}
function App(){
  const [prefs,set]=useState(initial)
  const {dg,noise,lang,group,size,yellow,wake}=prefs
  const rotation=useRotation(prefs.automatic)
  const [voiceFailed,setVoiceFailed]=useState(false)
  const [actualNoise,setActualNoise]=useState<boolean>()
  const [key,setKey]=useState(''), [password,pass]=useState('')
  const [saved,remember]=useState(()=>{try{return !!localStorage.getItem('vault')}catch{return false}})
  const [notice,notify]=useState(''),[error,warn]=useState('')
  const [status,state]=useState(''),[lines,write]=useState<Line[]>([]),[draft,preview]=useState<Line[]>([])
  const [away,scrollBack]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null),paper=useRef<HTMLElement>(null)
  const stop=useRef<()=>void>(()=>{}),session=useRef(0)
  const live=status==='Escuchando',busy=!!status
  const unavailable=!dg&&!Recognition
  const content=[...lines,...draft]
  const label=(n:number)=>'Persona '+(n+1)
  const transcript=lines.map(l=>(l.speaker==null?'':label(l.speaker)+' — ')+l.text).join('\n')
  function clearTranscript(){
    if(confirm('¿Borrar la transcripción?')){
      write([])
      bottom()
    }
  }
  function settings(){
    notify('')
    dialog.current?.showModal()
  }
  function bottom(){
    if(paper.current)paper.current.scrollTop=paper.current.scrollHeight
    scrollBack(false)
  }
  useEffect(()=>{if(!away)bottom()},[lines,draft,size,away])
  useEffect(()=>{try{localStorage.setItem('preferences',JSON.stringify(prefs))}catch{/* Session only */}},[prefs])
  useEffect(()=>{
    if(!busy)return
    let lock:WakeLockSentinel|undefined,closed=false
    async function acquire(){
      if(wake&&document.visibilityState==='visible'){
        try{lock=await navigator.wakeLock.request('screen');if(closed)void lock.release()}catch{/* Optional */}
      }
    }
    const leave=()=>stop.current()
    void acquire()
    document.addEventListener('visibilitychange',acquire)
    window.addEventListener('pagehide',leave)
    return ()=>{closed=true;void lock?.release();document.removeEventListener('visibilitychange',acquire);window.removeEventListener('pagehide',leave)}
  },[busy,wake])
  function toggle(){
    if(busy){
      state('Finalizando')
      stop.current()
      return
    }
    if(unavailable||(dg&&!key.trim()))return settings()
    warn('')
    if(!window.isSecureContext)return warn('Abre CaptionThem mediante HTTPS para usar el micrófono.')
    const id=++session.current
    setVoiceFailed(false)
    setActualNoise(undefined)
    state('Conectando')
    const events={
      noise(value:boolean|undefined){if(id===session.current)setActualNoise(value)},
      reconnecting(){if(id===session.current)state('Reconectando')},
      ready(){if(id===session.current)state('Escuchando')},
      update(items:Line[],final:boolean){
        if(id!==session.current)return
        if(final)write(old=>old.concat(items.filter(i=>i.text)))
        preview(final?[]:items)
      },
      end(message=''){
        if(id!==session.current)return
        session.current++
        state('');preview([]);warn(message)
      }
    }
    try{
      const close=dg?deepgram(lang,key.trim(),group,events,noise):browser(lang,events,noise,
        prefs.webVoices&&trackInput?()=>{if(id===session.current)setVoiceFailed(true)}:undefined)
      stop.current=()=>{
        close()
        window.setTimeout(()=>events.end(),2500)
      }
    }catch{events.end('No se pudo iniciar. Revisa el permiso del micrófono.')}
  }
  async function vault(){
    try{
      if(saved)setKey(await unlock(password))
      else{await save(key.trim(),password);remember(true)}
      pass('');notify(saved?'Clave desbloqueada.':'Clave cifrada en este dispositivo.')
    }catch{notify('No se pudo acceder a la clave. Revisa la contraseña y el almacenamiento.')}
  }
  return <div className={'app '+(live?'live ':'')+(rotation.flipped?'flipped':'')}>
    <header><span className="brand"><AudioLines size={30} strokeWidth={2.6}/>CaptionThem</span>
      <div className="tools">
        <button aria-label="Limpiar texto" title="Limpiar texto" disabled={busy||!transcript} onClick={clearTranscript}><Eraser/></button>
        <button aria-label="Girar pantalla 180 grados" title="Girar 180° y usar modo manual" aria-pressed={rotation.flipped}
          onClick={()=>{set({...prefs,automatic:false});rotation.manual()}}><RotateCw/></button>
        <button aria-label="Configuración" onClick={settings}><Settings2/></button>
      </div>
    </header>
    <main ref={paper} onScroll={e=>{
      const p=e.currentTarget
      scrollBack(p.scrollHeight-p.clientHeight-p.scrollTop>60)
    }}>
      {!content.length?<section className="empty">
        <Wave/>
        <h1>{status?status+'…':unavailable?'Configura Deepgram':'Listo para escuchar'}</h1>
        <p>{unavailable?'Este navegador no admite Web Speech.':busy?'Los subtítulos aparecerán aquí.':'Toca el micrófono para empezar.'}</p>
      </section>:<article style={{fontSize:size,color:yellow?'#ffe56b':'white'}} aria-live="polite">
        {content.map((l,i)=><div key={i} style={l.estimated&&l.speaker!=null?{color:colors[l.speaker]}:undefined} className={i>=lines.length?'draft':''}>
          {l.speaker!=null&&l.speaker!==content[i-1]?.speaker&&<strong style={{color:colors[l.speaker%colors.length]}}>{label(l.speaker)}</strong>}
          {l.text}</div>)}
      </article>}
    </main>
    <footer>
      {busy&&voiceFailed&&<small>El análisis de voz no está disponible. Se transcribe sin colores.</small>}
      {away&&<button className="latest" onClick={bottom}><ArrowDown/>Volver al final</button>}
      {error&&<p role="alert">{error}
        {error.startsWith('Web Speech')&&<button onClick={async e=>{
          const button=e.currentTarget
          try{await navigator.clipboard.writeText(location.href);button.textContent='Enlace copiado'}
          catch{window.prompt('Copia este enlace en Chrome',location.href)}
        }}>Copiar enlace</button>}
      </p>}
      <div className="controls">
        <button aria-label="Reducir texto" disabled={size<=18} onClick={()=>set({...prefs,size:size-4})}>A−</button>
        <button className="mic" aria-label={busy?'Detener':unavailable?'Configurar motor':'Iniciar'} disabled={status==='Finalizando'} onClick={toggle}>{busy?<Square fill="currentColor"/>:<Mic size={34}/>}</button>
        <button aria-label="Ampliar texto" disabled={size>=62} onClick={()=>set({...prefs,size:size+4})}>A+</button>
      </div>
      <button className="provider" onClick={settings}><i/>{busy?status+' · ':''}{dg?'Deepgram':'Web Speech API'} · {lang==='es-CL'?(dg?'Español LATAM':'Español (Chile)'):lang==='es'?'Español':'Inglés'}<ChevronDown size={15}/></button>
      <small className="version">v{version}</small>
    </footer>
    <dialog ref={dialog} aria-label="Configuración" onClose={()=>pass('')}>
      <header><h2>Configuración</h2><button aria-label="Cerrar" onClick={()=>dialog.current?.close()}><X/></button></header>
      <fieldset disabled={busy}>
        {busy&&<p>Detén la escucha para cambiar el motor o el idioma.</p>}
        <label>Motor de voz<select value={dg?'dg':'web'} onChange={e=>{set({...prefs,dg:e.target.value==='dg'});warn('');notify('')}}>
          <option value="web">Web Speech API · Gratis</option><option value="dg">Deepgram · Nova-3</option></select></label>
        {!dg?<>
          <p>El navegador puede enviar audio a su servicio de reconocimiento. No se necesita clave.</p>
          <label>Distinguir hablantes (experimental)<input type="checkbox" disabled={!trackInput} checked={trackInput&&prefs.webVoices} onChange={e=>set({...prefs,webVoices:e.target.checked})}/></label>
          <p>{trackInput?'Estima colores por voz durante cada escucha. Puede confundir voces similares o dejar frases sin color. El análisis es local y no guarda audio.':'Para probar los colores por voz, usa Chrome 135 o posterior en un computador.'}</p>
        </>:<>
          <p>El audio va directamente a Deepgram y consume saldo de tu cuenta. Usa una clave de permisos limitados. <a href="https://console.deepgram.com/" target="_blank" rel="noreferrer">Obtener clave</a></p>
          <label>API Key de Deepgram<input type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)} placeholder="Solo en memoria por defecto"/></label>
          {(!saved||!key)&&<><label>{saved?'Contraseña para desbloquear':'Contraseña para guardar la clave (opcional)'}<input type="password" autoComplete="new-password" value={password} onChange={e=>pass(e.target.value)}/></label>
          <button disabled={!password||(!saved&&!key.trim())} onClick={vault}>{saved?'Desbloquear':'Guardar cifrada'}</button></>}
          {(saved||key)&&<button onClick={()=>{localStorage.removeItem('vault');remember(false);setKey('');pass('');notify('Clave eliminada.')}}>Eliminar clave</button>}
          <label>Distinguir hablantes (coste extra)<input type="checkbox" checked={group} onChange={()=>set({...prefs,group:!group})}/></label>
        </>}
        {canSetNoise(dg)?<>
          <label>Supresión de ruido<select value={noise} onChange={e=>set({...prefs,noise:e.target.value as Noise})}>
            <option value="off">Desactivada</option>
            <option value="on">Activada</option>
            <option value="auto">Automática</option>
          </select></label>
          <p>{busy ? (actualNoise===undefined?'El navegador no informa el estado del filtro.':
            'Filtro del micrófono: '+(actualNoise?'activado':'desactivado')) :
            'Prueba sin filtro para voces lejanas. Si hay mucho ruido de fondo, compara con el filtro activado.'}</p>
        </>:<p>El navegador controla la supresión de ruido con este motor.</p>}
        <label>Idioma<select value={lang} onChange={e=>set({...prefs,lang:e.target.value})}>
          <option value="es-CL">{dg?'Español latinoamericano':'Español (Chile)'}</option><option value="es">Español</option><option value="en-US">Inglés</option></select></label>
      </fieldset>
      <label>Giro automático<input type="checkbox" checked={prefs.automatic} onChange={async e=>{
        const automatic=e.target.checked
        if(!automatic||await rotation.enable())set(old=>({...old,automatic}))
      }}/></label>
      <p>Inclina el teléfono con el micrófono hacia la otra persona. El botón de giro invierte la pantalla 180° y vuelve al modo manual.</p>
      {rotation.issue&&<p role="alert">{rotation.issue} {prefs.automatic&&<button onClick={rotation.enable}>Activar sensor</button>}</p>}
      <label>Tamaño del texto · {size} px<input type="range" min="18" max="62" step="4" value={size} onChange={e=>set({...prefs,size:+e.target.value})}/></label>
      <label>Texto amarillo<input type="checkbox" checked={yellow} onChange={()=>set({...prefs,yellow:!yellow})}/></label>
      <label>Mantener pantalla activa<input type="checkbox" checked={wake} onChange={()=>set({...prefs,wake:!wake})}/></label>
      {transcript&&<div className="actions">
        <button onClick={async()=>{try{await navigator.clipboard.writeText(transcript);notify('Texto copiado.')}catch{notify('No se pudo copiar. Prueba descargar el TXT.')}}}><Copy/>Copiar</button>
        <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([transcript],{type:'text/plain'}));a.download='CaptionThem.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}><Download/>TXT</button>
        <button disabled={busy} onClick={clearTranscript}><Trash2/>Borrar</button>
      </div>}
      <section className="support">
        <h3>Apoya el proyecto</h3>
        <p>Si CaptionThem te resulta útil, puedes apoyar su desarrollo con un aporte voluntario.</p>
        <a href="https://paypal.me/ramonmillanh" target="_blank" rel="noopener noreferrer">
          <Heart size={18} aria-hidden="true"/> Apoyar por PayPal
        </a>
      </section>
      <p role="status">{notice}</p>
      <button className="done" onClick={()=>dialog.current?.close()}>Listo</button>
    </dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
