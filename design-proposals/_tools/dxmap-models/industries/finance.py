# 金融・保険業: 柱の並ぶ銀行の正面と、開いた丸い金庫の扉
from kit import *
from kit import _add
random.seed(7)
base()
def R(a,ax): return Matrix.Rotation(math.radians(a),4,ax)
def rev(m,pts,n,M=None,nl=28):
    """lathe と同じ。軽い版でも丸さを残す"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def hoop(m,pts,n,M=None,nl=30):
    """輪の断面 (半径, 高さ) を一周させた、穴のあいた形"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,((j+1)%k)*n+(i+1)%n,((j+1)%k)*n+i] for j in range(k) for i in range(n)],M)
def tor(m,rr,r,M=None,n=48,k=8):
    if LITE: k=4
    hoop(m,[(rr+math.cos(j/k*math.tau)*r,math.sin(j/k*math.tau)*r) for j in range(k)],n,M,20)
# ---- 階段と建物
HW=.78; y0=-.1; YF,YR=-.18,.52
for k in range(5): box('concrete',(0,.16,.018+k*.034),(1.8-k*.05,.86-k*.05,.034),.004); box('steel',(0,.16-.43+k*.025,.033+k*.034),(1.8-k*.05,.006,.005))
FZ=.17; CH=.86; TOP=FZ+CH
box('concrete',(0,.27,FZ+CH/2),(HW*2-.1,.44,CH),.004); box('dark',(0,.046,FZ+CH/2),(HW*2-.12,.006,CH-.04))
for x in(-1,1):   # 横の壁の窓と付け柱
    for k in range(3):
        y=.13+k*.15; box('glass',(x*(HW-.045),y,FZ+.42),(.006,.085,.42)); box('steel',(x*(HW-.044),y,FZ+.42),(.008,.006,.42)); box('concrete',(x*(HW-.04),y+.075,FZ+CH/2),(.03,.03,CH),.003)
        box('concrete',(x*(HW-.038),y,FZ+.2),(.03,.1,.014),.002)
def column(x,y):
    M=at(x,y,FZ); box('white',(0,0,.014),(.128,.128,.028),.004,M); rev('white',[(.06,.028),(.062,.036),(.058,.046),(.05,.05),(.053,.058),(.049,.064)],28,M,12)
    n=10 if LITE else 40   # 縦の溝
    vs=[];zs=[.062,.25,.45,CH-.085]; rs=[.05,.049,.046,.041]
    for r,z in zip(rs,zs):
        for i in range(n): a=i/n*math.tau; q=r*(1 if i%2 or LITE else .9); vs.append((math.cos(a)*q,math.sin(a)*q,z))
    _add('white',vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(3) for i in range(n)],M)
    rev('white',[(.042,CH-.085),(.047,CH-.08),(.043,CH-.072),(.045,CH-.06),(.06,CH-.04),(.062,CH-.03)],28,M,12)
    for s in(-1,1): rod('yellow',(s*.05,-.056,CH-.05),(s*.05,.056,CH-.05),.018,14,M)
    box('white',(0,0,CH-.015),(.13,.13,.03),.004,M)
XS=[.42,.565,.71]
for x in XS:
    for s in(-1,1): column(s*x,y0)
# 梁・歯形の飾り・三角の破風
W2=HW+.01; YM=(YF+YR)/2; YD=YR-YF
box('white',(0,YM,TOP+.03),(W2*2-.04,YD,.06),.004); box('concrete',(0,YM,TOP+.085),(W2*2-.06,YD-.02,.055),.003); box('white',(0,YM,TOP+.128),(W2*2+.05,YD+.06,.03),.005)
for k in range(36): box('white',(-W2+.03+k*(W2*2-.06)/35,YF-.005,TOP+.103),(.02,.03,.018))
for k in range(9): box('yellow',(-.68+k*.17,YF+.008,TOP+.075),(.09,.008,.012),0)
PZ=TOP+.143; PH=.4
prof('concrete',[(-W2+.02,PZ),(W2-.02,PZ),(0,PZ+PH-.02)],YF+.03,YR-.02)
for s in(-1,1):
    a,b=V((s*(W2+.03),0,PZ+.005)),V((0,0,PZ+PH+.012)); d=(b-a); nrm=V((s*d.z*s,0,-d.x*s)); u=V((-d.z,0,d.x)).normalized()*(.045 if s<0 else -.045)
    pts=[(a.x,a.z),(b.x,b.z),(b.x,b.z-.05),(a.x-s*.12,a.z)]
    prof('white',pts,YF-.045,YR+.03,None,.003)
    for k in range(11):   # 屋根の板の継ぎ目
        t=(k+.6)/11.6; p=a.lerp(b,t); rod('steel',(p.x,YF-.04,p.z+.003),(p.x,YR+.025,p.z+.003),.005,6)
G=Matrix.Translation((0,YF+.03,PZ+.15))@R(90,'X')   # 破風の硬貨の飾り
rev('yellow',[(.115,0),(.115,.022),(.1,.026),(.098,.016),(.01,.016)],48,G); rev('yellow',[(.055,.012),(.055,.024),(.05,.028),(.004,.028)],30,G,14)
for s in(-1,1):
    for k in range(4): rod('yellow',(s*(.17+k*.08),YF+.026,PZ+.05),(s*(.17+k*.08),YF+.026,PZ+.235-k*.042),.011,8)
rev('yellow',[(.03,0),(.034,.012),(.014,.03),(.012,.05),(.026,.075),(.02,.1),(.002,.115)],24,at(0,YF-.02,PZ+PH+.01))
# ---- 金庫（正面の真ん中）
VR=.33; VZ=FZ+VR+.1; VY=y0-.02
V0=Matrix.Translation((0,VY,VZ))@R(90,'X')   # 局所の z が手前
prof('concrete',[(-.36,FZ),(.36,FZ),(.36,TOP),(-.36,TOP)],VY+.05,VY+.2,None,.004)
hoop('steel',[(VR-.03,-.1),(VR+.035,-.1),(VR+.035,.03),(VR+.02,.045),(VR-.0,.045),(VR-.03,.02)],72,V0)
hoop('dark',[(VR-.06,-.12),(VR-.03,-.12),(VR-.03,.015),(VR-.06,.0)],72,V0)
for k in range(24): a=k/24*math.tau; rod('dark',(math.cos(a)*(VR+.012),math.sin(a)*(VR+.012),.044),(math.cos(a)*(VR+.012),math.sin(a)*(VR+.012),.052),.0085,10,V0)
rev('dark',[(VR-.06,-.055),(VR-.06,-.045)],48,V0)   # 奥の闇
for r in range(4):   # 中の棚: 金の延べ棒と灯り
    z=VZ-.2+r*.115; h=math.sqrt(max(.002,(VR-.07)**2-(z-VZ)**2)); box('steel',(0,VY+.0,z),(h*2,.085,.008))
    n=int(h*2/.07)
    for k in range(n):
        x=(k-(n-1)/2)*.069
        for l in range(2 if (k+r)%3 else 1): prof('yellow',[(-.029,0),(.029,0),(.021,.026),(-.021,.026)],-.04,.035,Matrix.Translation((x,VY-.005,z+.004+l*.027)),.002)
    if r: box('light',(0,VY-.02,z-.007),(h*1.7,.012,.006))
# 扉: 右の蝶番で外へ開く。見えるのは、かんぬきとハンドルのある面
HX=VR+.05   # DO の z が見える側（内側）、DB の z が外側
DO=Matrix.Translation((HX,VY-.075,VZ))@R(142,'Z')@Matrix.Translation((-HX,0,0))@R(-90,'X')

DB=DO@R(180,'X'); rev('steel',[(VR-.055,-.02),(VR-.035,-.0),(VR-.035,.07),(VR+.0,.07),(VR+.0,.075)],72,DB,34)
hoop('yellow',[(VR+.012,-.045),(VR+.03,-.035),(VR+.03,-.0),(VR+.012,.006),(VR-.05,.006),(VR-.05,-.045)],72,DB)
D2=DO
rev('yellow',[(VR-.05,.0),(VR-.05,.045),(VR-.075,.055),(VR-.09,.05),(VR-.095,.035),(.12,.035),(.115,.06),(.07,.066),(.05,.066)],72,D2,34)
for k in range(16):   # かんぬき
    a=k/16*math.tau; c,s=math.cos(a),math.sin(a); rod('steel',(c*.15,s*.15,.052),(c*(VR+.06),s*(VR+.06),.052),.0135,14,D2); box('dark',(c*.2,s*.2,.05),(.03,.045,.024),.003,D2,a)
tor('steel',.15,.012,D2@Matrix.Translation((0,0,.055)),56,8)
W=D2@Matrix.Translation((0,0,.115)); tor('steel',.14,.015,W,48,8); rev('steel',[(.036,-.05),(.034,.012),(.02,.02)],28,W)
for k in range(5): a=math.radians(18+k*72); c,s=math.cos(a),math.sin(a); rod('steel',(0,0,0),(c*.2,s*.2,0),.011,10,W); ball('dark',(c*.205,s*.205,0),.021,12,W)
for z in(-.16,.16):   # 蝶番
    p=V((HX,VY-.075,VZ+z)); rod('dark',p-V((0,0,.05)),p+V((0,0,.05)),.03,20); box('dark',(HX+.0,VY-.02,VZ+z),(.07,.1,.06),.006)
# ---- 積んだ硬貨（手前。右へ行くほど高い）
def coin(x,y,z,r,rz,M=None,m='yellow',top=True):
    T=(M or Matrix())@at(x,y,z,rz); h=.026
    rev(m,[(r*.97,0),(r,.003),(r,h-.003),(r*.97,h)]+([(r*.84,h),(r*.82,h-.004),(.004,h-.004)] if top else []),28,T,16)
    if not LITE:
        for i in range(12): a=(i/12-.02)*math.pi*1.25+math.pi*.9-math.radians(rz); box(m,(math.cos(a)*r,math.sin(a)*r,h/2),(.004,.005,h*.7),0,T,a)
for x,y,n,r in[(-.86,-.42,5,.1),(-.66,-.52,10,.1),(-.44,-.6,15,.1),(-.62,-.76,3,.09),(-.24,-.84,2,.09)]:
    for k in range(n): coin(x+random.uniform(-.006,.006),y+random.uniform(-.006,.006),.004+k*.027,r,random.random()*20,top=k==n-1)
    T=at(x,y,.004+n*.027-.005); rev('yellow',[(r*.5,-.001),(r*.5,.006),(r*.46,.009),(.004,.009)],24,T,12); tor('yellow',r*.66,.003,T@Matrix.Translation((0,0,.002)),24,6)
coin(0,0,0,.09,0,Matrix.Translation((-.4,-.86,.092))@R(-12,'Z')@R(78,'X'))
# ---- 延べ棒の山・敷石・柵の柱
B=at(.58,-.72,.004,14)
for l,n in enumerate((4,3,2)):
    for k in range(n): prof('yellow',[(-.043,0),(.043,0),(.032,.045),(-.032,.045)],-.09,.09,B@Matrix.Translation(((k-(n-1)/2)*.09,0,l*.046)),.004)
for k in range(7): box('concrete',(0,-.35-k*.095,.006),(.3,.085,.008),.002)
for s in(-1,1):
    for k in range(3):
        x,y=s*.2,-.44-k*.22
        if s>0 and k==0: continue
        rev('steel',[(.032,0),(.03,.01),(.008,.016),(.007,.15),(.014,.156),(.002,.175)],16,at(x,y,.004),8)
        if k<2 and not(s>0 and k==0):
            q=[V((x,y-.22*t,.15-.05*math.sin(math.pi*t))) for t in[i/8 for i in range(9)]]; tube('red',q,.006,8)
for s in(-1,1): x=s*.93; rev('steel',[(.03,0),(.026,.02),(.01,.03),(.009,.36),(.02,.37)],16,at(x,-.42),8); ball('light',(x,-.42,.405),.038,18)
m=.17   # 階段 1 段 20cm と見比べた人形: 案内の行員・客・警備
person(at(.12,-.52,.012,150),m,'blue',None,40); person(at(.0,-.74,.012,-20),m,'white',None,30); person(at(-.42,-.21,.036,0),m,'dark',None,8)
box('dark',(.075,-.75,.012+.42*m),(.09*m,.3*m,.26*m),.002)
finish()
