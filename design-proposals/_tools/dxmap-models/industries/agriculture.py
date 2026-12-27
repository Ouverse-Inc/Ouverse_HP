# 農林水産業: 畑を耕しながら進む大きなトラクター
from kit import *
import kit
random.seed(11)
base()
def hi(f,*a,**k):
    """軽い版でも丸さを保つ（輪郭を決める車輪だけ）"""
    o=kit.LITE; kit.LITE=False; f(*a,**k); kit.LITE=o
F=at(0,0,0,16)          # 畑の向き。この中では −x が前
def slab(m,pts,z0,z1):
    """xy の輪郭を上に押し出す"""
    prof(m,pts,-z1,-z0,F@Matrix.Rotation(-math.pi/2,4,'X'))
def half(y,r=1.07): return math.sqrt(max(0,r*r-y*y))
# ---- 畑の土と畝
def soil(y0,y1,x0=-2,x1=2,r=1.08):
    """円の中だけに敷く土の帯"""
    ys=[y0+(y1-y0)*k/12 for k in range(13)]
    slab('plank',[(max(x0,-half(y,r)),y) for y in ys]+[(min(x1,half(y,r)),y) for y in ys[::-1]],.004,.022)
soil(-1.079,-.585); soil(.25,.41); soil(-.565,.23,.56)       # 通り道は、耕し終えた後ろだけ土を濃くする
def ridge(y,x0,x1,w=.062,h=.05):
    b=[(-w,0),(-w*.62,h*.8),(-w*.25,h),(w*.25,h),(w*.62,h*.8),(w,0)]
    prof('plank',b,x0,x1,F@Matrix.Translation((0,y,.02))@Matrix(((0,1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1))))
def leafy(x,y,z,s):
    M=F@Matrix.Translation((x,y,z))@Matrix.Rotation(random.random()*6,4,'Z')
    ball('green',(0,0,s*.55),s*(.95 if kit.LITE else .62),8,M,.9)
    if kit.LITE: return      # 軽い版は玉だけ
    for k in range(5):
        a=k*math.tau/5; c,d=math.cos(a),math.sin(a)
        prof('green',[(s*.2,s*.1),(s*.95,s*.42),(s*1.25,s*.95),(s*1.1,s*.98),(s*.75,s*.6),(s*.2,s*.3)],-s*.36,s*.36,M@Matrix.Rotation(a,4,'Z'))
CY=-.13                  # トラクターの通り道の中心
for y in(-.98,-.83,-.68): 
    h=half(y,1.06); ridge(y,-h+.02,h-.02)
    n=int(2*h/.112)
    for k in range(n):
        x=-h+.09+(2*h-.18)*(k+.5)/n
        if y>-.9 and x>.3: continue      # 収穫を終えた所
        leafy(x,y,.066,.036+random.random()*.008)
for y in(-.43,-.28,-.13,.02,.17): h=half(y,1.06); ridge(y,.72,h-.02,.05,.04); ridge(y,-h+.02,-.5,.045,.03)      # 耕した後の新しい畝と、これから崩す古い畝
for y in(.33,):
    h=half(y,1.06); ridge(y,-h+.02,h-.02,.055,.045)
    for k in range(17): leafy(-h+.09+(2*h-.18)*(k+.5)/17,y,.06,.032)
for k in range(12 if kit.LITE else 70):      # これから耕す所の土くれ
    x,y=-1.0+random.random()*.62,-.5+random.random()*.72
    if x*x+y*y<1.05: box('plank',(x,y,.012),(.02+random.random()*.022,.02+random.random()*.02,.018),0,F,random.random()*3)
# ---- トラクター（前が +x。実物のメートルで組み、縮める）
S=.338; T=F@at(.2,CY,.022,180,S)
def wheel(x,y,r,w,lugs):
    W=T@Matrix.Translation((x,y,r))@Matrix.Rotation(math.pi/2,4,'X')
    hi(lathe,'dark',[(r*.6,-w*.3),(r*.62,-w*.47),(r*.9,-w*.5),(r*.96,-w*.4),(r*.96,w*.4),(r*.9,w*.5),(r*.62,w*.47),(r*.6,w*.3)],36,W)
    for k in range(lugs):
        for s in(-1,1): box('dark',(0,0,0),(r*.13,r*.105,w*.56),0,W@Matrix.Rotation((k+(.5 if s>0 else 0))*math.tau/lugs,4,'Z')@Matrix.Translation((r*.985,0,s*w*.25))@Matrix.Rotation(s*.6,4,'X'))
    for s in(-1,1):
        N=W@Matrix.Scale(s,4,(0,0,1))
        hi(lathe,'yellow',[(r*.6,w*.31),(r*.6,w*.4),(r*.53,w*.4),(r*.48,w*.2),(r*.3,w*.16),(r*.24,w*.36),(r*.1,w*.4)],24,N)
        for k in range(0 if kit.LITE else 8): a=k*math.tau/8; rod('dark',(math.cos(a)*r*.37,math.sin(a)*r*.37,w*.16),(math.cos(a)*r*.37,math.sin(a)*r*.37,w*.25),r*.035,6,N)
        rod('steel',(0,0,w*.38),(0,0,w*.5),r*.09,12,N)
RR,FR=.98,.62
for s in(-1,1): wheel(0,s*.86,RR,.56,18); wheel(2.42,s*.8,FR,.42,16)
rod('dark',(0,-.7,RR),(0,.7,RR),.16,14,T); rod('dark',(2.42,-.7,FR),(2.42,.7,FR),.09,10,T)
prof('dark',[(-.6,.72),(.4,.62),(2.2,.62),(3.05,.75),(3.05,1.08),(-.6,1.25)],-.27,.27,T,.03)       # 車台
prof('yellow',[(.95,1.05),(3.0,1.0),(3.2,1.08),(3.22,1.5),(3.12,1.72),(2.8,1.84),(1.8,1.98),(.95,2.04)],-.4,.4,T,.07)   # ボンネット
prof('dark',[(3.17,1.1),(3.26,1.12),(3.27,1.48),(3.2,1.6),(3.15,1.6)],-.3,.3,T,.01)
for k in range(6): box('steel',(3.262,0,1.16+k*.062),(.02,.54,.016),0,T)
for s in(-1,1):
    box('light',(3.2,s*.3,1.63),(.09,.15,.075),.01,T)
    prof('dark',[(1.5,1.2),(2.85,1.15),(2.8,1.5),(1.5,1.62)],s*.405-.008,s*.405+.008,T)
    for k in range(8): bar('steel',(1.6+k*.155,s*.418,1.22),(1.6+k*.155,s*.418,1.56-k*.012),.03,.012,T)
    prof('white',[(1.0,1.7),(2.9,1.58),(2.86,1.65),(1.0,1.8)],s*.405-.006,s*.405+.006,T)
for k in range(7): box('dark',(3.4,-.33+k*.11,.86),(.3,.09,.36),.02,T)                 # 前のおもり
for x in(1.55,2.72):      # ボンネットの継ぎ目
    z=2.0-(x-.95)*.075 if x<1.8 else 1.98-(x-1.8)*.14
    bar('dark',(x,-.34,z+.012),(x,.34,z+.012),.018,.014,T)
for s in(-1,1): bar('dark',(1.1,s*.3,2.045),(2.7,s*.3,1.87),.014,.014,T); box('steel',(2.95,s*.41,1.35),(.16,.03,.04),.01,T)
# 運転室
prof('dark',[(-.5,1.2),(.98,1.2),(.98,1.42),(-.5,1.5)],-.62,.62,T,.03)
pil=[(1.0,1.42,.8,2.92),(.28,1.42,.24,2.92),(-.5,1.5,-.62,2.92)]
for s in(-1,1):
    for a,b,c,d in pil: bar('dark',(a,s*.62,b),(c,s*.66,d),.07,.07,T)
    prof('glass',[(.98,1.42),(.8,2.9),(-.6,2.9),(-.5,1.5)],s*.64-.008,s*.64+.008,T); bar('steel',(.33,s*.68,1.95),(.33,s*.68,2.2),.03,.03,T)
    bar('dark',(1.02,s*.6,2.6),(1.1,s*.95,2.6),.025,.025,T); box('dark',(1.1,s*1.0,2.42),(.05,.2,.38),.02,T); box('steel',(1.07,s*1.0,2.42),(.012,.16,.32),0,T)
    box('steel',(.7,s*.68,1.75),(.05,.04,.2),.01,T); bar('dark',(.96,s*.6,1.62),(-.5,s*.6,1.62),.03,.03,T)
    # 泥よけ
    arc=[(math.cos(t)*1.16,.98+math.sin(t)*1.16) for t in[math.radians(28+k*11.5) for k in range(12)]]; inn=[(math.cos(t)*1.07,.98+math.sin(t)*1.07) for t in[math.radians(28+k*11.5) for k in range(12)]][::-1]
    prof('yellow',arc+inn,s*.86-.3,s*.86+.3,T); prof('yellow',arc+[(-.5,1.2),(.9,1.2)],s*.575-.015,s*.575+.015,T)
    box('red',(-.98,s*.98,1.72),(.04,.16,.09),.01,T)
    for k in range(3): box('steel',(.92,s*.78,.5+k*.27),(.34,.3,.035),.005,T)      # 乗り降りの段
    for q in(.76,1.08): bar('dark',(q,s*.9,.48),(q,s*.9,1.1),.03,.03,T)
    prof('yellow',[(2.42+math.cos(t)*.74,.62+math.sin(t)*.74) for t in[math.radians(35+k*13) for k in range(9)]]+[(2.42+math.cos(t)*.69,.62+math.sin(t)*.69) for t in[math.radians(35+k*13) for k in range(9)]][::-1],s*.8-.2,s*.8+.2,T)
box('glass',(.9,0,2.18),(.02,1.2,1.42),0,T@Matrix.Translation((.9,0,2.18))@Matrix.Rotation(-.12,4,'Y')@Matrix.Translation((-.9,0,-2.18))); box('glass',(-.57,0,2.2),(.02,1.24,1.4),0,T)
prof('yellow',[(-.86,2.92),(1.08,2.92),(1.16,3.0),(1.0,3.13),(.6,3.2),(-.5,3.2),(-.86,3.1)],-.8,.8,T,.05)
prof('yellow',[(-.9,2.9),(1.1,2.9),(1.18,2.99),(-.9,2.99)],-.83,.83,T,.02)
for s in(-1,1):
    for q in(.3,.6): box('light',(1.17,s*q,2.99),(.07,.17,.08),.01,T)
    box('light',(-.87,s*.55,3.0),(.05,.18,.08),.01,T)
rod('orange',(-.4,-.55,3.2),(-.4,-.55,3.36),.07,12,T); rod('dark',(-.4,-.55,3.18),(-.4,-.55,3.23),.09,12,T)
box('dark',(-.1,0,1.62),(.5,.52,.16),.04,T); box('dark',(-.36,0,1.98),(.12,.5,.62),.04,T); rod('dark',(.72,0,1.4),(.52,0,1.98),.03,8,T)
for k in range(0 if kit.LITE else 14): a,b=k*math.tau/14,(k+1)*math.tau/14; rod('dark',(.5+math.cos(a)*.07,math.sin(a)*.2,2.0+math.cos(a)*.18),(.5+math.cos(b)*.07,math.sin(b)*.2,2.0+math.cos(b)*.18),.018,6,T)
hi(rod,'steel',(1.25,-.5,1.6),(1.25,-.5,2.75),.075,14,T); rod('dark',(1.25,-.5,1.8),(1.25,-.5,2.4),.11,14,T); rod('steel',(1.25,-.5,2.75),(1.15,-.5,2.95),.07,12,T)   # 排気管
# 耕うん機
for s in(-1,1): bar('steel',(-.4,s*.3,.75),(-1.35,s*.45,.62),.07,.07,T); bar('steel',(-.5,s*.3,1.3),(-1.0,s*.4,.68),.045,.045,T)
bar('steel',(-.5,0,1.2),(-1.5,0,1.12),.07,.07,T); rod('dark',(-.6,0,.85),(-1.4,0,.75),.06,10,T); box('dark',(-1.45,0,.8),(.36,.34,.34),.04,T)
hood=[(-1.6+math.cos(t)*.52,.42+math.sin(t)*.42) for t in[math.radians(10+k*16) for k in range(11)]]
prof('blue',hood+[(-1.6+(x+1.6)*.88,.42+(z-.42)*.88) for x,z in hood[::-1]],-1.12,1.12,T)
for s in(-1,1): prof('blue',hood+[(-2.08,.2),(-1.1,.2)],s*1.12-.025,s*1.12+.025,T)
rod('steel',(-1.6,-1.1,.36),(-1.6,1.1,.36),.05,10,T)
for k in range(0 if kit.LITE else 15):
    for q in range(3): a=k*.7+q*math.tau/3; y=-1.02+k*.146; bar('steel',(-1.6,y,.36),(-1.6+math.cos(a)*.33,y,.36+math.sin(a)*.33),.05,.03,T)
bar('steel',(-2.1,0,.42),(-2.32,0,.08),2.2,.03,T)
# ---- ビニールハウス（奥の左）
def house(cx,cy,L,w,h):
    G=F@Matrix.Translation((cx,cy,0)); n=9; A=[math.pi*i/12 for i in range(13)]
    P=[(math.cos(a)*w,.16+math.sin(a)*(h-.16)) for a in A]; P=[(w,0)]+P+[(-w,0)]
    for k in range(n):
        x=-L/2+L*k/(n-1); tube('steel',[(x,y,z) for y,z in P],.0065,6,G)
    for j in range(len(P)-1):
        (y,z),(y2,z2)=P[j],P[j+1]; q=V((0,y2-y,z2-z)); ln=q.length
        box('glass',(0,0,0),(L,ln,.003),0,G@Matrix.Translation((0,(y+y2)/2,(z+z2)/2))@Matrix.Rotation(math.atan2(z2-z,y2-y),4,'X'))
    for y,z in(P[1],P[4],P[7],P[10],P[13]): rod('steel',(-L/2,y,z),(L/2,y,z),.0055,6,G)
    for x in(-L/2,L/2):
        for y in(-.09,.09): bar('white',(x,y,0),(x,y,.46),.014,.014,G)
        bar('white',(x,-.09,.46),(x,.09,.46),.014,.014,G); bar('steel',(x,-w*.8,.46),(x,w*.8,.46),.01,.01,G); box('glass',(x,0,.23),(.006,.17,.45),0,G)
    for y in(-w*.55,0,w*.55):
        box('plank',(0,y,.02),(L*.94,.1,.035),0,G)
        for k in range(0,13,2 if kit.LITE else 1): x=-L*.44+L*.88*k/12; rod('green',(x,y,.035),(x,y,.36),.004,5,G); ball('green',(x,y,.14),.034,6,G,1.3); ball('green',(x,y,.27),.036,6,G,1.6); kit.LITE or ball('red',(x+.025,y-.03,.12+.05*(k%2)),.011,6,G)
house(-.19,.665,.8,.26,.58)
# ---- サイロ（奥の右）
def silo(x,y,r,h):
    G=F@Matrix.Translation((x,y,0)); hi(rod,'concrete',(0,0,0),(0,0,.04),r*1.12,28,G); hi(lathe,'white',[(r,.04),(r,h),(r*.93,h+.03),(r*.25,h+r*.75),(r*.2,h+r*.85),(.004,h+r*.9)],28,G)
    for k in range(0,int(h/.085),2 if kit.LITE else 1): hi(rod,'steel',(0,0,.08+k*.085),(0,0,.09+k*.085),r*1.025,24,G)
    for s in(-1,1): rod('yellow',(-r*.18+s*.03,-r*1.13,.02),(-r*.18+s*.03,-r*1.13,h+.05),.005,6,G)
    for k in range(0 if kit.LITE else int(h/.05)): rod('yellow',(-r*.18-.03,-r*1.13,.05+k*.05),(-r*.18+.03,-r*1.13,.05+k*.05),.0035,5,G)
silo(.49,.72,.155,1.28); silo(.78,.58,.125,.92)
tube('steel',[(.49,.72,1.44),(.62,.66,1.36),(.78,.58,1.06)],.016,10,F)
# ---- 木
def tree(x,y,h,s):
    G=F@Matrix.Translation((x,y,0)); rod('plank',(0,0,0),(0,0,h*.6),.022*s,8,G,.014*s)
    for dx,dy,z,r in((0,0,.86,.15),(-.09,.03,.66,.12),(.09,-.02,.64,.125),(.02,.09,.7,.11),(0,-.08,.6,.11)): ball('green',(dx*s,dy*s,h*z),r*s,12,G,.95)
tree(-.82,.5,.82,.85); tree(.24,.98,.78,.75)
# ---- 収穫のかご
for i,(x,y) in enumerate([(.86,.36),(.73,.36),(.8,.36)]):
    z=.1 if i==2 else .015
    for s in(-1,1): box('cream',(x,y+s*.045,z+.035),(.115,.008,.07),0,F); box('cream',(x+s*.055,y,z+.035),(.008,.09,.07),0,F)
    box('cream',(x,y,z+.004),(.115,.09,.008),0,F)
    for k in range(7): ball('orange',(x-.036+(k%4)*.024,y-.02+(k//4)*.036,z+.062),.017,6,F)
for k,(x,y) in enumerate([(.42,-.755)]):      # 足もとの収穫のかご
    for s in(-1,1): box('cream',(x,y+s*.05,.105),(.15,.008,.07),0,F); box('cream',(x+s*.071,y,.105),(.008,.1,.07),0,F)
    box('cream',(x,y,.075),(.15,.1,.012),0,F)
    for q in range(8): ball('green',(x-.052+(q%4)*.035,y-.024+(q//4)*.046,.133),.022,8,F)
person(F@at(.58,-.755,.022,-50),S,'white','cream',35)
finish()
