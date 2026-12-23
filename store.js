// The students everybody shares, kept in Firebase Realtime Database: maps/<map>/<uid> = {t: time, list: {0: "json", …}}
window.store=(()=>{
  const cfg=typeof firebaseConfig==='object'&&firebaseConfig||{},LIB=new URL('lib/',document.currentScript.src).href,MAP=document.documentElement.dataset.map;
  const ready=!!(cfg.apiKey&&cfg.databaseURL),no=(code,e)=>Object.assign(Error(code),{code,cause:e});
  let boot=null;
  const open=()=>boot||(boot=(async()=>{
    const [A,U,D]=await Promise.all(['app','auth','database'].map(n=>import(LIB+`firebase-${n}.js`)));
    const app=A.initializeApp(cfg),auth=U.getAuth(app),db=D.getDatabase(app);await auth.authStateReady();
    return{A,U,D,auth,db,ref:p=>D.ref(db,p)}})().catch(e=>{boot=null;throw e}));
  const within=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(no('unavailable')),ms))]);
  // wait for the line to be up, so a change is never left queued without anyone knowing
  const online=async ms=>{const f=await open();let off;try{await within(new Promise(r=>off=f.D.onValue(f.ref('.info/connected'),s=>s.val()&&r())),ms)}finally{off&&off()}};
  const put=async(p,v)=>{const f=await open();await online(8000);try{await within(f.D.set(f.ref(p),v),12000)}catch(e){throw e.code==='unavailable'?e:no(/permission.denied/i.test(e.code+' '+e.message)?'invalid_argument':'unavailable',e)}};
  const isAdmin=async()=>{const f=await open(),u=f.auth.currentUser;if(!u||u.isAnonymous)return false;try{await within(f.D.get(f.ref('admin')),8000);return true}catch(e){return false}};
  const isOpen=async()=>{const f=await open();try{return(await within(f.D.get(f.ref('open')),8000)).val()!==false}catch(e){return null}};
  // stored texts -> records; whatever does not parse is dropped, the page cleans the rest
  const recs=v=>Object.values(v&&v.list||{}).flatMap(s=>{try{const o=JSON.parse(s);return o&&typeof o==='object'?[o]:[]}catch(e){return[]}});
  const text=o=>JSON.stringify(o).replace(/\\u[0-9a-f]{4}/g,'').slice(0,400);
  const snap=(id,v)=>({id,exists:!!v,data:()=>v?{list:recs(v)}:undefined,metadata:{fromCache:false,hasPendingWrites:false}});
  async function use(k){
    if(!ready)return null;const f=await open(),me=()=>f.auth.currentUser&&f.auth.currentUser.uid||null;
    if(k==='user')return{id:async()=>me(),can:async()=>isOpen(),canEdit:isAdmin};
    let people=new Map(),got=false,own=null,gotOwn=false,tell=null,tm=0,offOwn=null;
    const emit=()=>{clearTimeout(tm);tm=setTimeout(()=>{const u=me();if(!tell||!got||offOwn&&!gotOwn)return;const l=[...people].filter(([id])=>id!==u).reverse();if(own)l.unshift([u,own]);tell({docs:l.map(([id,v])=>snap(id,v)),metadata:{fromCache:false}})},0)};
    const watchOwn=()=>{if(offOwn||!me())return;offOwn=f.D.onValue(f.ref(`maps/${MAP}/${me()}`),s=>{own=s.val();gotOwn=true;emit()},()=>{gotOwn=true;emit()})};
    const at=p=>`maps/${MAP}/${p.split('/')[1]}`;
    return{
      // an anonymous account is made only when somebody first saves a student
      async join(){if(!me())try{await within(f.U.signInAnonymously(f.auth),12000)}catch(e){throw no('unavailable',e)}watchOwn();return me()},
      doc:p=>({
        set:d=>put(at(p),{t:people.has(p.split('/')[1])&&p.split('/')[1]!==me()?people.get(p.split('/')[1]).t:f.D.serverTimestamp(),list:Object.fromEntries(d.list.slice(0,10).map((o,i)=>[i,text(o)]))}),
        delete:()=>put(at(p),null),
        get:async()=>snap(p.split('/')[1],(await within(f.D.get(f.ref(at(p))),8000)).val())}),
      collection:()=>({onSnapshot(next,err){tell=next;watchOwn();
        f.D.onValue(f.D.query(f.ref(`maps/${MAP}`),f.D.orderByChild('t'),f.D.limitToLast(60)),s=>{people=new Map();s.forEach(c=>{people.set(c.key,c.val())});got=true;emit()},e=>{tell=null;err(no('revoked',e))})}})}}
  return{ready,cfg,LIB,open,online,put,isAdmin,isOpen,recs,use}})();
