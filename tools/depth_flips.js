// сколько раз пара перекрывающихся на экране бойцов меняется местами по глубине (кто кого рисуется поверх)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/claude/battle-lab/index.html');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{let flips=0,T=0,mut=0;const ex={};
 for(let g=0;g<40;g++){S.duel=g<20;if(S.duel){S.foe=ROST[g%ROST.length];S.pick=[ROST[(g*4+1)%ROST.length]]}prep();fight();let t=0;const prev=new Map(),last=new Map();
  while(S.st==='fight'&&t<60){tick(1/60);t+=1/60;const L0=S.units.filter(u=>u.alive&&!u.inside);const key0=new Map(L0.map(u=>[u,DK(u)]));const L=L0.slice().sort((a,b)=>Math.abs(key0.get(a)-key0.get(b))<8&&a.dkI!=null&&b.dkI!=null?a.dkI-b.dkI:key0.get(a)-key0.get(b));L.forEach((o,i)=>o.dkI=i);const key=new Map(L.map((u,i)=>[u,i]));
   for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],c=L[j];const ov=Math.abs(a.x-c.x)<(dims(a.k).hw+dims(c.k).hw)*.9&&Math.abs((a.y-(a.z||0))-(c.y-(c.z||0)))<(dims(a.k).h+dims(c.k).h)*.5;if(!ov)continue;mut++;
    const [p1,p2]=a.id<c.id?[a,c]:[c,a],id=p1.id+'_'+p2.id,o=key.get(p1)>key.get(p2);if(prev.has(id)&&prev.get(id)!==o){const lt=last.get(id);if(lt!=null&&t-lt<.5){flips++;const rz=key.get(a)!==a.y||key.get(c)!==c.y;if(rz)window.__rz=(window.__rz||0)+1;else window.__nat=(window.__nat||0)+1;window.__dy=(window.__dy||[]);window.__dy.push(Math.round(Math.abs(a.y-c.y))+(a.z>1||c.z>1?'z':''));const k=[a.k,c.k].sort().join('-');ex[k]=(ex[k]||0)+1}last.set(id,t)}prev.set(id,o)}}
  T+=t}
 return {rz:window.__rz,nat:window.__nat,dy:(window.__dy||[]).slice(0,40).join(','),ovFrames:mut,ids:S.units.slice(0,3).map(u=>u.id),flipsPerMin:(flips/T*60).toFixed(1),T:T.toFixed(0),pairs:Object.entries(ex).sort((a,b)=>b[1]-a[1]).slice(0,10)}});
console.log(JSON.stringify(r),errs);await b.close()})();
