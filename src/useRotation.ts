import {useEffect,useState} from 'react'

type OrientationAPI = typeof DeviceOrientationEvent & {
  requestPermission?:()=>Promise<PermissionState>
}

export function useRotation(automatic:boolean){
  const [flipped,flip]=useState(false)
  const [issue,report]=useState('')
  const [attempt,retry]=useState(0)

  // iOS requires the permission request to originate in a user gesture.
  async function enable(){
    const api=window.DeviceOrientationEvent as OrientationAPI|undefined
    try{
      if(!api || (api.requestPermission && await api.requestPermission()!=='granted')){
        report('Sin acceso al sensor. Usa el botón de giro manual.')
        return false
      }
      report('')
      retry(n=>n+1)
      return true
    }catch{
      report('No se pudo activar el sensor. Usa el botón de giro manual.')
      return false
    }
  }

  useEffect(()=>{
    if(!automatic)return
    let inverted:boolean|undefined
    const timeout=window.setTimeout(()=>report('Sin datos del sensor. Activa el sensor o usa el giro manual.'),3500)
    function adjust(){
      const angle=screen.orientation?.angle ?? window.orientation ?? 0
      // The OS may already have rotated the viewport, including in landscape.
      if(Math.abs(angle)===90||angle===270)flip(false)
      else if(inverted!==undefined)flip(inverted !== (Math.abs(angle)===180))
    }
    function read({beta,gamma}:DeviceOrientationEvent){
      if(beta===null||!Number.isFinite(beta))return
      clearTimeout(timeout)
      report('')
      const radians=Math.PI/180
      const vertical=Math.sin(beta*radians)
      const lateral=Math.cos(beta*radians)*Math.sin((gamma??0)*radians)
      // Keep the previous position when flat or midway through a turn.
      if(Math.abs(vertical)<0.32||Math.abs(vertical)<Math.abs(lateral)*1.2)return
      const next=vertical<0
      if(next===inverted)return
      inverted=next
      adjust()
    }
    window.addEventListener('deviceorientation',read)
    window.addEventListener('orientationchange',adjust)
    screen.orientation?.addEventListener('change',adjust)
    return ()=>{
      clearTimeout(timeout)
      window.removeEventListener('deviceorientation',read)
      window.removeEventListener('orientationchange',adjust)
      screen.orientation?.removeEventListener('change',adjust)
    }
  },[automatic,attempt])

  return {flipped,enable,issue,manual(){
    report('')
    flip(value=>!value)
  }}
}
