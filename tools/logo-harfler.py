"""assets/js/logo-harfler.js dosyasını üretir: logo oluşturucudaki yazıların harf eğrileri.
Yalnızca yazı tipi değişecekse çalıştırılır:
  npm i @fontsource/saira-condensed @fontsource/alfa-slab-one   (geçici bir klasörde)
  pip install fonttools brotli uharfbuzz
  python3 tools/logo-harfler.py <geçici klasör>/node_modules
"""
import io, json, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import BasePen
import uharfbuzz as hb
CH="ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎÛ0123456789.-&'/"
def f(p,ext):
    fs=[]
    for e in ("latin","latin-ext"):
        t=TTFont(f"{sys.argv[1]}/@fontsource/{p}/files/{p}-{e}-{ext}-normal.woff2"); t.flavor=None
        b=io.BytesIO(); t.save(b); fs.append((t,b.getvalue()))
    upm=fs[0][0]['head'].unitsPerEm; k=1000/upm
    out={};hbf=hb.Font(hb.Face(fs[0][1]))
    for c in CH:
        for t,_ in fs:
            cm=t.getBestCmap()
            if ord(c) in cm:
                gs=t.getGlyphSet(); g=gs[cm[ord(c)]]
                class P(BasePen):
                    def __init__(s,x): super().__init__(x); s.d=""
                    def n(s,*pts): return " ".join(f"{round(x*k)} {round(-y*k)}" for x,y in pts)
                    def _moveTo(s,p): s.d+="M"+s.n(p)
                    def _lineTo(s,p): s.d+="L"+s.n(p)
                    def _curveToOne(s,a,b,c): s.d+="C"+s.n(a,b,c)
                    def _qCurveToOne(s,a,b): s.d+="Q"+s.n(a,b)
                    def _closePath(s): s.d+="Z"
                pen=P(gs); g.draw(pen); out[c]=[round(g.width*k),pen.d]; break
        else: print("missing",p,c)
    kern={}
    base=[c for c in CH if ord(c) in fs[0][0].getBestCmap()]
    adv=lambda s:(lambda b:(b.add_str(s),b.guess_segment_properties(),hb.shape(hbf,b,{"kern":True,"liga":False}),sum(x.x_advance for x in b.glyph_positions))[-1])(hb.Buffer())
    one={c:adv(c) for c in base}
    for a in base:
        for b in base:
            d=round((adv(a+b)-one[a]-one[b])*k)
            if abs(d)>=12: kern[a+b]=d
    os2=fs[0][0]['OS/2']; h=getattr(os2,'sCapHeight',0)*k
    H=[-float(b) for a,b in re.findall(r'(-?\d+) (-?\d+)',out['H'][1])]
    return {"cap":max(H),"g":out,"k":kern}
OUT = Path(__file__).resolve().parent.parent / "assets/js/logo-harfler.js"
banner = OUT.read_text(encoding="utf-8").split("(() =>")[0]
data = {"sade": f("saira-condensed", 900), "kolej": f("alfa-slab-one", 400)}
OUT.write_text(banner + "(() => {\n  const data = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ';\n  if (typeof document === "undefined") module.exports = data; else window.LogoHarfler = data;\n})();\n', encoding="utf-8")
