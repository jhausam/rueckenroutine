// Zuerst Netz (damit Änderungen ankommen), nach 3 s oder ohne Netz aus dem Speicher. Radio läuft daran vorbei.
const C='rueckenroutine-v3';
const FILES=['./','studio.html','manifest.webmanifest','icon-192.png','icon-512.png','wake.mp4'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('rueckenroutine-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
async function part(r){ // Teilabruf (Video) aus dem Speicher bedienen
  const m=await caches.match(r.url);if(!m)return fetch(r);
  const b=await m.arrayBuffer(),g=/bytes=(\d+)-(\d*)/.exec(r.headers.get('range'));
  if(!g)return fetch(r);
  const a=+g[1],z=g[2]?Math.min(+g[2],b.byteLength-1):b.byteLength-1;
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':`bytes ${a}-${z}/${b.byteLength}`,'Content-Length':String(z-a+1)}});
}
async function load(e){
  const r=e.request,nav=r.mode==='navigate',key=/studio\.html$/.test(new URL(r.url).pathname)?'studio.html':'./';
  const net=fetch(nav?new Request(r.url,{cache:'no-cache'}):r).then(async x=>{if(x.ok)await (await caches.open(C)).put(nav?key:r,x.clone());return x;});
  e.waitUntil(net.catch(()=>{}));
  const mem=()=>caches.match(nav?key:r);
  const slow=new Promise(f=>setTimeout(f,3000)).then(mem).then(m=>m||net);
  try{return await Promise.race([net,slow]);}catch(_){return (await mem())||Response.error();}
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(r.headers.has('range')?part(r):load(e));
});
