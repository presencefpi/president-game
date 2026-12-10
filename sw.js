/* Président · service worker : cache durable, mises à jour partielles, hors-ligne.
   - Modèles 3D, textures, images, sons, polices et librairies CDN : mis en cache une seule fois, jamais retéléchargés tant qu'ils ne changent pas.
   - Pages (html/js/json) : vérifiées à chaque ouverture par une requête conditionnelle (réponse 304 = quelques octets), cache en secours hors connexion.
   - Mises à jour : au plus une vérification toutes les 12 h ; seuls les fichiers dont l'ETag / la date a changé sont retéléchargés ; les fichiers supprimés sont retirés du cache.
   - Pour forcer une vérification immédiate : ouvrir le jeu avec  ?maj  à la fin de l'adresse. */
'use strict';
var C_STATIC='president-static-v1',C_PAGES='president-pages-v1',C_META='president-meta-v1';
var CHECK_EVERY=12*3600*1000;
var CDN_OK=['cdnjs.cloudflare.com','cdn.jsdelivr.net'];
var STATIC_RE=/\.(glb|gltf|bin|jpe?g|png|webp|gif|svg|ico|exr|hdr|ktx2|mp3|ogg|wav|m4a|aac|woff2?|ttf|otf)$/i;

self.addEventListener('install',function(){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil((async function(){
var keep=[C_STATIC,C_PAGES,C_META],ks=await caches.keys();
await Promise.all(ks.filter(function(k){return /^president-/.test(k)&&keep.indexOf(k)<0;}).map(function(k){return caches.delete(k);}));
await self.clients.claim();})());});

function sameOrigin(u){return u.origin===self.location.origin;}

self.addEventListener('fetch',function(e){
var r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;
var u=new URL(r.url),same=sameOrigin(u);
if(!same&&CDN_OK.indexOf(u.hostname)<0)return;
if(same&&/\/sw\.js$/.test(u.pathname))return;
if(!same||STATIC_RE.test(u.pathname))e.respondWith(cacheFirst(r,same));
else e.respondWith(pageFirst(r,u));});

// ressources lourdes : cache d'abord, réseau seulement si absent
async function cacheFirst(r,same){
var c=await caches.open(C_STATIC),hit=await c.match(r.url);if(hit)return hit;
try{var res=await fetch(same?r:new Request(r.url,{mode:'cors',credentials:'omit'}));
if(res&&res.status===200&&res.type!=='opaque'){try{await c.put(r.url,res.clone());}catch(_){}}
return res;}catch(err){return new Response('',{status:504,statusText:'Hors connexion'});}}

// pages : réseau avec revalidation (304 = presque rien), cache si hors connexion
async function clean(res){if(!res.redirected)return res;var b=await res.blob();return new Response(b,{status:res.status,statusText:res.statusText,headers:res.headers});}
async function pageFirst(r,u){
var c=await caches.open(C_PAGES),key=u.origin+u.pathname+u.search;
try{var res=await fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'}));
if(res.ok){c.put(key,res.clone()).catch(function(){});return clean(res);}
return res;}
catch(err){
var hit=await c.match(key)||await c.match(u.origin+u.pathname);
if(!hit&&r.mode==='navigate'){var base=self.registration.scope;hit=await c.match(base+'jeu3d.html')||await c.match(base+'index.html')||await c.match(base);}
return hit||new Response('Hors connexion : ouvre le jeu une première fois avec internet.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});}}

// vérification des versions : requêtes conditionnelles, 3 en parallèle, une fois toutes les 12 h au plus
async function sweep(force){
var meta=await caches.open(C_META),last=await meta.match('last-check');
if(!force&&last){var t=parseInt(await last.text(),10);if(t&&Date.now()-t<CHECK_EVERY)return {skipped:true};}
if(self.navigator&&self.navigator.onLine===false)return {offline:true};
await meta.put('last-check',new Response(String(Date.now())));
var c=await caches.open(C_STATIC),keys=(await c.keys()).filter(function(k){return sameOrigin(new URL(k.url));});
var out={checked:0,updated:0,removed:0},i=0;
async function one(k){
var old=await c.match(k);if(!old)return;
var et=old.headers.get('etag'),lm=old.headers.get('last-modified');if(!et&&!lm)return;
var h=new Headers();if(et)h.set('If-None-Match',et);else h.set('If-Modified-Since',lm);
try{var res=await fetch(k.url,{headers:h,cache:'no-store'});out.checked++;
if(res.status===200){await c.put(k.url,res.clone());out.updated++;}
else if(res.status===404){await c.delete(k);out.removed++;}}catch(_){}}
async function worker(){while(i<keys.length){var k=keys[i++];await one(k);}}
await Promise.all([worker(),worker(),worker()]);
return out;}

// ressources déjà chargées par la page avant l'activation du worker : on les range en cache (le cache HTTP du navigateur est réutilisé)
async function adopt(urls){
var c=await caches.open(C_STATIC),todo=[];
urls.slice(0,300).forEach(function(s){try{var u=new URL(s);var ok=sameOrigin(u)?STATIC_RE.test(u.pathname):CDN_OK.indexOf(u.hostname)>=0;if(ok)todo.push(u.href);}catch(_){}});
var i=0;
async function one(href){if(await c.match(href))return;
try{var same=sameOrigin(new URL(href));var res=await fetch(same?href:new Request(href,{mode:'cors',credentials:'omit'}),{cache:'force-cache'});
if(res&&res.status===200&&res.type!=='opaque')await c.put(href,res);}catch(_){}}
async function worker(){while(i<todo.length)await one(todo[i++]);}
await Promise.all([worker(),worker()]);}

self.addEventListener('message',function(e){var d=e.data||{};
if(d.type==='sweep')e.waitUntil(sweep(!!d.force));
else if(d.type==='adopt'&&Array.isArray(d.urls))e.waitUntil(adopt(d.urls));});
// exposé pour les tests
if(typeof module!=='undefined')module.exports={cacheFirst:cacheFirst,pageFirst:pageFirst,sweep:sweep,adopt:adopt};
