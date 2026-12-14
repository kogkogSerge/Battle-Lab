// The preview is independent of the live team. Apply explicitly, or take it
// into an isolated test fight before the first encounter.
const Incubator = (() => {
  const el=id=>document.getElementById(id)
  let panel, launch, preview, selected=1, trial=null, candidate, allowed
  let pair=null
  const swapIcon='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-5-5M21 16H4l5 5"/></svg>'
  const bottle='<svg width="25" height="25" viewBox="0 0 28 28" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round" stroke-linecap="round"><path fill="#f3fffe" d="M10 3h8v8l7 11q1 3-2 3H5q-3 0-2-3l7-11Z"/><path d="M9 3h10"/><path fill="#69e1bd" stroke="none" d="M8.8 15q3-3 6-.6t4.8 1.2L24 23q0 1-2 1H5l-.8-.9Z"/><circle cx="12" cy="19" r="1.3"/><circle cx="17.5" cy="16.5" r=".7"/></svg>'
  function install(){
    launch=document.createElement('button')
    launch.id='labLaunch'
    launch.onclick=()=>open()
    el('roster').append(launch)
    panel=document.createElement('dialog')
    panel.id='incubator'
    panel.setAttribute('aria-labelledby','lab-title')
    panel.innerHTML=`
      <header><h2 id="lab-title">Инкубатор</h2><button id="labRoll">Случайная пара</button>
        <button id="labClose" aria-label="Закрыть">×</button></header>
      <section class="slide">
        <span id="accession"></span><span class="live">● ЖИВ</span>
        <canvas id="specimen" width="640" height="320"></canvas>
        <b id="species" aria-live="polite"></b>
      </section>
      <div id="labTrait"></div>
      <div id="anomaly" hidden></div>
      <div class="parents">
        <button id="labBody"></button>
        <button id="labSwap" aria-label="Поменять родителей местами">${swapIcon}</button>
        <button id="labDonor"></button>
      </div>
      <div id="samples"></div>
      <p id="labNote"></p>
      <footer><button id="labTry">Пробный бой</button><button class="hot" id="labApply"></button></footer>`
    document.body.append(panel)
    el('labClose').onclick=()=>panel.close()
    el('labSwap').onclick=()=>{candidate.reverse();refresh()}
    el('labBody').onclick=()=>{selected=0;updateSlots()}
    el('labDonor').onclick=()=>{selected=1;updateSlots()}
    el('labTry').onclick=()=>{
      panel.close()
      trial={pair:candidate.slice(),speed:S.spd}
      prep()
      fight()
      layout()
    }
    el('labApply').onclick=()=>{
      panel.close()
      pair=candidate.slice()
      if(!EVO.has('cross'))S.pick=pair.slice()
      snd('splice',{x:0})
      prep()
      layout()
    }
    const back=document.createElement('button')
    back.id='labBack'
    back.hidden=true
    back.textContent='В инкубатор'
    back.onclick=()=>{if(trial)endFight(false,true)}
    document.querySelector('.bar').prepend(back)
  }
  function defaultPair(){
    const a=pair||S.pick
    const body=a[0]||'phage'
    return [body,a[1]||ROST.find(k=>k!==body)]
  }
  function updateLaunch(canSelect){
    launch.hidden=!canSelect
    if(launch.hidden)return
    const cross=EVO.has('cross')
    launch.classList.toggle('configured',cross)
    const label=cross?Hybrids.info(...defaultPair()).name:'Инкубатор'
    launch.innerHTML=bottle+'<span>'+label+'<small>'+(cross?'Сменить родителей':'Скрестить пару')+'</small></span>'
  }
  function updateSlots(){
    const [a,b]=candidate
    el('labBody').innerHTML='<small>Тело</small>'+K[a].n
    el('labDonor').innerHTML='<small>Орган</small>'+K[b].n
    el('labBody').setAttribute('aria-pressed',selected===0)
    el('labDonor').setAttribute('aria-pressed',selected===1)
    for(const choice of el('samples').querySelectorAll('[data-k]')){
      const index=candidate.indexOf(choice.dataset.k)
      choice.setAttribute('aria-pressed',index===selected)
      choice.classList.toggle('other',index===1-selected)
    }
  }
  function refresh(report){
    const [k,gene]=candidate
    const {name,move,summary,reaction}=Hybrids.info(k,gene)
    const id=ROST.indexOf(k)*(ROST.length-1)+ROST.filter(j=>k!==j).indexOf(gene)+1
    el('accession').textContent='№ '+String(id).padStart(3,'0')
    el('species').textContent=name
    el('labTrait').innerHTML='<strong>'+move+'</strong> · '+summary+' <b>Раз в 4 с.</b>'
    el('anomaly').hidden=!reaction
    el('anomaly').innerHTML=reaction?'<b>'+reaction.title+'</b> · '+reaction.text:''
    el('labNote').textContent=report || (EVO.has('cross')?
      'Вылупится после первой гибели взрослого. Здоровье — 55% от выбранного тела.':
      'В забеге нужен ген «Коллективное отцовство». Он появится после первой победы.')
    el('labNote').classList.toggle('report',!!report)
    preview={k,hybrid:gene,team:0,f:1,dist:0,kids:2,hp:1,mhp:1,atkT:0,hurtT:0,cd1:0,cd2:0,
      x:0,y:0,lastHit:0,graftAt:S.at}
    updateSlots()
    snd('tap')
  }
  function open(report,previous){
    if(S.st!=='prep')return
    closeCard()
    const cross=EVO.has('cross')
    candidate=previous||defaultPair()
    allowed=cross?S.pick:ROST
    el('labTry').hidden=cross
    el('labApply').textContent=cross?'Сохранить гибрид':'Взять родителей'
    const samples=el('samples')
    samples.replaceChildren()
    samples.style.setProperty('--cols',Math.min(4,allowed.length))
    for(const k of allowed){
      const b=document.createElement('button')
      b.dataset.k=k
      b.append(thumb(k),K[k].n)
      b.onclick=()=>{
        if(k===candidate[1-selected])candidate.reverse()
        else candidate[selected]=k
        refresh()
      }
      samples.append(b)
    }
    const roll=el('labRoll')
    roll.hidden=cross
    if(!cross){
      roll.onclick=()=>{
        const a=rnd1(allowed)
        candidate=[a,rnd1(allowed.filter(k=>k!==a))]
        refresh()
      }
    }
    refresh(report)
    panel.showModal()
    panel.scrollTop=0
  }
  function animate(t){
    if(!panel?.open)return
    const c=el('specimen'),g=c.getContext('2d')
    const h=SPR[preview.k].H*SPR[preview.k].K
    const s=249/(h+16)
    g.clearRect(0,0,c.width,c.height)
    g.save()
    g.translate(328,284)
    g.scale(s,s)
    g.beginPath()
    g.ellipse(0,0,17,3.8,0,0,Math.PI*2)
    g.fillStyle='#15364b1c'
    g.fill()
    if(t-preview.graftAt>4)preview.graftAt=t
    Graft.draw(g,preview,t,2.1/s)
    g.restore()
  }
  function hatch(x,y){
    const [body,gene]=defaultPair()
    const hp=K[body].hp*(EVO.has('shell')?1.25:1)
    return Hybrids.spawn(body,gene,x,y,hp)
  }
  function prepareTrial(){
    S.t=0
    S.enemy=['param','volvox']
    trial.child=Hybrids.spawn(...trial.pair,0,105,K[trial.pair[0]].hp)
    const a=mk('param',1,-55,-34),b=mk('volvox',1,55,-34)
    for(const u of [a,b])u.hp=u.mhp=Math.round(u.hp*.32)
  }
  function trialResult(win,aborted){
    const {pair,speed,child}=trial
    const label=aborted?'Проба остановлена':win?'Проба пройдена':'Проба не удалась'
    const notes={
      param:'У чиха свой пульс.',
      phage:'Анализ на родство заразен.',
      volvox:'Пособие начислено на всю чашку.',
      radio:'Иглы извлекли. Пациента пока нет.',
      slime:'Грибницу признали отдельным отделом.',
      tryp:'Пробка была частью черепа.',
      eugl:'Третий глаз опознал лаборанта.',
      holo:'Сердце доставлено. Получатель взорвался.',
      vamp:'Согласие донора получили задним числом.'
    }
    const report=label+' · '+Math.ceil(S.t)+' с · '+Hybrids.info(...pair).move+' × '+child.casts+
      (aborted?'':' — '+(win?notes[pair[1]]:'Номер освободился.'))

    trial=null
    S.spd=speed
    el('bSp').textContent='▶ ×'+speed
    // Restore prep only once the current simulation step has finished.
    queueMicrotask(()=>{prep();layout();open(report,pair)})
  }
  return {install,updateLaunch,animate,hatch,prepareTrial,trialResult,
    get trial(){return trial}, reset(){pair=null}}
})()
