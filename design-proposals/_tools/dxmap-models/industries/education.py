# 教育・学習支援業: 積んだ本にのせた大きな地球儀。後ろに図形を描いた黒板と時計、手前に机で学ぶ生徒と鉛筆・定規
from kit import *
from mathutils.geometry import delaunay_2d_cdt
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
def sit(T,m,body,legs='dark',hair='dark'):
    """椅子に座る人。前が +x、原点は座面の奥"""
    P=T@Matrix.Scale(m,4)
    lathe(body,[(.0001,-.02),(.15,.0),(.16,.2),(.19,.44),(.13,.55),(.05,.58)],18,P@Matrix.Translation((.12,0,0))@Matrix.Diagonal((.7,1,1,1))); rod('cream',(.12,0,.55),(.12,0,.64),.045,10,P); ball('cream',(.13,0,.72),.1,16,P,1.15); ball(hair,(.112,0,.745),.106,14,P,1.0)
    for s in(-1,1): rod(legs,(.12,s*.09,.05),(.52,s*.09,.07),.075,12,P,.06); rod(legs,(.52,s*.09,.08),(.6,s*.09,-.34),.055,12,P,.045); box('dark',(.66,s*.09,-.36),(.24,.09,.07),.025,P); rod(body,(.12,s*.21,.46),(.2,s*.26,.2),.05,10,P,.042); rod(body,(.2,s*.26,.2),(.45,s*.22,.17),.042,10,P,.034); ball('cream',(.47,s*.22,.17),.042,10,P)
random.seed(3); m1=.42   # 1m の長さ
base()
# ---- 積んだ本
def book(T,w,d,h,m,trim='yellow'):
    """背が手前（-y）の本。原点は底の中央"""
    c=.014; box(m,(0,0,c/2),(w,d,c),.004,T); box(m,(0,0,h-c/2),(w,d,c),.004,T)
    sp=[(math.sin(i/10*math.pi)*.035,h/2-math.cos(i/10*math.pi)*h/2) for i in range(11)]; n=len(sp)   # 丸い背
    V2=[(x,-d/2-a+.004,z) for x in(-w/2,w/2) for a,z in sp]; _add_(m,V2,[[i,i+1,n+i+1,n+i] for i in range(n-1)]+[list(range(n)),list(range(n,2*n))],T)
    box('cream',(0,.006,h/2),(w-.036,d-.036,h-2*c),0,T); k=max(4,round((h-2*c)/.011))
    for i in range(k):
        z=c+(h-2*c)*(i+.5)/k
        for s in(-1,1): box('plank',(s*(w/2-.0175),.006,z),(.002,d-.04,.0025),0,T)
        box('plank',(0,d/2-.0115,z),(w-.04,.002,.0025),0,T)
    for x in(-w*.42,-w*.36,w*.36,w*.42): pipe(trim,[(x,-d/2-a*1.0+.001,z) for a,z in sp],.005,5,T)
    box(trim,(0,-d/2-.032,h/2),(w*.4,.008,h*.34),.003,T)
hx,hy=-.27,-.06
z=.004; BK=[(1.02,.74,.135,'yellow',-9,'blue'),(.93,.68,.115,'blue',7,'yellow'),(.84,.62,.105,'red',-4,'yellow')]
for w,d,h,m,a,t in BK: book(at(hx,hy,z,a),w,d,h,m,t); z+=h+.001
pipe('red',[(hx+.3,hy+.3,z-.06),(hx+.36,hy+.36,z-.08),(hx+.37,hy+.38,.2),(hx+.4,hy+.4,.12)],.008,5)
# ---- 地球儀
R=.43; cz=z+.62; C=Matrix.Translation((hx,hy,cz))@Matrix.Rotation(math.radians(23.4),4,'Y')
lathe('yellow',[(.0001,.0),(.25,.0),(.26,.01),(.255,.026),(.2,.04),(.09,.055),(.05,.08),(.032,.12),(.045,.138),(.03,.15),(.0001,.155)],48,at(hx,hy,z))
ball('blue',(0,0,0),R,56,C)
def on(lon,lat,r): a,b=math.radians(lon-234),math.radians(lat); return (math.cos(b)*math.cos(a)*r,math.cos(b)*math.sin(a)*r,math.sin(b)*r)
LAND=[[(-168,66),(-156,71),(-128,70),(-95,72),(-94,60),(-85,55),(-80,52),(-78,62),(-64,59),(-56,52),(-66,45),(-70,42),(-76,35),(-81,31),(-80,25),(-84,30),(-97,28),(-97,21),(-94,18),(-88,21),(-88,16),(-83,10),(-78,8),(-86,12),(-95,16),(-105,20),(-111,29),(-117,33),(-124,42),(-124,49),(-135,58),(-152,60),(-164,55),(-160,60)],
[(-45,60),(-22,70),(-20,81),(-40,83),(-65,78),(-54,69)],
[(-78,8),(-72,12),(-60,9),(-50,1),(-35,-6),(-39,-17),(-48,-27),(-57,-37),(-65,-42),(-69,-53),(-74,-50),(-72,-35),(-71,-18),(-81,-5)],
[(-6,35),(10,37),(20,31),(32,31),(37,20),(43,11),(51,11),(40,-4),(40,-16),(33,-27),(26,-34),(18,-34),(12,-17),(9,1),(6,4),(-8,4),(-17,14),(-16,22),(-9,31)],
[(-9,37),(-9,43),(-1,44),(-4,48),(4,52),(8,57),(12,54),(20,55),(24,59),(30,60),(22,61),(25,65),(18,62),(16,57),(11,59),(5,60),(14,68),(28,71),(40,67),(68,69),(75,73),(104,77),(140,72),(170,69),(179,66),(178,62),(163,59),(157,51),(154,59),(142,59),(135,54),(140,48),(130,42),(129,36),(126,35),(125,39),(121,40),(118,38),(122,31),(119,25),(110,21),(106,18),(109,12),(105,9),(100,13),(104,2),(98,9),(94,17),(88,22),(80,15),(78,8),(73,18),(68,24),(57,26),(49,30),(52,25),(59,22),(52,16),(43,13),(35,28),(36,36),(28,37),(26,40),(23,37),(19,41),(13,45),(18,40),(15,38),(10,44),(3,43),(0,39),(-5,36)],
[(114,-22),(122,-18),(130,-12),(136,-12),(140,-17),(142,-11),(146,-19),(153,-26),(150,-37),(140,-38),(131,-32),(116,-35)],
[(129.5,31),(130,34),(135.5,36),(139,41),(140,45),(146,43.5),(142,41),(142,37),(140.5,34.5),(135,33.2)],
[(-6,50),(1,51),(-2,56),(-3,59),(-6,57),(-3,54)],[(44,-16),(50,-15),(47,-25),(44,-24)],[(95,5),(104,-3),(105,-6),(100,-1)],[(109,1),(117,7),(118,1),(115,-4),(110,-3)],[(131,-1),(141,-3),(150,-10),(143,-9),(138,-7)],[(120,18),(122,18),(125,9),(126,6),(122,8)],[(167,-46),(174,-41),(178,-38),(173,-35),(174,-40),(168,-44)],[(106,-6),(114,-7),(114,-9),(106,-8)]]
for L in LAND:
    E=[]   # 海岸線を細かく割って、球に沿わせる
    for a,b in zip(L,L[1:]+L[:1]):
        k=max(1,round(max(abs(a[0]-b[0]),abs(a[1]-b[1]))/(9 if LITE else 3.5)))
        for i in range(k): t=i/k; w=.0 if i==0 or LITE else random.uniform(-.7,.7); E.append(V((a[0]+(b[0]-a[0])*t+w,a[1]+(b[1]-a[1])*t+w*.6)))
    n=len(E); x0,x1,y0,y1=min(p.x for p in E),max(p.x for p in E),min(p.y for p in E),max(p.y for p in E); st=12 if LITE else 6
    G=[V((x0+i*st+.31,y0+j*st+.17)) for i in range(int((x1-x0)/st)+1) for j in range(int((y1-y0)/st)+1)]
    vs,_,fs,*_=delaunay_2d_cdt(E+G,[],[list(range(n))],1,1e-4)
    _add_('yellow',[on(v.x,v.y,R*1.022) for v in vs],[list(f) for f in fs],C)
    _add_('yellow',[on(p.x,p.y,R*1.022) for p in E]+[on(p.x,p.y,R*.995) for p in E],[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],C)
lathe('white',[(.0001,-R*1.018)]+[(R*1.018*math.sin(math.radians(q)),-R*1.018*math.cos(math.radians(q))) for q in(4,8,12,16,20)]+[(R*.99*math.sin(math.radians(20.5)),-R*.99*math.cos(math.radians(20.5)))],30,C)
for lat in(-60,-30,0,30,60): pipe('white',[on(i*7.5,lat,R*1.004) for i in range(48)],.0035 if lat else .0055,4,C,True)
for lon in range(0,180,30): pipe('white',[on(lon,i*7.5,R*1.004) for i in range(48)],.0028,4,C,True)
AR=R*1.12   # 傾いた支えの輪と目盛り
arc=[(math.sin(math.radians(q))*AR,0,math.cos(math.radians(q))*AR) for q in range(-6,187,6)]
for y in(-.018,.018): pipe('steel',[(x,y,q) for x,_,q in arc],.013,8,C)
for i,(x,_,q) in enumerate(arc): box('steel',(0,0,0),(.012,.036,.006),0,C@Matrix.Translation((x,0,q))@Matrix.Rotation(math.radians(-90+i*6-6),4,'Y'))
for s in(-1,1): rod('steel',(0,0,s*R*.98),(0,0,s*(AR+.03)),.014,12,C); ball('yellow',(0,0,s*(AR+.035)),.026,14,C)
rod('yellow',(hx,hy,z+.14),(hx,hy,cz-AR-.005),.024,14)
# ---- 黒板と時計
by=.7; w,h,z0=1.62,.72,.44; T=at(.1,by,0,-5)
box('green',(0,0,z0+h/2),(w,.022,h),.0,T); 
for s in(-1,1):
    box('plank',(0,0,z0+h/2+s*(h/2+.018)),(w+.09,.05,.045),.008,T); box('plank',(s*(w/2+.02),0,z0+h/2),(.045,.05,h),.008,T)
    x=s*(w/2+.06); rod('steel',(x,0,.05),(x,0,z0+h+.03),.018,12,T); bar('steel',(x,-.2,.05),(x,.17,.05),.03,.028,T); rod('yellow',(x-.02*s,0,z0+h/2),(x+.035*s,0,z0+h/2),.03,14,T)
    for y in(-.19,.16): rod('dark',(x-.012,y,.024),(x+.012,y,.024),.024,14,T)
rod('steel',(-w/2-.06,0,.2),(w/2+.06,0,.2),.012,8,T)
box('plank',(0,-.045,z0-.03),(w*.8,.07,.014),.003,T); box('plank',(0,-.078,z0-.02),(w*.8,.008,.02),.002,T)
for i,m in enumerate(('white','white','yellow','red','white')): rod(m,(.1+i*.07,-.05,z0-.016),(.15+i*.07,-.052,z0-.016),.007,8,T)
for x in(-.35,-.12): box('blue',(x,-.045,z0-.002),(.11,.045,.022),.004,T); box('cream',(x,-.045,z0-.018),(.11,.045,.014),.003,T)
def chalk(P,m='white',r=.0055,closed=False): pipe(m,[(x,-.014,z0+q) for x,q in P],r,5,T,closed)
chalk([(-.74,.42),(-.5,.42),(-.62,.65)],'white',.0055,True) ; chalk([(-.62,.42),(-.62,.65)],'yellow',.004); chalk([(-.6,.42),(-.6,.44),(-.62,.44)],'yellow',.003)
chalk([(-.32+math.cos(i/36*math.tau)*.115,.54+math.sin(i/36*math.tau)*.115) for i in range(36)],'white',.0055,True); chalk([(-.32,.54),(-.225,.605)],'yellow',.0045); chalk([(-.32+.007*math.cos(i),.54+.007*math.sin(i)) for i in range(6)],'yellow',.004,True)
chalk([(.0,.1),(.0,.66)]); chalk([(-.05,.15),(.36,.15)]); chalk([(-.014,.635),(0,.662),(.014,.635)]); chalk([(.335,.164),(.362,.15),(.335,.136)]); chalk([(i*.016,.2+.0036*(i-8.5)**2) for i in range(0,20)],'yellow',.007)
for i,q in enumerate((.12,.2,.3,.42)): x=.47+i*.075; chalk([(x,.15),(x,.15+q),(x+.045,.15+q),(x+.045,.15)],('white','yellow')[i%2])
chalk([(.43,.15),(.78,.15)]); chalk([(.47,.34),(.56,.42),(.64,.5),(.75,.64)],'red',.006)
for i in range(3): chalk([(-.74+k*.02,.3-i*.075) for k in range(int(26-i*7))],'white',.0045)
CL=T@Matrix.Translation((0,-.012,z0+h+.135))@Matrix.Rotation(math.pi/2,4,'X'); lathe('plank',[(.0001,-.02),(.12,-.02),(.125,.0),(.12,.022),(.105,.022),(.105,.012),(.0001,.012)],40,CL); rod('light',(0,0,.012),(0,0,.015),.104,40,CL)
for i in range(12): a=i/12*math.tau; box('dark',(0,.088,.017),(.007 if i%3 else .012,.018,.003),0,CL@Matrix.Rotation(a,4,'Z'))
for a,l,q in((-55,.055,.009),(60,.082,.006)): bar('dark',(0,0,.019),(math.sin(math.radians(a))*l,math.cos(math.radians(a))*l,.019),q,.004,CL)
rod('red',(0,0,.015),(0,0,.024),.009,10,CL)
# ---- 床板の目地と本棚
for i in range(-8,9): x=i*.13; q=math.sqrt(1.1**2-x*x); box('steel',(x,0,.0055),(.003,2*q,.002))
S=at(.99,.06,0,-84); sw,sd,sh=.42,.12,.5
box('plank',(0,sd/2,sh/2),(sw,.01,sh),0,S); [box('plank',(s*sw/2,0,sh/2),(.016,sd,sh),.003,S) for s in(-1,1)]
for i in range(4):
    z=.02+i*(sh-.03)/3; box('plank',(0,0,z),(sw,sd,.014),.003,S); x=-sw/2+.02
    while i<3 and x<sw/2-.03:
        t=random.uniform(.013,.026); q=random.uniform(.085,.12); box(random.choice(('blue','red','yellow','green','cream','white')),(x+t/2,.005,z+.008+q/2),(t,.085,q),.003,S); box('cream',(x+t/2,-.039,z+.008+q*.75),(t*.7,.002,.008),0,S); x+=t+.0015
# ---- 先生と、机で学ぶ生徒
person(at(.86,.42,0,-18),m1,'white',None,95)
def desk(T,m,hair,seed):
    random.seed(seed); q=T@Matrix.Scale(m1,4)   # 前が +x
    box('plank',(.42,0,.68),(.42,.62,.028),.008,q); box('steel',(.42,0,.6),(.36,.54,.015),.004,q); [box('steel',(.42+s*.18,0,.635),(.012,.54,.08),0,q) for s in(-1,1)]
    for y in(-.27,.27):
        rod('steel',(.42,y,.03),(.42,y,.62),.016,8,q); rod('steel',(.2,y,.025),(.64,y,.025),.016,8,q); rod('steel',(-.2,y*.62,.02),(.12,y*.62,.02),.013,8,q); pipe('steel',[(.1,y*.62,.02),(.02,y*.62,.38),(-.15,y*.62,.4),(-.24,y*.62,.76)],.013,8,q); rod('blue',(.4,y*1.15,.5),(.4,y*1.15,.62),.004,5,q)
    box('plank',(-.04,0,.415),(.34,.36,.022),.006,q); box('plank',(-.225,0,.68),(.022,.36,.17),.006,q)
    for s in(-1,1): box('white',(.4,s*.105,.7+.004),(.24,.2,.014),.003,q); [box('blue',(.31+i*.04,s*.105,.7125),(.003,.15,.002),0,q) for i in range(5)]
    box('red',(.3,.355,.45),(.24,.09,.26),.035,q); box('dark',(.3,.355,.5),(.245,.095,.02),.004,q); rod('yellow',(.3,-.24,.702),(.48,-.26,.702),.008,6,q); box('red',(.5,.26,.702),(.1,.05,.03),.006,q); box('blue',(.42,0,.625),(.26,.34,.03),.005,q)
    sit(T@at(-.03*m1*2,0,.43*m1),m1*.86,m,'dark',hair)
desk(at(.44,-.42,0,82),'yellow','dark',1); desk(at(.82,-.28,0,84),'blue','plank',2); desk(at(.36,-.84,0,80),'white','plank',3)
# ---- 鉛筆・定規・消しゴム（大きく見せる）
def pencil(a,b,m,r=.04):
    a,b=V(a),V(b); d=b-a; P=lambda t:a+d*t
    rod('red',P(0),P(.05),r*.9,16); rod('steel',P(.05),P(.11),r*.98,16)
    for t in(.06,.075,.09): rod('dark',P(t),P(t+.005),r*1.0,16)
    rod(m,P(.11),P(.84),r,6); rod('cream',P(.84),P(.965),r*.97,18,None,r*.26); rod('dark',P(.96),P(1),r*.27,12,None,.001)
pencil((-.95,-.42,.045),(-.1,-.98,.045),'yellow',.045); pencil((-.93,-.3,.04),(-.9,.42,.04),'blue',.036)
U=at(-.42,-.83,0,-33); box('glass',(0,-.1,.012),(.62,.085,.012),.002,U); [box('white',(-.29+i*.02,-.066 if i%5 else -.074,.016),(.003,.014 if i%5 else .03,.002),0,U) for i in range(30)]
soft()
finish()
