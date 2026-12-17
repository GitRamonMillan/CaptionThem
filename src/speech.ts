import {analyzeVoices} from './voices'
export type Line = {text:string; speaker?:number; estimated?:boolean}
type Events = {
  noise:(enabled:boolean|undefined)=>void
  reconnecting:()=>void
  ready:()=>void
  update:(lines:Line[],final:boolean)=>void
  end:(error?:string)=>void
}
export const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
// Older engines silently ignore start(track). Avoid opening a second microphone there.
const chromeVersion=Number(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1])
export const trackInput=chromeVersion>=135 && !/Android|Mobile/.test(navigator.userAgent)
export function canSetNoise(dg:boolean){
  return !!navigator.mediaDevices?.getSupportedConstraints().noiseSuppression && (dg||trackInput)
}
export type Noise='off'|'on'|'auto'
function microphone(noise:Noise){
  const audio:MediaTrackConstraints={channelCount:1}
  if(noise!=='auto')audio.noiseSuppression={ideal:noise==='on'}
  return navigator.mediaDevices.getUserMedia({audio})
}
export function browser(lang:string, events:Events,noise:Noise,onVoiceFailure?:()=>void){
  const analyze=trackInput&&onVoiceFailure
  const filtered=noise!=='auto'&&canSetNoise(false)
  let voices:ReturnType<typeof analyzeVoices>|undefined
  let track:MediaStreamTrack|undefined
  function end(message?:string){
    stopped=true
    voices?.close()
    track?.stop()
    events.end(message)
  }
  function start(){
    started=true
    voices?.reset()
    if(track)recognition.start(track)
    else recognition.start()
  }
  const recognition = new Recognition()
  recognition.lang=lang
  recognition.continuous=true
  recognition.interimResults=true
  let started=false
  let stopped=false, timer=0, silent=0
  let receivedSpeech=false, retry=false
  recognition.onstart=events.ready
  recognition.onresult=({results,resultIndex})=>{
    silent=0
    receivedSpeech=true
    const pending=[]
    for(let i=resultIndex;i<results.length;i++){
      const line:Line={text:results[i][0].transcript.trim()}
      // Web Speech supplies no word timing. Only attribute a single result.
      if(voices&&line.text){
        if(results.length-resultIndex===1){
          line.speaker=voices.speaker(results[i].isFinal)
          line.estimated=line.speaker!=null
        }else voices.reset()
      }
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
    end(error==='not-allowed'?'Permite el acceso al micrófono y al reconocimiento de voz.':
      error==='network'?(navigator.onLine
        ?'Web Speech no pudo conectar con el servicio de voz. Si usas el navegador integrado de Codex, abre esta página en Google Chrome.'
        :'Sin conexión a Internet. Reconecta el dispositivo y toca el micrófono.'):'El navegador interrumpió el reconocimiento. Revisa el micrófono y el idioma.')
  }
  recognition.onend=()=>{
    if(stopped)return end()
    if(++silent>4)return end('El navegador dejó de escuchar. Toca el micrófono para reiniciar.')
    const delay=retry?1000:300
    retry=false
    timer=window.setTimeout(()=>{
      timer=0
      if(stopped)return
      try{start()}catch{end('No se pudo reanudar el reconocimiento.')}
    },delay)
  }
  if(filtered||analyze){
    void microphone(noise).then(stream=>{
      track=stream.getAudioTracks()[0]
      if(stopped)return track.stop()
      if(analyze){
        try{voices=analyzeVoices(stream,analyze)}catch{analyze()}
      }
      events.noise(track.getSettings().noiseSuppression)
      track.onended=()=>{recognition.abort();end('Se desconectó el micrófono.')}
      start()
    }).catch(()=>{
      if(stopped)return
      if(analyze){
        voices?.close()
        voices=undefined
        track?.stop()
        track=undefined
        analyze()
        try{start();return}catch{/* Report microphone error below. */}
      }
      end('No se pudo usar el micrófono. Revisa los permisos o selecciona Automática en Supresión de ruido.')
    })
  }else start()
  return ()=>{
    stopped=true
    if(timer||!started){clearTimeout(timer);end();return}
    recognition.stop()
    voices?.close()
    track?.stop()
  }
}
type Word={word:string;punctuated_word?:string;speaker?:number}
export function deepgram(lang:string,key:string,group:boolean,events:Events,noise:Noise){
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
      stream=await microphone(noise)
      if(stopped)return release()
      events.noise(stream.getAudioTracks()[0].getSettings().noiseSuppression)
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
