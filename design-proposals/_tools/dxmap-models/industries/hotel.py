# 宿泊・観光・レジャー業: 三層の瓦屋根の温泉旅館と、岩で囲んだ露天風呂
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
random.seed(7); m1=.1   # 1m の長さ
base()
THIN=2.8 if LITE else 1.2   # 軽い版は、瓦の筋・格子・手すりの本数を減らす
# ---- 瓦屋根: 反りのある寄棟。下端の半幅(a,b)・高さ z0 → 上端の半幅(a2,b2)・高さ z1
def sag(v): return .62*v+.38*v*v
def hip(T,a,b,z0,a2,b2,z1,lift=.035,gap=.036,eave=True):
    h=z1-z0
    def pt(side,s,v):   # side 0〜3、s は軒に沿う位置(-1〜1)
        A,B=a+(a2-a)*v,b+(b2-b)*v; z=z0+h*sag(v)+lift*abs(s)**5*(1-v)**2
        return [(s*A,-B,z),(A,s*B,z),(-s*A,B,z),(-A,-s*B,z)][side]
    for d in range(4):
        surf('blue',lambda u,v:pt(d,u*2-1,v),10,5,T)
        E,F=(a,a2) if d%2==0 else (b,b2); n=round(2*E/(gap*THIN*(1.7 if d==2 else 1)))   # 裏の面は粗く
        for k in range(n+1):   # 瓦の丸い筋は、軒に直角に上がって隅の棟で止まる
            x=-E+2*E*k/n; vm=1 if abs(x)<=F else (E-abs(x))/max(1e-6,E-F)
            if vm<.08: continue
            P=[]
            for i in range(4):
                v=vm*i/3; e=E+(F-E)*v; p=V(pt(d,max(-1,min(1,x/e)),v)); P.append(p+V((0,0,.004)))
            pipe('steel',P,.0075,4,T)
        if eave:
            pipe('plank',[V(pt(d,s/8,0))-V((0,0,.012)) for s in range(-8,9)],.012,6,T)
            pipe('steel',[pt(d,1,v/6) for v in range(7)],.014,7,T); ball('steel',pt(d,1,0),.02,8,T)
        c=pt(d,0,0); surf('plank',lambda u,v:(lambda p,q:(p[0]*(1-v)+q[0]*v,p[1]*(1-v)+q[1]*v,p[2]-.016))(pt(d,u*2-1,0),(lambda w:(w[0]*.8,w[1]*.8,w[2]))(pt(d,u*2-1,0))),8,1,T)
def gable(T,a,b,z0,z1,over=.05,gap=.036):
    """棟が x に走る切妻。上端の三角の壁つき"""
    P=lambda x,s,v:(x,s*b*(1-v),z0+(z1-z0)*sag(v))
    for s in(-1,1):
        surf('blue',lambda u,v:P((u*2-1)*(a+over),s,v),1,5,T)
        n=round(2*(a+over)/(gap*THIN*(1.7 if s>0 else 1)))
        for k in range(n+1): x=-a-over+2*(a+over)*k/n; pipe('steel',[V(P(x,s,v/3))+V((0,0,.004)) for v in range(4)],.0075,4,T)
    for e in(-1,1):
        _add_('cream',[(e*a,-b*.9,z0+.004)]+[(e*a,-b*(1-v/5)*.94,z0+(z1-z0)*sag(v/5)-.004) for v in range(1,5)]+[(e*a,0,z1-.01)]+[(e*a,b*(1-v/5)*.94,z0+(z1-z0)*sag(v/5)-.004) for v in range(4,0,-1)]+[(e*a,b*.9,z0+.004)],[list(range(11))],T)
        for s in(-1,1): pipe('yellow',[V(P(e*(a+over),s,v/5))-V((0,0,.012)) for v in range(6)],.012,6,T)
        box('plank',(e*(a+.005),0,z0+(z1-z0)*.45),(.012,.014,(z1-z0)*.8),0,T); box('plank',(e*(a+.005),0,z0+(z1-z0)*.3),(.012,b*1.1,.014),0,T)
    box('steel',(0,0,z1+.012),(2*(a+over)+.02,.036,.04),.008,T); rod('steel',(-a-over-.02,0,z1+.036),(a+over+.02,0,z1+.036),.016,10,T)
    for e in(-1,1): lathe('steel',[(.0001,0),(.034,0),(.034,.02),(.0001,.02)],14,T@Matrix.Translation((e*(a+over+.012),0,z1+.02))@Matrix.Rotation(e*math.pi/2,4,'Y'))
# ---- 本館: 三層
G=at(-.12,.38,0,-6)
def storey(T,a,b,z0,h,lit=.7,rail=True):
    """柱・腰壁・障子の明かり・手すりのある 1 層"""
    box('concrete',(0,0,z0+h/2),(2*a-.05,2*b-.05,h-.01),0,T); box('plank',(0,0,z0+.012),(2*a+.02,2*b+.02,.024),.003,T); box('plank',(0,0,z0+h-.014),(2*a+.01,2*b+.01,.026),.003,T)
    for d in range(4):
        E,F=(a,b) if d%2==0 else (b,a); R=T@Matrix.Rotation(d*math.pi/2,4,'Z'); n=max(3,round(2*E/.145)); w=2*E/n
        for k in range(n+1): box('plank',(-E+w*k,-F,z0+h/2),(.018,.018,h),0,R)
        for k in range(n):
            x=-E+w*(k+.5); on=random.random()<lit
            box('light' if on else 'cream',(x,-F+.006,z0+h*.53),(w-.026,.006,h*.56),0,R)
            for j in(() if LITE or d==2 else (-1,0,1)): box('plank',(x+j*w*.23,-F-.002,z0+h*.53),(.0045,.006,h*.56),0,R)
            for j in(() if d==2 else (.53,) if LITE else (.38,.53,.68)): box('plank',(x,-F-.002,z0+h*j),(w-.026,.006,.0045),0,R)
            box('plank',(x,-F+.004,z0+h*.18),(w-.02,.008,h*.14),0,R)
        if rail and d!=2:
            o=.05; box('plank',(0,-F-o/2,z0+.014),(2*E+2*o,o,.012),0,R)
            for q in(.05,.075): bar('red',(-E-o,-F-o,z0+q),(E+o,-F-o,z0+q),.007,.007,R)
            m=round(2*E/(.07*THIN))
            for k in range(m+1): box('red',(-E-o+(2*E+2*o)*k/m,-F-o,z0+.045),(.006,.006,.062),0,R)
box('concrete',(0,0,.02),(1.36,.72,.04),.01,G)
storey(G,.64,.32,.04,.32,.85,False); hip(G,.75,.43,.335,.6,.29,.42)
storey(G,.58,.28,.42,.31,.85); hip(G,.7,.4,.705,.54,.25,.79)
storey(G,.5,.235,.79,.31,.95); hip(G,.64,.375,1.075,.38,.17,1.23); gable(G,.38,.17,1.23,1.43)
# ---- 玄関: 張り出した切妻の屋根と、無地ののれん
D=G@at(.05,-.42,0,90)
for s in(-1,1):
    for x in(-.06,.1): box('plank',(-x-.02,s*.15,.15),(.026,.026,.3),.003,D)
gable(D,.14,.21,.3,.42,.03,.032)
for k in range(4): surf('red',lambda u,v:(-.13-.006*math.sin(u*7),-.14+k*.071+.066*u,.285-.11*v),5,3,D)
box('light',(.09,0,.13),(.008,.24,.2),0,D); box('concrete',(-.2,0,.012),(.1,.4,.024),.004,D); box('concrete',(-.12,0,.024),(.1,.36,.048),.004,D)
for k in range(5): lathe('concrete',[(.0001,.0),(.06,.0),(.055,.014),(.0001,.016)],9,at(-.07-.035*k+.03*(k%2),-.27-.105*k,.0,k*40)@Matrix.Diagonal((1.15,.8,1,1)))
# ---- 岩と湯
def rock(x,y,r,sq=.75,m='concrete'):
    q=[random.uniform(.78,1.15) for _ in range(12)]; n=9; k=5; T=at(x,y,r*sq*.55,random.random()*360)
    P=[(0,0,-r*sq)]+[(math.cos(i/n*math.tau)*r*math.sin(math.pi*j/k)*q[(i+j*3)%12],math.sin(i/n*math.tau)*r*math.sin(math.pi*j/k)*q[(i*2+j)%12],-math.cos(math.pi*j/k)*r*sq*q[(i+j)%12]) for j in range(1,k) for i in range(n)]+[(0,0,r*sq*.95)]
    _add_(m,P,[[0,1+(i+1)%n,1+i] for i in range(n)]+[[1+j*n+i,1+j*n+(i+1)%n,1+(j+1)*n+(i+1)%n,1+(j+1)*n+i] for j in range(k-2) for i in range(n)]+[[len(P)-1,1+(k-2)*n+i,1+(k-2)*n+(i+1)%n] for i in range(n)],T)
px,py=.42,-.5
R=lambda a:.36+.05*math.sin(2*a+.6)+.03*math.sin(3*a)
edge=lambda a,k=1:(px+math.cos(a)*R(a)*1.12*k,py+math.sin(a)*R(a)*.86*k)
N=48; W=[edge(i/N*math.tau)+(.075,) for i in range(N)]
_add_('water',[(px,py,.075)]+W,[[0,1+i,1+(i+1)%N] for i in range(N)]); _add_('blue',[(px,py,.02)]+[(x,y,.02) for x,y,_ in W],[[0,1+i,1+(i+1)%N] for i in range(N)])
for k in(.35,.62,.85): pipe('white',[edge(i/36*math.tau,k)+(.078,) for i in range(36)],.0028,4,None,True)   # 湯の輪
n=25
for i in range(n): a=i/n*math.tau; x,y=edge(a,1.06); rock(x,y,random.uniform(.052,.082),random.uniform(.75,1.05))
for i in range(13): a=i/13*math.tau+.2; x,y=edge(a,1.26); (x*x+y*y<1.0) and rock(x,y,random.uniform(.03,.05))
for i,(a,k) in enumerate([(.9,1.12),(1.25,1.18),(.55,1.2)]): x,y=edge(a,k); rock(x,y,.12-.012*i,1.15)
x,y=edge(1.05,1.0)   # 湯の落ち口
rod('plank',(x+.09,y+.13,.235),(x-.01,y-.02,.2),.014,10); rod('plank',(x+.085,y+.122,0),(x+.085,y+.122,.27),.016,10); [rod('plank',(x+.03+s*.045,y+.04-s*.03,.05),(x+.03-s*.012,y+.04+s*.008,.24),.008,8) for s in(-1,1)]; pipe('water',[(x-.005,y-.015,.2),(x-.03,y-.05,.18),(x-.04,y-.066,.12),(x-.042,y-.07,.076)],.013,8); 
for i in range(7):   # 湯気
    a=i*2.3; x0,y0=edge(a,.22+.09*i); h=random.uniform(.3,.52); q=random.random()*6
    [pipe('mesh',[(x0+math.sin(t/14*7+q)*.04*(.3+t/14),y0+math.cos(t/14*5+q)*.02,.08+h*t/14*c) for t in range(0,15,2)],w,7) for w,c in((.03,.8),(.016,1))]
for x,y in[(.13,-.86),(.18,-.9),(.2,-.85)]: lathe('plank',[(.0001,0),(.036,0),(.042,.05),(.037,.05),(.033,.012),(.0001,.012)],14,at(x,y,0,0,.5)); pipe('yellow',[(x+math.cos(i/12*math.tau)*.02,y+math.sin(i/12*math.tau)*.02,.015) for i in range(12)],.0018,4,None,True)
for i in range(24):   # 竹の垣根
    a=math.radians(-28+i*2.9); x,y=math.cos(a)*1.04,math.sin(a)*1.04; rod('cream',(x,y,0),(x,y,.2+.01*(i%2)),.0165,8)
for z in(.06,.15): pipe('plank',[(math.cos(math.radians(-28+i*2.9))*1.015,math.sin(math.radians(-28+i*2.9))*1.015,z) for i in range(24)],.007,5)
# ---- 灯籠
def lantern(x,y,s=1):
    T=at(x,y,0,20,s)
    for m,P in[('concrete',[(.0001,0),(.07,0),(.06,.03),(.026,.045),(.024,.17),(.062,.195),(.062,.21),(.0001,.21)]),('light',[(.0001,.21),(.034,.21),(.034,.275),(.0001,.275)]),('concrete',[(.0001,.272),(.086,.272),(.088,.284),(.05,.316),(.018,.336),(.02,.352),(.0001,.375)])]: lathe(m,P,6,T)
    for i in range(6): a=i/6*math.tau; box('concrete',(math.cos(a)*.044,math.sin(a)*.044,.242),(.013,.013,.066),0,T)
lantern(-.3,-.8,.62); lantern(-.4,-.22,.62); lantern(.14,-.2,.55); lantern(-.98,-.12,.5)
# ---- 池と太鼓橋
pw=[(-.98,-.22),(-.8,-.18),(-.66,-.32),(-.56,-.5),(-.5,-.72),(-.55,-.9),(-.68,-.84),(-.74,-.66),(-.84,-.5),(-1.0,-.42)]
_add_('water',[p+(.012,) for p in pw],[list(range(10))]); _add_('blue',[p+(.007,) for p in pw],[list(range(10))])
for i in range(10):
    p,q=V(pw[i]),V(pw[(i+1)%10])
    for k in range(3): c=p.lerp(q,k/3); c.length<1.07 and rock(c.x,c.y,random.uniform(.024,.04))
T=at(-.7,-.52,0,-28); L=.27; arc=lambda t:(L*t,.02+.115*(1-t*t))
for i in range(18):
    t0,t1=-1+i/9,-1+(i+.86)/9; a,b=arc(t0),arc(t1); bar('plank',(a[0],0,a[1]),(b[0],0,b[1]),.17,.012,T)
for s in(-1,1):
    pipe('red',[(arc(i/8)[0],s*.085,arc(i/8)[1]-.012) for i in range(-8,9)],.014,7,T)
    for z,r in((.1,.0095),(.055,.006)): pipe('red',[(arc(i/8)[0],s*.085,arc(i/8)[1]+z) for i in range(-8,9)],r,6,T)
    for i in(-8,-4,0,4,8): x,z=arc(i/8); rod('red',(x,s*.085,z-.01),(x,s*.085,z+.125),.011,8,T); ball('yellow',(x,s*.085,z+.135),.015,8,T)
# ---- 松ともみじ
def tree(x,y,h,m,lean,seed,flat,spread=.32):
    random.seed(seed); T=at(x,y,0,seed*50); P=[(lean*math.sin(t/8*2.6)*h*.3,.05*math.sin(t/8*5)*h,h*t/8) for t in range(9)]
    pipe('plank',P[:4],.04*h,8,T); pipe('plank',P[3:],.026*h,7,T)
    N=10 if h>.4 and not LITE else 6
    for i in range(N):
        t=.4+.6*i/(N-1); p=V(P[round(t*8)]); a=i*2.4; q=h*spread*(1.25-t); c=p+V((math.cos(a)*q,math.sin(a)*q,.02)); pipe('plank',[p,p.lerp(c,.6)+V((0,0,.012)),c],.007,5,T); w=h*.16*(1.3-.5*t)
        for j in range(2 if LITE else 5): b=a+j*math.tau/4; k=w*.62 if j else w*.8; ball(m,c+V((math.cos(b)*w*.75*(j>0),math.sin(b)*w*.75*(j>0),random.uniform(0,.3)*w*flat)),k,8,T,flat)
tree(-.86,.0,.62,'green',.9,3,.5); tree(.82,.36,.5,'orange',.3,5,.8,.26); tree(-.2,-.98,.2,'green',.5,8,.5); tree(-.95,-.26,.2,'green',.4,9,.6)
# ---- 客と女将、湯につかる二人
person(at(-.0,-.2,.0,-6),m1,'red',None,10); person(at(-.73,-.5,.125,62),m1,'blue',None,30); person(at(-.36,-.5,0,150),m1,'cream',None,24)
for x,y,d in((.3,-.47,30),(.56,-.56,-60)):
    T=at(x,y,0,d,m1); ball('cream',(0,0,1.42),.13,16,T,1.15); rod('cream',(0,0,1.2),(0,0,1.36),.05,8,T); lathe('cream',[(.0001,.6),(.2,.65),(.23,1.05),(.17,1.2),(.0001,1.24)],16,T@Matrix.Diagonal((1.15,.75,1,1))); box('white',(0,0,1.585),(.16,.13,.04),.015,T)
soft()
finish()
