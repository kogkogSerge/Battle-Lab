// сколько времени пара ближних бойцов, дерущихся друг с другом, атакует одновременно
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/claude/battle-lab/index.html');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{let both=0,one=0,T=0,n=0;const M=['param','phage','vamp','tryp'];
 for(let g=0;g<24;g++){S.duel=g<16;if(S.duel){S.pick=[M[g%4]];S.foe=M[(g>>2)%4]}prep();fight();let t=0;
  while(S.st==='fight'&&t<90){tick(1/60);t+=1/60;for(const a of S.units)if(alive(a)&&!a.team&&MEL(a.k)){const v=a.tg;if(v&&alive(v)&&MEL(v.k)&&v.tg===a){const x=atking(a),y=atking(v);if(x&&y)both++;else if(x||y)one++}}}
  T+=t;n++}
 return{bothSec:(both/60).toFixed(1),oneSec:(one/60).toFixed(1),avgFight:(T/n).toFixed(1)}});
console.log(JSON.stringify(r),errs);await b.close()})();
