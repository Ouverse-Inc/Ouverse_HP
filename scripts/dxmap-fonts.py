# 使う字だけの woff2 を作る。dxmap-fonts.mjs --make が、字の一覧（JSON）を渡して呼ぶ。
# 元の名前「Plex」は OFL の予約名で、切り出しは改変に当たるので、名前を OV Sans JP / OV Archivo / OV Hand に変える
import json, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

src, out, plan = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8'))

def save(font, text, features, family, style, name):
    o = subset.Options()
    o.flavor, o.layout_features, o.hinting = 'woff2', features, False
    o.name_IDs, o.notdef_outline, o.desubroutinize = [0, 1, 2, 3, 4, 6, 13, 14, 16, 17], True, True
    s = subset.Subsetter(o)
    s.populate(text=text)
    s.subset(font)
    names = {1: family, 2: 'Regular', 3: f'{family} {style}', 4: f'{family} {style}', 6: f'{family.replace(" ", "")}-{style}', 16: family, 17: style}
    for r in font['name'].names:
        if r.nameID in names: r.string = names[r.nameID]
    path = f'{out}/{name}.woff2'
    subset.save_font(font, path, o)
    missing = set(text) - {chr(c) for c in TTFont(path).getBestCmap()}
    print(f'{name}  {os.path.getsize(path) / 1024:.1f} KB  {len(set(text))} 字' + (f'  元の書体に無い字: {"".join(sorted(missing))}' if missing else ''))

for f in plan['files']:
    if f.get('hand'):
        save(TTFont(f'{src}/KleeOne-Regular.ttf'), f['text'], ['palt', 'ccmp'], 'OV Hand', 'Regular', f['name'])
    elif f['weight'] is None:
        v = instancer.instantiateVariableFont(TTFont(f'{src}/Archivo.ttf'), {'wdth': (112, 112, 125), 'wght': (400, 400, 600)})
        save(v, f['text'], ['kern', 'tnum', 'lnum', 'ccmp'], 'OV Archivo', 'Regular', f['name'])
    else:
        save(TTFont(f'{src}/IBMPlexSansJP-{f["weight"]}.ttf'), f['text'], ['palt', 'kern', 'halt', 'ccmp', 'locl'], 'OV Sans JP', f['weight'], f['name'])
