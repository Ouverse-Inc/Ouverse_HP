# 飲食・給食業: 箸で麺を持ち上げた大きなラーメンの丼。後ろに、人の縮尺の店（のれん・カウンター・寸胴の鍋が並ぶ厨房）
from kit import *
from kit import _add as _add_
random.seed(11)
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
def tilt(x,y,z,rx=0,ry=0,rz=0): return Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(rx),4,'X')@Matrix.Rotation(math.radians(ry),4,'Y')
def circle(r,z,n=48,c=(0,0)): return [(c[0]+math.cos(i/n*math.tau)*r,c[1]+math.sin(i/n*math.tau)*r,z) for i in range(n)]
base()
# ---- 盆
bx,by=.0,-.31
box('plank',(bx,by,.017),(1.24,1.1,.014))
for s in(-1,1):
    box('plank',(bx,by+s*.56,.034),(1.28,.026,.06),.008); box('plank',(bx+s*.63,by,.034),(.026,1.1,.06),.008); box('yellow',(bx+s*.57,by,.0255),(.01,1.0,.003)); box('yellow',(bx,by+s*.5,.0255),(1.14,.01,.003))
# ---- 丼
B=at(bx,by,.026,0,1.1)
lathe('blue',[(.0001,.035),(.2,.035),(.21,.0),(.245,.0),(.25,.06),(.37,.105),(.48,.2),(.56,.34),(.603,.5),(.612,.55),(.6,.562),(.584,.55),(.55,.4),(.46,.25),(.3,.15),(.0001,.13)],64,B)
for r,z,w in[(.612,.553,.013),(.592,.462,.006),(.583,.436,.006),(.252,.05,.007)]: pipe('white',circle(r,z,64),w,6,B,True)
for k in range(22):   # 丼の外の柄
    a=k/22*math.tau; r=.541; T=B@Matrix.Rotation(a,4,'Z')@Matrix.Translation((r,0,.305))@Matrix.Rotation(math.radians(30),4,'Y'); box('white',(0,0,0),(.01,.05,.05),0,T@Matrix.Rotation(math.radians(45),4,'X'))
Z=.445
rod('rebar',(0,0,Z-.02),(0,0,Z),.566,64,B)
# ---- 麺
for k in range(36):
    r=random.uniform(.03,.44); a0=random.random()*math.tau; L=random.uniform(1.2,2.6); q=random.random()*6; w=random.uniform(.012,.03)
    P=[]
    for i in range(16):
        t=i/15; a=a0+L*t; rr=min(.5,r+math.sin(t*17+q)*w+.1*t); P.append((math.cos(a)*rr,math.sin(a)*rr*.9-.03,Z+.006+.035*(1-(rr/.56)**2)+math.sin(t*9+q)*.008))
    pipe('yellow',P,.0118,5,B)
hx,hy,hz=.02,-.02,1.32
for k in range(26):   # 箸にかけて持ち上げた麺（手前と奥に垂れる）
    x=(k%13-6)*.0215; s=1 if k<13 else -1; q=random.random()*6; e=random.uniform(.9,1.5); P=[]
    for i in range(20):
        t=i/19; z=hz+.03-(hz-Z+.02)*t; sw=min(1,t*7); P.append((hx+x*(1+.55*t*t*e)+math.sin(t*20+q)*.007*(t>.06),hy-s*(.032*math.sqrt(sw)+.05*t*t*e)+math.cos(t*16+q)*.006,z-.03*(1-math.sqrt(max(0,1-(1-sw)**2)))*0+(.0 if t else .012)))
    P.insert(0,(hx+x,hy,hz+.045)); pipe('yellow',P,.0118,5,B)
for s in(-1,1):   # 箸
    a,b=V((hx-.24,hy+s*.018,hz-.035+s*.012+.02)),V((hx+.86,hy+.12+s*.05,hz+.27+s*.018)); rod('red',a,b,.011,10,B,.021); d=(b-a); rod('steel',a+d*.86,a+d*.9,.0208,10,B)
# ---- 具
def egg(x,y,rz,lean):
    T=B@tilt(x,y,Z+.045,lean,0,rz)@Matrix.Diagonal((1,1.25,1,1)); k=9
    lathe('white',[(.0001,-.075)]+[(math.sin(math.pi/2*i/k)*.098,-.075*math.cos(math.pi/2*i/k)) for i in range(1,k+1)]+[(.0001,.0)],26,T); lathe('orange',[(.056,.0),(.05,.012),(.03,.019),(.0001,.021)],20,T)
egg(-.3,-.27,35,14); egg(-.13,-.4,8,14)
for i,(x,y,rz) in enumerate([(.33,-.2,-20),(.25,-.33,0),(.38,-.05,-40)]):   # 焼豚
    T=B@tilt(x,y,Z+.04+i*.004,18,0,rz); lathe('cream',[(.0001,-.014),(.12,-.014),(.125,0),(.12,.014),(.0001,.014)],30,T); pipe('rebar',circle(.122,0,30),.015,7,T,True)
    pipe('rebar',[(math.cos(t*.55)*(.014+.0056*t),math.sin(t*.55)*(.014+.0056*t),.016) for t in range(17)],.007,5,T)
T=B@tilt(.05,-.45,Z+.05,22,0,0)   # なると
lathe('white',[(.0001,-.014),(.082,-.014),(.082,.014),(.0001,.014)],28,T)
for k in range(14): a=k/14*math.tau; rod('white',(math.cos(a)*.08,math.sin(a)*.08,-.014),(math.cos(a)*.08,math.sin(a)*.08,.014),.014,8,T)
pipe('red',[(math.cos(t*.5)*(.006+.0024*t),math.sin(t*.5)*(.006+.0024*t),.017) for t in range(24)],.0065,5,T)
for i in range(3): surf('dark',lambda u,v,i=i:(-.4+i*.11+u*.2,.36+i*.035+.03*math.sin(u*3),Z-.06+v*.34+.02*u),6,4,B@tilt(0,0,0,0,0,0))   # のり
for k in range(6): box('plank',(-.42+k*.026,-.02+k*.012,Z+.045),(.02,.19,.022),.004,B@Matrix.Rotation(.12*k-.2,4,'Z'))   # メンマ
for k in range(28):   # ねぎ
    a,r=random.uniform(.2,2.4),random.uniform(.16,.44); T=B@tilt(math.cos(a)*r,math.sin(a)*r,Z+.05+random.random()*.02,random.uniform(-40,40),random.uniform(-40,40)); pipe('green',circle(.021,0,9),.0065,4,T,True)
# ---- 餃子の皿
T=at(.875,-.36,0,62)
lathe('white',[(.0001,.012),(.12,.012),(.13,.0),(.15,.0),(.22,.034),(.235,.045),(.22,.046),(.14,.022),(.0001,.02)],40,T); pipe('blue',circle(.226,.047,40),.005,6,T,True)
for k in range(4):
    G=T@at(0,-.125+k*.082,.022)
    surf('cream',lambda u,v:((u-.5)*.27*(1-.12*v),(.044*math.cos(v*math.pi/2))*math.sin(u*math.pi)**.5-.02*(u-.5)**2,.08*math.sin(v*math.pi/2)*math.sin(u*math.pi)**.6),16,5,G); surf('cream',lambda u,v:((u-.5)*.27*(1-.12*v),-(.044*math.cos(v*math.pi/2))*math.sin(u*math.pi)**.5-.02*(u-.5)**2,.08*math.sin(v*math.pi/2)*math.sin(u*math.pi)**.6),16,5,G)
    for j in range(7): u=.2+j*.1; bar('plank',((u-.5)*.24,-.007,.078*math.sin(u*math.pi)**.6+.004),((u-.5)*.24+.012,.007,.078*math.sin(u*math.pi)**.6+.004),.006,.012,G)
# ---- 泡のある飲み物のジョッキ
T=at(-.86,-.36,0,0,1.5)
lathe('glass',[(.0001,.0),(.105,.0),(.112,.02),(.112,.34),(.1,.34),(.1,.035),(.0001,.035)],24,T); lathe('yellow',[(.0001,.036),(.097,.036),(.097,.27),(.0001,.27)],24,T)
for k in range(12): a=k/12*math.tau; rod('steel',(math.cos(a)*.113,math.sin(a)*.113,.03),(math.cos(a)*.113,math.sin(a)*.113,.26),.006,6,T)
for k in range(11): a=k*2.4; r=.022*math.sqrt(k); ball('white',(math.cos(a)*r,math.sin(a)*r,.315+(.02 if k<5 else 0)),.042,9,T)
pipe('steel',[(-.11,0,.29),(-.17,0,.29),(-.2,0,.25),(-.2,0,.13),(-.17,0,.08),(-.11,0,.08)],.014,8,T@Matrix.Rotation(.5,4,'Z'))
# ---- 店先: 柱・ひさし・のれん・提灯（1m = m1）
m1=.46; fy,fw,ft=.5,.8,1.42
for s in(-1,1):
    box('plank',(s*fw,fy,ft/2),(.05,.05,ft),.006); box('concrete',(s*fw,fy,.025),(.1,.1,.05),.01); box('plank',(s*.62,.9,.62),(.04,.04,1.24),.005); bar('plank',(s*fw,fy,1.2),(s*.62,.9,1.22),.03,.04)
    for z in(.35,1.25): rod('steel',(s*fw-.03,fy,z),(s*fw+.03,fy,z),.008,8)
box('plank',(0,fy,ft-.03),(fw*2+.2,.05,.06),.006); box('plank',(0,.9,1.22),(1.3,.035,.045),.004)
for s in(-1,0,1): bar('plank',(s*(fw+.02),fy+.12,ft+.1),(s*(fw+.02),fy-.24,ft-.01),.03,.03)
sag=lambda v:ft+.135-.12*v-.035*math.sin(v*math.pi)
surf('steel',lambda u,v:((u-.5)*1.86,fy+.14-.42*v,sag(v)),2,6)
for k in range(38):   # 瓦
    x=-.93+k*1.86/37; pipe('blue',[(x,fy+.14-.42*v,sag(v)+.008) for v in(0,.33,.67,1)],.0125,6); lathe('blue',[(.0001,0),(.0165,0),(.0165,.012),(.0001,.012)],9,Matrix.Translation((x,fy-.283,ft+.022))@Matrix.Rotation(math.pi/2,4,'X'))
for v in(.3,.6,.9): rod('blue',(-.93,fy+.14-.42*v,sag(v)+.006),(.93,fy+.14-.42*v,sag(v)+.006),.006,6)
rod('steel',(-.95,fy+.14,ft+.16),(.95,fy+.14,ft+.16),.026,12)
rod('plank',(-fw-.05,fy-.05,ft-.09),(fw+.05,fy-.05,ft-.09),.011,8)
for k in range(5):   # のれん
    w=.296; x0=-.76+k*.306; q=random.random()*6
    f=lambda u,v:(x0+w*u,fy-.062-.022*v*math.sin(u*9+q)-.02*v,ft-.095-.34*v)
    surf('red',f,12,5); surf('white',lambda u,v:(lambda p:(p[0],p[1]-.004,p[2]))(f(u,.84+.07*v)),12,1)
    for j in range(3): pipe('red',[(x0+w*(.16+j*.34),fy-.05+math.cos(t/8*math.tau)*.018,ft-.09+math.sin(t/8*math.tau)*.018) for t in range(8)],.01,5,None,True)
rod('plank',(-.8,fy,1.24),(-.94,.2,1.24),.013,8); rod('dark',(-.93,.23,1.24),(-.93,.23,1.14),.005,6)
T=at(-.93,.23,.86)
lathe('red',[(.065,.0)]+[((.065+.075*math.sin(math.pi*i/22)**.6)+(.006 if i%2 else 0),.25*i/22) for i in range(1,22)]+[(.065,.25)],24,T)
for z in(-.018,.25): lathe('dark',[(.066,z),(.07,z),(.07,z+.024),(.05,z+.024)],20,T)
ball('light',(0,0,.12),.06,12,T)
# ---- カウンターと椅子
box('plank',(0,fy+.02,1.0*m1),(1.52,.2,.024),.006); box('plank',(0,fy+.09,1.0*m1+.045),(1.5,.05,.07),.005); box('white',(0,fy+.06,.23),(1.5,.08,.42),.004)
for k in range(26): box('plank',(-.735+k*.0588,fy+.017,.235),(.03,.008,.4),.002)
for x in(-.62,-.4,.38,.62):
    for z in(.0,): rod('steel',(x,.36,.006),(x,.36,.3),.012,10); lathe('steel',[(.0001,.004),(.06,.004),(.056,.014),(.0001,.02)],16,at(x,.36)); lathe('red',[(.0001,.3),(.066,.3),(.075,.312),(.073,.334),(.06,.342),(.0001,.342)],20,at(x,.36)); pipe('steel',[(x+math.cos(i/12*math.tau)*.045,.36+math.sin(i/12*math.tau)*.045,.12) for i in range(12)],.005,5,None,True)
for x in(-.62,-.38,.42,.64):   # 卓上の小さな丼と調味料
    lathe('blue',[(.0001,.0),(.018,.0),(.045,.032),(.041,.032),(.0001,.022)],16,at(x,fy-.01,.472)); rod('yellow',(x,fy-.01,.496),(x,fy-.01,.5),.038,14)
    for i,c in enumerate(('red','cream','dark')): rod(c,(x+.07+i*.02,fy+.03,.472),(x+.07+i*.02,fy+.03,.51),.008,8); rod('steel',(x+.07+i*.02,fy+.03,.51),(x+.07+i*.02,fy+.03,.518),.006,8)
# ---- 厨房: 調理台・火口・寸胴・換気のフード・棚
K=at(0,.88)
box('steel',(0,0,.2),(1.02,.24,.32),.006,K); box('dark',(0,0,.02),(.98,.2,.04),0,K); box('steel',(0,0,.372),(1.06,.26,.02),.005,K)
for k in range(4): x=-.375+k*.25; box('dark',(x,-.121,.2),(.22,.004,.24),.0,K); rod('steel',(x-.08,-.136,.29),(x+.08,-.136,.29),.006,8,K); rod('red' if k%2 else 'dark',(x,-.12,.34),(x,-.142,.34),.012,12,K)
def pot(T,r,h,soup):
    lathe('steel',[(.0001,0),(r-.006,0),(r,.006),(r,h),(r+.007,h+.003),(r+.003,h+.008),(r-.007,h+.003),(r-.008,h-.03),(.0001,h-.03)],28,T); rod(soup,(0,0,h-.03),(0,0,h-.024),r-.01,24,T)
    for s in(-1,1): pipe('dark',[(s*r,-.03,h*.78),(s*(r+.026),-.024,h*.79),(s*(r+.026),.024,h*.79),(s*r,.03,h*.78)],.006,6,T)
for x,r,h,c in((-.38,.1,.2,'cream'),(-.13,.1,.2,'rebar'),(.12,.075,.12,'cream')):
    T=K@at(x,0,.4); pot(T,r,h,c); pipe('dark',circle(r*.9,-.006,16),.007,5,T,True)
    for k in range(10): a=k/10*math.tau; rod('light',(math.cos(a)*r*.5,math.sin(a)*r*.5,-.016),(math.cos(a)*r*.75,math.sin(a)*r*.75,-.002),.005,5,T,.001)
    pipe('steel',[(r*.3,.0,h-.04),(r*.75,-.02,h+.08),(r*.95,-.03,h+.12)],.005,6,T)
T=K@at(.38,0,.395); lathe('dark',[(.0001,.0),(.08,.0),(.112,.035),(.106,.035),(.076,.007),(.0001,.007)],26,T); bar('dark',(.0,-.1,.03),(.03,-.25,.06),.018,.01,T); ball('white',(.0,.0,.012),.05,14,T,.2); ball('yellow',(.0,.0,.022),.02,10,T,.7)   # フライパン
def hood(z0,z1,z2):
    a,b,c,d=.5,.15,.2,.08
    _add_('steel',[(-a,-b,z0),(a,-b,z0),(a,b,z0),(-a,b,z0),(-a,-b,z1),(a,-b,z1),(a,b,z1),(-a,b,z1),(-c,-d,z2),(c,-d,z2),(c,d,z2),(-c,d,z2)],[[i,(i+1)%4,(i+1)%4+4,i+4] for i in range(4)]+[[i+4,(i+1)%4+4,(i+1)%4+8,i+8] for i in range(4)]+[[8,9,10,11]],K)
    box('steel',(0,0,z2+.12),(.2,.14,.24),.004,K); box('dark',(0,0,z2+.25),(.24,.17,.02),.004,K)
    for k in range(5): box('steel',(0,0,z2+.04+k*.045),(.206,.146,.005),0,K)
    for x in(-.25,.25): box('light',(x,-.05,z0+.01),(.16,.04,.008),0,K)
hood(.93,.97,1.1)
# ---- 料理人・配膳の人・客
person(at(-.36,.69,0,10),m1,'white',None,55); lathe('white',[(.05,.755),(.052,.8),(.07,.815),(.068,.85),(.0001,.858)],14,at(-.36,.69))
P=at(-.96,.14,0,8); person(P,m1,'blue',None,70); box('plank',(.115,-.28,.622),(.24,.15,.012),.004,P); box('white',(0,-.066,.38),(.13,.012,.2),.004,P)
for x in(-.06,.06): lathe('red',[(.0001,.0),(.018,.0),(.045,.032),(.041,.032),(.0001,.022)],14,P@at(x+.115,-.28,.629)); rod('yellow',(x+.115,-.28,.652),(x+.115,-.28,.657),.037,12,P)
person(at(.94,.14,0,-160),m1,'green',None,25)
soft()
finish()
