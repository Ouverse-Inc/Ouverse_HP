# 鉱業・採石業: 岩を満載した巨大な鉱山用ダンプトラック
from kit import *
import kit
from kit import _add
random.seed(7)
base()
S=.152                  # 1m の長さ
def hi(f,*a,**k):
    """軽い版でも丸さを保つ（輪郭を決める車輪だけ）"""
    o=kit.LITE; kit.LITE=False; f(*a,**k); kit.LITE=o
def facet(m,vs,fs,M=None):
    """面ごとに頂点を分け、岩肌の角を丸めずに見せる"""
    if kit.LITE: return _add(m,vs,fs,M)
    for f in fs: _add(m,[vs[i] for i in f],[list(range(len(f)))],M)
def rock(m,c,r,M=None,sub=1,sq=.8):
    """角ばった岩。軽い版では小石を間引く"""
    if kit.LITE and M is None and random.random()<.8: return
    t=bmesh.new(); bmesh.ops.create_icosphere(t,subdivisions=sub,radius=1); j=[random.uniform(.78,1.18) for _ in t.verts]; q=random.random()*6; t.verts.index_update()
    vs=[]
    for v,k in zip(t.verts,j):
        x,y,z=v.co*k; vs.append((c[0]+(x*math.cos(q)-y*math.sin(q))*r,c[1]+(x*math.sin(q)+y*math.cos(q))*r*.85,c[2]+z*r*sq))
    _add(m,vs,[[v.index for v in f.verts] for f in t.faces],M); t.free()
# ---- 階段状に削った岩の斜面（奥）。段ごとに幅を狭め、横から見ても階段に見せる
CX,CY=.0,-.25; EDGE=1.09
LV=[(.87,0,.4,58,186),(1.0,.4,.78,76,172),(1.15,.78,1.14,90,150)]      # 手前の半径・下端・上端・右端の角度・左端の角度
def edge(k,a):
    """段 k の手前の線。円盤の縁で止める"""
    R=LV[k][0]+.022*math.sin(a*9+k*2)+.014*math.sin(a*23+k); x,y=CX+math.cos(a)*R,CY+math.sin(a)*R; h=math.hypot(x,y)
    return (x,y) if h<EDGE-.03 else (x*(EDGE-.03)/h,y*(EDGE-.03)/h)
def push(x,y,d,lim=EDGE):
    """斜面の奥へ d だけ動かす"""
    l=math.hypot(x-CX,y-CY); x+=(x-CX)/l*d; y+=(y-CY)/l*d; g=max(1,math.hypot(x,y)/lim); return x/g,y/g
for k,(R,z0,z1,d0,d1) in enumerate(LV):
    N=int((d1-d0)/2.6); ang=[math.radians(d0+(d1-d0)*i/N) for i in range(N+1)]; n=N+1; rows=[]
    for f,ins,j in((-.04,-.012,.006),(.2,0,.018),(.42,.012,.02),(.56,.018,.02),(.8,.03,.016),(1,.046,.007)):
        row=[]
        for a in ang: x,y=push(*edge(k,a),ins+random.uniform(-j,j)); row.append((x,y,max(0,z0+(z1-z0)*f+random.uniform(-j,j)*.4*(f<1))))
        rows.append(row)
    out=[push(*edge(k,a),2) for a in ang]
    for q in range(5):      # 岩肌。帯ごとに色を変えて地層に見せる
        fs=[]
        for i in range(N): a,b,c,d=i,i+1,n+i+1,n+i; fs+=[[a,b,c],[a,c,d]] if (i+q)%2 else [[a,b,d],[b,c,d]]
        facet('rebar' if (k,q) in((0,2),(1,3),(2,1)) else 'white' if q==4 else 'concrete',rows[q]+rows[q+1],fs)
    _add('white',rows[5]+[(x,y,z1) for x,y in out],[[i,i+1,n+i+1,n+i] for i in range(N)])
    _add('concrete',[(x,y,z0) for x,y in out]+[(x,y,z1) for x,y in out],[[i,i+1,n+i+1,n+i] for i in range(N)])
    for e,s in((0,-1),(N,1)):      # 段の端も岩肌にする
        t=ang[e]; w=V((-math.sin(t)*s,math.cos(t)*s,0)); g=[]
        for r in rows:
            for c in range(6):
                f=c/5; o=0 if c in(0,5) or r is rows[5] else random.uniform(-.004,.03); g.append((r[e][0]+(out[e][0]-r[e][0])*f+w.x*o,r[e][1]+(out[e][1]-r[e][1])*f+w.y*o,r[e][2]))
        for q in range(5): facet('rebar' if (k,q) in((0,2),(1,3),(2,1)) else 'concrete',g[q*6:q*6+12],[v for c in range(5) for v in([c,c+1,c+7],[c,c+7,c+6])])
    for _ in range(30):     # 段に残った岩
        a=math.radians(random.uniform(d0+3,d1-3)); x,y=push(*edge(k,a),random.uniform(.06,.13),1.05); rock(random.choice(['concrete','cream','rebar','steel']),(x,y,z1+.01),random.uniform(.012,.03))
        x,y=push(*edge(k,a),-random.uniform(.02,.06)); rock(random.choice(['concrete','cream','rebar']),(x,y,z0+.01),random.uniform(.012,.034))
# ---- 鉱山用ダンプトラック（前が +x。実物のメートルで組む）
H=-38; D=math.radians(H); T=at(-.1-math.cos(D)*2.1*S,-.22-math.sin(D)*2.1*S,.004,H,S)
def wheel(x,y,r,w,lugs=22):
    W=T@Matrix.Translation((x,y,r))@Matrix.Rotation(math.pi/2,4,'X')
    hi(lathe,'dark',[(r*.52,-w*.34),(r*.56,-w*.48),(r*.88,-w*.5),(r*.97,-w*.4),(r*.97,w*.4),(r*.88,w*.5),(r*.56,w*.48),(r*.52,w*.34)],36,W)
    for k in range(lugs):
        for s in(-1,1): box('dark',(0,0,0),(r*.09,r*.17,w*.42),0,W@Matrix.Rotation((k+(.5 if s>0 else 0))*math.tau/lugs,4,'Z')@Matrix.Translation((r*.985,0,s*w*.27))@Matrix.Rotation(s*.35,4,'X'))
    s=1 if y<0 else -1; Q=W@Matrix.Scale(s,4,(0,0,1))
    hi(lathe,'yellow',[(r*.52,w*.35),(r*.52,w*.44),(r*.46,w*.44),(r*.42,w*.2),(r*.3,w*.18),(r*.26,w*.4),(r*.14,w*.46)],24,Q)
    for k in range(0 if kit.LITE else 12): a=k*math.tau/12; rod('steel',(math.cos(a)*r*.36,math.sin(a)*r*.36,w*.19),(math.cos(a)*r*.36,math.sin(a)*r*.36,w*.27),r*.028,6,Q)
    rod('steel',(0,0,w*.45),(0,0,w*.52),r*.1,12,Q)
R=1.38
for s in(-1,1): wheel(0,s*2.35,R,.95); wheel(0,s*1.32,R,.85,0); wheel(4.7,s*2.2,R,.95)
rod('dark',(0,-2.2,R),(0,2.2,R),.42,16,T); rod('dark',(4.7,-2,R),(4.7,2,R),.24,12,T); ball('dark',(0,0,R),.75,14,T)
for s in(-1,1):
    prof('yellow',[(-1.0,1.5),(5.9,1.35),(6.2,1.7),(6.2,2.1),(3.6,2.25),(-1.2,2.2)],s*.75-.2,s*.75+.2,T,.05)   # 車台の梁
    rod('yellow',(4.7,s*1.35,1.3),(4.45,s*1.35,3.0),.2,12,T); rod('steel',(4.7,s*1.35,1.2),(4.62,s*1.35,1.8),.13,12,T)
    rod('dark',(1.7,s*1.12,1.6),(2.0,s*1.12,2.7),.2,14,T); rod('steel',(2.0,s*1.12,2.6),(2.15,s*1.12,3.1),.13,12,T)      # 荷台を上げる油圧
rod('dark',(2.35,-2.5,1.6),(2.35,-1.25,1.6),.55,18,T); rod('yellow',(2.35,-2.52,1.6),(2.35,-2.44,1.6),.58,18,T)            # 燃料タンク
for q in(-2.2,-1.6): rod('steel',(2.35,q,1.6),(2.35,q+.06,1.6),.575,18,T)
box('dark',(2.35,1.9,1.6),(1.1,1.1,1.0),.08,T)
# 荷台
f=[(-2.75,3.55),(-2.0,2.95),(-.6,2.3),(3.1,2.62),(3.75,4.9)]            # 床から前の壁
top=[(3.6,5.0),(-2.7,4.35)]
for s in(-1,1):
    prof('yellow',f+top,s*2.72-.07,s*2.72+.07,T,.02)
    bar('yellow',(-2.75,s*2.76,4.36),(3.7,s*2.76,5.02),.26,.2,T); bar('yellow',(-.55,s*2.78,2.36),(3.1,s*2.78,2.68),.2,.18,T); bar('yellow',(-2.7,s*2.78,3.58),(-.55,s*2.78,2.36),.2,.18,T)
    for x,z0,z1 in((-1.75,2.95,4.4),(-.85,2.5,4.5),(.05,2.45,4.6),(.95,2.5,4.7),(1.85,2.6,4.8),(2.75,2.65,4.88)): bar('yellow',(x,s*2.82,z0),(x,s*2.82,z1),.17,.2,T)
    for x in(-1.3,-.4,.5,1.4,2.3): bar('dark',(x-.36,s*2.795,4.1),(x+.36,s*2.795,4.17),.02,.03,T)
for a,b in zip(f,f[1:]): d=V((b[0]-a[0],0,b[1]-a[1])); box('yellow',(0,0,0),(d.length,5.4,.14),0,T@Matrix.Translation(((a[0]+b[0])/2,0,(a[1]+b[1])/2))@Matrix.Rotation(-math.atan2(d.z,d.x),4,'Y'))
prof('yellow',[(3.62,4.86),(5.6,5.14),(5.65,5.28),(5.5,5.33),(3.6,5.08)],-2.75,2.75,T,.03)                 # 運転室を守るひさし
for q in(-2.6,-1.3,0,1.3,2.6): bar('yellow',(3.75,q,5.14),(5.55,q,5.39),.12,.12,T)
for q in(-1.8,-.6,.6,1.8): bar('yellow',(3.05,q,2.7),(3.78,q,4.9),.16,.2,T)
# 積んだ岩
mound=[]
for i in range(15):
    for j in range(11):
        x=-2.45+5.95*i/14; y=-2.6+5.2*j/10; u=(i/14-.52)/.52; v=(j/10-.5)/.5
        mound.append((x,y,4.05+.1*(x+2.4)+1.15*max(0,1-u*u)*max(0,1-v*v)**.8+random.uniform(-.09,.09)))
facet('cream',mound,[q for i in range(14) for j in range(10) for q in([i*11+j,i*11+11+j,i*11+12+j],[i*11+j,i*11+12+j,i*11+1+j])],T)
for _ in range(38 if kit.LITE else 95):
    u,v=random.uniform(-.93,.93),random.uniform(-.9,.9); x=.6+u*2.9; y=v*2.55; z=4.05+.1*(x+2.4)+1.15*max(0,1-u*u)*max(0,1-v*v)**.8
    rock(random.choice(['cream','cream','rebar','concrete','steel']),(x,y,z+.03),random.uniform(.16,.44)*(1.3 if kit.LITE else 1),T,1,.85)
# 前まわり: デッキ・運転室・放熱器・はしご
box('yellow',(5.35,0,3.02),(2.9,5.5,.16),.03,T)
for s in(-1,1):
    prof('yellow',[(3.3,2.95),(3.25,2.6),(6.2,2.6),(6.75,2.95)],s*2.2-.5,s*2.2+.5,T,.03)
prof('yellow',[(5.2,1.35),(6.6,1.35),(6.75,1.6),(6.75,2.95),(5.2,2.95)],-1.5,1.5,T,.06)
box('dark',(6.77,0,2.2),(.06,1.9,1.25),.02,T)
for k in range(11): box('steel',(6.81,-.82+k*.164,2.2),(.04,.05,1.18),0,T)
box('steel',(6.81,0,2.2),(.05,1.86,.05),0,T)
box('yellow',(6.75,0,1.12),(.5,5.3,.42),.08,T)
for s in(-1,1):
    for q in(1.85,2.3): box('dark',(6.76,s*q,2.72),(.2,.4,.3),.04,T); rod('light',(6.84,s*q,2.72),(6.89,s*q,2.72),.12,12,T)
    rod('light',(6.99,s*2.3,1.14),(7.03,s*2.3,1.14),.11,12,T); rod('yellow',(6.95,s*1.0,.95),(7.15,s*1.0,.95),.12,10,T)
# 正面を斜めに上がる階段
for w in(6.98,7.38):
    bar('steel',(w,2.35,.75),(w,-1.25,3.08),.05,.2,T)
    P=[(w,2.35,1.55),(w,-1.25,3.95)]; tube('yellow',P,.035,6,T)
    for k in range(6): u=k/5; rod('yellow',(w,2.35-3.6*u,.8+2.3*u),(w,2.35-3.6*u,1.55+2.4*u),.03,6,T)
for k in range(13): u=(k+.5)/13; box('steel',(7.18,2.35-3.6*u,.78+2.33*u),(.42,.26,.04),0,T)
box('yellow',(7.05,-1.75,3.02),(.7,1.05,.12),.02,T)
rail=[(3.9,-2.65),(6.7,-2.65),(7.35,-2.25),(7.35,-1.3)]
for h in(3.55,4.0): tube('yellow',[(x,y,h) for x,y in rail],.035,6,T); tube('yellow',[(6.75,-1.25,h),(6.75,.35,h)],.035,6,T); tube('yellow',[(3.9,2.68,h),(6.7,2.68,h)],.035,6,T)
for x,y in rail+[(4.8,-2.65),(5.8,-2.65),(6.75,-1.25),(6.75,-.45),(6.75,.35),(3.9,2.68),(4.8,2.68),(5.8,2.68),(6.7,2.68)]: rod('yellow',(x,y,3.08),(x,y,4.02),.035,6,T)
cab=[(4.5,3.1),(6.35,3.1),(6.5,3.75),(6.2,4.85),(4.5,4.85)]
prof('white',[(4.45,3.1),(6.4,3.1),(6.52,3.72),(4.45,3.72)],.5,2.45,T,.04); prof('white',[(4.4,4.72),(6.3,4.72),(6.35,4.92),(4.4,4.98)],.42,2.53,T,.04)
prof('glass',[(4.5,3.72),(6.48,3.72),(6.22,4.72),(4.5,4.72)],.54,2.41,T)
for y in(.55,2.4):
    bar('dark',(6.49,y,3.7),(6.23,y,4.74),.09,.09,T); bar('dark',(4.52,y,3.7),(4.52,y,4.74),.09,.09,T); bar('dark',(5.45,y,3.7),(5.45,y,4.74),.07,.07,T)
bar('dark',(6.5,1.47,3.72),(6.36,1.75,4.3),.04,.03,T); box('dark',(5.1,1.47,3.7),(.6,.6,.3),.06,T); box('dark',(4.84,1.47,4.1),(.16,.56,.7),.05,T)
box('dark',(5.2,-1.5,3.55),(1.5,1.4,.9),.08,T)                                    # 電装の箱と吸気
for k in range(6): box('steel',(5.96,-2.05+k*.22,3.55),(.03,.14,.7),0,T)
for y in(-.45,.1): rod('white',(5.9,y,3.1),(5.9,y,3.95),.24,16,T); rod('dark',(5.9,y,3.95),(5.9,y,4.05),.28,16,T)
for s in(-1,1): bar('dark',(6.7,s*2.68,3.9),(6.95,s*2.95,4.1),.05,.05,T); box('dark',(6.95,s*2.98,3.85),(.08,.34,.62),.03,T); box('steel',(6.9,s*2.98,3.85),(.03,.28,.54),0,T)
rod('orange',(4.8,2.2,4.95),(4.8,2.2,5.05),.09,10,T)
# ---- 砕石機とベルトコンベヤと砕石の山（右）
K=at(.66,.33,0,0,S)
for x in(-.85,.85):
    for y in(-.75,.75): bar('steel',(x,y,0),(x*.95,y*.95,2.2),.14,.14,K)
    bar('steel',(x,-.75,.1),(x,.75,2.0),.07,.07,K); bar('steel',(x,.75,.1),(x,-.75,2.0),.07,.07,K)
for y in(-.75,.75): bar('steel',(-.85,y,2.15),(.85,y,2.15),.14,.16,K)
box('blue',(0,0,2.0),(1.5,1.3,.8),.08,K); rod('dark',(-.98,0,2.0),(-.8,0,2.0),.55,18,K); rod('steel',(-1.04,0,2.0),(-.98,0,2.0),.12,10,K)
for q in range(6): a=q*math.tau/6; bar('steel',(-1.0,0,2.0),(-1.0,math.cos(a)*.5,2.0+math.sin(a)*.5),.06,.05,K)
def ring(z,a): return[(-a,-a,z),(a,-a,z),(a,a,z),(-a,a,z)]
_add('blue',ring(2.4,.6)+ring(3.5,1.25)+ring(3.5,1.17)+ring(2.45,.52),[[i,(i+1)%4,4+(i+1)%4,4+i] for i in range(4)]+[[4+i,4+(i+1)%4,8+(i+1)%4,8+i] for i in range(4)]+[[8+i,8+(i+1)%4,12+(i+1)%4,12+i] for i in range(4)],K)
for i in range(4):
    p,q=ring(3.5,1.27)[i],ring(3.5,1.27)[(i+1)%4]; bar('yellow',p,q,.1,.12,K)
for _ in range(8 if kit.LITE else 26): rock(random.choice(['cream','rebar','concrete']),(random.uniform(-.75,.75),random.uniform(-.75,.75),3.2+random.random()*.3),random.uniform(.2,.36),K,1)
A,B=V((.68,.35,.13)),V((.875,-.17,.48)); d=B-A; q=d.to_track_quat('X','Z').to_matrix().to_4x4(); C=Matrix.Translation(A)@q; L=d.length
for s in(-1,1): lattice('yellow',(0,s*.056,-.03),(L,s*.056,-.03),.012,12,.0032,.05,False,C); rod('yellow',(0,s*.066,.055),(L,s*.066,.055),.0028,6,C)
for k in range(13):
    x=L*k/12; rod('steel',(x,-.055,.004),(x,.055,.004),.007,8,C)
    for s in(-1,1): rod('yellow',(x,s*.066,0),(x,s*.066,.055),.0025,5,C)
box('dark',(L/2,0,.014),(L+.03,.088,.007),0,C); box('dark',(L/2,0,-.012),(L+.03,.088,.005),0,C)
for x in(-.012,L+.012): hi(rod,'dark',(x,-.05,.001),(x,.05,.001),.017,14,C)
box('blue',(L-.03,.085,.0),(.07,.04,.045),.006,C)
for k in range(0,46,3 if kit.LITE else 1): rock(random.choice(['cream','concrete','rebar']),(L*(k+.5)/46,random.uniform(-.022,.022),.026),random.uniform(.011,.019),C,1)
for u,w in((.38,.05),(.8,.055)):
    p=A.lerp(B,u); 
    for s in(-1,1): bar('steel',(p.x+s*w,p.y+s*.018,0),(p.x+s*w,p.y+s*.018,p.z-.03),.01,.01)
    bar('steel',(p.x-w,p.y,.02),(p.x+w,p.y,p.z-.05),.006,.006)
px,py=.885,-.235
lathe('cream',[(.2,0),(.15,.06),(.1,.125),(.05,.19),(.012,.225)],22,at(px,py))
for _ in range(120):
    a=random.random()*math.tau; u=random.random()**.6; r=.2*u; z=.232*(1-u)+.003
    x,y=px+math.cos(a)*r,py+math.sin(a)*r
    if math.hypot(x,y)<1.08: rock(random.choice(['cream','cream','concrete','rebar']),(x,y,z),random.uniform(.009,.019),None,1)
for k in range(9): rock('cream',(.885+random.uniform(-.012,.012),-.2-k*.003,.47-k*.027),.01,None,1)
# ---- 人・縁の岩
person(at(-.6,-.68,.004,25),S,'blue','yellow',30); person(at(-.47,-.79,.004,200),S,'orange','white',60); person(at(.99,.2,.004,-60),S,'blue','yellow',20)
for k in range(40):         # 落ちないように縁に積んだ岩
    a=math.radians(188+k*3.0); r=1.055+random.uniform(-.015,.01); rock(random.choice(['concrete','cream','concrete','rebar']),(math.cos(a)*r,math.sin(a)*r,.018),random.uniform(.022,.042),None,1)
finish()
