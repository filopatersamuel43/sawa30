// Sawa 30 · relative paths support nested GitHub Pages sites.
const RELEASE = 'sawa30-v5-e948079bec';
const HOME = new URL('./',self.registration.scope).href;
const ASSETS = ['./index.html','./manifest.webmanifest','./favicon.png','./apple-touch-icon.png','./icon-192.png','./icon-512.png'].map(p=>new URL(p,HOME).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(RELEASE);
 await c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
 const html=await c.match(ASSETS[0]);
 if(!html || !(await html.text()).includes('data-release="e948079bec"')){
   await caches.delete(RELEASE);
   throw new Error('Release still deploying');
 }
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k!==RELEASE && /^sawa30-v[0-9]+(-[a-z0-9]+)?$/.test(k));
 await self.clients.claim();
 await Promise.all(old.map(k=>caches.delete(k)));
})()));
self.addEventListener('message',e=>{
 if(e.data==='APPLY_UPDATE')e.waitUntil(self.skipWaiting());
 if(e.data==='READY'&&e.ports[0])e.waitUntil((async()=>{
  const c=await caches.open(RELEASE);
  e.ports[0].postMessage((await Promise.all(ASSETS.map(a=>c.match(a)))).every(Boolean)?RELEASE:'');
 })());
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 u.search='';u.hash='';
 if(!ASSETS.includes(u.href)&&u.href!==HOME)return;
 const resource=u.href===HOME?ASSETS[0]:u.href;
 e.respondWith((async()=>{
   const c=await caches.open(RELEASE), local=await c.match(resource);
   if(local)return local;
   const res=await fetch(e.request);
   if(res.ok&&res.type==='basic')try{await c.put(resource,res.clone())}catch{}
   return res;
 })());
});
