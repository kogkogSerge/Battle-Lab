// One experiment lives for the lifetime of the page.
window.EVO = new URLSearchParams(location.search).has('classic') ? null : (() => {
  const stages = [
    ['Первая культура', ['param','volvox'], .68],
    ['Дальний обстрел', ['eugl','holo'], 1],
    ['Заражение', ['phage','slime','volvox'], .95],
    ['Прорыв', ['phage','param','radio','eugl'], .92],
    ['Симбиоз', ['vamp','radio','holo','slime'], 1.12],
    ['Королева Вольвоксов', ['volvox','eugl','vamp'], 1.18]
  ]
  const notes=[
    'Оба образца выжили. В отчёте оставили одного. На второго нет ставки.',
    'Генетик уволился. Его подпись продолжает расти.',
    'Вскрытие пришлось перенести. Пациент проводит его сам.',
    'В пробе обнаружена совесть. После центрифуги больше не обнаружена.',
    'Королева просит вернуть детей. Юристы рекомендуют не отвечать.'
  ]
  const traits = {
    bite:['Интерфейсоед','Съедает кнопку скорости до конца опыта. Взамен каждый бой начинается с 5 дополнительных единиц энергии.'],
    cross:['Коллективное отцовство','После первой гибели взрослого вылупится гибрид с двумя приёмами. Родителей выбираешь ты.'],
    shell:['Мембрана','+25% здоровья всей колонии'],
    power:['Хищник','+20% урона от атак'],
    blood:['Вампиризм','Атаки возвращают 20% урона в виде здоровья'],
    armor:['Панцирь','На 18% меньше урона от атак'],
    energy:['Метаболизм','Энергия копится на 45% быстрее'],
    reserve:['Запас','Начинаешь каждый бой с 6 энергии'],
    hunt:['Добивание','+60% урона по целям ниже 40% здоровья'],
    fury:['Бешенство','Раненые ниже половины сил бьют в 1,6 раза сильнее'],
    swarm:['Выводок','В начале боя появляются два фажонка'],
    split:['Деление','Первый погибший взрослый оставляет двух фажат'],
    link:['Симбиоз','После гибели врага все свои лечатся на 15%'],
    spore:['Споры','В начале боя все враги отравлены на 4 секунды']
  }
  let level=0, split=false, waves=0, crossed=false, oldSpeed=1
  const genes=new Set(), has=k=>genes.has(k)
  const el=id=>document.getElementById(id)
  const panel=document.createElement('dialog')
  panel.id='evolution'
  panel.oncancel=e=>e.preventDefault()
  document.body.append(panel)
  document.body.classList.add('evolving')
  const classic=document.createElement('a')
  classic.href='?classic'
  classic.textContent='Классика'
  document.querySelector('.bar').append(classic)
  function place(keys,team){
    const sign=team?-1:1
    keys.forEach((k,i)=>{
      const x=(i-(keys.length-1)/2)*(keys.length===2?140:86)
      const u=mk(k,team,x,35+sign*(BACK(k)?110:72))
      u.f=x>0?-1:1
      u.queen=team===1 && level===5 && i===0
      const scale=team?stages[level][2]*(u.queen?2.9:1):has('shell')?1.25:1
      u.hp=u.mhp=Math.round(u.hp*scale)
    })
  }
  function prepare(){
    split=false
    crossed=false
    waves=0
    if(Incubator.trial)return Incubator.prepareTrial()
    S.enemy=stages[level][1]
    place(S.pick,0)
    place(S.enemy,1)
  }
  function pair(x,y,team){
    for(const dx of [-24,24]){
      const u=mk('mini',team,cl(x+dx,-165,165),y)
      u.born=.45
      u.pop=1
    }
  }
  function start(){
    if(has('swarm'))pair(0,58,0)
    if(has('spore'))for(const u of S.units)if(u.team)u.pois=4
  }
  function onDeath(u){
    if(!u.team && !K[u.k].mini && !crossed && has('cross')){
      crossed=true
      Incubator.hatch(u.x,u.y)
    }
    if(u.team && has('link')){
      for(const v of S.units)if(!v.team && alive(v)){
        v.hp=Math.min(v.mhp,v.hp+.15*v.mhp)
        fx('plus',v.x,v.y,{tx:v.x,ty:v.y-70,life:.8})
      }
    }
    if(!u.team && !K[u.k].mini && !split && has('split')){
      split=true
      pair(u.x,u.y,0)
    }
  }
  function damage(a,v,m){
    if(!v.team && has('armor'))m*=.82
    if(a && !a.team){
      if(has('power'))m*=1.2
      if(has('hunt') && v.hp<v.mhp*.4)m*=1.6
      if(has('fury') && a.hp<a.mhp*.5)m*=1.6
      if(has('blood') && alive(a))a.hp=Math.min(a.mhp,a.hp+.2*Math.min(v.hp,m))
    }
    return m
  }
  function tick(){
    if(level!==5 || waves>=3 || S.t<5+waves*7)return
    const queen=S.units.find(u=>u.queen && alive(u))
    if(queen){
      waves++
      pair(queen.x,queen.y,1)
      snd('hatch',{x:queen.x})
    }
  }
  function pick(k){
    if(level)return
    Incubator.reset()
    const i=S.pick.indexOf(k)
    if(i>=0)S.pick.splice(i,1)
    else {
      if(S.pick.length===2)S.pick.shift()
      S.pick.push(k)
    }
    S.units=S.units.filter(u=>u.team)
    place(S.pick,0)
    ui()
  }
  function hud(){
    const prep=S.st==='prep'
    const trial=Incubator.trial
    el('labBack').hidden=!trial
    classic.hidden=!prep || level>0 || !!trial
    el('bGo').hidden=!prep
    el('bGo').disabled=S.pick.length<2
    el('score').textContent='Бой '+(level+1)+' / 6  ·  '+stages[level][0]
    const warning=S.st==='fight' && S.units.some(u=>u.team && alive(u) && (u.aim>0 || u.windT>0)) && CARDS.state.e>=3
    if(warning){
      el('hudT').innerHTML='<b>Враг готовит атаку · Шок!</b>'
    }
    if(S.st==='fight' && S.t>40)el('hudT').innerHTML='<b>Среда истощена · все теряют силы</b>'
    if(trial)el('score').textContent='Проба · '+Hybrids.info(...trial.pair).name
    const child=trial?.child||S.units.find(u=>u.hybrid)
    if(S.st==='fight' && child && child.alive && S.t<40 && !warning && !CARDS.hint()){
      const {name,move}=Hybrids.info(child.k,child.hybrid)
      const wait=Math.max(0,Math.ceil(child.nextGraft-S.t))
      el('hudT').innerHTML=(trial?'':'<b>'+name+'</b> · ')+move+(S.at-child.graftAt<.85?'!':' · '+wait+' с')
    }
    if(prep){
      Incubator.updateLaunch(!trial && (!level||has('cross')))
      el('hudT').innerHTML=level===0?'<b>Выбери двух бойцов · '+S.pick.length+'/2</b><br>Твоя колония внизу':
        level===5?'<b>Победи королеву</b><br>Она зовёт рой на 5, 12 и 19 секунде':
        '<b>Колония восстановлена</b><br>Твои бойцы внизу'
      for(const d of document.querySelectorAll('.rc'))d.hidden=level>0&&!S.pick.includes(d.dataset.k)
      el('genes').textContent=[...genes].map(k=>traits[k][0]).join(' · ')
    }
  }
  function choice(name,desc,action){
    const b=document.createElement('button')
    b.innerHTML='<strong>'+name+'</strong><span>'+desc+'</span>'
    b.onclick=()=>{
      if(!panel.open)return
      panel.close()
      action()
      prep()
      layout()
    }
    panel.append(b)
  }
  function finish(win){
    closeCard()
    const done=!win||level===5
    panel.innerHTML='<small>ЭКСПЕРИМЕНТ · '+(level+1)+' / 6</small><h2>'+
      (done?(win?'Королева побеждена!':'Колония погибла'):'Выбери награду')+'</h2>'
    if(done){
      panel.insertAdjacentHTML('beforeend','<p>Побед '+(level+Number(win))+' из 6</p><p>'+S.pick.map(k=>K[k].n).join(' · ')+'</p><p>'+el('genes').textContent+'</p>')
      choice('Новый эксперимент','Выбрать стартовую пару',()=>{
        level=0
        if(has('bite')){
          el('bSp').hidden=false
          S.spd=oldSpeed
        }
        genes.clear()
        Incubator.reset()
        S.pick=S.pick.slice(0,2)
      })
    }else{
      const draw=pool=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]
      panel.insertAdjacentHTML('beforeend','<p>'+notes[level]+'</p>')
      const pool=Object.keys(traits).filter(k=>!has(k)&&k!=='cross'&&k!=='bite')
      if(S.pick.length<4){
        const k=draw(ROST.filter(k=>!S.pick.includes(k)))
        choice('+ '+K[k].n,'В колонию · '+K[k].t,()=>{S.pick.push(k);level++})
      }
      for(let i=S.pick.length<4?2:3;i>0;i--){
        const k=i===1 && level===0?'cross':i===1 && level===1?'bite':draw(pool)
        choice(...traits[k],()=>{
          if(k==='bite'){
            oldSpeed=S.spd
            S.spd=1
            el('bSp').hidden=true
            snd('suck',{x:0})
          }
          genes.add(k)
          level++
        })
      }
      panel.insertAdjacentHTML('beforeend','<p>Далее · '+stages[level+1][0]+'</p>')
    }
    panel.showModal()
  }
  function floor(g,t){
    g.save()
    g.translate(LAY.x,LAY.y)
    g.scale(LAY.R/DR,LAY.R/DR)
    for(let i=0;i<34;i++){
      const a=i*2.4,r=170+8*Math.sin(i+t*.45)
      const x=Math.cos(a)*r,y=Math.sin(a)*r
      g.strokeStyle=level===5?'#920c5140':'#29658138'
      g.lineWidth=1.4
      g.beginPath()
      g.moveTo(x,y)
      for(let j=1;j<10;j++){
        const d=r-j*4,q=a+.04*Math.sin(t*.8+j*.4+i)
        g.lineTo(Math.cos(q)*d,Math.sin(q)*d)
      }
      g.stroke()
      g.fillStyle=level===5?'#ce256959':'#3aa98d52'
      g.beginPath()
      g.arc(x,y,2+i%4,0,Math.PI*2)
      g.fill()
    }
    g.restore()
  }
  return {floor,prepare,start,onDeath,damage,tick,pick,hud,finish,has}
})()
