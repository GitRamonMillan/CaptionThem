// Only the encrypted envelope is persisted. Neither passphrase nor key is logged.
const encoder=new TextEncoder()
async function derive(password:string,salt:Uint8Array<ArrayBuffer>){
  const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function save(key:string,password:string){
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),encoder.encode(key))
  localStorage.setItem('vault',JSON.stringify({salt:[...salt],iv:[...iv],data:[...new Uint8Array(bytes)]}))
}
export async function unlock(password:string){
  const {salt,iv,data}=JSON.parse(localStorage.getItem('vault')!)
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},
    await derive(password,new Uint8Array(salt)),new Uint8Array(data))
  return new TextDecoder().decode(bytes)
}
