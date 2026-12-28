/* 잠금 열쇠 다루기. 첫 화면(index.html)과 sw.js가 같이 쓴다. 자료 열쇠는 [링크 속 열쇠 + 비밀번호]로만 풀린다. */
const LK=(()=>{const te=new TextEncoder(),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\-_]/g,''),okLink=s=>/^[\w-]{22}$/.test(s||'');
const mark=async l=>b64(await crypto.subtle.digest('SHA-256',te.encode('edu-link:'+l))).slice(0,12);
const kdf=async(t,salt,it,use)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},await crypto.subtle.importKey('raw',te.encode(t),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,use);
const get=async()=>{const r=await fetch('k.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('net');return r.json()};
/* w[0]은 링크+비밀번호, w[1]은 비상 열쇠 */
const raw=async(c,pw,link)=>{for(const x of c.w)try{return await crypto.subtle.decrypt({name:'AES-GCM',iv:un(x.iv)},await kdf(norm(pw)+(x.l?'\n'+link:''),un(x.salt),x.iter,['decrypt']),un(x.key))}catch(e){if(e.name!=='OperationError')throw e}return null};
const wrap=async(k,pw,link)=>{const salt=rnd(16),iv=rnd(12),iter=600000;return{l:1,salt:b64(salt),iter,iv:b64(iv),key:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await kdf(norm(pw)+'\n'+link,salt,iter,['encrypt']),k))}};
const weak=p=>{const s=norm(p);return!/^[\x21-\x7e]*$/.test(s)?'영어, 숫자, 기호로만 적어 주세요. 한글은 다른 기기에서 입력이 안 될 수 있습니다.':s.length<8?'8자 이상으로 적어 주세요. 빈칸과 빼기표(-)는 세지 않습니다.':/^\d+$/.test(s)?'숫자만으로는 쉽게 맞힐 수 있습니다. 영어를 섞어 주세요.':new Set(s).size<5?'같은 글자가 너무 많습니다. 다른 글자를 섞어 주세요.':''};
const newLink=()=>b64(rnd(16)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),id=()=>b64(rnd(9));
return{norm,okLink,mark,get,raw,wrap,weak,newLink,id}})();
