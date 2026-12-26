# 医療・薬局業: 輪の形の大きな検査の機械と、寝台で検査を受ける人。まわりに点滴・波形の画面・薬の棚・カプセルのびん
from kit import *
from kit import _add as _add_
def pipe(m,pts,r,n=8,M=None,closed=False):
    """点の並びに沿う、継ぎ目の無い管"""
    P=[V(p) for p in pts]
    if LITE:
        n=3 if r<.012 else min(n,6)
        if len(P)>8: P=P[::2]+([P[-1]] if len(P)%2==0 and not closed else [])
    k=len(P); u=None; vs=[]
    for i,p in enumerate(P):
        d=(P[(i+1)%k]-P[i-1] if closed else P[min(i+1,k-1)]-P[max(i-1,0)]).normalized()
        u=d.orthogonal().normalized() if u is None else (u-d*u.dot(d)).normalized(); w=d.cross(u)
        vs+=[p+(u*math.cos(a/n*math.tau)+w*math.sin(a/n*math.tau))*r for a in range(n)]
    fs=[[i*n+a,i*n+(a+1)%n,((i+1)%k)*n+(a+1)%n,((i+1)%k)*n+a] for i in range(k if closed else k-1) for a in range(n)]
    _add_(m,vs,fs+([] if closed else [list(range(n)),list(range((k-1)*n,k*n))]),M)
def surf(m,f,nu,nv,M=None):
    """f(u,v) の面（u,v は 0〜1）"""
    if LITE: nu,nv=max(1,nu//2),max(1,nv//2)
    _add_(m,[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)],[[j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i] for j in range(nv) for i in range(nu)],M)
def soft(deg=34):
    """丸い面をなめらかにし、角だけを立てる"""
    lim=math.radians(50 if LITE else deg)
    for b in BM.values():
        bmesh.ops.recalc_face_normals(b,faces=b.faces)
        for f in b.faces: f.smooth=True
        for e in b.edges: e.smooth=len(e.link_faces)==2 and e.calc_face_angle(0)<lim
random.seed(5); m1=.55   # 1m の長さ
def ringp(r,z,n=48): return [(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for i in range(n)]
base()
# ---- 検査の機械（輪の軸は手前から奥）
G=at(-.12,.4,0,18); BORE,A,CZ=.3,.71,.75
def RO(a): return 1/((abs(math.cos(a))/A)**3.4+(abs(math.sin(a))/A)**3.4)**(1/3.4)
def P(a,t,y):
    r=BORE+(RO(a)-BORE)*t; return (math.cos(a)*r,y,CZ+math.sin(a)*r)
def band(m,prof_,n=72):
    """輪郭 (内から外への割合, 前後) を、輪に沿って 1 周させる"""
    if LITE: n=28
    k=len(prof_); _add_(m,[P(i/n*math.tau,t,y) for i in range(n) for t,y in prof_],[[i*k+j,i*k+j+1,((i+1)%n)*k+j+1,((i+1)%n)*k+j] for i in range(n) for j in range(k-1)],G)
def loop(m,t,y,r,n=72,k=6): pipe(m,[P(i/n*math.tau,t,y) for i in range(n)],r,k,G,True)
band('white',[(.3,-.25),(.88,-.25),(.95,-.238),(.985,-.205),(1,-.15),(1,-.05)]); band('white',[(1,.05),(1,.15),(.985,.205),(.95,.238),(.88,.25),(.3,.25)])
band('blue',[(1,-.05),(.985,-.045),(.985,.045),(1,.05)])
band('yellow',[(.3,-.25),(.29,-.262),(.2,-.262),(.17,-.25)]); band('yellow',[(.17,.25),(.2,.262),(.29,.262),(.3,.25)])
band('white',[(.17,-.25),(.1,-.235),(.03,-.19),(0,-.12),(0,-.03)]); band('white',[(0,.03),(0,.12),(.03,.19),(.1,.235),(.17,.25)]); band('blue',[(0,-.03),(0,.03)])
loop('light',.1,-.24,.011); loop('dark',.6,-.251,.0035,72,4); loop('dark',.89,-.252,.0035,72,4)
for i in range(4):   # 外装の継ぎ目とねじ
    a=math.pi/4+i*math.pi/2; pipe('dark',[P(a,t,-.252) for t in(.31,.6,.87)],.0035,4,G)
    for d in(-.05,.05):
        for t in(.36,.82): x,_,z=P(a+d,t,0); rod('steel',(x,-.249,z),(x,-.256,z),.0085,8,G)
for s in(-1,1):   # 操作盤（左右）
    box('dark',(s*.535,-.262,.86),(.15,.02,.2),.008,G); box('blue',(s*.535,-.274,.9),(.125,.005,.09),.002,G)
    for i in range(6): box('light' if i in(1,4) else 'steel',(s*.535-.042+(i%3)*.042,-.275,.825-(i//3)*.032),(.026,.008,.018),.003,G)
    for k in range(7): box('dark',(s*.535,-.252,.42+k*.022),(.17,.006,.008),0,G)
    box('concrete',(s*.45,0,.035),(.34,.6,.07),.02,G); rod('dark',(s*.45,-.24,.07),(s*.45,-.24,.085),.02,10,G)
    for y in(-.12,.12):
        for k in range(6): box('dark',(s*(A+.002),y,.62+k*.05),(.006,.07,.012),0,G)
box('dark',(0,-.258,1.235),(.34,.018,.1),.008,G); pipe('light',[(-.14+i*.02,-.27,1.235+(.0,.0,.0,.012,.0,-.012,.035,-.025,.0,.0,.014,.0,.0,.0,.0)[i]) for i in range(15)],.0035,5,G)
box('concrete',(0,0,.03),(.62,.4,.06),.01,G)
# 外装の奥に透ける中身: 回る枠と、そこに並ぶ部品
for y in(-.1,.1): pipe('steel',[(math.cos(i/60*math.tau)*.5,y,CZ+math.sin(i/60*math.tau)*.5) for i in range(60)],.014,8,G,True)
for i in range(30):
    a=i/30*math.tau; T=G@Matrix.Translation((0,0,CZ))@Matrix.Rotation(-a,4,'Y'); rod('steel',(.5,-.1,0),(.5,.1,0),.007,6,T)
    if i%10<6: box('blue' if i%10 in(1,4) else 'concrete',(.44,0,0),(.1,.15,.06),.008,T); rod('yellow',(.5,-.12,0),(.5,-.135,0),.01,8,T)
for i in range(40): a=i/40*math.tau; T=G@Matrix.Translation((0,0,CZ))@Matrix.Rotation(-a,4,'Y'); box('dark',(BORE+.004,0,0),(.004,.05,.03),0,T)
for i in range(-4,5):   # 床の目地
    x=i*.24; h=math.sqrt(1.1**2-x*x); box('steel',(x,0,.0055),(.004,2*h,.002)); box('steel',(0,x,.0055),(2*h,.004,.002))
for a in(35,145,270): x,z=math.cos(math.radians(a))*.29,math.sin(math.radians(a))*.29; rod('red',(x,-.03,CZ+z),(x,-.045,CZ+z),.01,8,G)   # 位置合わせの光
# ---- 寝台
box('concrete',(0,-.72,.03),(.38,.66,.06),.015,G); box('white',(0,-.72,.4),(.25,.54,.1),.02,G)
for k in range(8): box('dark' if k%2 else 'steel',(0,-.72,.075+k*.035),(.27-.012*(k%2),.56-.012*(k%2),.032),.006,G)   # 上下する蛇腹
box('steel',(0,-.38,.462),(.2,1.55,.03),.008,G)
sec=[(-.18,.55),(-.185,.565),(-.172,.57),(-.11,.525),(0,.512),(.11,.525),(.172,.57),(.185,.565),(.18,.55),(.12,.495),(0,.478),(-.12,.495)]; k=len(sec)
_add_('white',[(x,-1.2,z) for x,z in sec]+[(x,.42,z) for x,z in sec],[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)]+[list(range(k)),list(range(k,2*k))],G)
for y0,y1 in((-1.18,-.83),(-.82,-.47),(-.46,-.06)): surf('yellow',lambda u,v:((u-.5)*.3,y0+(y1-y0)*v,.53+.045*(2*u-1)**2+.014*(1-(2*v-1)**8)*(1-(2*u-1)**8)),12,8,G)
for s in(-1,1): rod('steel',(s*.195,-1.1,.535),(s*.195,-.5,.535),.008,8,G); [rod('steel',(s*.17,y,.52),(s*.196,y,.535),.007,8,G) for y in(-1.08,-.8,-.52)]; box('blue',(s*.135,-.97,.4),(.012,.1,.05),.005,G)
box('white',(0,-.255,.572),(.2,.15,.035),.016,G)   # 枕
L=G@Matrix.Translation((0,-1.17,.612))@Matrix.Rotation(-math.pi/2,4,'X'); person(L,m1,'blue',None,4)
def sheet(u,v):   # 掛け布。足先で持ち上がり、寝台の縁に垂れる
    e=min(1,(1-abs(2*u-1))*3.2); f=1-min(1,abs(v-.1)/.16); hump=.114+.08*max(0,f)*(.75+.25*math.cos((u-.5)*22))-.012*math.cos((u-.5)*12)*(v>.2)
    return ((u-.5)*(.34+.03*(1-e)),-1.205+.56*v,.55+hump*math.sin(e*math.pi/2)**.8*min(1,v*14)+.0035*math.sin(u*31+v*8))
surf('white',sheet,26,22,G); surf('blue',lambda u,v:V(sheet(u,.9+.07*v))+V((0,0,.004)),26,2,G)
# ---- 点滴の台
T=at(-.36,-.42,0,10)
for i in range(5): a=i/5*math.tau; x,y=math.cos(a)*.14,math.sin(a)*.14; bar('steel',(0,0,.05),(x,y,.035),.016,.014,T); rod('dark',(x-.008,y,.018),(x+.008,y,.018),.018,10,T)
rod('steel',(0,0,.04),(0,0,.62),.012,10,T); rod('steel',(0,0,.6),(0,0,1.13),.0075,10,T); rod('dark',(0,0,.58),(0,0,.63),.018,10,T)
for s in(-1,1): pipe('steel',[(0,0,1.12),(s*.05,0,1.135),(s*.1,0,1.125),(s*.112,0,1.14),(s*.12,0,1.16)],.006,7,T)
for s,m,h in((-1,'water',.17),(1,'yellow',.11)):
    x=s*.1; prof('glass',[(x-.05,.92),(x-.03,.9),(x+.03,.9),(x+.05,.92),(x+.05,1.09),(x+.02,1.115),(x-.02,1.115),(x-.05,1.09)],-.016,.016,T,.004); prof(m,[(x-.044,.924),(x-.027,.906),(x+.027,.906),(x+.044,.924),(x+.044,.906+h),(x-.044,.906+h)],-.012,.012,T)
    rod('white',(x,0,.87),(x,0,.9),.008,8,T); rod('glass',(x,0,.81),(x,0,.87),.013,10,T); rod('steel',(x,0,1.112),(x,0,1.128),.005,6,T)
h=G@V((-.11,-.72,.63)); pipe('steel',[T@V((-.1,0,.81)),T@V((-.1,-.01,.66)),T@V((-.02,-.05,.54)),T@V((.1,-.05,.5)),h.lerp(T@V((.1,-.05,.5)),.4)+V((0,0,.05)),h],.0045,6)
box('white',(0,-.03,.7),(.08,.05,.12),.008,T); box('blue',(0,-.057,.72),(.055,.004,.04),0,T)
# ---- 波形の画面の台車
T=at(-.86,-.12,0,-4)
for x in(-.11,.11):
    for y in(-.09,.09): rod('dark',(x-.01,y,.022),(x+.01,y,.022),.022,12,T); rod('steel',(x,y,.04),(x,y,.5),.009,8,T)
for z in(.07,.27,.5): box('white',(0,0,z),(.28,.23,.016),.005,T)
box('concrete',(0,0,.13),(.2,.17,.1),.008,T); [box('dark',(0,-.087,.1+i*.03),(.15,.004,.01),0,T) for i in range(3)]; box('blue',(-.04,0,.31),(.12,.15,.05),.008,T); rod('steel',(0,.05,.5),(0,.05,.72),.014,10,T)
S=T@Matrix.Translation((0,0,.76))@Matrix.Rotation(-.18,4,'X'); box('white',(0,.012,0),(.38,.04,.28),.014,S); box('dark',(0,-.011,.008),(.345,.008,.235),.004,S)
W=(0,0,.01,0,0,-.015,.07,-.035,0,0,.018,.01,0)
for z,m,q in((.065,'light',1),(-.005,'green',.55),(-.065,'yellow',.4)): pipe(m,[(-.155+i*.0125,-.018,z+W[i%13]*q) for i in range(20)],.0036,5,S)
for i in range(3): box(('light','green','yellow')[i],(.135,-.017,.065-i*.068),(.036,.004,.022),0,S)
pipe('dark',[(.12,.02,.5),(.2,-.02,.4),(.17,-.05,.24),(.09,-.03,.14)],.006,6,T)
# ---- 薬の棚
C=at(.86,.12,0,-66); w,d,H=.7,.16,1.08
box('white',(0,d/2,H/2),(w,.012,H),.003,C); [box('white',(s*w/2,0,H/2),(.018,d,H),.004,C) for s in(-1,0,1)]; box('white',(0,0,H),(w+.04,d+.03,.024),.006,C); box('dark',(0,0,.02),(w-.02,d-.03,.04),0,C)
for i in range(2):
    for j in range(4): x=(i-.5)*w/2; z=.09+j*.085; box('concrete',(x,-d/2+.0,z),(w/2-.03,.02,.074),.005,C); rod('steel',(x-.05,-d/2-.02,z+.01),(x+.05,-d/2-.02,z+.01),.0055,8,C)
for z in(.41,.58,.75,.92):
    box('steel',(0,-.0,z),(w-.02,d,.01),.002,C); box('light',(0,d/2-.02,z+.15),(w-.06,.008,.005),0,C)
    for i in range(2):
        x=(i-1)*w/2+.045
        while x<i*w/2-.035:
            k=random.random(); c=random.choice(('yellow','blue','green','orange','cream','white','red'))
            if k<.62: h=random.uniform(.06,.1); q=.021; lathe(c,[(.0001,.006),(q,.006),(q,h),(q*.6,h+.012),(.0001,h+.012)],12,C@at(x,-.03,z)); lathe('white',[(.0001,h+.01),(q*.75,h+.01),(q*.75,h+.028),(.0001,h+.028)],12,C@at(x,-.03,z)); box('white',(x,-.03-q,z+h*.5),(q*1.1,.003,h*.45),0,C); x+=.052
            else: h=random.uniform(.05,.11); box(c,(x+.012,-.02,z+.005+h/2),(.05,.08,h),.003,C); box('white',(x+.012,-.061,z+.005+h*.6),(.036,.002,h*.25),0,C); x+=.072
box('glass',(-w/4,-d/2-.004,.74),(w/2-.02,.006,.66),0,C); rod('steel',(-.03,-d/2-.012,.68),(-.03,-d/2-.012,.8),.006,8,C)
# ---- 錠剤のびんとカプセル（大きく見せる）
B=at(-.52,-.72,0,20)
lathe('orange',[(.0001,.0),(.125,.0),(.135,.012),(.135,.27),(.115,.3),(.115,.33),(.105,.33),(.105,.3),(.122,.27),(.122,.02),(.0001,.02)],32,B); lathe('white',[(.0001,.325),(.13,.325),(.135,.332),(.135,.392),(.126,.402),(.0001,.402)],32,B)
for k in range(30): a=k/30*math.tau; box('steel',(math.cos(a)*.136,math.sin(a)*.136,.362),(.006,.012,.056),0,B@Matrix.Identity(4))
surf('white',lambda u,v:(math.cos(-2.6+u*2.0)*.1375,math.sin(-2.6+u*2.0)*.1375,.07+.15*v),14,1,B)
for i in range(3): pipe('blue',[(math.cos(-2.4+u*1.5/8)*.139,math.sin(-2.4+u*1.5/8)*.139,.18-i*.035) for u in range(9 if i<2 else 5)],.005,4,B)
def capsule(x,y,z,rz,m,s=1,ry=90):
    T=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Scale(s,4); r=.036
    lathe('white',[(.0001,-.085)]+[(r*math.sin(i/6*math.pi/2),-.049-r*math.cos(i/6*math.pi/2)) for i in range(1,7)]+[(r,.0)],18,T); r=.039; lathe(m,[(r,-.012)]+[(r*math.cos(i/6*math.pi/2),.049+r*math.sin(i/6*math.pi/2)) for i in range(0,6)]+[(.0001,.088)],18,T)
for a in((-.3,-.86,.043,30,'red'),(-.2,-.72,.043,-50,'yellow'),(-.16,-.92,.043,100,'blue'),(-.7,-.6,.043,70,'yellow'),(-.36,-.96,.043,-12,'blue')): capsule(*a)
for x,y in((-.29,-.72),(-.06,-.82),(-.46,-.97),(-.66,-.78)): lathe('cream',[(.0001,.004),(.032,.004),(.038,.012),(.038,.02),(.032,.028),(.0001,.03)],18,at(x,y)); box('plank',(x,y,.03),(.05,.004,.003),0)
# ---- 看護の人と薬剤師
person(at(-.62,-.3,0,40),m1,'green',None,35)
Q=at(.68,-.36,0,-12); person(Q,m1,'white',None,65); box('steel',(.14,-.31,.712),(.2,.13,.01),.003,Q)
for i in range(4): rod(('yellow','blue','red','green')[i],(.08+i*.04,-.31,.717),(.08+i*.04,-.31,.757),.013,10,Q); rod('white',(.08+i*.04,-.31,.757),(.08+i*.04,-.31,.769),.011,10,Q)
soft()
finish()
