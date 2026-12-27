// SKTC PLUS: बिना इंटरनेट app खोलने के लिए
const CACHE='sktc-app-v2';
const CORE=['./','index.html'];
const EXTRA=['manifest.json','icon-192.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    await c.addAll(CORE);
    await Promise.all(EXTRA.map(f=>c.add(f).catch(()=>{})));
    await self.skipWaiting();
  }));
});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  const same=url.origin===location.origin;
  const lib=['cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname);
  // बाकी सब (GitHub की JSON, news) सीधे इंटरनेट से
  if(!same&&!lib)return;
  // courses, banners, notice हमेशा ताज़ा लाओ
  if(url.searchParams.has('t'))return;
  // बड़ी पेज-फ़ाइलें app खुद save करता है
  if(/(pyq-pages|shift-papers|grad-syllabus)\.json$/.test(url.pathname))return;

  const work=(async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(req,{ignoreSearch:req.mode==='navigate'});
    const net=fetch(req).then(async r=>{
      if(r.ok||r.type==='opaque')await c.put(req,r.clone()).catch(()=>{});
      return r;
    });
    // save copy तुरंत दिखाओ, नई copy पीछे से लाओ
    if(hit){net.catch(()=>{});return {res:hit,net};}
    try{return {res:await net,net};}
    catch(err){
      if(req.mode==='navigate'){
        const home=await c.match('index.html');
        if(home)return {res:home,net};
      }
      throw err;
    }
  })();
  e.respondWith(work.then(x=>x.res));
  e.waitUntil(work.then(x=>x.net).catch(()=>{}));
});
