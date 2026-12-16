export type Line = {text:string; speaker?:number}
type Events = {
  reconnecting:()=>void
  ready:()=>void
  update:(lines:Line[],final:boolean)=>void
  end:(error?:string)=>void
}
export const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
export function browser(lang:string, events:Events){
  const recognition = new Recognition()
  recognition.lang=lang
  recognition.continuous=true
  recognition.interimResults=true
  let stopped=false, timer=0, silent=0
  let receivedSpeech=false, retry=false
  recognition.onstart=events.ready
  recognition.onresult=({results,resultIndex})=>{
    silent=0
    receivedSpeech=true
    const pending=[]
    for(let i=resultIndex;i<results.length;i++){
      const line={text:results[i][0].transcript.trim()}
      if(results[i].isFinal) events.update([line],true)
      else pending.push(line)
    }
    events.update(pending,false)
  }
  recognition.onerror=({error})=>{
    if(stopped || error==='no-speech')return
    if(error==='network' && receivedSpeech && navigator.onLine){
      receivedSpeech=false
      retry=true
      events.reconnecting()
      return
    }
    stopped=true
    events.end(error==='not-allowed'?'Permite el acceso al micrófono y al reconocimiento de voz.':
      error==='network'?(navigator.onLine
        ?'Web Speech no pudo conectar con el servicio de voz. Si usas el navegador integrado de Codex, abre esta página en Google Chrome.'
        :'Sin conexión a Internet. Reconecta el dispositivo y toca el micrófono.'):'El navegador interrumpió el reconocimiento. Revisa el micrófono y el idioma.')
  }
  recognition.onend=()=>{
    if(stopped)return events.end()
    if(++silent>4)return events.end('El navegador dejó de escuchar. Toca el micrófono para reiniciar.')
    const delay=retry?1000:300
    retry=false
    timer=window.setTimeout(()=>{
      timer=0
      if(stopped)return
      try{recognition.start()}catch{events.end('No se pudo reanudar el reconocimiento.')}
    },delay)
  }
  recognition.start()
  return ()=>{
    stopped=true
    if(timer){clearTimeout(timer);events.end();return}
    recognition.stop()
  }
}
type Word={word:string;punctuated_word?:string;speaker?:number}
export function deepgram(lang:string,key:string,group:boolean,events:Events){
  const ctx=new AudioContext()
  let stream:MediaStream|undefined, socket:WebSocket|undefined, node:AudioWorkletNode|undefined
  let stopped=false, done=false
  function release(){
    stream?.getTracks().forEach(t=>t.stop())
    node?.disconnect()
    if(ctx.state!=='closed')void ctx.close()
  }
  function finish(message?:string){
    if(done)return
    done=true
    release()
    socket?.close()
    events.end(message)
  }
  async function start(){
    try{
      const resumed=ctx.resume()
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}})
      if(stopped)return release()
      stream.getAudioTracks()[0].onended=()=>finish('Se desconectó el micrófono.')
      await resumed
      await ctx.audioWorklet.addModule('./pcm.js')
      if(stopped||done)return
      const params=new URLSearchParams({model:'nova-3',language:lang==='es-CL'?'es-419':lang,
        encoding:'linear16',sample_rate:String(ctx.sampleRate),channels:'1',interim_results:'true',smart_format:'true'})
      if(group)params.set('diarize_model','latest')
      const ws=socket=new WebSocket('wss://api.deepgram.com/v1/listen?'+params,['token',key])
      ws.onopen=()=>{
        if(stopped||done)return finish()
        node=new AudioWorkletNode(ctx,'pcm')
        node.port.onmessage=({data})=>{
          if(ws.readyState!==WebSocket.OPEN||stopped)return
          if(ws.bufferedAmount>ctx.sampleRate*6)return finish('Conexión demasiado lenta. Vuelve a iniciar.')
          ws.send(data)
        }
        ctx.createMediaStreamSource(stream!).connect(node)
        node.connect(ctx.destination)
        events.ready()
      }
      ws.onmessage=({data})=>{
        const msg=JSON.parse(data)
        if(msg.type==='Error')return finish('Deepgram no pudo procesar el audio.')
        if(msg.type!=='Results')return
        const alt=msg.channel.alternatives[0]
        const lines:Line[]=[]
        if(group&&alt.words?.length){
          for(const w of alt.words as Word[]){
            const text=w.punctuated_word||w.word
            const last=lines.at(-1)
            if(last&&last.speaker===w.speaker)last.text+=' '+text
            else lines.push({text,speaker:w.speaker})
          }
        }else if(alt.transcript)lines.push({text:alt.transcript})
        if(lines.length)events.update(lines,msg.is_final)
      }
      ws.onclose=()=>finish(stopped?undefined:'Deepgram se desconectó. Revisa tu conexión, clave y saldo.')
    }catch(e){
      finish(stopped?undefined:e instanceof DOMException&&e.name==='NotAllowedError'?'Permite el acceso al micrófono.':'No se pudo iniciar Deepgram. Revisa el micrófono, HTTPS y tu clave.')
    }
  }
  void start()
  return ()=>{
    stopped=true
    release()
    if(socket?.readyState===WebSocket.OPEN){
      socket.send(JSON.stringify({type:'CloseStream'}))
      window.setTimeout(()=>finish(),2200)
    }else finish()
  }
}
