# 情報通信・IT業: 大きなパラボラアンテナと、それを囲むサーバーの棚の列
from kit import *
from kit import _add
random.seed(11)
base()
def R(a,ax): return Matrix.Rotation(math.radians(a),4,ax)
def rev(m,pts,n,M=None,nl=28):
    """lathe と同じ。軽い版でも丸さを残す"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def tor(m,rr,r,M=None,n=64,k=8,a0=0,a1=360):
    """輪。a0〜a1 度"""
    if LITE: n,k=max(10,n//3),4
    full=a1-a0>=360; c=n if full else n+1
    vs=[((rr+math.cos(j/k*math.tau)*r)*math.cos(t),(rr+math.cos(j/k*math.tau)*r)*math.sin(t),math.sin(j/k*math.tau)*r) for t in[math.radians(a0+(a1-a0)*i/n) for i in range(c)] for j in range(k)]
    _add(m,vs,[[i*k+j,((i+1)%c)*k+j,((i+1)%c)*k+(j+1)%k,i*k+(j+1)%k] for i in range(n) for j in range(k)],M)
# ---- パラボラアンテナ
px,py=.0,.3
rev('concrete',[(.27,0),(.27,.05),(.2,.06),(.17,.5),(.15,.86),(.2,.9),(.2,.94)],40,at(px,py))
for z in(.24,.46,.68): tor('steel',.196-.045*z,.005,at(px,py,z),40,6)
tor('steel',.255,.0035,at(px,py,1.0),40,6); tor('steel',.255,.003,at(px,py,.97),40,6); rev('steel',[(.262,.925),(.262,.94)],40,at(px,py))
for k in range(16): a=k/16*math.tau; rod('steel',(px+math.cos(a)*.255,py+math.sin(a)*.255,.94),(px+math.cos(a)*.255,py+math.sin(a)*.255,1.0),.003,6)
rev('dark',[(.17,.94),(.17,.99),(.13,1.0),(.13,1.03)],36,at(px,py))
AZ=at(px,py,0,30); EL=1.4; TILT=52
for s in(-1,1):   # 受けの腕
    prof('yellow',[(-.1,1.02),(.1,1.02),(.05,EL+.05),(-.05,EL+.05)],-.018,.018,AZ@Matrix.Translation((s*.15,.04,0))@R(90,'Z'),.005)
    rod('steel',(s*.12,.04,EL),(s*.195,.04,EL),.04,24,AZ); rod('dark',(s*.195,.04,EL),(s*.205,.04,EL),.026,18,AZ)
box('yellow',(0,.04,1.04),(.32,.18,.03),.006,AZ)
D=AZ@Matrix.Translation((0,.04,EL))@R(TILT,'X')@Matrix.Translation((0,0,.11)); RR=.68; F=.52
q=lambda r:r*r/(4*F)
N=14
if LITE:   # 軽い版は 1 枚の面（表と裏を重ねると、縮めたときにまだらになる）。ふちだけ裏へ折り返す
    n=40; g=[(RR*i/6,q(RR*i/6)) for i in range(1,7)]+[(RR,q(RR)-.02),(RR-.03,q(RR)-.035)]
    _add('white',[(0,0,0)]+[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in g for i in range(n)],[[0,1+i,1+(i+1)%n] for i in range(n)]+[[1+j*n+i,1+(j+1)*n+i,1+(j+1)*n+(i+1)%n,1+j*n+(i+1)%n] for j in range(len(g)-1) for i in range(n)],D)
else: rev('white',[(max(.002,RR*i/N),q(RR*i/N)) for i in range(N+1)]+[(RR,q(RR)-.012)]+[(max(.002,RR*(N-i)/N),q(RR*(N-i)/N)-.014) for i in range(2,N+1,3)],64,D)
if not LITE:
    for r in(.28,.44,.6):   # 板どめのボルト
        for k in range(24): a=(k+.5)/24*math.tau; rod('steel',(math.cos(a)*r,math.sin(a)*r,q(r)),(math.cos(a)*r,math.sin(a)*r,q(r)+.006),.005,5,D)
tor('yellow',RR,.014,D@Matrix.Translation((0,0,q(RR)-.004)),96,8)
for r in(.2,.36,.52): tor('steel',r,.0026,D@Matrix.Translation((0,0,q(r)+.002)),64,4)
for k in range(24):   # 反射板の継ぎ目と、裏の骨
    a=k/24*math.tau; c,s=math.cos(a),math.sin(a); P=lambda r,o:(c*r,s*r,q(r)+o)
    if not LITE or k%2==0:
        for i in range(6): r0,r1=.07+(RR-.07)*i/6,.07+(RR-.07)*(i+1)/6; rod('steel',P(r0,.002),P(r1,.002),.002,4,D)
    if k%2==0:
        rs=[.1,.24,.38,.52,.64]
        for r0,r1 in zip(rs,rs[1:]):
            d0,d1=-.13+.18*r0,-.13+.18*r1; bar('yellow',P(r0,d0),P(r1,d1),.009,M=D); bar('yellow',P(r0,d0),P(r1,-.016),.006,M=D); bar('yellow',P(r1,d1),P(r1,-.016),.006,M=D)
for r in(.24,.52): tor('yellow',r,.005,D@Matrix.Translation((0,0,q(r)-.13+.18*r)),48,6)
rev('dark',[(.11,-.15),(.12,-.13),(.12,-.03),(.08,-.012)],32,D); box('dark',(0,0,-.13),(.22,.12,.09),.01,D)
FZ=.58   # 焦点の受信器と 4 本の脚
for k in range(4): a=math.radians(45+k*90); r=.5; rod('yellow',(math.cos(a)*r,math.sin(a)*r,q(r)),(math.cos(a)*.045,math.sin(a)*.045,FZ),.0095,10,D)
rev('yellow',[(.03,FZ-.06),(.055,FZ-.04),(.06,FZ+.05),(.045,FZ+.09),(.01,FZ+.1)],28,D); rev('light',[(.001,FZ-.066),(.026,FZ-.066),(.03,FZ-.058)],20,D)
for s in(-1,1): rod('steel',AZ@V((s*.07,-.05,1.05)),D@V((s*.07,-.16,.02)),.012,12); rod('dark',AZ@V((s*.07,-.05,1.05)),(AZ@V((s*.07,-.05,1.05))).lerp(D@V((s*.07,-.16,.02)),.55),.018,12)
# ---- サーバーの棚（弧に並べる）
W,DP,HH=.215,.24,.74; RA=.76
def rack(M,k,open_=False):
    for x in(-1,1):
        box('blue',(x*(W/2-.004),0,HH/2+.02),(.008,DP,HH),0,M)
        for y in(-1,1): box('steel',(x*(W/2-.007),y*(DP/2-.007),HH/2+.02),(.014,.014,HH),0,M)
    box('dark',(0,.01,HH/2+.02),(W-.02,DP-.04,HH-.02),0,M); box('blue',(0,0,HH+.02),(W,DP,.014),.003,M); box('dark',(0,0,.014),(W-.01,DP-.01,.028),0,M)
    for j in range(2): rod('dark',(-.045+j*.09,.02,HH+.026),(-.045+j*.09,.02,HH+.036),.034,18,M); tor('steel',.034,.003,M@Matrix.Translation((-.045+j*.09,.02,HH+.037)),18,5)
    z=.055; y=-DP/2+.012
    if LITE:   # 軽い版: 段と灯りを少なく大きくして、小さくても消えないようにする
        for k in range(8):
            z=.075+k*.084; box('steel',(-.03,y,z),(.1,.012,.03),0,M); box(['light','light','green','light','orange'][(k*3+int(M.translation.x*50))%5],(.055,y-.004,z),(.05,.012,.034),0,M)
        z=HH
    while z<HH-.02:
        u=random.choice([.026,.026,.026,.054]); 
        if z+u>HH: break
        box('steel',(0,y+.004,z+u/2),(W-.04,.014,u-.006),0,M)
        for s in(-1,1): box('dark',(s*(W/2-.03),y-.005,z+u/2),(.008,.006,u*.5),0,M)
        if u>.03:
            for j in range(6): box('dark',(-.06+j*.018,y-.004,z+u/2),(.013,.003,.038),0,M)
        else:
            for j in range(2): box('dark',(-.045+j*.04,y-.004,z+u/2),(.034,.003,.009),0,M)
        for j in range(3):
            c=random.choice(['light','light','light','green','orange']); box(c,(.024+j*.018,y-.007,z+u/2),(.013,.005,.013),0,M)
        z+=u
    g=M@Matrix.Translation((-W/2,-DP/2,0))@R(-112 if open_ else 0,'Z')@Matrix.Translation((W/2,0,0))   # 網の扉
    for s in(-1,1): box('blue',(s*(W/2-.007),-.006,HH/2+.02),(.014,.01,HH-.01),0,g)
    for z in(.032,HH+.006): box('blue',(0,-.006,z),(W,.01,.014),0,g)
    if open_: box('mesh',(0,-.006,HH/2+.02),(W-.02,.002,HH-.03),0,g)
    for z in(.12,HH-.08): rod('steel',(-W/2-.002,-.004,z),(-W/2-.002,-.004,z+.05),.007,8,g)   # 蝶番
    rod('yellow',(W/2-.012,-.016,HH*.5),(W/2-.012,-.016,HH*.62),.004,8,g)
ang=[199,220,241,262,283,304,325]
for k,a in enumerate(ang):
    r=math.radians(a); M=at(px+math.cos(r)*RA,py-.02+math.sin(r)*RA,0,a+90); rack(M,k,k==5)
    col=['orange','yellow','blue','green'][k%4]   # 配線: 棚の上 → 輪の受け皿
    for j in range(4):
        o=(j-1.5)*.011; tube(col if j%2 else 'dark',[M@V((o,.09,HH+.02)),M@V((o,.09,HH+.09+j*.004)),M@V((o,.2,HH+.105+j*.004))],.0045,6)
rt=RA-.21; C=at(px,py-.02,HH+.1)
for d in(-.045,.045): tor('steel',rt+d,.005,C,60,6,192,344)
for k in range(39):
    a=math.radians(192+k*4); rod('steel',C@V((math.cos(a)*(rt-.045),math.sin(a)*(rt-.045),0)),C@V((math.cos(a)*(rt+.045),math.sin(a)*(rt+.045),0)),.0028,5)
for j,c in enumerate(['orange','dark','yellow','blue','dark']): tor(c,rt-.026+j*.013,.006,C@Matrix.Translation((0,0,.011)),60,6,194,342)
for a in ang:   # 受け皿を棚の上から支える脚
    M=at(px+math.cos(math.radians(a))*RA,py-.02+math.sin(math.radians(a))*RA,0,a+90)
    for s in(-1,1): tube('steel',[M@V((s*.08,.1,HH+.02)),M@V((s*.08,.1,HH+.1)),M@V((s*.08,.17,HH+.1))],.0045,6)
for a in(210,268,326):
    r=math.radians(a); p=C@V((math.cos(r)*(rt-.045),math.sin(r)*(rt-.045),0)); 
    for j in range(3): rod(['orange','dark','yellow'][j],p+V((0,0,.012+j*.01)),V((px+math.cos(r)*.16,py+math.sin(r)*.16,.8+j*.014)),.0055,6)
# ---- 床・空調・点検の台
for k in range(-6,7):
    v=k*.16; h=math.sqrt(1.08**2-v*v)
    bar('dark',(v,-h,.004),(v,h,.004),.004,.003); bar('dark',(-h,v,.004),(h,v,.004),.004,.003)
for x,y,d in[(-.6,.62,-40),(.62,.6,40)]:   # 外の空調機
    M=at(x,y,0,d+180)@Matrix.Scale(1.35,4)
    box('white',(0,0,.13),(.34,.2,.22),.01,M); box('dark',(0,0,.012),(.3,.16,.024),0,M)
    for s in(-1,1):
        T=M@Matrix.Translation((s*.08,0,.24)); rod('dark',(0,0,0),(0,0,.006),.064,28,T); tor('steel',.066,.005,T@Matrix.Translation((0,0,.006)),28,6)
        for j in range(6): a=j/6*math.tau; bar('steel',(0,0,.012),(math.cos(a)*.06,math.sin(a)*.06,.012),.014,.003,T)
    for j in range(9): box('steel',(0,-.101,.05+j*.019),(.3,.004,.006),0,M)
M=at(.3,-.8,0,20)   # 点検の台とノート型の画面（人形の腰の高さ）
for z in(.05,.2,.34): box('steel',(0,0,z),(.24,.17,.012),.003,M)
for x in(-.112,.112):
    for y in(-.077,.077): rod('steel',(x,y,.02),(x,y,.345),.005,8,M); rod('dark',(x-.006,y,.014),(x+.006,y,.014),.014,14,M)
tube('steel',[(.112,-.077,.33),(.15,-.077,.38),(.15,.077,.38),(.112,.077,.33)],.005,8,M)
box('dark',(-.01,-.02,.352),(.16,.1,.009),.002,M)
for j in range(4): box('steel',(-.01,-.045+j*.016,.358),(.13,.01,.003),0,M)
T=M@Matrix.Translation((-.01,.032,.356))@R(-14,'X'); box('dark',(0,0,.052),(.16,.007,.104),.002,T); box('light',(0,-.0045,.053),(.142,.002,.086),0,T)
box('blue',(.05,0,.235),(.09,.12,.055),.004,M); box('blue',(-.05,0,.08),(.1,.12,.045),.004,M)
H=.36   # 棚の高さ 2m と見比べた人形: 台で画面を見る人と、棚を点検する人
person(at(.24,-.965,.004,198),H,'orange',None,55)
person(at(-.33,-.79,.004,160),H,'green',None,75)
finish()
