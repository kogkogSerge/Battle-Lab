#!/usr/bin/env python3
"""Собирает sprites.js для игры из страниц концептов.

Рисунок каждого бойца берётся как есть со страницы concepts/<имя>-anim.html
(весь код до строки «// ---------- состояние»), к нему добавляется адаптер
из tools/sprite_adapters.js — как этот рисунок двигается от состояния бойца в бою.
Поправил рисунок на странице концепта — запусти:  python3 tools/build_sprites.py
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAMES = ['amoeba', 'paramecium', 'phage', 'volvox', 'stentor', 'radiolaria', 'slime', 'trypanosome', 'euglena', 'diatom', 'didinium', 'colpodella']
CANVAS = "const c=document.getElementById('c'),g=c.getContext('2d'),TAU=Math.PI*2;"
# точечные правки рисунка: глаза у чужих другие, холста страницы в игре нет
PATCH = {
    'paramecium': [("g.beginPath();g.ellipse(X,Y,r,r*o.blink,o.lean,0,TAU);g.fillStyle=INK;g.fill()",
                    "_sp.eye(g,X,Y,r,r*o.blink,LWR,o.lean)")],
    'trypanosome': [("g.beginPath();g.ellipse(x,y,r,r*o.eye,0,0,TAU);g.fillStyle=INK;g.fill()",
                     "_sp.eye(g,x,y,r,r*o.eye,LWR,0)")],
    # дальше: лицо поворачивается в три четверти (TURN от -1 до 1), тело не отражается
    'amoeba': [("const front=Math.max(0,dx/600);X+=o.st*front*front*420+o.st*dx*.15;",
                "const front=Math.max(0,dx*FS()/600);X+=FS()*o.st*front*front*420+o.st*dx*.15;"),
               ("g.translate(sl+o.st*90,0);", "g.translate(sl+o.st*90*FS(),0);"),
               ("const fx=o.st*260-211,", "const fx=o.st*260*FS()-211+60*(TURN-1),")],
    'phage': [("dot(EYES[0][0],EYES[0][1],34);dot(EYES[1][0],EYES[1][1],34);",
               "{const HC=P(600,0)[0],FC=(EYES[0][0]+EYES[1][0])/2,ex=x=>HC+(FC-HC)*TURN+(x-FC)*(1-.14*Math.abs(TURN));dot(ex(EYES[0][0]),EYES[0][1],34);dot(ex(EYES[1][0]),EYES[1][1],34)}"),
              ("{const b=NEEDLE.b,t=NEEDLE.tip,", "g.save();{const HC=P(600,0)[0];g.translate(HC,0);g.scale(TURN,1);g.translate(-HC,0)}{const b=NEEDLE.b,t=NEEDLE.tip,"),
              ("g.fillStyle=COL.needle;g.fill();strokeNow();\n}", "g.fillStyle=COL.needle;g.fill();strokeNow();\n}g.restore();"),
              # в игре Фаг без чёрных теней на теле и ногах
              ("hp([Nx,Ny,shd[2]+Nx*H[0]+Ny*H[1]]);g.fillStyle=INK;g.fill();", ""),
              ("hp(SH.rings[k]);g.fillStyle=INK;g.fill();", ""),
              ("hp(SH.plate);g.fillStyle=INK;g.fill();hp(SH.plateR);g.fill();", ""),
              ("hp(SH.head);g.fillStyle=INK;g.fill();g.beginPath();SH.needle.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill();", ""),
              ("hp(SH.collar);g.fillStyle=INK;g.fill();", "")],
    'volvox': [("const W=c.width;\n", ""),
               ("dot(-87,-211,29,31);dot(123,-211,29,31);", "dot(fxs(-87,18,70),-211,29,31);dot(fxs(123,18,70),-211,29,31);"),
               ("g.moveTo(-20,-186);g.lineTo(50,-186);", "g.moveTo(fxs(-20,18,70),-186);g.lineTo(fxs(50,18,70),-186);")],
    'stentor': [("dot(e[0]-72,e[1],33);dot(e[0]+72,e[1],33)", "dot(fxs(e[0]-72,e[0],30),e[1],33);dot(fxs(e[0]+72,e[0],30),e[1],33)")],
    'radiolaria': [("cr(FACE.map(([x,y])=>[x*k,y*k]),true);g.fillStyle=COL.face;g.fill();dot(-86.5,-17,37.5);dot(89.5,-17,37.5)",
                    "cr(FACE.map(([x,y])=>[fxs(x*k,0,60),y*k]),true);g.fillStyle=COL.face;g.fill();dot(fxs(-86.5,0,60),-17,37.5);dot(fxs(89.5,0,60),-17,37.5)")],
    'slime': [("{const[ex,ey]=cp([x,y]);dot(ex,ey,r)}", "{const[ex,ey]=cp([SFX(x),y]);dot(ex,ey,r)}"),
              ("const ma=cp([MOUTH_X-33,MOUTH_Y+4]),mb=cp([MOUTH_X+33,MOUTH_Y+4]),mm=cp([MOUTH_X,MOUTH_Y-8]);",
               "const ma=cp([SFX(MOUTH_X-33),MOUTH_Y+4]),mb=cp([SFX(MOUTH_X+33),MOUTH_Y+4]),mm=cp([SFX(MOUTH_X),MOUTH_Y-8]);")],
    'euglena': [("mix(COL.chl,'#8FD43A',o.glow)", "mix(COL.chl,_sp.foe?_sp.foeHex('#8FD43A'):'#8FD43A',o.glow)"),
                ("for(const[x,y,r]of EYES)dot(x,y,r)", "for(const[x,y,r]of EYES)dot(fxs(x,14,35),y,r)"),
                ("{const r=SPOT[2]*o.spot;", "{const SX=fxs(SPOT[0],14,35),r=SPOT[2]*o.spot;")],
    'diatom': [("function eyeB(x,y,r,k){g.beginPath();g.ellipse(x,y,r,r*k,0,0,TAU);g.fillStyle=INK;g.fill()}",
                "function eyeB(x,y,r,k){_sp.eye(g,x,y,r,r*k,LWR,0)}")],
    'colpodella': [("g.beginPath();g.ellipse(h[0]+fx(ex),h[1]+ey*h[2],er,er*(o.blink??1),0,0,TAU);g.fillStyle=INK;g.fill()",
                    "_sp.eye(g,h[0]+fx(ex),h[1]+ey*h[2],er,er*(o.blink??1),LWR,0)")],
    'didinium': [("g.beginPath();g.ellipse(x,y,EYER,EYER*o.blink,0,0,TAU);g.fillStyle=INK;g.fill()",
                  "_sp.eye(g,fxs(x,0,55),y,EYER,EYER*o.blink,LWR,0)")],
}
# в красном глазке эвглены все SPOT[0] после правки — сдвинутый SX
SPOT_FIX=('euglena',"{const SX=fxs(SPOT[0],14,35),r=SPOT[2]*o.spot;")



def chunk(name):
    html = (ROOT / 'concepts' / f'{name}-anim.html').read_text()
    js = re.search(r'<script>(.*)</script>', html, re.S).group(1)
    js = js[:js.index('// ---------- состояние')].strip()
    assert js.startswith(CANVAS), name
    js = 'let g=null;const TAU=Math.PI*2;' + js[len(CANVAS):]
    for a, b in PATCH.get(name, []):
        assert js.count(a) == 1, (name, a)
        js = js.replace(a, b)
    if name == SPOT_FIX[0]:
        i = js.index(SPOT_FIX[1]); j = js.index('}}', i)
        js = js[:i] + js[i:j].replace('SPOT[0]', 'SX').replace('fxs(SX,14,35)', 'fxs(SPOT[0],14,35)') + js[j:]
    # глаза рисуются dot() без цвета — у чужих они жёлтые со щелью
    assert js.count('function dot(') == 1, name
    js = js.replace('function dot(', 'function _dot0(')
    turn_decl = '' if 'let TURN=' in js else 'let TURN=1;'
    js += ("\nfunction dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}"
           "\nfunction setG(x){g=x}\nfunction setLW(x){LWR=x}"
           "\n// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)"
           "\n" + turn_decl + "function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}\n")
    return js


def adapters():
    src = (ROOT / 'tools' / 'sprite_adapters.js').read_text()
    parts = re.split(r'^//@@ (\w+)\s*$', src, flags=re.M)
    return {parts[i]: parts[i + 1].strip() for i in range(1, len(parts), 2)}


def main():
    ad = adapters()
    out = ['// sprites.js — собран tools/build_sprites.py из concepts/*-anim.html и tools/sprite_adapters.js.',
           '// Руками не править: правки рисунка — на страницах концептов, правки движения в бою — в адаптерах.',
           "'use strict';", (ROOT / 'tools' / 'sprite_base.js').read_text().strip()]
    for n in NAMES:
        out.append(f'\n// ===== {n} (concepts/{n}-anim.html) =====\n(()=>{{\n{chunk(n)}\n// --- в бою ---\n{ad[n]}\n}})();')
    # каждому спрайту — его имя: по нему base выбирает тон команды
    import re as _re
    js = _re.sub(r"SPR\.(\w+)=_sp\.make\(\{", lambda m: "SPR.%s=_sp.make({id:'%s'," % (m.group(1), m.group(1)), '\n'.join(out))
    (ROOT / 'sprites.js').write_text(js + '\n')
    print('sprites.js:', (ROOT / 'sprites.js').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
