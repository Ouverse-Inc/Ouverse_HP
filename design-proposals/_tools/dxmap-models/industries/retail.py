# 小売業: しま模様の日よけの店（屋根と右の正面を切り開いて、棚・商品・レジを見せる）
from kit import *
random.seed(48)
base()
U=.24   # このモデルでの 1m
def profx(m,pts,x0,x1,bev=0):
    """yz の輪郭を x 方向に押し出す"""
    prof(m,pts,-x1,-x0,at(0,0,0,90),bev)
L,R,F,B=-.76,.76,.02,.68; FT,BT=.86,1.14; CX=.12   # 店の左右・前後、前と奥の壁の高さ。CX から右は正面を切り開く
# ---- 床・歩道
box('concrete',(0,(F+B)/2,.014),(R-L+.03,B-F+.03,.028),.004)
box('cream',(0,(F+B)/2,.03),(R-L-.03,B-F-.03,.006))
for k in range(1,11): bar('plank',(L+(R-L)*k/11,F+.01,.0335),(L+(R-L)*k/11,B-.01,.0335),.003,.001)
for k in range(1,5): bar('plank',(L+.01,F+(B-F)*k/5,.0335),(R-.01,F+(B-F)*k/5,.0335),.003,.001)
for k in range(-6,7):   # 敷石の目地
    x=k*.15; e=math.sqrt(max(0,1.08**2-x*x)); bar('steel',(x,-min(e,.812),.0045),(x,-.0,.0045),.003,.001)
for y in(-.16,-.32,-.48,-.64,-.8)[:]: e=math.sqrt(1.08**2-y*y); bar('steel',(-e,y,.0045),(e,y,.0045),.003,.001)
e=math.sqrt(1.1**2-.84**2); bar('concrete',(-e,-.84,.012),(e,-.84,.012),.03,.024)
for k in range(5): box('white',(-.44+k*.22,-.98,.005),(.13,.024,.003))
# ---- 壁（奥が高く、手前へ下がる切り口）
box('concrete',(0,B,BT/2),(R-L+.03,.028,BT),.003); box('blue',(0,B,BT+.008),(R-L+.045,.042,.018),.004)
for x in(L,R):
    s=1 if x>0 else -1; fh=FT if s<0 else .1; profx('concrete',[(F,0),(B,0),(B,BT),(B-.2,BT),(F+.12,fh),(F,fh)],x-.013,x+.013)
    for a,b in(((B,BT+.008),(B-.2,BT+.008)),((B-.2,BT+.008),(F+.12,fh+.008)),((F+.12,fh+.008),(F-.01,fh+.008))): bar('blue',(x,*a),(x,*b),.042,.018)
    for k in range(9): z=.08+k*.085; bar('white',(x+s*.0145,F if s<0 or z<.1 else F+.12+(z-.1)/(BT-.1)*(B-F-.32)+.01,z),(x+s*.0145,B,z),.005,.006)
for k in range(12): bar('white',(L,B+.016,.08+k*.085),(R,B+.016,.08+k*.085),.005,.006)
box('dark',(.4,B+.018,.27),(.24,.012,.5),.003); box('steel',(.48,B+.028,.26),(.012,.016,.05),.003); box('white',(-.3,B+.07,.12),(.2,.09,.17),.008); rod('dark',(-.33,B+.115,.12),(-.33,B+.119,.12),.06,24)
# ---- 店の正面
def frame(x0,x1,z0,z1,n,y=F,g=True):
    if g: box('glass',((x0+x1)/2,y,(z0+z1)/2),(x1-x0,.005,z1-z0))
    for z in(z0,z1): bar('dark',(x0,y,z),(x1,y,z),.026,.018)
    for k in range(n+1): x=x0+(x1-x0)*k/n; bar('dark',(x,y,z0),(x,y,z1),.018,.026)
WT=.6
for x0,x1,n in((L+.02,-.34,2),):
    box('plank',((x0+x1)/2,F,.095),(x1-x0,.03,.135),.003); k0=max(2,round((x1-x0)/.12))
    for k in range(k0): box('cream',(x0+(x1-x0)*(k+.5)/k0,F-.017,.095),((x1-x0)/k0-.03,.006,.09),.002)
    box('white',((x0+x1)/2,F-.01,.168),(x1-x0+.01,.055,.014),.003); frame(x0,x1,.18,WT,n)
box('plank',((L+CX)/2,F,(WT+FT)/2+.01),(CX-L,.028,FT-WT-.02),.003); box('blue',((L+CX)/2-.007,F,FT+.008),(CX-L+.03,.045,.018),.004); box('blue',(CX+.004,F,FT/2),(.018,.045,FT),.003)   # 切り口
box('concrete',((CX+R)/2,F,.045),(R-CX,.026,.07),.002); box('blue',((CX+R)/2,F,.084),(R-CX,.04,.014),.003)
frame(-.32,.08,.036,WT,1,g=False); bar('dark',(-.32,F,.53),(.08,F,.53),.02)
for s,x in((-1,-.312),(1,.072)):   # 開いた両開きの扉
    M=at(x,F-.012,0,-104 if s<0 else -76)
    box('glass',(.1,0,.285),(.17,.005,.44),0,M)
    for a in(.012,.192): box('dark',(a,0,.285),(.02,.016,.49),.002,M)
    for z in(.055,.52): box('dark',(.102,0,z),(.18,.016,.024),.002,M)
    for q in(-1,1): rod('yellow',(.165,q*.018,.2),(.165,q*.018,.37),.006,10,M)
box('dark',(-.12,-.1,.008),(.3,.17,.01),.003); box('blue',(-.12,-.1,.0135),(.26,.13,.003),.001)
# ---- しまの日よけ
N=11; AW=CX+.03-L+.03; P0,P1=(F-.012,.845),(-.255,.69); n=3 if LITE else 8
cur=[(P0[0]+(P1[0]-P0[0])*math.sin(math.pi/2*i/n),P1[1]+(P0[1]-P1[1])*math.cos(math.pi/2*i/n)) for i in range(n+1)]
for k in range(N):
    x0=L-.03+AW*k/N; x1=x0+AW/N; m='yellow' if k%2==0 else 'white'
    profx(m,cur+[(y+.006,z-.012) for y,z in cur[::-1]],x0+.0004,x1-.0004)
    c=(x0+x1)/2; r=AW/N/2; h=3 if LITE else 8
    prof(m,[(x0+.0004,.692),(x0+.0004,.645)]+[(c-math.cos(math.pi*i/h)*r*.99,.645-math.sin(math.pi*i/h)*r*.62) for i in range(1,h)]+[(x1-.0004,.645),(x1-.0004,.692)],P1[0]-.004,P1[0]+.004)
for z,y in((.69,P1[0]+.012),): rod('steel',(L-.03,y,z),(CX+.03,y,z),.008,12)
for x in(L-.025,-.33,CX+.02): bar('steel',(x,F-.01,.63),(x,P1[0]+.012,.685),.009); 
for x in(-.64,-.4,-.16,.06): tube('steel',[(x,F-.012,.86),(x,-.1,.93),(x,-.135,.915)],.006,10); lathe('dark',[(.034,.885),(.03,.905),(.012,.92)],20,at(x,-.135)); lathe('light',[(.026,.884),(.026,.888)],16,at(x,-.135))
# ---- 商品
COL=('blue','red','green','orange','yellow','cream','white')
def item(M,x,y,z,w,h,kind,m,d=.05):
    if kind=='box': box(m,(x,y,z+h/2),(w,d,h),0,M); box('white' if m!='white' else 'blue',(x,y-d/2-.0006,z+h*.55),(w*.7,.001,h*.3),0,M)
    elif kind=='can':
        r=min(w,.034)/2; rod(m,(x,y,z),(x,y,z+h),r,10,M); rod('steel',(x,y,z+h),(x,y,z+h+.004),r*.9,8,M)
    else:
        r=min(w,.034)/2; lathe(m,[(r,z),(r,z+h*.58),(r*.38,z+h*.78),(r*.38,z+h*.92)],5 if LITE else 10,M@at(x,y)); rod('white',(x,y,z+h*.92),(x,y,z+h),r*.46,6,M)
def shelf(M,x0,x1,y,z,hmax):
    """棚 1 段に、同じ商品を 2〜4 個ずつ並べる"""
    x=x0+.006
    while x<x1-.02:
        kind=random.choice(('box','box','can','bottle')); w=random.uniform(.03,.055) if kind=='box' else random.uniform(.028,.034); h=random.uniform(.55,.95)*hmax if kind!='can' else min(.055,hmax*.8); m=random.choice(COL)
        for i in range(random.randint(2,4)):
            if x+w>x1: return
            item(M,x+w/2,y,z,w-.004,h,kind,m); x+=w
        x+=.008
# 奥の壁の棚
I=Matrix(); sx=[L+.03,-.27,.2,R-.03]
for x in sx: box('plank',(x,B-.065,.54),(.014,.1,1.0),.002)
for l in range(6):
    z=.08+l*.17; box('plank',(0,B-.065,z),(sx[-1]-sx[0],.1,.012),.002); box('light',(0,B-.112,z-.01),(sx[-1]-sx[0]-.02,.004,.005))
    for a,b in zip(sx,sx[1:]): 
        if l>1 or b>.1: shelf(I,a+.012,b-.012,B-.08,z+.006,.135 if l<5 else .11)
# 中の島の棚（両面）
def gondola(cx,cy,w,deg=0):
    M=at(cx,cy,.033,deg); box('white',(0,0,.02),(w,.15,.04),.004,M); box('white',(0,0,.17),(w,.012,.3),.002,M)
    for z in(.04,.14,.24):
        box('white',(0,0,z),(w,.15 if z<.2 else .12,.008),.002,M); box('blue',(0,-.076 if z<.2 else -.061,z),(w,.003,.014),0,M)
        shelf(M,-w/2,w/2,-.042,z+.004,.085)
    for s in(-1,1): box('steel',(s*w/2,0,.17),(.008,.1,.3),.002,M)
    for k in range(int(w/.05)): item(M,-w/2+.03+k*.05,0,.32,.036,.05,'can' if k%3 else 'bottle',COL[k%5])
gondola(-.42,.33,.5)
G=at(.24,.43,.033)   # 平台に積んだ缶
lathe('plank',[(.07,0),(.07,.01),(.015,.02),(.015,.13),(.1,.135),(.1,.15)],28,G)
for q,z,k0 in((.07,.15,9),(.04,.2,5),(.0,.25,1)):
    for k in range(k0): a=k/k0*math.tau; item(G,math.cos(a)*q,math.sin(a)*q,z,.034,.046,'can',('red','white')[(k+k0)%2] if q else 'yellow')
# レジ
C=at(.53,.22,.033)
box('plank',(0,0,.1),(.3,.13,.2),.005,C); box('white',(0,0,.208),(.33,.16,.016),.005,C)
for k in range(5): box('cream',(-.12+k*.06,-.067,.1),(.045,.005,.15),.001,C)
box('dark',(.06,.0,.225),(.1,.09,.02),.004,C); rod('dark',(.06,.01,.23),(.06,.01,.27),.009,10,C); T=C@Matrix.Translation((.06,.0,.3))@Matrix.Rotation(math.radians(-14),4,'X'); box('dark',(0,0,0),(.12,.01,.085),.004,T); box('light',(0,-.0062,0),(.106,.001,.072),0,T)
box('dark',(-.07,-.03,.226),(.035,.055,.02),.004,C); box('glass',(-.07,-.03,.238),(.028,.03,.002),0,C); box('white',(.135,.03,.235),(.04,.04,.035),.004,C)
def bag(M,m,w=.07,d=.036,h=.085):
    box(m,(0,0,h/2),(w,d,h),.002,M); box('white',(0,-d/2-.0006,h*.5),(w*.45,.001,h*.3),0,M)
    for s in(-1,1): tube('dark',[(-w*.22,s*d*.42,h),(-w*.2,s*d*.4,h+.035),(w*.2,s*d*.4,h+.035),(w*.22,s*d*.42,h)],.0022,6,M)
bag(C@at(-.13,.02,.216,10),'yellow')
person(at(.54,.37,.033,-8),U,'yellow',None,38)
# つり下げの明かり
bar('steel',(L,.45,.98),(R,.45,.98),.012)
for x in(-.5,-.1,.3,.6):
    y,z=.45,.98; rod('dark',(x,y,z),(x,y,z-.09),.003,6); lathe('yellow',[(.045,z-.135),(.04,z-.115),(.014,z-.09),(.01,z-.085)],20,at(x,y)); ball('light',(x,y,z-.135),.02,12)
# ---- 店先: 果物と野菜の台
def fruit(m,c,r,M): lathe(m,[(r*.92,-r*.3),(r*.95,r*.3),(r*.6,r*.78),(r*.12,r*.95)],5 if LITE else 10,M@Matrix.Translation(c))   # 底は見えないので作らない
S=at(-.53,-.4)
for row in range(3):
    zt=.14+row*.062; yy=-.1+row*.095
    for c in range(3):
        x=-.15+c*.15; A=S@Matrix.Translation((x,yy,zt))@Matrix.Rotation(math.radians(20),4,'X')
        box('plank',(0,0,.004),(.14,.092,.007),0,A)
        for q in(-1,1): box('plank',(q*.068,0,.02),(.006,.096,.036),.001,A); box('plank',(0,q*.046,.02),(.142,.006,.034),.001,A)
        m=(('orange','red','green','yellow'),('green','yellow','red','orange'),('red','green','orange','green'))[row][c]; r=.0165
        for i in range(0,4,3 if LITE else 1):
            for j in range(2): fruit(m,(-.048+i*.032+random.uniform(-.002,.002),-.02+j*.037,.026),r,A)
        for i in range(3): fruit(m,(-.032+i*.032,-.002,.048),r,A)
        box('white',(0,-.052,.046),(.05,.003,.03),.001,A)
for s in(-1,0,1):
    x=s*.225; bar('plank',(x,-.15,0),(x,-.15,.13),.016,None,S); bar('plank',(x,.14,0),(x,.14,.29),.016,None,S); bar('plank',(x,-.16,.12),(x,.15,.285),.014,None,S); bar('plank',(x,-.15,.05),(x,.14,.05),.012,None,S)
for y,z in((-.15,.05),(.14,.05),(-.15,.12)): bar('plank',(-.225,y,z),(.225,y,z),.012,None,S)
# ---- 買い物かご・カート・自転車・のぼり・植木
def basket(M,m='red',top=True):
    for z,k in((.0,.86),(.022,.92),(.044,.97),(.066,1.02))[0 if top else 3:]:
        a,b=.075*k,.05*k; tube(m,[(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(-a,-b,z)],.0032 if z<.06 else .005,6,M)
    if not top or LITE: return
    for i in range(9):
        t=-1+i/4
        for s in(-1,1): bar(m,(t*.0645,s*.043,0),(t*.0765,s*.051,.066),.003,None,M); bar(m,(s*.0645,t*.043,0),(s*.0765,t*.051,.066),.003,None,M)
    box(m,(0,0,.001),(.128,.085,.003),0,M)
for k in range(5): basket(at(.27,-.12,.004+k*.021,k*1.2),'blue',k==4)
tube('dark',[(.27-.05,-.17,.16),(.27-.04,-.17,.2),(.27+.04,-.17,.2),(.27+.05,-.17,.16)],.004,8)
K=at(-.08,-.71,.0,14,U)   # カート（単位 m）
def pt(x,y,z): return (x,y,z)
lo,hi=[(-.32,-.2,.5),(.34,-.17,.56),(.34,.17,.56),(-.32,.2,.5)],[(-.42,-.27,.95),(.46,-.23,.92),(.46,.23,.92),(-.42,.27,.95)]
for ring in(lo,hi): tube('steel',ring+[ring[0]],.016,8,K)
for i in range(4):
    a,b,c,d=map(V,(lo[i],lo[(i+1)%4],hi[i],hi[(i+1)%4])); k0=9 if i%2==0 else 5
    for k in range(k0+1): t=k/k0; rod('steel',a.lerp(b,t),c.lerp(d,t),.007,5,K)
    for t in(.33,.66): rod('steel',a.lerp(c,t),b.lerp(d,t),.007,5,K)
for k in range(1,7): rod('steel',V(lo[0]).lerp(V(lo[1]),k/7),V(lo[3]).lerp(V(lo[2]),k/7),.007,5,K)
for s in(-1,1):
    tube('steel',[(-.44,s*.25,1.0),(-.36,s*.25,.5),(-.4,s*.26,.16),(.42,s*.2,.16)],.018,10,K); rod('steel',(.3,s*.17,.55),(.05,s*.23,.16),.016,8,K)
    for x in(-.38,.38): rod('dark',(x,s*.23-.02,.065),(x,s*.23+.02,.065),.065,18,K); box('steel',(x,s*.23,.13),(.05,.055,.07),.01,K)
    rod('steel',(-.44,s*.25,.98),(-.52,s*.25,1.02),.016,8,K)
rod('yellow',(-.52,-.26,1.02),(-.52,.26,1.02),.024,12,K)
for x,y,m,w,h in((-.12,-.08,'cream',.2,.26),(.1,.06,'green',.17,.3),(.27,-.05,'red',.14,.2),(-.15,.12,'white',.15,.3)): box(m,(x,y,.55+h/2),(w,.15,h),.01,K)
Y=at(.62,-.47,0,8,U*1.02)   # 自転車（単位 m）
def bike():
    n=10 if LITE else 24
    for cx in(-.52,.52):
        W=Y@Matrix.Translation((cx,0,.33))
        tube('dark',[(math.cos(i/n*math.tau)*.31,0,math.sin(i/n*math.tau)*.31) for i in range(n+1)],.022,8,W); tube('steel',[(math.cos(i/n*math.tau)*.283,0,math.sin(i/n*math.tau)*.283) for i in range(n+1)],.01,5,W)
        rod('steel',(0,-.05,0),(0,.05,0),.028,12,W)
        if not LITE:
            for i in range(14): a=i/14*math.tau; rod('steel',(0,.02*(-1)**i,0),(math.cos(a+.2)*.283,0,math.sin(a+.2)*.283),.003,4,W)
        tube('yellow',[(math.cos(math.radians(a))*.35,0,math.sin(math.radians(a))*.35) for a in range(20 if cx<0 else 40,175 if cx<0 else 150,15)],.018,6,W)
    bb,st,hd,hb=(-.08,0,.3),(-.2,0,.78),(.32,0,.82),(.36,0,.68)
    for a,b,r in((bb,st,.02),(bb,hb,.024),(V(st)*.72+V(bb)*.28,hd,.02),(hd,hb,.026),(bb,(-.52,.03,.33),.014),(bb,(-.52,-.03,.33),.014),((-.17,0,.68),(-.52,.03,.33),.012),((-.17,0,.68),(-.52,-.03,.33),.012),(hb,(.52,.035,.33),.016),(hb,(.52,-.035,.33),.016)): rod('blue',a,b,r,10,Y)
    rod('dark',st,(-.215,0,.9),.018,8,Y); prof('dark',[(-.35,.88),(-.05,.89),(-.05,.92),(-.2,.935),(-.36,.96)],-.07,.07,Y,.025)
    rod('dark',hd,(.3,0,1.0),.018,8,Y); tube('steel',[(.08,-.27,1.0),(.2,-.26,1.02),(.31,-.1,1.0),(.31,.1,1.0),(.2,.26,1.02),(.08,.27,1.0)],.014,8,Y)
    for s in(-1,1): rod('dark',(.06,s*.27,.998),(.18,s*.262,1.018),.022,10,Y)
    rod('dark',(-.08,-.05,.3),(-.08,.05,.3),.1,20,Y)
    for s in(-1,1): rod('steel',(-.08,s*.06,.3),(-.08+s*.13,s*.07,.3-s*.11),.012,8,Y); box('dark',(-.08+s*.14,s*.11,.3-s*.12),(.09,.08,.025),.006,Y)
    bar('dark',(-.08,-.055,.395),(-.52,-.055,.35),.012,None,Y); bar('dark',(-.08,-.055,.205),(-.52,-.055,.31),.012,None,Y)
    for z in(.72,.8,.88,.95): a=.13+(z-.72)*.12; tube('steel',[(.5-a,-a-.02,z),(.5+a,-a-.02,z),(.5+a,a+.02,z),(.5-a,a+.02,z),(.5-a,-a-.02,z)],.009,5,Y)
    for i in range(7):
        t=-1+i/3
        for s in(-1,1): rod('steel',(.5+t*.13,s*.15,.72),(.5+t*.157,s*.178,.95),.006,4,Y); rod('steel',(.5+s*.13,t*.15,.72),(.5+s*.157,t*.178,.95),.006,4,Y)
    box('steel',(.5,0,.72),(.26,.3,.01),0,Y); rod('light',(.68,0,.66),(.72,0,.66),.04,14,Y)
    rod('steel',(-.5,-.05,.33),(-.42,-.17,.01),.014,8,Y); box('steel',(-.62,0,.7),(.34,.14,.015),.004,Y)
    for s in(-1,1): rod('steel',(-.62,s*.06,.7),(-.52,s*.04,.33),.01,6,Y)
bike()
def flag(x,y,m,deg):
    M=at(x,y,0,deg); lathe('dark',[(.05,0),(.05,.012),(.02,.028),(.01,.05)],20,M); rod('white',(0,0,.03),(0,0,.68),.006,10,M); rod('white',(0,0,.665),(.15,0,.665),.004,8,M)
    n=4 if LITE else 12; g=lambda z:math.sin(z*14)*.012
    pts=[(g(.18+.47*i/n),.18+.47*i/n) for i in range(n+1)]; A=M@at(0,0,0,90); prof(m,pts+[(a+.004,z) for a,z in pts[::-1]],-.15,-.012,A); prof('white',[(a-.001,z) for a,z in pts[n//4:3*n//4+1]]+[(a+.005,z) for a,z in pts[n//4:3*n//4+1][::-1]],-.115,-.047,A)
flag(-.97,-.22,'yellow',-10); flag(.93,-.17,'yellow',186)
for x,y,s in((.8,-.7,1),(-.9,.02,.9)):
    lathe('white',[(.045*s,0),(.06*s,.1*s),(.062*s,.105*s),(.052*s,.105*s)],24,at(x,y)); rod('plank',(x,y,.09*s),(x,y,.2*s),.008,8)
    for dx,dy,dz,r in((0,0,.25,.07),(.035,-.02,.2,.045),(-.035,.02,.21,.05),(0,.01,.32,.045)): ball('green',(x+dx*s,y+dy*s,dz*s),r*s,6 if LITE else 12)
A=at(.27,-.7,0,-6)   # 立て看板（文字なし）
for s in(-1,1): T=A@Matrix.Translation((0,s*.04,0))@Matrix.Rotation(math.radians(s*13),4,'X'); box('plank',(0,0,.11),(.14,.01,.22),.003,T); box('dark',(0,s*.006,.12),(.115,.004,.165),.001,T); [box(m,(q,s*.009,z),(w,.002,h),0,T) for q,z,w,h,m in((0,.17,.06,.03,'yellow'),(-.02,.125,.06,.006,'white'),(-.02,.105,.06,.006,'white'),(-.02,.085,.06,.006,'white'))]
# お客さん
person(at(-.21,-.42,0,-80),U,'blue',None,52); bag(at(-.2,-.505,.1,12),'red',.06,.03,.075); person(at(.36,.1,.033,160),U,'white',None,45); bag(at(.29,.1,.13,80),'yellow',.065,.034,.08)
finish()
