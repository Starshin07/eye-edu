// 잠긴 자료를 이 기기 안에서만 풀어 보여 준다. 열쇠가 없으면 첫 화면으로 돌려보낸다.
// 고친 내용(ed.bin, ep/)도 같은 열쇠로 잠가 저장소에 올린다. 올리는 데는 만든 사람의 깃허브 열쇠가 필요하다.
importScripts('lk.js');
const S=new URL(self.registration.scope),R=S.pathname+'home/',C='edu-files',GH='https://api.github.com/repos/'+'Starshin07/eye-edu',BR='main';let M=null,mem=new Map(),memSize=0,ED=null;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const open=()=>new Promise((y,n)=>{const r=indexedDB.open('edu-lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const db=async(m,f)=>{const d=await open();return new Promise((y,n)=>{const t=d.transaction('k',m),q=f(t.objectStore('k'));t.oncomplete=()=>{d.close();y(q.result)};t.onerror=()=>n(t.error)})};
const forget=async()=>{M=null;ED=null;mem.clear();memSize=0;await db('readwrite',o=>o.delete('key'))};
const dec=async(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b,0,12)},k,new Uint8Array(b,12));
const enc=async(k,b)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,b)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o};
const unzip=async b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const manifest=async(k,fresh)=>{if(M&&!fresh)return M;const c=await caches.open(C),u=S.href+'m.bin';let r=null;try{r=await fetch(u,{cache:'no-store'});if(r.ok)await c.put(u,r.clone());else r=null}catch(e){}r=r||await c.match(u);if(!r)throw Error('net');
 let j;try{j=JSON.parse(new TextDecoder().decode(await dec(k,await r.arrayBuffer())))}catch(e){throw Error('key')}M=j;
 const keep=new Set(Object.values(j).map(x=>S.href+'v/'+x.f));for(const q of await c.keys())if(q.url.startsWith(S.href+'v/')&&!keep.has(q.url))c.delete(q);return j};
const body=async(k,m)=>{if(mem.has(m.f))return mem.get(m.f);const c=await caches.open(C),u=S.href+'v/'+m.f;let r=await c.match(u);if(!r){r=await fetch(u);if(!r.ok)throw Error('net');try{await c.put(u,r.clone())}catch(e){}}
 let b=await dec(k,await r.arrayBuffer());if(m.g)b=await unzip(b);if(b.byteLength<9e6){mem.set(m.f,b);memSize+=b.byteLength;while(memSize>3e7){const[f,o]=mem.entries().next().value;mem.delete(f);memSize-=o.byteLength}}return b};
/* 비밀번호가 바뀌었는지: 홈페이지를 열 때마다, 켜 둔 화면에서는 자료를 열 때 5분에 한 번 확인한다. 인터넷이 끊겼으면 그냥 둔다. pid는 내가 방금 바꾼 뒤 반영되기 전 1분 동안 쓰인다 */
let seen=0;const old=async s=>{try{const r=await fetch(S.href+'k.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)return false;const c=await r.json();seen=Date.now();return c.id!==s.id&&c.id!==s.pid}catch(e){return false}};
const lock=(req,p,q='')=>req.mode==='navigate'&&req.destination==='document'?Response.redirect(S.href+q,302):req.mode==='navigate'?new Response('<!DOCTYPE html><meta charset="utf-8"><script>top.location.reload()</script>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}):new Response('잠겨 있습니다. 첫 화면에서 비밀번호를 넣어 주세요.',{status:401,headers:{'Content-Type':'text/plain; charset=utf-8'}});
/* ---- 고친 내용 ---- */
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}}),bad=m=>J({err:m},400),te=new TextEncoder(),b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const token=async k=>{const t=await db('readonly',o=>o.get('gh'));if(!t)return'';try{return new TextDecoder().decode(await dec(k,t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength)))}catch(e){return''}};
const gh=async(t,p,o={})=>{let r;try{r=await fetch(GH+p,{...o,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+t}})}catch(e){throw Error('깃허브에 연결하지 못했습니다. 인터넷을 확인하고 다시 저장해 주세요.')}
 if(r.status===401)throw Error('깃허브 열쇠가 맞지 않거나 기한이 지났습니다. [관리]에서 열쇠를 지우고 새로 넣어 주세요.');if(r.status===403||(r.status===404&&o.method))throw Error('이 열쇠로는 저장할 수 없습니다. 열쇠를 만들 때 이 저장소와 Contents의 Read and write를 골랐는지 확인해 주세요.');return r};
const parse=async(k,b)=>JSON.parse(new TextDecoder().decode(await unzip(await dec(k,b))));
/* 저장소에 있는 것과 방금 저장한 것 가운데 새것. 저장한 뒤 홈페이지에 반영되기까지 1분쯤 걸려서 그동안은 이 기기의 것을 쓴다 */
const edits=async k=>{let r=null,j=null;const c=await caches.open(C),u=S.href+'ed.bin';try{r=await fetch(u+'?t='+Date.now(),{cache:'no-store'});if(r.ok)await c.put(u,r.clone());else if(r.status===404){await c.delete(u);r=null}else r=await c.match(u)}catch(e){r=await c.match(u)}
 if(r)try{j=await parse(k,await r.arrayBuffer())}catch(e){j=null}const m=await db('readonly',o=>o.get('ed'));if(m)try{const x=await parse(k,m.buffer.slice(m.byteOffset,m.byteOffset+m.byteLength));if(!j||x.at>j.at)j=x;else await db('readwrite',o=>o.delete('ed'))}catch(e){}
 return ED=j||{at:0,d:{},h:[]}};
const zip=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const push=async(k,t,f)=>{ // 저장소의 지금 것을 읽어 바꾸고 올린다. 그 사이 다른 기기가 올렸으면 다시 읽는다
 for(let i=0;i<3;i++){const g=await gh(t,'/contents/ed.bin?ref='+BR);let cur={at:0,d:{},h:[]},sha;if(g.ok){const x=await g.json();sha=x.sha;let b=x.content?un(x.content):null;if(!b){const w=await gh(t,'/git/blobs/'+sha);b=un((await w.json()).content)}cur=await parse(k,b.buffer)}
  const nx=f(cur);nx.at=Math.max(Date.now(),(cur.at||0)+1);const b=await enc(k,await zip(te.encode(JSON.stringify(nx)))),p=await gh(t,'/contents/ed.bin',{method:'PUT',body:JSON.stringify({message:'교육자료 내용 고침',content:b64(b),branch:BR,...(sha?{sha}:{})})});
  if(p.ok){ED=nx;await db('readwrite',o=>o.put(b,'ed'));return}if(p.status!==409&&p.status!==422)throw Error('깃허브에 저장하지 못했습니다 ('+p.status+'). 잠시 뒤에 다시 저장해 주세요.')}throw Error('다른 기기에서 저장하는 중입니다. 잠시 뒤에 다시 저장해 주세요.')};
const hist=(c,d)=>({d,h:[...(Object.keys(c.d).length||c.h.length?[{at:c.at,d:c.d}]:[]),...c.h].slice(0,12)});
/* 비밀번호 바꾸기: 자료는 그대로 두고, 자료 열쇠를 새 비밀번호(와 새 링크)로 다시 잠근다 */
const setPw=async(t,o)=>{const w=LK.weak(o.pw||'');if(w)throw Error(w);const g=await gh(t,'/contents/k.json?ref='+BR);if(!g.ok)throw Error('깃허브에서 잠금 정보를 읽지 못했습니다. 잠시 뒤에 다시 해 주세요.');
 const x=await g.json(),c=JSON.parse(new TextDecoder().decode(un(x.content))),s=await db('readonly',q=>q.get('key'));let link=await db('readonly',q=>q.get('link'));const raw=await LK.raw(c,o.cur||'',link);if(!raw)throw Error('지금 비밀번호가 맞지 않습니다. 잊었으면 비상 열쇠를 넣어 주세요.');
 if(!o.link&&await LK.mark(link)!==c.l)throw Error('이 기기에 있는 링크가 예전 것입니다. [링크도 새로 바꾸기]를 켜고 다시 해 주세요.');if(o.link)link=LK.newLink();
 const n={...c,id:LK.id(),at:Date.now(),l:await LK.mark(link),w:[await LK.wrap(raw,o.pw,link),...c.w.filter(q=>!q.l)]};if(!await LK.raw(n,o.pw,link))throw Error('다시 해 주세요');
 const p=await gh(t,'/contents/k.json',{method:'PUT',body:JSON.stringify({message:'잠금 바꿈',content:b64(te.encode(JSON.stringify(n))),branch:BR,sha:x.sha})});if(!p.ok)throw Error(p.status===409||p.status===422?'다른 기기에서 바꾸는 중입니다. 잠시 뒤에 다시 해 주세요.':'깃허브에 저장하지 못했습니다 ('+p.status+'). 비밀번호는 예전 그대로입니다.');
 await db('readwrite',q=>q.put({...s,id:n.id,pid:c.id},'key'));await db('readwrite',q=>q.put(link,'link'));return{link:S.href+'#k='+link,at:n.at}};
const api=async(req,p,k)=>{const t=await token(k),post=req.method==='POST';
 if(p==='me'){let at=0;if(t)try{at=(await(await fetch(S.href+'k.json?t='+Date.now(),{cache:'no-store'})).json()).at}catch(e){}return J({kind:'web',can:true,admin:!!t,pwat:at})}if(p==='edits')return J((await edits(k)).d);
 if(p.startsWith('pic/')){const id=p.slice(4);if(!/^[0-9a-f]{24}$/.test(id))return J({},404);const c=await caches.open(C),u=S.href+'ep/'+id+'.bin';let r=await c.match(u);if(!r){r=await fetch(u).catch(()=>null);if(!r?.ok)return J({},404);c.put(u,r.clone()).catch(()=>{})}const b=new Uint8Array(await dec(k,await r.arrayBuffer()));return new Response(b,{headers:{'Content-Type':b[0]===0x89?'image/png':b[0]===0x52?'image/webp':b[0]===0x47?'image/gif':'image/jpeg','Cache-Control':'no-store'}})}
 if(!post)return J({},404);
 if(p==='key'){const v=((await req.json()).key||'').trim();if(!v){await db('readwrite',o=>o.delete('gh'));return J({ok:1})}if(!/^[\w-]{20,300}$/.test(v))return bad('열쇠 글자가 맞지 않습니다. 처음부터 끝까지 복사했는지 확인해 주세요.');const r=await gh(v,'');if(!r.ok)return bad('이 열쇠로는 홈페이지 저장소를 볼 수 없습니다. 열쇠를 만들 때 저장소를 골랐는지 확인해 주세요.');const j=await r.json();if(j.permissions&&!j.permissions.push)return bad('이 열쇠로는 고칠 수 없습니다. Contents를 Read and write로 바꿔 주세요.');const e=await enc(k,te.encode(v));await db('readwrite',o=>o.put(e,'gh'));return J({ok:1})}
 if(!t)return bad('만든 사람만 고칠 수 있습니다');
 if(p==='link')return J({link:S.href+'#k='+await db('readonly',o=>o.get('link'))});if(p==='pw')return J(await setPw(t,await req.json()));
 if(p==='pic'){const b=un((await req.json()).data||'');if(!b.length||b.length>8e6)return bad('그림이 너무 큽니다');const id=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join(''),g=await gh(t,`/contents/ep/${id}.bin?ref=${BR}`);const e=await enc(k,b);if(!g.ok){const r=await gh(t,`/contents/ep/${id}.bin`,{method:'PUT',body:JSON.stringify({message:'교육자료 그림 넣음',content:b64(e),branch:BR})});if(!r.ok)return bad('그림을 올리지 못했습니다. 다시 해 주세요.')}await(await caches.open(C)).put(S.href+'ep/'+id+'.bin',new Response(e));return J({id})}
 if(p==='save'){const o=await req.json();await push(k,t,c=>{const d={...c.d};for(const n in o)if(/^[\w-]{1,40}$/.test(n)){if(o[n])d[n]=o[n];else delete d[n]}return hist(c,d)});return J({ok:1})}
 if(p==='backups'){const e=await edits(k);return J({list:e.h.map(x=>({id:String(x.at),t:x.at?new Date(x.at+324e5).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+).*/,(m,y,a,d,h,i)=>`${y}년 ${+a}월 ${+d}일 ${h}시 ${i}분`):'처음 (고치기 전)'}))})}
 if(p==='restore'){const id=(await req.json()).id;await push(k,t,c=>{const x=c.h.find(x=>String(x.at)===id);if(!x)throw Error('그 저장을 찾지 못했습니다');return hist(c,x.d)});return J({ok:1})}
 return bad('없는 기능입니다')};
const serve=async req=>{const u=new URL(req.url);let p=decodeURIComponent(u.pathname.slice(R.length));if(!p||p.endsWith('/'))p+='index.html';
 if(p==='lock-now'){await forget();return Response.redirect(S.href,302)}
 const s=await db('readonly',o=>o.get('key'));if(!s||s.exp<Date.now()){if(s)await forget();return p.startsWith('api/')?bad('비밀번호를 다시 넣어 주세요. 화면을 새로 고치면 됩니다.'):lock(req,p)}
 if(req.mode==='navigate'&&(req.destination==='document'||Date.now()-seen>3e5)&&await old(s)){await forget();return lock(req,p,'?n')}
 if(p.startsWith('api/'))try{return await api(req,p.slice(4),s.key)}catch(e){return bad(e.message||'다시 해 주세요')}
 try{const m=(await manifest(s.key,p==='index.html'))[p];if(!m)return new Response('없는 자료입니다.',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  const b=await body(s.key,m),h={'Content-Type':m.t,'Cache-Control':'no-store','Accept-Ranges':'bytes','X-Robots-Tag':'noindex'},g=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
  if(g&&(g[1]||g[2])){const n=b.byteLength,a=g[1]?+g[1]:Math.max(0,n-+g[2]),z=g[1]&&g[2]?Math.min(+g[2],n-1):n-1;if(a>=n)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${n}`}});return new Response(b.slice(a,z+1),{status:206,headers:{...h,'Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1)}})}
  return new Response(b,{headers:{...h,'Content-Length':String(b.byteLength)}})}
 catch(e){if(e.message==='key'||e.name==='OperationError'){await forget();return lock(req,p)}return new Response('자료를 받지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin===S.origin&&u.pathname.startsWith(R))e.respondWith(serve(e.request))});
