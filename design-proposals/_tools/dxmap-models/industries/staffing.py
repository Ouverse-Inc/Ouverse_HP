# 人材・業務受託業: ヘッドセットを付けた大きな担当者の胸像と、まわりの事務の席・並ぶ働き手
from kit import *
from kit import _add
random.seed(9)
base()
def R(a,ax): return Matrix.Rotation(math.radians(a),4,ax)
def rev(m,pts,n,M=None,nl=26):
    """lathe と同じ。軽い版でも丸さを残す"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def loft(m,rings,n,M=None,p=2.3):
    """(高さ, 横の半径, 奥行きの半径) を積んだ、角の丸い筒"""
    n=min(n,24) if LITE else n; k=len(rings)
    f=lambda c:math.copysign(abs(c)**(2/p),c)
    vs=[(f(math.cos(i/n*math.tau))*rx,f(math.sin(i/n*math.tau))*ry,z) for z,rx,ry in rings for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def tor(m,rr,r,M=None,n=64,k=8,a0=0,a1=360,flat=1):
    """輪。a0〜a1 度。flat で軸の方向の厚みを変える"""
    if LITE: n,k=max(12,n//3),4
    full=a1-a0>=360; c=n if full else n+1
    vs=[((rr+math.cos(j/k*math.tau)*r)*math.cos(t),(rr+math.cos(j/k*math.tau)*r)*math.sin(t),math.sin(j/k*math.tau)*r*flat) for t in[math.radians(a0+(a1-a0)*i/n) for i in range(c)] for j in range(k)]
    _add(m,vs,[[i*k+j,((i+1)%c)*k+j,((i+1)%c)*k+(j+1)%k,i*k+(j+1)%k] for i in range(n) for j in range(k)],M)
# ---- 台（まわりが案内の画面）
rev('concrete',[(.6,0),(.6,.03),(.56,.04),(.54,.24),(.58,.25),(.58,.28),(.55,.29),(.3,.29),(.004,.29)],64,None,36); loft('dark',[(.285,.5,.28),(.31,.5,.28),(.318,.485,.265)],48); tor('steel',.5,.004,at(0,0,.292),64,4)
tor('steel',.582,.006,at(0,0,.265),64,6); tor('light',.602,.005,at(0,0,.034),64,4)
for k in range(20):
    a=k*18+9; M=at(math.cos(math.radians(a))*.551,math.sin(math.radians(a))*.551,.14,a+90)@R(-6,'X')
    box('dark',(0,0,0),(.142,.01,.15),.003,M)
    if k%2: box('blue',(0,-.006,0),(.124,.003,.132),0,M)
    if k%2:
        for j in range(4): box('light',(-.04+j*.027,-.009,-.045+[.02,.035,.028,.045][(j+k)%4]/2),(.014,.002,[.02,.035,.028,.045][(j+k)%4]),0,M)
    else:
        for j in range(5): box('steel',(0,-.007,-.05+j*.025),(.11,.004,.006),0,M)
# ---- 胸像: 上着・えり・ネクタイ・名札
RG=[(.29,.47,.25),(.4,.51,.27),(.55,.545,.285),(.68,.55,.285),(.78,.53,.27),(.86,.47,.24),(.92,.38,.2),(.965,.27,.165),(.995,.17,.14),(1.01,.13,.125)]
def smooth(P,k):
    out=[]
    for i in range(len(P)-1):
        a,b,c,d=[V(P[max(0,min(len(P)-1,j))]) for j in(i-1,i,i+1,i+2)]
        for t in[q/k for q in range(k)]: out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return out+[tuple(P[-1])]
RG=smooth(RG,3); loft('yellow',RG,104)
def ry(z,x=0):
    """上着の前の面の y"""
    for a,b in zip(RG,RG[1:]):
        if a[0]<=z<=b[0]:
            t=(z-a[0])/(b[0]-a[0]); w=a[1]+(b[1]-a[1])*t; d=a[2]+(b[2]-a[2])*t; return -d*max(0,1-abs(x/w)**2.3)**(1/2.3)
    return -.125
def patch(m,rows,o,th=.012):
    """上着の前の面に沿う布。rows=[(高さ, 左端, 右端)]"""
    vs=[];c=5
    for z,x0,x1 in rows:
        for i in range(c): x=x0+(x1-x0)*i/(c-1); vs.append((x,ry(z,x)-o,z))
    k=len(rows); N=len(vs); f=[[j*c+i,j*c+i+1,(j+1)*c+i+1,(j+1)*c+i] for j in range(k-1) for i in range(c-1)]
    ed=[(i,i+1) for i in range(c-1)]+[(j*c+c-1,(j+1)*c+c-1) for j in range(k-1)]+[((k-1)*c+i+1,(k-1)*c+i) for i in range(c-1)][::-1]+[((j+1)*c,j*c) for j in range(k-1)][::-1]
    _add(m,vs+[(x,y+th,z) for x,y,z in vs],f+[[q+N for q in g][::-1] for g in f]+[[a,b,b+N,a+N] for a,b in ed])
zs=[.56,.62,.7,.78,.85,.91,.95,.975]
patch('white',[(z,-.012-(z-.56)*.33,.012+(z-.56)*.33) for z in zs],.004)
patch('blue',[(.6,-.004,.004),(.64,-.04,.04),(.75,-.034,.034),(.86,-.026,.026),(.915,-.02,.02)],.016); patch('blue',[(.915,-.024,.024),(.965,-.038,.038)],.026,.02)
for s in(-1,1):
    e=lambda z,w:(z,)+tuple(sorted((s*(.012+(z-.56)*.33),s*(.012+(z-.56)*.33+w))))
    patch('dark',[e(.565,.012),e(.64,.06),e(.72,.098),e(.735,.07),e(.8,.075),e(.87,.055),e(.93,.035),e(.975,.02)],.012,.01)
    tube('blue',[(s*(.045+.1*t),ry(.5+.44*t,s*(.045+.1*t))-.02,.5+.44*t) for t in[i/9 for i in range(10)]],.0065,8)   # 名札のひも
for z in(.5,.43): T=Matrix.Translation((.0,ry(z)-.004,z-.075))@R(90,'X'); rev('dark',[(.016,0),(.016,.006),(.01,.009)],16,T)
T=Matrix.Translation((0,ry(.45)-.03,.42)); box('steel',(0,.003,.085),(.045,.012,.022),.003,T); box('white',(0,0,0),(.15,.012,.15),.005,T); box('blue',(0,-.007,.058),(.148,.003,.03),0,T)   # 名札
ball('cream',(-.035,-.008,.012),.017,10,T); box('cream',(-.035,-.008,-.02),(.044,.004,.026),.0,T)
for j in range(3): box('dark',(.035,-.007,.018-j*.02),(.05,.003,.006),0,T)
for s in(-1,1): tube('dark',[(s*.385,ry(z,s*.385)-.003,z) for z in(.31,.42,.55,.66,.72)],.0045,6)   # 腕の縫い目
patch('dark',[(.71,.2,.31),(.722,.2,.31)],.006,.006); patch('white',[(.722,.215,.295),(.75,.225,.285)],.004,.006)
# 首と頭
loft('white',[(.97,.165,.155),(1.0,.158,.15),(1.035,.142,.136),(1.036,.13,.126),(1.0,.128,.126)],48,None,2)
for s in(-1,1): prof('white',[(s*.012,1.03),(s*.105,1.03),(s*.12,.985),(s*.075,.925)],-.168,-.15,None,.003)
rod('cream',(0,0,.985),(0,0,1.068),.118,48)
if LITE: ball('cream',(0,-.01,1.36),.285,20,None,1.12)
else: loft('cream',[(1.36-math.cos(math.pi*i/36)*.319,max(.002,math.sin(math.pi*i/36)*.285),max(.002,math.sin(math.pi*i/36)*.295)) for i in range(37)],72,None,2)
# ---- ヘッドセット
HC=1.37; H=Matrix.Translation((0,-.01,HC))@R(90,'X')
tor('blue',.345,.022,H,56,10,8,172,2.1); tor('dark',.322,.016,H,40,8,50,130,2.4)
for s in(-1,1):
    E=Matrix.Translation((s*.27,-.01,HC-.01))@R(90*s,'Y')
    rev('dark',[(.11,.0),(.125,.012),(.128,.035),(.115,.05)],40,E,20); rev('blue',[(.112,.05),(.118,.056),(.116,.082),(.095,.098),(.004,.1)],40,E,20); rev('steel',[(.07,.098),(.066,.106),(.004,.107)],32,E,16)
    if not LITE:
        for k in range(8): a=k/8*math.tau; rod('dark',(math.cos(a)*.04,math.sin(a)*.04,.106),(math.cos(a)*.04,math.sin(a)*.04,.1085),.008,8,E)
    box('steel',(s*.338,-.01,HC+.115),(.018,.05,.09),.004)
bz=[(-.35,-.03,1.31),(-.352,-.13,1.235),(-.31,-.24,1.18),(-.225,-.315,1.155),(-.12,-.35,1.155)]
tube('steel',smooth(bz,2 if LITE else 5),.0115,10)
M=Matrix.Translation(bz[-1])@R(80,'Y'); rev('dark',[(.012,-.03),(.03,-.02),(.034,.02),(.026,.05),(.004,.058)],24,M,12); tor('light',.032,.004,M@Matrix.Translation((0,0,-.012)),24,6)
# ---- 事務の席（立って使う高さの机。人形の腰の高さに合わせる）
m=.2
def desk(M,body,who=True,arm=62):
    box('plank',(0,0,1.0*m),(1.5*m,.75*m,.05*m),.003,M)
    for s in(-1,1): box('steel',(s*.62*m,.05*m,.5*m),(.07*m,.09*m,.96*m),.002,M); box('steel',(s*.62*m,0,.03*m),(.09*m,.66*m,.05*m),.002,M)
    box('blue',(0,.33*m,.86*m),(1.42*m,.03*m,.7*m),.002,M); box('glass',(0,.36*m,1.32*m),(1.46*m,.02*m,.55*m),0,M)
    for x,a in((-.3,10),(.3,-10)):   # 画面 2 枚
        T=M@at(x*m,.15*m,1.025*m,a); box('dark',(0,0,.012*m),(.24*m,.17*m,.02*m),0,T); rod('dark',(0,.03*m,.02*m),(0,.03*m,.22*m),.018*m,8,T); box('dark',(0,0,.36*m),(.56*m,.035*m,.36*m),.002,T); box('light' if x<0 else 'blue',(0,-.021*m,.36*m),(.51*m,.006*m,.31*m),0,T)
        for j in range(3): box('dark' if x<0 else 'light',(-.08*m,-.026*m,(.28+j*.08)*m),((.28-.06*j)*m,.004*m,.022*m),0,T)
    box('dark',(0,-.14*m,1.035*m),(.46*m,.15*m,.02*m),0,M); box('white',(.5*m,-.12*m,1.035*m),(.21*m,.29*m,.02*m),0,M)
    rod('red' if body=='white' else 'white',(-.52*m,-.18*m,1.025*m),(-.52*m,-.18*m,1.13*m),.04*m,10,M)
    if who:
        P=M@at(0,-.62*m,0,180); person(P,m,body,None,arm)
        box('dark',(0,0,1.725*m),(.23*m,.03*m,.025*m),0,P)
        for s in(-1,1): rod('dark',(s*.09*m,0,1.61*m),(s*.125*m,0,1.61*m),.05*m,10,P)
r=.83
for k,a in enumerate((-8,29,66,114,151,188)):
    c=['white','blue','green','white','blue','orange'][k]; desk(at(math.cos(math.radians(a))*r,math.sin(math.radians(a))*r,.004,a+90),c,k in(0,2,3,5))
    p=V((math.cos(math.radians(a)),math.sin(math.radians(a)),0)); bar('blue',p*.61+V((0,0,.007)),p*.76+V((0,0,.007)),.03,.006); rod('light',p*.66+V((0,0,.008)),p*.66+V((0,0,.013)),.009,10)
# ---- 手前: 派遣先へ向かう働き手（作業服・事務・店員）と、矢印の床
for k,(a,b,h,g) in enumerate([(232,'orange','yellow',18),(257,'dark',None,12),(282,'green',None,25),(307,'blue','white',15)]):
    q=math.radians(a); x,y=math.cos(q)*.86,math.sin(q)*.86; M=at(x,y,.016,a+90)
    rev('steel',[(.105,-.012),(.105,-.002),(.1,0)],36,M,18); tor('light',.098,.003,M,36,4); person(M,.235,b,h,g)
    if k==0: box('dark',(.235*.42,-.04,.235*.5),(.235*.14,.235*.34,.235*.24),.003,M)          # 道具箱
    if k==1: box('blue',(-.235*.33,-.05,.235*1.0),(.235*.25,.235*.04,.235*.33),.002,M@R(8,'X'))   # 書類ばさみ
    if k==2: loft('dark',[(.235*.5,.235*.2,.235*.15),(.235*.9,.235*.175,.235*.135),(.235*1.2,.235*.11,.235*.15)],20,M@Matrix.Translation((0,-.004,0)))   # 前掛け
    if k==3: box('dark',(.235*.36,0,.235*.42),(.235*.1,.235*.42,.235*.3),.004,M); 
finish()
