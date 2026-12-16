import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AudioLines,Settings2,Mic,Square,X,Copy,Download,Trash2,ChevronDown,ArrowDown,Heart} from 'lucide-react'
import {browser,deepgram,Recognition,type Line} from './speech'
import {save,unlock} from './vault'
import './style.css'

const defaults={dg:false,lang:'es-CL',group:false,size:34,yellow:false,wake:true}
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
  const {dg,lang,group,size,yellow,wake}=prefs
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
    state('Conectando')
    const events={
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
      const close=dg?deepgram(lang,key.trim(),group,events):browser(lang,events)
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
  return <div className={'app '+(live?'live':'')}>
    <header><span className="brand"><AudioLines size={30} strokeWidth={2.6}/>CaptionThem</span>
      <button aria-label="Configuración" onClick={settings}><Settings2/></button></header>
    <main ref={paper} onScroll={e=>{
      const p=e.currentTarget
      scrollBack(p.scrollHeight-p.clientHeight-p.scrollTop>60)
    }}>
      {!content.length?<section className="empty">
        <Wave/>
        <h1>{status?status+'…':unavailable?'Configura Deepgram':'Listo para escuchar'}</h1>
        <p>{unavailable?'Este navegador no admite Web Speech.':busy?'Los subtítulos aparecerán aquí.':'Toca el micrófono para empezar.'}</p>
      </section>:<article style={{fontSize:size,color:yellow?'#ffe56b':'white'}} aria-live="polite">
        {content.map((l,i)=><div key={i} className={i>=lines.length?'draft':''}>
          {l.speaker!=null&&l.speaker!==content[i-1]?.speaker&&<strong style={{color:['#bfa5ff','#66e0cd','#ffb995'][l.speaker%3]}}>{label(l.speaker)}</strong>}
          {l.text}</div>)}
      </article>}
    </main>
    <footer>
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
    </footer>
    <dialog ref={dialog} aria-label="Configuración" onClose={()=>pass('')}>
      <header><h2>Configuración</h2><button aria-label="Cerrar" onClick={()=>dialog.current?.close()}><X/></button></header>
      <fieldset disabled={busy}>
        {busy&&<p>Detén la escucha para cambiar el motor o el idioma.</p>}
        <label>Motor de voz<select value={dg?'dg':'web'} onChange={e=>{set({...prefs,dg:e.target.value==='dg'});warn('');notify('')}}>
          <option value="web">Web Speech API · Gratis</option><option value="dg">Deepgram · Nova-3</option></select></label>
        {!dg?<p>El navegador puede enviar audio a su servicio de reconocimiento. No se necesita clave.</p>:<>
          <p>El audio va directamente a Deepgram y consume saldo de tu cuenta. Usa una clave de permisos limitados. <a href="https://console.deepgram.com/" target="_blank" rel="noreferrer">Obtener clave</a></p>
          <label>API Key de Deepgram<input type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)} placeholder="Solo en memoria por defecto"/></label>
          {(!saved||!key)&&<><label>{saved?'Contraseña para desbloquear':'Contraseña para guardar la clave (opcional)'}<input type="password" autoComplete="new-password" value={password} onChange={e=>pass(e.target.value)}/></label>
          <button disabled={!password||(!saved&&!key.trim())} onClick={vault}>{saved?'Desbloquear':'Guardar cifrada'}</button></>}
          {(saved||key)&&<button onClick={()=>{localStorage.removeItem('vault');remember(false);setKey('');pass('');notify('Clave eliminada.')}}>Eliminar clave</button>}
          <label>Distinguir hablantes (coste extra)<input type="checkbox" checked={group} onChange={()=>set({...prefs,group:!group})}/></label>
        </>}
        <label>Idioma<select value={lang} onChange={e=>set({...prefs,lang:e.target.value})}>
          <option value="es-CL">{dg?'Español latinoamericano':'Español (Chile)'}</option><option value="es">Español</option><option value="en-US">Inglés</option></select></label>
      </fieldset>
      <label>Tamaño del texto · {size} px<input type="range" min="18" max="62" step="4" value={size} onChange={e=>set({...prefs,size:+e.target.value})}/></label>
      <label>Texto amarillo<input type="checkbox" checked={yellow} onChange={()=>set({...prefs,yellow:!yellow})}/></label>
      <label>Mantener pantalla activa<input type="checkbox" checked={wake} onChange={()=>set({...prefs,wake:!wake})}/></label>
      {transcript&&<div className="actions">
        <button onClick={async()=>{try{await navigator.clipboard.writeText(transcript);notify('Texto copiado.')}catch{notify('No se pudo copiar. Prueba descargar el TXT.')}}}><Copy/>Copiar</button>
        <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([transcript],{type:'text/plain'}));a.download='CaptionThem.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}><Download/>TXT</button>
        <button disabled={busy} onClick={()=>{if(confirm('¿Borrar la transcripción?')){write([]);bottom()}}}><Trash2/>Borrar</button>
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
