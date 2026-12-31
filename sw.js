const version='archivum-shell-v2';
const root=new URL('./',self.location.href);
const files=['index.html','app.webmanifest','icon-192.png','icon-512.png','icon-180.png','maskable-512.png'];
const shell=files.map(name=>new URL(name,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith('archivum-shell-')&&name!==version)await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=='GET'||u.origin!==root.origin)return;
  const path=u.origin+u.pathname;
  const page=request.mode==='navigate'&&(path===root.href||path===shell[0]);
  if(!page&&!shell.includes(path))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const key=page?shell[0]:path;
    try{
      const response=await fetch(request,page?{cache:'no-cache'}:{});
      if(response.ok&&!response.redirected&&(!page||response.headers.get('content-type')?.includes('text/html'))){
        await cache.put(key,response.clone()).catch(()=>{});
        return response;
      }
      return (await cache.match(key))||response;
    }catch{
      return (await cache.match(key))||Response.error();
    }
  })());
});
