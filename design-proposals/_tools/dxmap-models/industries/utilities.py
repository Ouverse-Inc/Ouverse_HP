# 電気・ガス・水道業: 送電の鉄塔と、変電所・球形のガスタンク・配水の設備
from kit import *
import kit
random.seed(3)
base()
S=.056                  # 1m の長さ
def hi(f,*a,**k):
    """軽い版でも丸さを保つ（輪郭を決めるガスタンクだけ）"""
    o=kit.LITE; kit.LITE=False; f(*a,**k); kit.LITE=o
def sag(m,a,b,d,r,n=12):
    """たるんだ電線"""
    a,b=V(a),V(b); p=[a.lerp(b,i/n)-V((0,0,d*4*(i/n)*(1-i/n))) for i in range(n+1)]; tube(m,p,r,5)
def stack(m,a,b,r,n):
    """がいし: a→b に皿を n 枚重ねる"""
    a,b=V(a),V(b); d=b-a; M=Matrix.Translation(a)@d.to_track_quat('Z','X').to_matrix().to_4x4(); L=d.length; rod('steel',a,b,r*.25,6)
    pts=[(r*.3,0)]
    for i in range(n): z=L*(i+.2)/n; h=L/n; pts+=[(r*.35,z),(r,z+h*.2),(r*.9,z+h*.42),(r*.35,z+h*.6)]
    lathe(m,pts+[(r*.3,L)],6 if kit.LITE else 10,M)
# ---- 鉄塔。腕の向き U、電線の向き W
G=26; g=math.radians(G); U=V((math.cos(g),math.sin(g),0)); W=V((math.sin(g),-math.cos(g),0)); PX,PY=-.2,.27; T=at(PX,PY,0,G)
HZ=[(0,.25),(.86,.1),(1.78,.062),(2.09,.007)]
def hw(z):
    for (a,p),(b,q) in zip(HZ,HZ[1:]):
        if z<=b: return p+(q-p)*(z-a)/(b-a)
def C(i,z): h=hw(z); return V((h*(1,-1,-1,1)[i],h*(1,1,-1,-1)[i],z))
ZS=[0,.27,.5,.69,.86,.99,1.11,1.23,1.35,1.47,1.59,1.7,1.78]
for i in range(4):
    x,y=C(i,0).x,C(i,0).y; box('concrete',(x,y,.02),(.075,.075,.04),.008,T); box('yellow',(x,y,.045),(.04,.04,.012),0,T)
    for a,b in((.04,.86),(.86,1.78),(1.78,2.09)): bar('yellow',C(i,a),C(i,b),.021 if b<2 else .014,M=T)
    j=(i+1)%4
    for k,(a,b) in enumerate(zip(ZS,ZS[1:])):
        w=.0115 if a<.8 else .0095; a=max(a,.05)
        bar('yellow',C(i,a),C(j,b),w,M=T); bar('yellow',C(j,a),C(i,b),w,M=T); bar('yellow',C(i,b),C(j,b),w,M=T)
        if k<4:         # 下の方の細かい斜材
            o=(C(i,a)+C(j,b)+C(j,a)+C(i,b))/4; m=(a+b)/2
            for q in(i,j): bar('yellow',C(q,m),o,.006,M=T); bar('yellow',C(q,m),C(i,b).lerp(C(j,b),.25 if q==i else .75),.005,M=T)
    for a,b in zip(ZS,ZS[1:]): box('yellow',C(i,b),(.024,.024,.02),0,T)
for k in range(0 if kit.LITE else 44): z=.12+k*.037; p=C(3,z); rod('steel',p,p+V((.016,0,0)),.0022,4,T)      # 昇るための足場ボルト
TIP=[]
for z,L in((1.11,.56),(1.35,.47),(1.59,.38)):
    for s in(-1,1):
        h=hw(z); t=hw(z+.12); tip=V((s*L,0,z+.012)); lo=[V((s*h,y*h,z)) for y in(-1,1)]; up=[V((s*t,y*t,z+.12)) for y in(-1,1)]
        for p in lo: bar('yellow',p,tip,.0155,M=T)
        for p in up: bar('yellow',p,tip,.0135,M=T)
        for k in range(1,5):
            u=k/5; v=(k-1)/5; a0,a1=lo[0].lerp(tip,u),lo[1].lerp(tip,u); b0,b1=up[0].lerp(tip,u),up[1].lerp(tip,u)
            for p,q in((a0,a1),(a0,b0),(a1,b1),(lo[0].lerp(tip,v),a1),(lo[0].lerp(tip,v),b0),(lo[1].lerp(tip,v),b1)): bar('yellow',p,q,.0062,M=T)
        e=T@tip; box('yellow',tip,(.022,.022,.03),0,T); stack('white',e-V((0,0,.012)),e-V((0,0,.135)),.027,7); box('yellow',tip-V((0,0,.142)),(.014,.03,.016),.003,T); TIP.append((s,L,e-V((0,0,.148))))
rod('red',(0,0,2.085),(0,0,2.1),.012,10,T); rod('light',(0,0,2.1),(0,0,2.115),.01,10,T)
for s in(-1,1): box('blue',(s*.12,-hw(.42)-.004,.42),(.07,.006,.05),.003,T)
# ---- 変電所: 引き込みの門形鉄構
GO=V((PX,PY,0))+W*.58; Q=at(GO.x,GO.y,0,G); GH=.66
for x in(-.42,0,.42):
    box('concrete',(x,0,.012),(.09,.09,.024),.005,Q); lattice('steel',(x,0,.02),(x,0,GH+.05),.048,8,.0046,None,False,Q); rod('steel',(x,0,GH+.05),(x,0,GH+.13),.004,6,Q)
lattice('steel',(-.42,0,GH),(.42,0,GH),.05,14,.0046,None,False,Q)
XS=[-.35,-.21,-.07,.07,.21,.35]
order=[(-1,.56),(-1,.47),(-1,.38),(1,.38),(1,.47),(1,.56)]
for x,(s,L) in zip(XS,order):
    a=[t[2] for t in TIP if t[0]==s and t[1]==L][0]; b=Q@V((x,-.03,GH)); d=(b-a).normalized(); c=b-d*.085; sag('light',a,c,.05,.0034,14); stack('white',c,b,.017,5)
sag('steel',T@V((0,0,2.07)),Q@V((0,0,GH+.13)),.06,.0022,12)
# 敷地とさく
prof('concrete',[(-.49,-.0),(.49,-.0),(.49,.014),(-.49,.014)],-.37,.06,Q)
fx=[(-.49,.06),(.49,.06),(.49,-.37),(-.49,-.37)]
for i in range(4):
    a,b=V((*fx[i],0)),V((*fx[(i+1)%4],0)); n=round((b-a).length/.065)
    for k in range(n): p=a.lerp(b,k/n); rod('white',p,p+V((0,0,.11)),.0034,5,Q)
    for z in(.03,.07,.105): bar('white',a+V((0,0,z)),b+V((0,0,z)),.0035,M=Q)
# 変圧器
def transformer(cx,cy,s):
    M=Q@at(cx,cy,.014,0,s); box('concrete',(0,0,.012),(.4,.26,.024),.004,M)
    box('blue',(0,0,.13),(.26,.13,.2),.014,M); box('blue',(0,0,.236),(.28,.15,.014),.004,M)
    for k in range(9): box('dark',(-.115+k*.029,-.067,.13),(.005,.008,.18),0,M)
    for e in(-1,1):     # 放熱板
        for k in range(8): box('steel',(e*(.142+k*.0085),0,.12),(.0042,.12,.165),0,M)
        for z in(.05,.19): rod('steel',(e*.13,-.03,z),(e*.21,-.03,z),.007,8,M); rod('steel',(e*.13,.03,z),(e*.21,.03,z),.007,8,M)
    rod('white',(-.12,.045,.33),(.09,.045,.33),.034,16,M); rod('steel',(-.124,.045,.33),(-.118,.045,.33),.037,16,M); rod('steel',(.088,.045,.33),(.094,.045,.33),.037,16,M)
    for x in(-.08,.05): bar('steel',(x,.045,.24),(x,.045,.3),.012,.03,M)
    tube('steel',[(.02,.045,.3),(.02,.02,.27),(.02,.02,.24)],.006,6,M)
    P=[]
    for k in range(3):
        a,b=M@V((-.085+k*.085,-.03,.24)),M@V((-.1+k*.1,-.06,.42)); stack('cream',a,b,.021*s,6); ball('steel',tuple(b),.011*s,8); P.append(b)
    return P
P1=transformer(-.25,-.18,.96); P2=transformer(.25,-.18,.96)
for k,(x,b) in enumerate(zip(XS,P1+P2)): sag('light',Q@V((x,-.03,GH-.02)),b,.012,.0028,6); box('steel',(x,-.03,GH-.012),(.012,.02,.02),0,Q)
for k in range(3):      # 遮断器
    x=-.045+k*.045; rod('steel',(x,-.29,.014),(x,-.29,.07),.007,8,Q); stack('cream',Q@V((x,-.29,.07)),Q@V((x,-.29,.17)),.013,5)
box('white',(.0,-.08,.07),(.06,.05,.11),.005,Q); box('steel',(.0,-.107,.07),(.048,.004,.09),0,Q); box('dark',(.015,-.111,.07),(.005,.005,.02),0,Q)
# ---- 球形のガスタンク（右奥）
R=.325; E=at(.67,.42,0,8); z0=.455
hi(ball,'white',(0,0,z0),R,36,E)
for k in range(12):     # 溶接の継ぎ目
    a=k*math.tau/12; tube('steel',[(math.cos(a)*math.cos(t)*(R+.001),math.sin(a)*math.cos(t)*(R+.001),z0+math.sin(t)*(R+.001)) for t in[math.radians(-70+i*14) for i in range(11)]],.0021,4,E)
for t in(-38,38): r=math.cos(math.radians(t))*(R+.001); z=z0+math.sin(math.radians(t))*R; tube('steel',[(math.cos(i*math.tau/28)*r,math.sin(i*math.tau/28)*r,z) for i in range(29)],.0021,4,E)
LG=[(math.cos((k+.5)*math.tau/10)*R*.985,math.sin((k+.5)*math.tau/10)*R*.985) for k in range(10)]
for k,(x,y) in enumerate(LG):
    x2,y2=LG[(k+1)%10]; rod('concrete',(x,y,0),(x,y,.025),.032,12,E); rod('steel',(x,y,.02),(x,y,z0+.02),.0135,10,E)
    rod('steel',(x,y,.05),(x2,y2,z0-.09),.0036,5,E); rod('steel',(x2,y2,.05),(x,y,z0-.09),.0036,5,E); rod('steel',(x,y,z0-.09),(x2,y2,z0-.09),.005,6,E)
def ringrail(r,z,n):
    p=[(math.cos(i*math.tau/n)*r,math.sin(i*math.tau/n)*r) for i in range(n+1)]
    for h in(.022,.044): tube('yellow',[(x,y,z+h) for x,y in p],.0026,5,E)
    for x,y in p[:-1]: rod('yellow',(x,y,z),(x,y,z+.044),.0024,5,E)
hi(lathe,'steel',[(R-.004,z0+.02),(R+.04,z0+.02),(R+.04,z0+.028),(R-.004,z0+.028)],36,E); ringrail(R+.036,z0+.028,30)
rod('steel',(0,0,z0+R-.006),(0,0,z0+R+.008),.085,20,E); ringrail(.08,z0+R+.008,12); rod('blue',(0,0,z0+R),(0,0,z0+R+.055),.014,10,E); rod('steel',(0,0,z0+R+.05),(0,0,z0+R+.058),.024,12,E)
def onball(t,e): a=math.radians(e); return V((math.cos(t)*math.cos(a)*(R+.018),math.sin(t)*math.cos(a)*(R+.018),z0+math.sin(a)*(R+.018)))
n=26                     # 上の球面に沿う階段と、地面からの階段
for k in range(n):
    p,q=onball(math.radians(-150+k*4.6),6+k*2.75),onball(math.radians(-150+(k+1)*4.6),6+(k+1)*2.75); bar('steel',p,q,.03,.005,E); rod('yellow',p,p+V((0,0,.04)),.0022,4,E); rod('yellow',p+V((0,0,.04)),q+V((0,0,.04)),.0026,5,E)
for k in range(24):
    a,b=math.radians(-62-k*3.6),math.radians(-62-(k+1)*3.6); r=R+.06; z,zz=.01+k*(z0+.015)/24,.01+(k+1)*(z0+.015)/24; p,q=V((math.cos(a)*r,math.sin(a)*r,z)),V((math.cos(b)*r,math.sin(b)*r,zz))
    bar('steel',p,q,.036,.005,E)
    o=V((math.cos(a)*.017,math.sin(a)*.017,.042)); rod('yellow',p+o-V((0,0,.042)),p+o,.0022,4,E); rod('yellow',p+o,q+o,.0026,5,E)
tube('yellow',[(0,0,z0-R),(0,0,.05),(-.1,-.3,.05),(-.16,-.46,.05),(-.16,-.46,0)],.016,10,E); rod('steel',(0,0,z0-R-.012),(0,0,z0-R+.01),.03,12,E)
# ---- 配水池と水道の太い管（左の手前）
N=at(-.76,-.14,0,0); hi(lathe,'concrete',[(.2,0),(.2,.12),(.178,.12),(.178,.025),(.001,.025)],32,N); hi(rod,'water',(0,0,.03),(0,0,.096),.177,32,N)
p=[(math.cos(i*math.tau/16)*.19,math.sin(i*math.tau/16)*.19) for i in range(17)]
for h in(.145,.17): tube('white',[(x,y,h) for x,y in p],.0028,5,N)
for x,y in p[:-1]: rod('white',(x,y,.12),(x,y,.17),.0028,5,N)
bar('steel',(-.19,0,.128),(.19,0,.128),.045,.008,N); rod('blue',(0,0,.13),(0,0,.17),.022,12,N); rod('steel',(0,0,.05),(0,0,.13),.008,8,N)
for s in(-1,1): bar('steel',(0,s*.02,.07),(0,s*.15,.07),.02,.012,N)
def pipe(pts,r,M=None):
    """太い管。曲がりに球、継ぎ手につばとボルト"""
    pts=[V(p) for p in pts]
    for a,b in zip(pts,pts[1:]):
        rod('blue',a,b,r,16,M); d=(b-a).normalized(); L=(b-a).length
        if L>.12:
            for f in((r*1.6)/L,1-(r*1.6)/L): c=a.lerp(b,f); rod('steel',c-d*.006,c+d*.006,r*1.4,16,M)
    for p in pts[1:-1]: ball('blue',tuple(p),r*1.04,14,M)
def valve(p,ax,r,M=None):
    """仕切弁と赤い丸ハンドル"""
    p=V(p); ax=V(ax); rod('steel',p-ax*r*1.7,p-ax*r*1.3,r*1.5,16,M); rod('steel',p+ax*r*1.3,p+ax*r*1.7,r*1.5,16,M); ball('blue',tuple(p),r*1.32,14,M); rod('blue',p,p+V((0,0,r*2.1)),r*.75,12,M); rod('steel',p+V((0,0,r*2.1)),p+V((0,0,r*2.35)),r*1.0,12,M); rod('steel',p,p+V((0,0,r*4.1)),r*.18,8,M)
    h=p+V((0,0,r*3.9)); c=[h+V((math.cos(i*math.tau/16)*r*1.5,math.sin(i*math.tau/16)*r*1.5,0)) for i in range(17)]; tube('red',c,r*.2,6,M)
    for i in range(0,16,4): rod('red',h,c[i],r*.15,5,M)
for y,q in((-.5,0),(-.62,1)):
    x0=-.76+q*.09; xe=-.4+q*.06; r=.031; z=.075
    pipe([(x0,-.31 if q==0 else -.32,z),(x0,y,z),(xe,y-.07,z),(xe,y-.07,0)],r)
    ax=(V((xe,y-.07,z))-V((x0,y,z))).normalized(); c=V((x0,y,z)).lerp(V((xe,y-.07,z)),.45+q*.06); valve(tuple(c),tuple(ax),r)
    for f in(.16,.84): c=V((x0,y,0)).lerp(V((xe,y-.07,0)),f); box('concrete',(c.x,c.y,.022),(.03,.08,.045),.003)
rod('white',(-.46,-.56,.1),(-.46,-.56,.15),.006,8); rod('white',(-.46,-.585,.17),(-.46,-.535,.17),.026,16); rod('light',(-.46,-.587,.17),(-.46,-.585,.17),.021,16)      # 圧力計
# ---- 作業車・人
X=at(.42,-.76,.004,26,S)
prof('white',[(-2.2,.4),(2.25,.4),(2.3,1.0),(1.6,1.25),(1.0,2.0),(-2.15,2.05),(-2.2,1.9)],-.85,.85,X,.06); prof('blue',[(-2.22,.75),(2.3,.75),(2.28,.95),(-2.22,.95)],-.87,.87,X)
for s in(-1,1):
    prof('dark',[(.15,1.2),(1.4,1.2),(.92,1.85),(.15,1.88)],s*.865-.01,s*.865+.01,X); prof('dark',[(-1.9,1.25),(-.05,1.25),(-.05,1.88),(-1.9,1.88)],s*.865-.01,s*.865+.01,X); box('steel',(-.05,s*.88,1.1),(.2,.03,.05),0,X)
    for x in(-1.4,1.45): rod('dark',(x,s*.7,.34),(x,s*.9,.34),.34,16,X); rod('steel',(x,s*.9,.34),(x,s*.92,.34),.18,12,X)
    box('light',(2.27,s*.62,.8),(.08,.28,.16),.02,X)
box('dark',(1.3,0,1.6),(.03,1.5,.72),0,X@Matrix.Translation((1.3,0,1.6))@Matrix.Rotation(-.7,4,'Y')@Matrix.Translation((-1.3,0,-1.6)))
for y in(-.5,.5): bar('steel',(-2.0,y,2.15),(.8,y,2.15),.05,.05,X)
for k in range(9): bar('steel',(-1.8+k*.3,-.5,2.18),(-1.8+k*.3,.5,2.18),.05,.03,X)
person(at(-.6,-.79,.004,200),S,'blue','yellow',60); person(at(.2,-.86,.004,-30),S,'orange','white',20); person(Q@at(.0,-.19,.014,-20),S,'blue','yellow',50)
for x,y in((.68,-.66),(.12,-.96),(.58,-.86)): box('dark',(x,y,.004),(.034,.034,.006)); rod('orange',(x,y,.006),(x,y,.05),.012,10,None,.003)
finish()
