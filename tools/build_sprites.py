#!/usr/bin/env python3
"""Собирает sprites.js для игры из страниц концептов.

Рисунок каждого бойца берётся как есть со страницы concepts/<имя>-anim.html
(весь код до строки «// ---------- состояние»), к нему добавляется адаптер
из tools/sprite_adapters.js — как этот рисунок двигается от состояния бойца в бою.
Поправил рисунок на странице концепта — запусти:  python3 tools/build_sprites.py
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAMES = ['amoeba', 'paramecium', 'phage', 'volvox', 'stentor', 'radiolaria', 'slime', 'trypanosome', 'euglena', 'diatom', 'didinium']
CANVAS = "const c=document.getElementById('c'),g=c.getContext('2d'),TAU=Math.PI*2;"
# точечные правки рисунка: глаза у чужих другие, холста страницы в игре нет
PATCH = {
    'paramecium': [("g.beginPath();g.ellipse(X,Y,r,r*o.blink,o.lean,0,TAU);g.fillStyle=INK;g.fill()",
                    "_sp.eye(g,X,Y,r,r*o.blink,LWR,o.lean)")],
    'trypanosome': [("g.beginPath();g.ellipse(x,y,r,r*o.eye,0,0,TAU);g.fillStyle=INK;g.fill()",
                     "_sp.eye(g,x,y,r,r*o.eye,LWR,0)")],
    'volvox': [("const W=c.width;\n", "")],
    'didinium': [("g.beginPath();g.ellipse(x,y,EYER,EYER*o.blink,0,0,TAU);g.fillStyle=INK;g.fill()",
                  "_sp.eye(g,x,y,EYER,EYER*o.blink,LWR,0)")],
    'euglena': [("mix(COL.chl,'#8FD43A',o.glow)", "mix(COL.chl,_sp.foe?_sp.foeHex('#8FD43A'):'#8FD43A',o.glow)")],
}


def chunk(name):
    html = (ROOT / 'concepts' / f'{name}-anim.html').read_text()
    js = re.search(r'<script>(.*)</script>', html, re.S).group(1)
    js = js[:js.index('// ---------- состояние')].strip()
    assert js.startswith(CANVAS), name
    js = 'let g=null;const TAU=Math.PI*2;' + js[len(CANVAS):]
    for a, b in PATCH.get(name, []):
        assert js.count(a) == 1, (name, a)
        js = js.replace(a, b)
    # глаза рисуются dot() без цвета — у чужих они жёлтые со щелью
    assert js.count('function dot(') == 1, name
    js = js.replace('function dot(', 'function _dot0(')
    js += ("\nfunction dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}"
           "\nfunction setG(x){g=x}\nfunction setLW(x){LWR=x}\n")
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
    (ROOT / 'sprites.js').write_text('\n'.join(out) + '\n')
    print('sprites.js:', (ROOT / 'sprites.js').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
