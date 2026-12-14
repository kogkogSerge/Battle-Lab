// Карточки управления боем. Бойцы дерутся сами, игрок влияет на бой картами внизу.
// Энергия копится со временем боя; в руке 4 карты из колоды в 8; сыгранная уходит под низ колоды
// (джокер — нет: он лежит под чашей до конца боя). Тап по карте — и она сразу срабатывает: целиться не нужно.
// Подключение к index.html: CARDS.reset() в prep/fight, CARDS.tick(dt) в tick, CARDS.mod() в hit,
// CARDS.drawFloor()/CARDS.drawTop() в кадре, CARDS.tapField() в касании поля, CARDS.hint() в сообщении.
(()=>{
// Старый ярлык может загрузить новые карты до обновления страницы.
const EVO=window.EVO ?? null;
const EMAX=10,ERATE=1/2.2,E0=3; // энергия: максимум, сколько в секунду боя, сколько на старте
const IC={
 rage:'<path d="M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9Z"/>',
 film:'<path d="M12 2 20 5v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5Z"/>',
 shock:'<path d="M13 1 4 14h6l-2 9 10-14h-6Z"/>',
 poison:'<path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13Z"/><circle cx="10" cy="15" r="1.6" fill="#fff"/><circle cx="14" cy="17.5" r="1.1" fill="#fff"/>',
 acid:'<ellipse cx="12" cy="17" rx="10" ry="4.5"/><circle cx="8" cy="9" r="2.4"/><circle cx="15" cy="6" r="1.8"/><circle cx="13" cy="11.5" r="1.3"/>',
 heal:'<circle cx="12" cy="13" r="8"/><path d="M12 9v8M8 13h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M12 5c0-2 2-3 4-3" stroke="#14112B" stroke-width="1.6" fill="none"/>',
 blood:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/><path d="M9 14h6M12 11v6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
 skin:'<path d="M4 6c3-3 13-3 16 0v6c0 5-4 8-8 10-4-2-8-5-8-10Z"/><path d="M8 9h8M8 13h8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'};
// все карты действуют на весь отряд или на всех врагов разом: целиться не нужно, бойцы перемешаны
// on: own — на всех своих, foe — на всех врагов, joker — на весь бой
const DEF={
 rage:  {n:'Ярость',  on:'own', c:4,col:'#FF7A59',d:'Все твои 5 с бьют в 1,5 раза сильнее'},
 film:  {n:'Плёнка',  on:'own', c:3,col:'#7FD3FF',d:'Каждого твоего покрывает плёнка: гасит 25 урона, 8 с'},
 heal:  {n:'Питание', on:'own', c:4,col:'#FFB13D',d:'Все твои восстанавливают четверть сил'},
 shock: {n:'Шок',     on:'foe', c:4,col:'#FFE14D',d:'Все враги оглушены на 1,5 с, замахи срываются'},
 poison:{n:'Яд',      on:'foe', c:3,col:'#9BE15D',d:'Все враги теряют 4 силы в секунду 6 с'},
 acid:  {n:'Кислотный дождь',on:'foe',c:5,col:'#C6F04A',d:'4 с с неба капает кислота: все враги теряют 7 сил в секунду'},
 blood: {n:'Кровопийцы',on:'joker',c:4,col:'#F57AA4',d:'Джокер на весь бой: твои лечатся на четверть нанесённого урона'},
 skin:  {n:'Толстокожие',on:'joker',c:4,col:'#B9A6FF',d:'Джокер на весь бой: твои получают на четверть меньше урона'}};
const ALL=Object.keys(DEF);
const C={e:E0,deck:[],hand:[],jok:[],sel:-1,acid:[],rings:[],drag:null};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
if(EVO){
 DEF.film.d='Самый раненый получает щит на 40 урона на 8 с'
 DEF.heal.d='Самый раненый восстанавливает 45% здоровья'
 DEF.shock.d='Оглушает на 0,5 с. При срыве атаки — на 3 с'
 DEF.shock.c=3
}
function reset(){C.e=Math.min(EMAX,(EVO?.has('reserve')?6:E0)+(EVO?.has('bite')?5:0));C.deck=shuffle(ALL.slice());C.hand=EVO?['shock','film','heal']:C.deck.splice(0,4);tip='';C.jok=[];C.sel=-1;C.acid=[];C.rings=[];C.drag=null;C.rain=0;C.drops=[];C.flash=null;for(const u of S.units){u.rage=0;u.film=0;u.pois=0}render()}
const has=j=>C.jok.includes(j);

// --- урон: ярость, плёнка, джокеры ---
function mod(a,v,m){
 if(EVO)m=EVO.damage(a,v,m);
 if(a&&a.team===0&&a.rage>0)m*=1.5;
 if(v.team===0&&has('skin'))m*=.75;
 if(v.film>0&&v.filmHp>0){const k=Math.min(m,v.filmHp);v.filmHp-=k;m-=k;if(v.filmHp<=0){v.film=0;C.rings.push({x:v.x,y:bodyY(v),t:0,life:.35,r0:RV(v.k)*1.1,r1:RV(v.k)*1.6,col:'#7FD3FF',pop:1})}}
 if(a&&a.team===0&&alive(a)&&has('blood')&&m>0){const h=Math.min(a.mhp-a.hp,m*.25);if(h>0){a.hp+=h;if(Math.random()<.5)fx('plus',a.x+R(-6,6),bodyY(a),{tx:a.x+R(-10,10),ty:bodyY(a)-dims(a.k).h*.5-40,life:.7})}}
 return m}

// --- время боя ---
function tick(dt){if(S.st!=='fight')return;const e0=Math.floor(C.e);C.e=Math.min(EMAX,C.e+dt*ERATE*(EVO?.has("energy")?1.45:1));if(Math.floor(C.e)!==e0)render();
 for(const u of S.units){if(!u.alive)continue;if(u.rage>0)u.rage-=dt;if(u.shockT>0)u.shockT-=dt;if(u.film>0){u.film-=dt;if(u.film<=0)u.filmHp=0}
  if(u.pois>0){u.pois-=dt;u.hp-=4*dt;u.poT=(u.poT||0)-dt;if(u.poT<=0){u.poT=.5;fx('num',u.x+R(-5,5),u.y-dims(u.k).h-6,{n:2,life:.6})}}}
 if(C.rain>0){C.rain-=dt;C.drops=C.drops||[];if(Math.random()<dt*40)C.drops.push({x:R(-DR*.8,DR*.8),y:R(-DR*.4,DR*.8),t:0});
  for(const u of mine(1)){u.hp-=7*dt;u.acT=(u.acT||0)-dt;if(u.acT<=0){u.acT=.5;fx('num',u.x+R(-5,5),u.y-dims(u.k).h-6,{n:4,life:.6})}}}
 if(C.drops){for(const d of C.drops)d.t+=dt;C.drops=C.drops.filter(d=>d.t<.9)}
 if(C.flash)C.flash.t+=dt;
 C.acid=C.acid.filter(p=>p.t<p.life);for(const r of C.rings)r.t+=dt;C.rings=C.rings.filter(r=>r.t<r.life)}

// --- розыгрыш ---
function canPay(i){const k=C.hand[i];return k&&C.e>=DEF[k].c&&S.st==='fight'&&!(DEF[k].on==='joker'&&C.jok.length>=2)}
const mine=t=>S.units.filter(u=>alive(u)&&u.team===t&&u.k!=='decoy');
function ring(u,col,r0,r1,life){C.rings.push({u,x:u.x,y:bodyY(u),t:0,life:life||.45,r0:RV(u.k)*r0,r1:RV(u.k)*r1,col})}
function targets(team){
 const pool=mine(team)
 if(!EVO)return pool
 const priority=u=>team?((u.aim>0||u.windT>0)?-1000:u.stun>0?1000:0)-K[u.k].atk:u.hp/u.mhp
 return pool.sort((a,b)=>priority(a)-priority(b)).slice(0,1)
}
function play(i){const k=C.hand[i],D=DEF[k];if(!canPay(i))return false;
 if(EVO){
   const u=targets(Number(D.on==='foe'))[0]
   if(!u || (k==='heal' && u.hp>=u.mhp))return false
   tip='<b>'+D.n+' → '+K[u.k].n+'</b>'
   if(k==='shock' && (u.aim>0||u.windT>0))tip+=' · Атака прервана!'
 }C.e-=D.c;C.flash={col:D.col,t:0,on:D.on};
 if(k==='rage'){for(const u of mine(0)){u.rage=5;ring(u,D.col,.5,1.5)}snd('wind',{x:0})}
 if(k==='film'){for(const u of targets(0)){u.film=8;u.filmHp=EVO?40:25;ring(u,D.col,1.6,1.1)}snd('guard',{x:0})}
 if(k==='heal'){for(const u of targets(0)){u.hp=Math.min(u.mhp,u.hp+u.mhp*(EVO ? .45 : .25));ring(u,D.col,.4,1.3);fx('plus',u.x,bodyY(u),{tx:u.x,ty:bodyY(u)-dims(u.k).h*.5-50,life:1})}snd('plus',{x:0})}
 if(k==='shock'){for(const u of targets(1)){const duration=EVO?((u.aim>0||u.windT>0)?3:.5):1.5;if(EVO)u.aim=0;u.stun=Math.max(u.stun||0,duration);u.windT=0;u.windFn=null;u.white=.3;u.whiteC='#FFE14D';u.shockT=1.5;ring(u,D.col,.1,1.4,.35)}snd('hit',{x:0,m:12})}
 if(k==='poison'){for(const u of mine(1)){u.pois=6;u.white=.25;u.whiteC='#9BE15D'}snd('spit',{x:0})}
 if(k==='acid'){C.rain=4;snd('spit',{x:0})}
 if(D.on==='joker'){C.jok.push(k);snd('ui',{on:1})}
 if(EVO){render();return true}
 C.hand.splice(i,1);if(D.on!=='joker')C.deck.push(k);if(C.deck.length)C.hand.splice(i,0,C.deck.shift());C.sel=-1;render();return true}

// касание поля: если карта выбрана — разыграть её туда
function toField(cx,cy){const s=LAY.R/DR;return[(cx-LAY.x)/s,(cy-LAY.y)/s]}
function tapField(){return false}

// --- рука ---
let root=null;
function build(){root=document.createElement('div');root.id='hand';root.innerHTML='<div class="en"><div class="enf"></div><span class="enn"></span></div><div class="hc"></div><div class="jk"></div>';document.body.appendChild(root);
 const st=document.createElement('style');st.textContent=`
#hand{position:fixed;left:0;right:0;max-width:460px;margin:0 auto;padding:0 8px;display:none}
#hand .en{position:relative;height:16px;border:1.5px solid var(--ink);border-radius:9px;background:#fff;overflow:hidden;margin:0 2px 7px}
#hand .enf{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7A5CFF,#B07BFF);transition:width .2s}
#hand .en::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1.5px),rgba(20,17,43,.35) calc(10% - 1.5px) 10%)}
#hand .enn{position:absolute;right:6px;top:0;font-size:11px;line-height:13px;font-weight:700;z-index:1}
#hand .hc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#hand .cd{position:relative;background:#fff;border:1.5px solid var(--ink);border-radius:11px;box-shadow:0 3px 0 #9CB8DA;padding:6px 4px 5px;text-align:center;font-size:clamp(9px,2.6vw,12px);line-height:1.1;cursor:pointer;touch-action:none;transition:transform .12s}
#hand .cd .ic{display:block;margin:2px auto 3px}
#hand .cd .co{position:absolute;top:-7px;left:-7px;width:22px;height:22px;border-radius:50%;background:#7A5CFF;color:#fff;border:1.5px solid var(--ink);font-size:12px;line-height:19px;font-weight:700}
#hand .cd .on{display:block;font-size:.8em;color:var(--dim);font-weight:600;margin-top:2px}
#hand .cd.no{opacity:.45}
#hand .cd.sel{transform:translateY(-8px);box-shadow:0 4px 0 #7A5CFF}
#hand .jk{display:flex;gap:6px;justify-content:center;min-height:0;margin-top:6px}
#hand .jk span{display:inline-flex;align-items:center;gap:3px;background:#fff;border:1px solid var(--ink);border-radius:10px;padding:2px 7px;font-size:11px}
#hand .ghost{position:fixed;pointer-events:none;z-index:9;opacity:.85;transform:translate(-50%,-60%) scale(.9)}`;document.head.appendChild(st)}
const ON={own:'всем твоим',foe:'всем врагам',joker:'на весь бой'};
const icn=(k,px)=>`<svg class="ic" viewBox="0 0 24 24" width="${px}" height="${px}" fill="${DEF[k].col==='#FFFFFF'?'#7FB6E8':DEF[k].col}" stroke="${'#14112B'}" stroke-width=".9">${IC[k]}</svg>`;
function render(){if(!root)return;const show=S.st==='fight'||S.st==='end';root.style.display=show?'block':'none';const ro=document.getElementById('roster');if(ro)ro.style.visibility=show?'hidden':'visible';if(!show)return;
 root.style.bottom=ro.style.bottom;
 root.querySelector('.enf').style.width=(C.e/EMAX*100)+'%';root.querySelector('.enn').textContent=Math.floor(C.e)+' / '+EMAX;
 const hc=root.querySelector('.hc');hc.innerHTML='';C.hand.forEach((k,i)=>{const D=DEF[k],d=document.createElement('div');d.className='cd'+(canPay(i)?'':' no')+(C.sel===i?' sel':'');
  d.innerHTML=`<span class="co">${D.c}</span>${icn(k,30)}${D.n}<span class="on">${EVO?({shock:'При срыве · 3 с',film:'Раненому · 40',heal:'Раненому · +45%'})[k]:ON[D.on]}</span>`;d.onpointerdown=e=>down(e,i);hc.appendChild(d)});
 root.querySelector('.jk').innerHTML=C.jok.map(k=>`<span>${icn(k,14)}${DEF[k].n}</span>`).join('')}
// нажал на карту — она сразу срабатывает на весь отряд или на всех врагов
function down(e,i){e.preventDefault();if(S.st!=='fight')return;const k=C.hand[i];if(window.SND)SND.unlock&&SND.unlock();
 showTip(k);if(!canPay(i)){snd('tap');return}play(i);if(EVO)ui()}
let tip='',tipAt=0;function showTip(k){const D=DEF[k];tipAt=performance.now();tip=`<b>${D.n}</b> · ${D.c} энергии<br>${D.d}`+(DEF[k].on==='joker'&&C.jok.length>=2?'<br>под чашей уже два джокера':'');if(typeof ui==='function')ui()}
function hint(){if(S.st!=='fight')return'';return performance.now()-tipAt<2500?tip:''}

// --- рисунок на поле (в координатах чаши) ---
function drawFloor(){if(!C.drops)return;for(const d of C.drops){const q=d.t/.9;if(q<.45){const k=q/.45;g.strokeStyle='#B7E83A';g.lineWidth=2.5;g.beginPath();g.moveTo(d.x,d.y-120*(1-k)-14);g.lineTo(d.x,d.y-120*(1-k));g.stroke()}else{const k=(q-.45)/.55;g.globalAlpha=.7*(1-k);g.fillStyle='#C6F04A';g.beginPath();g.ellipse(d.x,d.y,4+10*k,(4+10*k)/1.6,0,0,TAU);g.fill();g.globalAlpha=1}}}
function drawTop(){const s=LAY.R/DR;g.save();g.translate(LAY.x,LAY.y);g.scale(s,s);
 for(const u of S.units){if(!alive(u))continue;const cy=bodyY(u)+(u.z?-u.z:0),r=RV(u.k);
  if(u.film>0){const a=Math.min(1,u.film/.5);g.globalAlpha=.22*a;g.fillStyle='#BFEAFF';g.beginPath();g.ellipse(u.x,cy,r*1.2,dims(u.k).h*.62,0,0,TAU);g.fill();g.globalAlpha=.9*a;g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.beginPath();g.ellipse(u.x-r*.45,cy-dims(u.k).h*.3,r*.22,r*.1,-.6,0,TAU);g.fillStyle='#fff';g.fill();g.globalAlpha=1}
  if(u.rage>0){const q=(S.at*3+u.id*.3)%1;g.globalAlpha=Math.min(1,u.rage/.4)*(1-q);g.strokeStyle='#FF7A59';g.lineWidth=2.4;g.beginPath();g.ellipse(u.x,u.y,r*(.8+.5*q),r*(.3+.2*q),0,0,TAU);g.stroke();g.globalAlpha=1}
  if(u.stun>0&&u.shockT>0){const top=u.y-dims(u.k).h-10;for(let i=0;i<3;i++){const a=S.at*5+i*TAU/3;g.fillStyle='#FFE14D';g.strokeStyle='#14112B';g.lineWidth=1;const x=u.x+Math.cos(a)*r*.5,y=top+Math.sin(a)*4;g.beginPath();for(let j=0;j<10;j++){const rr=j%2?2.2:5.5,b=j*Math.PI/5-Math.PI/2;g.lineTo(x+Math.cos(b)*rr,y+Math.sin(b)*rr)}g.closePath();g.fill();g.stroke()}}
  if(u.pois>0){g.fillStyle='#9BE15D';for(let i=0;i<3;i++){const q=(S.at*.8+i/3+u.id*.1)%1;g.globalAlpha=1-q;g.beginPath();g.arc(u.x+(i-1)*r*.4,bodyY(u)-q*dims(u.k).h*.6,2.5+q*2,0,TAU);g.fill()}g.globalAlpha=1}}
 for(const R0 of C.rings){if(R0.u&&alive(R0.u)){R0.x=R0.u.x;R0.y=bodyY(R0.u)}const q=Math.min(1,R0.t/R0.life),r=R0.r0+(R0.r1-R0.r0)*(1-(1-q)*(1-q));g.globalAlpha=1-q;if(R0.big){g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(R0.x,R0.y,r,r/1.4,0,0,TAU);g.fill()}g.strokeStyle=R0.col;g.lineWidth=(R0.big?8:4)*(1-q)+.8;g.beginPath();g.ellipse(R0.x,R0.y,r,R0.big?r/1.4:r*.8,0,0,TAU);g.stroke();g.globalAlpha=1}
 g.restore();}

build();
window.CARDS={reset,tick,mod,drawFloor,drawTop,tapField,hint,render,get state(){return C},DEF};
})();
