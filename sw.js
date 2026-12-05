// The Matcha Pomodoro app moved to /pomodoro/. This worker replaces the old one
// at the site root: it clears the old app cache, removes itself and reloads open
// pages, so the portfolio shows up instead of the cached app.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  await caches.delete("matcha-v1");
  await self.registration.unregister();
  const cs=await self.clients.matchAll({type:"window"});
  cs.forEach(c=>c.navigate(c.url));
})())});
