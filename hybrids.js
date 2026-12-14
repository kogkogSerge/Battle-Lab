// The host keeps its AI. The graft acts on its own rhythm without interrupting
// a leap, resetting a wind-up or borrowing the donor's base damage.
const Hybrids = (() => {
  const stems={
    param:'Туфле', phage:'Фаго', volvox:'Вольво', radio:'Радио', slime:'Слизе',
    tryp:'Трипано', eugl:'Эвгле', holo:'Голо', vamp:'Кольпо'
  }
  const organs={
    param:['туфелька','Чихание','Реснички отбрасывают и оглушают ближайшего врага.'],
    phage:['фаг','Наследственный укол','Заражает врага на 5 с. Если он погибнет, вылупятся два фажонка.'],
    volvox:['вокс','Карманный выводок','Выпускает дочку, которая скачет между врагами и бьёт до трёх раз.'],
    radio:['лярия','Игольница','Выпускает веер из пяти игл в сторону ближайшего врага.'],
    slime:['вик','Мозговая плесень','Под самым сильным врагом вырастает гриб. Оглушение на 1,3 с.'],
    tryp:['сома','Штопор','Выстреливает буром через весь строй. Все на его пути получают урон.'],
    eugl:['глена','Третий глаз','Стреляет лучом в самого дальнего врага.'],
    holo:['турия','Хвост-крючок','Отращивает и бросает орган в самую плотную группу врагов.'],
    vamp:['делла','Донорство','Высасывает здоровье у самого сытого врага и лечит самого раненого союзника.']
  }
  // The reaction belongs to the pair, whichever parent supplied the projectile.
  const reactions=[
    {parents:['phage','volvox'],projectile:'kid',title:'Семейный подряд',
      text:'Дочка заражает всех, в кого попала.',apply(u,v){
        v.inf=Math.max(v.inf||0,3)
        v.infT=u.team
        fx('pop',v.x,bodyY(v),{c:SPR.phage.pal(u.team).neck,life:.4})
      }},
    {parents:['radio','slime'],projectile:'needle',title:'Грибной дождь',
      text:'Из игл растут грибы. Оглушение на 0,7 с.',apply(u,v){
        v.stun=Math.max(v.stun||0,.7)
        fx('sprout',v.x,v.y+4,{team:u.team,life:.82,sz:.83})
      }},
    {parents:['holo','vamp'],projectile:'ball',title:'Скорая помощь',
      text:'Каждое попадание органа лечит союзника на 6.',apply(u,v){healWeakest(v,6)}}
  ]
  function reaction(a,b){
    return reactions.find(r=>r.parents.includes(a)&&r.parents.includes(b))
  }
  function healWeakest(from,amount){
    const allies=S.units.filter(w=>alive(w)&&!w.team&&w.hp>0)
    if(!allies.length)return
    const ally=allies.reduce((a,b)=>a.hp/a.mhp<b.hp/b.mhp?a:b)
    const heal=Math.min(amount,ally.mhp-ally.hp)
    if(heal>0){
      ally.hp+=heal
      fx('plus',from.x,bodyY(from),{tx:ally.x,ty:bodyY(ally),life:.56})
      fx('num',ally.x,ally.y-dims(ally.k).h,{n:Math.round(heal),heal:1,life:1})
    }
  }
  function projectileHit(p,v){
    const before=v.hp
    hit(p.by,v,p.dmg,false)
    const r=p.by?.reaction
    if(r && p.k===r.projectile && before>0 && v.hp<before)r.apply(p.by,v)
  }
  function info(host,gene){
    const [suffix,move,summary]=organs[gene]
    return {name:stems[host]+suffix,move,summary,reaction:reaction(host,gene)}
  }
  const scale=.86
  function spawn(host,gene,x,y,hp){
    const child=mk(host,0,x,y)
    child.born=.56
    child.hp=child.mhp=Math.round(hp*.55)
    child.hybrid=gene
    child.nextGraft=S.t+1.25
    child.reaction=reaction(host,gene)
    child.casts=0
    snd('splice',{x})
    return child
  }

  // The draw transform includes airborne motion and the host's moving anchor.
  // Never use screen geometry for target selection or damage.
  function origin(u){
    const sp=SPR[u.k]
    const [x,y]=u._spr?sp.graftPoint(u._spr._o):[0,-sp.H*.6]
    const s=VSC*scale*organScale(u),angle=sp.graftAngle||0
    const dx=-8*Math.cos(angle)+10*Math.sin(angle)
    const dy=-8*Math.sin(angle)-10*Math.cos(angle)
    return [u.x+(x*sp.K+dx)*s*(sp.mirror?u.f:1),u.y+(y*sp.K+dy)*s-(u.z||0)]
  }
  function trace(u,v,color){
    const [x,y]=origin(u)
    fx('strand',x,y,{tx:v.x,ty:bodyY(v),color,life:.34})
  }
  const attacks={
    phage(u,v){
      trace(u,v,SPR.phage.pal(u.team).neck)
      snd('jab',{x:u.x})
      v.inf=5
      v.infT=u.team
      hit(u,v,3,false)
    },
    volvox(u,v){
      snd('kidOut',{x:u.x})
      launchKid(u,v,6,Math.max(14,u.y-origin(u)[1]))
    },
    eugl(u,v,foes){
      const far=foes.reduce((a,b)=>d2(u,a)>d2(u,b)?a:b)
      const [x,y]=origin(u)
      fx('beam',x,y,{tx:far.x,ty:bodyY(far),team:u.team,life:.42})
      hit(u,far,12,false)
    },
    radio(u,v){
      const x=u.x,y=bodyY(u),angle=Math.atan2(bodyY(v)-y,v.x-x)
      for(let i=-2;i<=2;i++){
        const a=angle+i*.41
        S.proj.push({k:'needle',x,y,vx:295*Math.cos(a),vy:295*Math.sin(a),
          dmg:6,team:u.team,life:.92,by:u})
      }
      fx('burst',x,y,{team:u.team})
    },
    slime(u,v,foes){
      const strong=foes.reduce((a,b)=>K[a.k].atk>K[b.k].atk?a:b)
      fx('sprout',strong.x,strong.y+6,{team:u.team,life:1.2,sz:1.15})
      strong.stun=Math.max(strong.stun||0,1.3)
      hit(u,strong,5,false)
    },
    holo(u,v,foes){
      const cluster=foes.map(a=>foes.filter(b=>d2(a,b)<K.holo.group)).sort((a,b)=>b.length-a.length)[0]
      launchBall(u,cluster,8,Math.max(14,u.y-origin(u)[1]),u.casts%3)
    },
    vamp(u,v,foes){
      const rich=foes.reduce((a,b)=>a.hp>b.hp?a:b)
      trace(u,rich,SPR.vamp.pal(u.team).sip)
      snd('suck',{x:u.x})
      const before=rich.hp
      hit(u,rich,8,false)
      healWeakest(rich,before-Math.max(0,rich.hp))
    },
    param(u,v){
      const a=Math.atan2(v.y-u.y,v.x-u.x)
      fx('spray',u.x,bodyY(u),{a,team:u.team,life:.45})
      trace(u,v,SPR.param.pal(u.team).dark)
      push(v,64*Math.cos(a),64*Math.sin(a))
      v.stun=Math.max(v.stun||0,1)
      hit(u,v,6,false)
    },
    tryp(u,v,foes){
      const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||1
      const x=dx/d,y=dy/d
      const length=Math.min((DR*.91-Math.sign(x)*u.x)/(Math.abs(x)||1e-6),
        (DR*.91-Math.sign(y)*u.y)/(Math.abs(y)||1e-6))
      fx('strand',u.x,bodyY(u),{tx:u.x+x*length,ty:bodyY(u)+y*length,color:'#cc7400',drill:true,life:.38})
      snd('dash',{x:u.x})
      for(const w of foes){
        const a=w.x-u.x,b=w.y-u.y
        if(a*x+b*y>=0 && Math.abs(a*y-b*x)<RV(w.k)+9)hit(u,w,10,false)
      }
    }
  }
  function step(u){
    if(S.t<u.nextGraft||u.stun>0||u.born>0||u.pull||u.hp<=0)return
    const foes=foesOf(u).filter(v=>v.hp>0)
    if(!foes.length)return
    attacks[u.hybrid](u,nearest(u,foes),foes)
    u.nextGraft=S.t+4
    u.graftAt=S.at
    u.casts++
  }
  function drawStrand(g,f,px,py,s,q){
    const dx=LAY.x+f.tx*s-px,dy=LAY.y+f.ty*s-py
    g.save()
    g.translate(px,py)
    g.rotate(Math.atan2(dy,dx))
    const d=Math.hypot(dx,dy)
    g.globalAlpha=1-q*q
    g.strokeStyle=f.color
    g.lineWidth=2*s
    g.lineCap='round'
    g.beginPath()
    for(let i=0;i<=40;i++)g.lineTo(d*i/40,s*Math.sin(i*.65-q*14)*3*Math.sin(Math.PI*i/40))
    g.stroke()
    if(f.drill){
      g.translate(d*Math.min(1,q*1.35),0)
      g.beginPath()
      g.moveTo(-14,-6)
      g.lineTo(9,0)
      g.lineTo(-14,6)
      g.closePath()
      g.fillStyle='#ffefb5'
      g.fill()
      g.lineWidth=1
      g.strokeStyle=INK
      g.stroke()
    }
    g.restore()
  }
  return {info,spawn,step,scale,drawStrand,projectileHit}
})()
