/* Enregistre le cache durable (sw.js). Fonctionne en https ou sur localhost ; sinon le jeu marche normalement, sans cache. */
(function(){
if(!('serviceWorker' in navigator))return;
if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')return;
var force=/[?&]maj(=|&|$)/.test(location.search);
navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(function(){});
navigator.serviceWorker.ready.then(function(reg){
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
function go(){var w=navigator.serviceWorker.controller||reg.active;if(!w)return;
var urls=[];try{performance.getEntriesByType('resource').forEach(function(x){urls.push(x.name);});}catch(e){}
w.postMessage({type:'adopt',urls:urls});w.postMessage({type:'sweep',force:force});w.postMessage({type:'precache'});}
if(document.readyState==='complete')setTimeout(go,9000);else addEventListener('load',function(){setTimeout(go,9000);});
}).catch(function(){});
})();
