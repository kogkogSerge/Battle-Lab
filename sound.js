// Battle Lab — звук. Файлов нет: музыка и все эффекты синтезируются на лету (WebAudio).
// Настроение — тихая инопланетная живность: медленный тёплый пэд, калимба, дыхание, сердце под боем,
// мокрые шлепки и пузыри вместо аркадных «пиу». Всё в одной тональности (ре минор, пентатоника),
// а удары бойцов идут в общем ритме боя — поэтому бой сам складывается в музыку.
window.SND=(function(){
'use strict';
const STEP=.25; // восьмая при 120 ударах в минуту — та же сетка, что и в бою
const R=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,pick=A=>A[Math.floor(Math.random()*A.length)],mf=m=>440*Math.pow(2,(m-69)/12);
let C=null,clock=null,out,mus,sfx,rev,revM,dlyIn,NB=null,muted=false;
try{muted=localStorage.getItem('bl_mute')==='1'}catch(e){}
const now=()=>clock?clock():C.currentTime;
// пока звук не идёт (вкладка свёрнута, айфон прервал) — ничего не ставим в очередь, иначе при возврате всё грянет разом
const live=()=>!!C&&(!!clock||C.state==='running');
const M={st:'prep',n:0,ch:0,pat:null,pool:null,next:0};

// ---------- кирпичики ----------
function G(v,to){const g=C.createGain();g.gain.value=v;if(to)g.connect(to);return g}
// выход для одного звука: место слева-справа и доля эха
function bus(pan,wet,to){const p=C.createStereoPanner?C.createStereoPanner():G(1);if(p.pan)p.pan.value=cl(pan||0,-1,1);p.connect(to||sfx);if(wet)p.connect(G(wet,to===mus?revM:rev));return p}
function shape(g,t,a,d,pk){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
// тон: частота плывёт от f0 к f1
function tone(to,t,type,f0,f1,dur,pk,a){a=a||.004;const o=C.createOscillator(),g=G(0,to);o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+a+dur);shape(g,t,a,dur,pk);o.connect(g);o.start(t);o.stop(t+a+dur+.03);return o}
// шум через фильтр; частота фильтра тоже плывёт
function noise(to,t,ft,f0,f1,q,dur,pk,a){a=a||.003;const s=C.createBufferSource(),f=C.createBiquadFilter(),g=G(0,to);s.buffer=NB;s.loop=true;f.type=ft;f.Q.value=q||.7;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+a+dur);shape(g,t,a,dur,pk);s.connect(f);f.connect(g);s.start(t,Math.random()*1.5);s.stop(t+a+dur+.03);return f}
// пузырь: короткий синус, частота быстро взлетает
function bub(to,t,f,pk,d){tone(to,t,'sine',f,f*R(1.6,2.1),d||.07,pk,.006)}
// калимба: основной тон и короткий звонкий призвук
function bell(to,t,m,pk,dec){const f=mf(m);tone(to,t,'sine',f,f,dec,pk,.003);tone(to,t,'sine',f*4.02,f*4.02,dec*.12,pk*.28,.002);tone(to,t,'triangle',f*2,f*2,dec*.3,pk*.12,.002)}
// жужжание: пила, которую быстро включают-выключают
function buzz(to,t,f,rate,dur,pk,bf){const o=C.createOscillator(),l=C.createOscillator(),am=G(.5),lg=G(.5),fl=C.createBiquadFilter(),g=G(0,to);o.type='sawtooth';o.frequency.value=f;l.type='square';l.frequency.value=rate;l.connect(lg);lg.connect(am.gain);o.connect(am);am.connect(fl);fl.type='bandpass';fl.frequency.value=bf||800;fl.Q.value=1.5;fl.connect(g);shape(g,t,.01,dur,pk);o.start(t);l.start(t);o.stop(t+dur+.05);l.stop(t+dur+.05)}
// голос существа: тон с дрожью, съезжает вниз
function cry(to,t,f0,f1,dur,pk){const o=tone(to,t,'sine',f0,f1,dur,pk,.03),v=C.createOscillator(),vg=G(f0*.03);v.frequency.value=11;v.connect(vg);vg.connect(o.frequency);v.start(t);v.stop(t+dur+.1)}
function impulse(sec,pw){const n=Math.floor(C.sampleRate*sec),b=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const k=i/n,x=(Math.random()*2-1)*Math.pow(1-k,pw);lp+=(x-lp)*(.55-.4*k);d[i]=lp}}return b}

// ---------- музыка ----------
// четыре аккорда по кругу: бас, ноты пэда и ноты, из которых калимба берёт мелодию
const CH=[{b:38,p:[53,57,60,64],m:[62,65,69,72,76,77]},{b:34,p:[53,57,62,64],m:[62,65,69,70,74,76]},{b:41,p:[52,57,60,67],m:[60,65,67,69,72,76]},{b:33,p:[52,55,60,62],m:[60,62,64,67,69,72]}];
function startPad(t){const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1000;lp.Q.value=.6;M.lp=lp;const pg=G(0,mus);lp.connect(pg);pg.connect(G(.32,revM));
 const lfo=C.createOscillator();lfo.frequency.value=.06;lfo.connect(G(260)).connect(lp.frequency);lfo.start(t);
 M.pv=[];for(let i=0;i<4;i++){const vg=G(.8,lp),am=C.createOscillator();am.frequency.value=.09+.037*i;am.connect(G(.2)).connect(vg.gain);am.start(t);
  const os=[];for(const d of[-7,7]){const o=C.createOscillator();o.type='sawtooth';o.detune.value=d+R(-2,2);o.frequency.value=mf(CH[0].p[i]);o.connect(G(.085,vg));o.start(t);os.push(o)}M.pv.push(os)}
 // бас: синус и октавой выше треугольник — чтобы его было слышно и из телефона
 const bg=G(0,mus);M.bo=[];for(const[ty,oc,gv]of[['sine',0,.2],['triangle',12,.22]]){const o=C.createOscillator();o.type=ty;o.frequency.value=mf(CH[0].b+oc);o.connect(G(gv,bg));o.start(t);M.bo.push([o,oc])}
 pg.gain.setTargetAtTime(.9,t,1.2);bg.gain.setTargetAtTime(.5,t,1.5);
 // дыхание: шум в узкой полосе, полоса медленно гуляет
 const s=C.createBufferSource(),bf=C.createBiquadFilter(),ng=G(.03,mus);s.buffer=NB;s.loop=true;bf.type='bandpass';bf.frequency.value=700;bf.Q.value=1.2;s.connect(bf);bf.connect(ng);ng.connect(G(.45,revM));
 const l2=C.createOscillator();l2.frequency.value=.045;l2.connect(G(380)).connect(bf.frequency);l2.start(t);const l3=C.createOscillator();l3.frequency.value=.085;l3.connect(G(.02)).connect(ng.gain);l3.start(t);s.start(t)}
// смена аккорда: голоса не переключаются, а плавно съезжают на новые ноты
function setChord(i,t){const c=CH[i];M.pv.forEach((os,k)=>os.forEach(o=>o.frequency.setTargetAtTime(mf(c.p[k]),t,.7)));M.bo.forEach(([o,oc])=>o.frequency.setTargetAtTime(mf(c.b+oc),t,.35));M.pool=c.m;
 // мелодия калимбы на 16 шагов: сильные доли чаще, ноты ходят по соседним ступеням
 const P=[],pr=[.75,.08,.3,.1,.5,.08,.35,.15,.6,.08,.3,.1,.45,.1,.3,.2];let j=R(0,c.m.length)|0;for(let s=0;s<16;s++){if(Math.random()<pr[s]){j=cl(j+pick([-2,-1,-1,1,1,2]),0,c.m.length-1);P.push(c.m[j])}else P.push(0)}M.pat=P}
function mallet(t,m,pk,pan){const b=bus(pan,.35,mus);b.connect(dlyIn);bell(b,t,m,pk,1.5)}
// флейта: тон с дыханием и дрожью, медленно входит и долго тает
function flute(t,m,dur,pk){const f=mf(m),b=bus(R(-.3,.3),.8,mus);b.connect(dlyIn);const g=G(0,b),e=t+dur+1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.4);g.gain.setValueAtTime(pk,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.9);
 const o=C.createOscillator(),o2=C.createOscillator(),v=C.createOscillator(),vg=G(0);o.frequency.setValueAtTime(f*.985,t);o.frequency.linearRampToValueAtTime(f,t+.25);o2.type='triangle';o2.frequency.value=f*2;v.frequency.value=4.6;vg.gain.setValueAtTime(0,t+.3);vg.gain.linearRampToValueAtTime(f*.007,t+1);v.connect(vg);vg.connect(o.frequency);o.connect(g);o2.connect(G(.12,g));
 const s=C.createBufferSource(),bf=C.createBiquadFilter();s.buffer=NB;s.loop=true;bf.type='bandpass';bf.frequency.value=f*2;bf.Q.value=4;s.connect(bf);bf.connect(G(.6,g));
 for(const n of[o,o2,v]){n.start(t);n.stop(e)}s.start(t,Math.random());s.stop(e)}
// сердце под боем: «тук-тук»
function heart(t,k){const b=bus(0,.08,mus);for(const[dt,g]of[[0,1],[.17,.6]]){tone(b,t+dt,'sine',125,52,.13,.55*k*g,.004);noise(b,t+dt,'lowpass',280,120,.7,.07,.4*k*g)}}
// живность вокруг: чириканье, капля, далёкий протяжный зов, кваканье
function critter(t){const b=bus(R(-.8,.8),.9,mus),k=Math.random();
 if(k<.4){const f=R(1700,3000),n=2+(Math.random()*3|0);for(let i=0;i<n;i++)tone(b,t+i*.075,'sine',f,f*R(1.15,1.4),.05,.05,.005)}
 else if(k<.7){tone(b,t,'sine',R(1100,1600),R(450,650),.07,.07,.003);b.connect(dlyIn)}
 else if(k<.88){const f=R(260,420);tone(b,t,'sine',f,f*R(1.2,1.4),1.3,.04,.5)}
 else buzz(b,t,R(75,100),R(22,30),.3,.06,500)}
function doStep(t){const n=M.n++,s=n%16,F=M.st==='fight';
 if(n%32===0||!M.pat){if(M.pat)M.ch=(M.ch+pick([1,1,1,2,3]))%4;setChord(M.ch,t)}
 if(window.EVO && s===0){
   const b=bus(n%32?-.35:.35,.48,mus)
   const f=mf(F?38:45)
   tone(b,t,'sine',f,f*.97,3.8,.16,.5)
   tone(b,t,'sine',f*1.013,f*1.025,3.3,.09,.65)
   noise(b,t,'bandpass',380,95,5,2.7,.068,.62)
   cry(b,t+1.4,f*3,f*1.51,.92,.032)
 }
 if(F){if(s%8===0)heart(t,1);else if(s%8===4)heart(t,.5);if(s%2&&Math.random()<.45)noise(bus(s%4===1?-.4:.4,.1,mus),t,'highpass',6500,0,.7,.03,R(.02,.05))}
 const m=M.pat[s];if(m&&(F||Math.random()<.6))mallet(t+R(0,.012),m+(Math.random()<.12?12:0),F?.24:.2,R(-.5,.5));
 if(n%32===8&&Math.random()<(F?.5:.8)){const P=M.pool,i=1+(Math.random()*(P.length-2)|0);flute(t,P[i]+12,R(1.6,2.4),.085);if(Math.random()<.6)flute(t+STEP*10,P[cl(i+pick([-1,1]),0,P.length-1)]+12,1.8,.07)}
 if(Math.random()<(F?.025:.06))critter(t+R(0,.2))}

// ---------- эффекты ----------
const PENT=[62,65,67,69,72,74,77,79,81,84,86]; // ре минор, пентатоника — в неё попадают все «звонкие» эффекты
const VOICE={volvox:480,slime:400,holo:360,param:700,phage:1100,radio:900,tryp:800,eugl:1000,vamp:1300}; // у кого какой голос: крупные — ниже
const FX={
 pebble(t,o,p){
  const b=bus(p,.24)
  tone(b,t,'sine',235,110,.095,.48)
  noise(b,t,'bandpass',1180,620,2,.032,.24)
  bell(b,t+.004,74,.045,.095)
 },
 crystal(t,o,p){
  const b=bus(p,.38)
  for(const [i,n] of [74,81,86].entries())bell(b,t+i*.035,n,.08,.23)
 },
 pluck(t,o,p){
  const b=bus(p,.18)
  cry(b,t,280,95,.14,.12)
  bub(b,t+.04,210,.17,.1)
 },
 splice(t,o,p){
  const b=bus(p,.45)
  noise(b,t,'bandpass',380,1400,4,.28,.45,.04)
  cry(b,t+.06,240,125,.36,.13)
  bub(b,t+.17,380,.16,.11)
  bell(b,t+.29,74,.11,.52)
 },
 // попадание: мокрый шлепок, сверху — почерк того, кто ударил
 hit(t,o,p){const k=cl(.4+(o.m||8)/45,.4,1.1),b=bus(p,.15),d=R(.85,1.2);
  noise(b,t,'bandpass',380*d,1500*d,3,.035,2.4*k);noise(b,t+.03,'bandpass',1400*d,240*d,2.5,.1,2*k);tone(b,t,'sine',180*d,70,.11,.4*k);tone(b,t,'sine',420*d,190,.07,.3*k);
  switch(o.ak){
   case'param':tone(b,t,'triangle',1250,950,.035,.3);noise(b,t,'highpass',3200,0,.7,.014,.35);tone(b,t+.065,'triangle',1050,900,.03,.12);break; // клац зубов
   case'phage':tone(b,t,'triangle',2300,800,.05,.22);bub(b,t+.09,330,.14);bub(b,t+.18,270,.1);break; // укол и яд
   case'tryp':buzz(b,t,180,46,.16,.3,900);break; // бур
   case'mini':tone(b,t,'sine',1900,1200,.03,.12);break;
   case'radio':tone(b,t,'sine',3300,2300,.03,.14);break; // игла
   case'eugl':noise(b,t,'highpass',5000,0,.7,.07,.2);break}}, // ожог от луча
 guard(t,o,p){const b=bus(p,.1);tone(b,t,'sine',300,170,.07,.45);noise(b,t,'lowpass',520,200,.7,.05,.35)},
 dodge(t,o,p){noise(bus(p,.2),t,'bandpass',1200,3600,2,.14,.9,.02)},
 // Радиолярия: восемь игл — быстрый перебор калимбы
 volley(t,o,p){for(let i=0;i<8;i++)bell(bus(cl(p+(i-3.5)*.16,-1,1),.4),t+i*.017,PENT[3+i],.1,.22);noise(bus(p,.2),t,'highpass',2500,0,.7,.08,.18)},
 death(t,o,p){if(o.mini){const b=bus(p,.3);noise(b,t,'highpass',2000,0,.7,.06,.28);bub(b,t+.02,900,.2);return}
  const b=bus(p,.35);noise(b,t,'lowpass',2600,200,.7,.35,.75);tone(b,t,'sine',140,38,.4,.75);for(let i=0;i<7;i++)bub(b,t+R(.03,.4),R(300,1300),R(.12,.2));
  const f=VOICE[o.k]||800;cry(bus(p,.9),t+.02,f,f*.4,.45,.1)},
 hatch(t,o,p){const b=bus(p,.5);for(let i=0;i<2;i++)tone(b,t+i*.09,'sine',1500,2600,.06,.18,.005)},
 // замах — у каждого свой
 wind(t,o,p){const b=bus(p,.3);switch(o.k){
  case'eugl':noise(b,t,'bandpass',700,1400,1.5,.06,.35,.2);break; // копит заряд — тихий вдох, без тона
  case'volvox':tone(b,t,'triangle',260,150,.2,.16);break; // приседает
  case'radio':noise(b,t,'bandpass',600,1900,2,.05,.7,.2);break; // вдох
  case'slime':for(let i=0;i<3;i++)bub(b,t+i*.07,R(170,240),.14,.09);break; // бульканье
  case'phage':tone(b,t,'sine',900,700,.03,.08);tone(b,t+.1,'sine',1000,800,.03,.08);break}},
 // Вольвокс: взлёт, дочка наружу, приземление, скок дочки, дочка лопнула
 jump(t,o,p){const b=bus(p,.25);tone(b,t,'sine',170,520,.28,.32,.01);tone(b,t,'triangle',340,1040,.28,.08,.01)},
 kidOut(t,o,p){const b=bus(p,.15);bub(b,t,R(380,480),.18);noise(b,t,'lowpass',900,300,.7,.03,.2)},
 land(t,o,p){const k=o.k||1,b=bus(p,.3);tone(b,t,'sine',130,45,.4,.8*k);noise(b,t,'lowpass',600,120,.7,.3,.5*k);noise(bus(p,.5),t,'bandpass',900,300,1,.6,.5*k,.05)},
 bounce(t,o,p){const b=bus(p,.1),d=R(.85,1.15);tone(b,t,'sine',150*d,80*d,.06,.35);noise(b,t,'lowpass',500*d,200,.7,.04,.35)}, // скок дочки — глухой мягкий шлепок, высота случайная, без нот
 kidPop(t,o,p){const b=bus(p,.2);noise(b,t,'bandpass',1200,500,1,.08,.45);for(let i=0;i<2;i++)bub(b,t+R(0,.08),R(350,600),.1)},
 leap(t,o,p){const b=bus(p,.3);tone(b,t,'sine',420,1500,.22,.2,.01);noise(b,t,'bandpass',800,2600,2,.2,.5,.03)},
 // Голотурия: надувается, плевок, взрыв
 aim(t,o,p){noise(bus(p,.2),t,'bandpass',300,950,2,.1,.7,.6)},
 lob(t,o,p){const b=bus(p,.25);tone(b,t,'sine',260,95,.13,.5);noise(b,t,'lowpass',900,300,.7,.06,.3);tone(b,t+.05,'sine',900,480,.65,.04,.05)},
 boom(t,o,p){const b=bus(p,.35);tone(b,t,'sine',100,36,.55,.9);noise(b,t,'lowpass',1800,150,.7,.4,.7);noise(b,t,'bandpass',2500,1200,.8,.3,.5,.02);for(let i=0;i<4;i++)bub(b,t+R(.1,.4),R(250,800),.12)},
 dash(t,o,p){const b=bus(p,.4);noise(b,t,'bandpass',500,3200,1.5,.25,1,.03);noise(b,t+.25,'bandpass',3000,700,1.5,.25,.7,.01);tone(b,t,'sine',440,880,.3,.14,.03)},
 // Эвглена: стеклянный луч
 beam(t,o,p){const b=bus(p,.15);noise(b,t,'bandpass',2600,900,1.2,.12,.6,.004);noise(b,t,'highpass',4500,0,.7,.04,.18)}, // луч — короткий мягкий «пшш», без звона
 // Кольподелла: укол, глоток, укол-лечение
 jab(t,o,p){tone(bus(p,.2),t,'sine',600,2400,.06,.2)},
 suck(t,o,p){const b=bus(p,.2);noise(b,t,'bandpass',500,1900,7,.16,1.2,.02);tone(b,t,'sine',300,700,.14,.15,.02);bub(b,t+.14,240,.25,.1)},
 heal(t,o,p){const b=bus(p,.6);[69,72,74,77].forEach((m,i)=>bell(b,t+i*.07,m,.14,.6));noise(b,t,'highpass',7000,0,.7,.4,.03,.05)},
 plus(t,o,p){bell(bus(p,.6),t,pick([74,77,79,81,84]),.07,.5)},
 // Слизевик: ростки выскакивают пузырями, последний — большой
 sprout(t,o,p){const b=bus(p,.3),z=o.sz||.6;if(z>=1){bub(b,t,180,.38,.12);noise(b,t,'lowpass',700,200,.7,.12,.3);tone(b,t,'sine',140,70,.12,.4)}else bub(b,t,240+560*z,.16,.06)},
 spray(t,o,p){const b=bus(p,.3);noise(b,t,'highpass',2500,0,.7,.22,.25,.01);for(let i=0;i<3;i++)bub(b,t+R(0,.15),R(900,1800),.08)},
 spit(t,o,p){bub(bus(p,.3),t,300,.3,.12)},
 pass(t,o,p){noise(bus(p,.3),t,'bandpass',400,1100,1,.3,.5,.15)},
 // кнопки и события боя
 ui(t,o){bell(bus(0,.4),t,o.on?74:65,.14,.5)},
 tap(t){bell(bus(0,.3),t,69,.07,.3)},
 tick(t){tone(bus(0,.1),t,'sine',1400,1000,.03,.12)},
 start(t){const b=bus(0,.7);for(const[m,g]of[[38,.3],[45,.22],[50,.16]])tone(b,t,'sine',mf(m),mf(m),2.6,g,.02);bell(b,t+.05,74,.1,1.2);bell(b,t+.17,81,.08,1.2);noise(b,t,'highpass',4000,0,.7,.5,.05,.02)},
 win(t){const b=bus(0,.6);b.connect(dlyIn);[62,65,69,72,76,81].forEach((m,i)=>bell(b,t+i*.11,m,.22,1.4));for(const m of[65,69,72])tone(b,t+.3,'sine',mf(m),mf(m),2.2,.07,.4)},
 lose(t){const b=bus(0,.7);[69,65,62,58].forEach((m,i)=>bell(b,t+i*.24,m,.2,1.6));tone(b,t+.7,'sine',mf(34),mf(34),2.6,.3,.3);tone(b,t+.7,'sine',mf(46),mf(46),2.6,.12,.3)}};
// одинаковые звуки не чаще, чем раз в столько секунд — иначе залп ударов сливается в треск
const GAP={hit:.03,plus:.09,sprout:.018,bounce:.04,guard:.05,dodge:.05,death:.04,tick:.03,tap:.05},last={};
function play(n,o){if(muted||!live()||!FX[n])return;o=o||{};const t=now(),g=GAP[n];if(g){const k=n+(o.key||'');if(last[k]!=null&&t-last[k]<g&&t>=last[k])return;last[k]=t}
 try{FX[n](t+.005,o,o.x==null?0:cl(o.x/240,-.8,.8))}catch(e){}}

// громкость музыки: сам звук и его эхо вместе
function musVol(v,t,tc){for(const[g,k]of[[mus.gain,1],[revM.gain,2]]){g.cancelScheduledValues(t);g.setTargetAtTime(v*k,t,tc)}}
// ---------- запуск ----------
function boot(ctx,clk,quiet){C=ctx;clock=clk||null;const t=now();
 const comp=C.createDynamicsCompressor();comp.threshold.value=-9;comp.knee.value=6;comp.ratio.value=12;comp.attack.value=.003;comp.release.value=.2;comp.connect(C.destination);
 out=G(1,comp);mus=G(0,out);sfx=G(.8,out);
 rev=C.createConvolver();rev.buffer=impulse(3.2,2.4);rev.connect(G(.9,out));revM=G(0,rev); /* эхо музыки — отдельной ручкой, чтобы громкость музыки меняла и его */
 // эхо для калимбы и флейты: повтор через три шага, каждый раз глуше
 dlyIn=G(.3);const d=C.createDelay(1),lp=C.createBiquadFilter(),fb=G(.4);d.delayTime.value=STEP*1.5;lp.type='lowpass';lp.frequency.value=2400;dlyIn.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);d.connect(mus);d.connect(G(.3,revM));
 NB=C.createBuffer(1,C.sampleRate*2,C.sampleRate);{const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 startPad(t);musVol(quiet?0:M.st==='fight'?.3:.42,t,.8);M.next=t+.1;M.n=0;M.pat=null;if(M.st==='fight')M.lp.frequency.value=1400}
// браузер разрешает звук только после первого касания
function unlock(){if(muted)return;if(C){if(!clock&&C.state!=='running'&&C.resume)C.resume().catch(()=>{});return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // на айфоне — играть и при выключенном звонке
 try{boot(new AC())}catch(e){C=null}}
for(const ev of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(ev,unlock,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!C||clock||muted)return;if(document.hidden)C.suspend&&C.suspend();else C.resume&&C.resume().catch(()=>{})});

return{play,unlock,boot,
 get ctx(){return C},
 get muted(){return muted},
 // выключенный звук совсем останавливается — не тратит батарею
 mute(b){muted=!!b;try{localStorage.setItem('bl_mute',muted?'1':'0')}catch(e){}if(muted){if(C&&!clock&&C.suspend)C.suspend()}else unlock()},
 // prep — выбор бойцов, fight — бой, end — исход (win — победа или нет)
 state(st,win){const was=M.st;M.st=st;if(!C)return;const t=now()+.01;
  if(st==='fight'){M.n=Math.ceil(M.n/32)*32;play('start');M.lp.frequency.setTargetAtTime(1400,t,.8);musVol(.3,t,.6)} /* в бою музыка чуть тише — слышнее удары */
  else{M.lp.frequency.setTargetAtTime(1000,t,1.5);musVol(.42,t,1);if(st==='end'&&was==='fight'){play(win?'win':'lose');M.next=t+.25}}},
 // в бою шаг музыки приходит из самого боя — сердце и калимба идут в ногу с ударами даже на ускорении
 step(){if(live()&&M.st==='fight')doStep(now()+.012)},
 // вне боя музыка идёт по своим часам; звать каждый кадр
 // selfClock — у страницы нет своего ритма боя (основная игра): музыка и в бою идёт по своим часам
 selfClock:false,
 pump(){if(!live()||(M.st==='fight'&&!SND.selfClock))return;const t=now();if(M.next<t-.3)M.next=t+.05;while(M.next<t+.13){doStep(M.next);M.next+=STEP}}};
})();
