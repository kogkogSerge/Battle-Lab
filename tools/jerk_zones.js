const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file:///home/claude/battle-lab/'+(process.argv[2]||'zones.html'));await p.waitForTimeout(400);
 const out=await p.evaluate(()=>{let seed=99;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const st={};const get=k=>st[k]=st[k]||{n:0,big:0,max:0,flips:0,sec:0,stand:0,hold:0,walkT:0,idleT:0,ds:[]};
  const pick=()=>{const q=ROST.slice();for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]]}return q.slice(0,4)};
  for(let f=0;f<60;f++){S.units=[];S.proj=[];S.fx=[];S.veins=[];S.later=[];S.blood=[];S.st='fight';S.t=0;S.step=-1;placeTeam(pick(),0);placeTeam(pick(),1);for(const u of S.units){u.acd=1.2;u.cd1=Math.max(u.cd1,1.2)}
   const prev=new Map();let t=0;while(S.st==='fight'&&t<60){for(const u of S.units)prev.set(u.id,{x:u.x,y:u.y,f:u.f,st:u.stand,sp:!!(u.leap||u.dash||u.pass||u.jump||u.lunge||u.pull||u.ret||u.kx||u.ky||u.born>0||u.inside)});
    tick(1/60);t+=1/60;for(const u of S.units){const q=prev.get(u.id);if(!q||!u.alive||u.inside||K[u.k].mini)continue;const s=get(u.k);s.sec+=1/60;const sp=q.sp||!!(u.leap||u.dash||u.pass||u.jump||u.lunge||u.pull||u.ret||u.kx||u.ky);
     const d=Math.hypot(u.x-q.x,u.y-q.y);if(!sp){s.n++;if(d>3.2)s.big++;if(d>s.max)s.max=d}if(u.f!==q.f)s.flips++;if(!!u.stand!==!!q.st)s.stand++;if(u.walking)s.walkT+=1/60;else s.idleT+=1/60}}S.st='end'}
  const r={};for(const k in st){const s=st[k];r[k]={'скачков_на_мин':+(s.big/s.sec*60).toFixed(1),'макс_сдвиг_за_кадр':+s.max.toFixed(1),'разворотов_в_мин':+(s.flips/s.sec*60).toFixed(1),'встал/пошёл_в_мин':+(s.stand/s.sec*60).toFixed(1),'доля_ходьбы':+(s.walkT/s.sec).toFixed(2)}}return r});
 console.table(out);console.log(errs);await b.close()})();
