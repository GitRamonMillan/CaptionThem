// One short voiced frame. Pitch in semitones and a brightness estimate
// from the ratio of first-difference energy to signal energy.
type Voice={pitch:number,brightness:number}
function measure(samples:Float32Array):Voice|undefined{
  let energy=0,high=0
  for(let i=1;i<samples.length;i++){
    energy+=samples[i]**2
    high+=(samples[i]-samples[i-1])**2
  }
  if(energy/samples.length<0.000025)return
  // Normalized autocorrelation at 16 kHz, roughly 70–400 Hz.
  let best=0,period=0
  for(let lag=40;lag<=228;lag++){
    let dot=0,power=0
    for(let i=0;i<768;i++){
      const a=samples[i],b=samples[i+lag]
      dot+=a*b
      power+=a*a+b*b
    }
    const score=2*dot/power
    if(score>best){best=score;period=lag}
    if(best>.72&&score<best-.08)break
  }
  if(best>.72)return {pitch:12*Math.log2(16000/period),brightness:Math.log2(high/energy)}
}

function median(values:number[]){
  return values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
}

export function analyzeVoices(stream:MediaStream,onFailure:()=>void){
  const context=new AudioContext({sampleRate:16000})
  const frames:Voice[]=[],profiles:Voice[]=[]
  let timer=0,closed=false,lastVoice=0
  function close(){
    if(closed)return
    closed=true
    clearInterval(timer)
    void context.close()
  }
  function fail(){
    if(!closed){close();onFailure()}
  }
  try{
    const analyzer=context.createAnalyser()
    analyzer.fftSize=1024
    context.createMediaStreamSource(stream).connect(analyzer)
    const samples=new Float32Array(analyzer.fftSize)
    void context.resume().catch(fail)
    timer=window.setInterval(()=>{
      analyzer.getFloatTimeDomainData(samples)
      const voice=measure(samples)
      if(!voice)return
      const now=performance.now()
      if(now-lastVoice>650)frames.length=0
      lastVoice=now
      frames.push(voice)
      if(frames.length>40)frames.shift()
    },50)
  }catch{fail()}

  function speaker(final:boolean){
    const batch=final?frames.splice(0):frames
    if(closed||batch.length<6||performance.now()-lastVoice>2500)return
    const pitch=median(batch.map(v=>v.pitch))
    const brightness=median(batch.map(v=>v.brightness))
    if(batch.filter(v=>Math.abs(v.pitch-pitch)<=3).length<batch.length*.7)return
    // Conservative experimental thresholds. Leave borderline matches unlabeled.
    const matches=profiles.map((v,id)=>({id,d:Math.hypot((v.pitch-pitch)/3,(v.brightness-brightness)/2)}))
      .sort((a,b)=>a.d-b.d)
    const nearest=matches[0]
    if(!nearest||nearest.d>1.8){
      if(final&&profiles.length<6)return profiles.push({pitch,brightness})-1
      return
    }
    if(nearest.d>1||matches[1]?.d-nearest.d<.4)return
    const profile=profiles[nearest.id]
    if(final){
      profile.pitch+=.15*(pitch-profile.pitch)
      profile.brightness+=.15*(brightness-profile.brightness)
    }
    return nearest.id
  }
  return {speaker,close,reset(){frames.length=0}}
}
