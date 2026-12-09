const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file:///home/claude/battle-lab/index.html');await p.waitForTimeout(400);
 const out=await p.evaluate(()=>{
  const LOG=[];const hit0=hit,fx0=fx;let seed=7;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  window.hit=function(a,v,d,m){LOG.push({t:+S.t.toFixed(2),e:'hit',a:a?a.k:'?',at:a?a.team:-1,v:v.k,vid:v.id,d:+(d*1.7).toFixed(0)});return hit0(a,v,d,m)};
  window.fx=function(k,x,y,o){if(k==='imp'&&o&&o.ak==='vamp')LOG.push({t:+S.t.toFixed(2),e:'sip'});if(k==='spray')LOG.push({t:+S.t.toFixed(2),e:'spray'});if(k==='gulp')LOG.push({t:+S.t.toFixed(2),e:'gulp'});return fx0(k,x,y,o)};
  const setup=(a,e,pos)=>{S.units=[];S.proj=[];S.fx=[];S.veins=[];S.later=[];S.blood=[];S.st='fight';S.t=0;S.step=-1;LOG.length=0;placeTeam(a,0);placeTeam(e,1);for(const u of S.units){u.acd=1.2;u.cd1=Math.max(u.cd1,1.2)}if(pos)pos(S.units)};
  const run=(sec,each)=>{const n=Math.round(sec*60);for(let i=0;i<n&&S.st==='fight';i++){tick(1/60);each&&each()}};
  const dummy=u=>{u.hp=u.mhp=99999;u.tired=1e9};const T0=u=>S.units.filter(x=>x.team===0&&x.k===u)[0];
  const res={};
  // 1. ритм: когда каждый бьёт
  res.cadence={};for(const k of ROST){setup([k],['amoeba'],U=>{const d=U.find(u=>u.team===1);dummy(d);d.x=40;d.y=40;const m=U.find(u=>u.team===0);m.x=-40;m.y=40});run(11);
   res.cadence[k]=LOG.filter(l=>(l.e==='hit'&&l.at===0)||l.e==='sip').map(l=>l.t).filter((t,i,A)=>i===0||t-A[i-1]>.02).join(' ')}
  // 2. амёба: цель — самый раненый рядом; глотает <33%; приманка <50%
  {setup(['amoeba'],['phage','radio'],U=>{const[a]=U.filter(u=>u.team===0),E=U.filter(u=>u.team===1);a.x=-30;a.y=40;E[0].x=40;E[0].y=20;E[1].x=45;E[1].y=80;E.forEach(e=>{e.tired=1e9;K[e.k].spd0=K[e.k].spd});E[1].hp=E[1].mhp*.6});
   const am=T0('amoeba');run(.2);const r={target_first:am.prey&&am.prey.k,exp:'radio'};const E=S.units.filter(u=>u.team===1);E[1].hp=E[1].mhp*.3;am.cd1=0;const hp0=am.hp=am.mhp*.7;run(6);
   r.gulp=LOG.filter(l=>l.e==='gulp').map(l=>l.t);r.radio_alive=!!S.units.find(u=>u.k==='radio'&&u.team===1);r.heal=+(am.hp-hp0).toFixed(0);r.next_prey=am.prey&&am.prey.k;
   am.hp=am.mhp*.52;hit0(null,am,5,false);r.decoy=S.units.some(u=>u.k==='decoy');res.amoeba=r}
  // 3. туфелька: охотится на стрелков; серия из 3; струя в ответ
  {setup(['param'],['amoeba','eugl','phage'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=30;E[0].y=40;E[1].x=120;E[1].y=40;E[2].x=60;E[2].y=120});
   const pm=T0('param');run(5);const r={target:pm.tg&&pm.tg.k,hits:LOG.filter(l=>l.e==='hit'&&l.a==='param').map(l=>l.t+'>'+l.v).join(' ')};
   const ph=S.units.find(u=>u.k==='phage');const x0=ph.x;LOG.length=0;pm.cd2=0;hit0(ph,pm,3,true);run(.5);r.spray=LOG.some(l=>l.e==='spray');r.attacker_pushed=+(Math.hypot(ph.x-x0)).toFixed(0);r.attacker_stun=ph.stun>0;res.param=r}
  // 4. фаг: колет незаражённых; из погибшего заражённого — два фажонка
  {setup(['phage'],['amoeba','radio'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=50;E[0].y=30;E[1].x=60;E[1].y=110});
   run(6.5);const r={order:LOG.filter(l=>l.e==='hit'&&l.a==='phage').map(l=>l.t+'>'+l.v).join(' ')};const v=S.units.find(u=>u.team===1&&u.inf>0);r.infected=!!v;if(v){v.hp=1;run(.5)}r.minis=S.units.filter(u=>u.k==='mini'&&u.team===0).length;res.phage=r}
  // 5. вольвокс: мячик
  {setup(['volvox'],['amoeba','radio','eugl'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy)});run(9);
   res.volvox={ball_hits:LOG.filter(l=>l.e==='hit'&&l.a==='volvox').map(l=>l.t+'>'+l.v).join(' ')}}
  // 6. радиолярия: в гущу, залп по нескольким, шипы в ответ
  {setup(['radio'],['amoeba','phage','slime','eugl'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=50;E[0].y=20;E[1].x=70;E[1].y=70;E[2].x=40;E[2].y=110;E[3].x=150;E[3].y=-40});
   const rd=T0('radio');run(9);const r={};const by={};for(const l of LOG.filter(l=>l.e==='hit'&&l.a==='radio')){by[l.t]=(by[l.t-0.02]?0:0)+(by[l.t]||0)+1}
   const vol={};for(const l of LOG.filter(l=>l.e==='hit'&&l.a==='radio')){const k=Math.round(l.t*2)/2;(vol[k]=vol[k]||new Set()).add(l.vid)}r.volleys=Object.entries(vol).map(([t,s])=>t+':'+s.size+'врагов').join(' ');
   const am=S.units.find(u=>u.k==='amoeba'&&u.team===1);const h0=am.hp;hit0(am,rd,10,true);r.reflect=+(h0-am.hp).toFixed(1);res.radio=r}
  // 7. слизевик: самый опасный, оглушение
  {setup(['slime'],['amoeba','didi','phage'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=40;E[0].y=30;E[1].x=110;E[1].y=60;E[2].x=50;E[2].y=110});
   let stunMax=0;run(9,()=>{for(const u of S.units)if(u.team===1&&u.stun>stunMax)stunMax=u.stun});res.slime={hits:LOG.filter(l=>l.e==='hit'&&l.a==='slime').map(l=>l.t+'>'+l.v+'('+l.d+')').join(' '),stun:+stunMax.toFixed(2)}}
  // 8. трипаносома: линия
  {setup(['tryp'],['amoeba','phage','radio'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=40;E[0].y=40;E[1].x=95;E[1].y=40;E[2].x=150;E[2].y=40;const t=U.find(u=>u.team===0);t.x=-60;t.y=40});
   run(9);const vol={};for(const l of LOG.filter(l=>l.e==='hit'&&l.a==='tryp')){const k=Math.round(l.t);(vol[k]=vol[k]||[]).push(l.v)}res.tryp={dashes:Object.entries(vol).map(([t,v])=>t+':'+v.join('+')).join(' ')}}
  // 9. эвглена: самый дальний; лечится
  {setup(['eugl'],['amoeba','didi'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=20;E[0].y=40;E[1].x=140;E[1].y=40;const t=U.find(u=>u.team===0);t.x=-100;t.y=40});
   const eg=T0('eugl');eg.hp=eg.mhp*.5;const h0=eg.hp;run(6);res.eugl={hits:LOG.filter(l=>l.e==='hit'&&l.a==='eugl').map(l=>l.t+'>'+l.v).join(' '),healed:+(eg.hp-h0).toFixed(0)}}
  // 10. дидиниум: куча
  {setup(['didi'],['amoeba','phage','radio','eugl'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].x=60;E[0].y=100;E[1].x=95;E[1].y=110;E[2].x=75;E[2].y=135;E[3].x=40;E[3].y=-40;E.forEach(e=>K[e.k]._spd=K[e.k].spd)});
   const sp={};for(const k of ['amoeba','phage','radio','eugl']){sp[k]=K[k].spd;K[k].spd=0}run(10);for(const k in sp)K[k].spd=sp[k];
   const vol={};for(const l of LOG.filter(l=>l.e==='hit'&&l.a==='didi')){(vol[l.t]=vol[l.t]||[]).push(l.v)}res.didi={shots:Object.entries(vol).map(([t,v])=>t+':'+v.join('+')).join(' ')}}
  // 11. кольподелла: самый здоровый; после 3 глотков лечит раненого
  {setup(['vamp','amoeba'],['phage','volvox'],U=>{const E=U.filter(u=>u.team===1);E.forEach(dummy);E[0].hp=E[0].mhp=500;E[1].hp=E[1].mhp=900;E[0].x=50;E[0].y=30;E[1].x=70;E[1].y=110;const al=U.find(u=>u.team===0&&u.k==='amoeba');al.tired=1e9;al.hp=al.mhp*.3;K.amoeba._s=K.amoeba.spd;K.amoeba.spd=0});
   const vp=T0('vamp'),al=T0('amoeba');const h0=al.hp;let tgs=new Set();run(18,()=>{if(vp.suckT>0&&vp.suckV)tgs.add(vp.suckV.k)});K.amoeba.spd=K.amoeba._s;
   res.vamp={sips:LOG.filter(l=>l.e==='sip').map(l=>l.t).join(' '),drinks_from:[...tgs].join(','),ally_healed:+(al.hp-h0).toFixed(0)}}
  S.st='prep';return res});
 console.log(JSON.stringify(out,null,1));console.log('errs',errs);await b.close()})();
