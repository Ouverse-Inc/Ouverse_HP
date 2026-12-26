# 介護・福祉・保育業: 大きな車いす。まわりに、介助の人が車いすを押して上がる手すり付きのスロープ、すべり台、積み木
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
random.seed(9); m1=.42   # 1m の長さ
base()
def wheel(T,y,R,n,hero):
    """車輪 1 つ。車軸は y 方向"""
    s=1 if y>0 else -1; N=64 if hero else 24; c=lambda r,dy=0,k=N:[(math.cos(i/k*math.tau)*r,y+dy,math.sin(i/k*math.tau)*r) for i in range(k)]
    pipe('dark',c(R-.026),.027,10 if hero else 6,T,True); pipe('steel',c(R-.062),.014,8 if hero else 5,T,True); pipe('yellow',c(R-.085,s*.055),.0125,8 if hero else 5,T,True)
    if hero:
        for i in range(56): a=i/56*math.tau; box('dark',(0,0,0),(.007,.05,.016),0,T@Matrix.Translation((math.cos(a)*(R+.0005),y,math.sin(a)*(R+.0005)))@Matrix.Rotation(-a,4,'Y'))   # タイヤの溝
    rod('steel',(0,y-.04,0),(0,y+.04,0),.036,18,T); rod('dark',(0,y+s*.04,0),(0,y+s*.052,0),.026,14,T); rod('yellow',(0,y+s*.052,0),(0,y+s*.058,0),.014,12,T)
    for i in range(n):   # スポーク。隣どうしで交わる
        a=i/n*math.tau; b=a+(.42 if i%4<2 else -.42); d=.03*(1 if i%2 else -1); rod('steel',(math.cos(b)*.032,y+d,math.sin(b)*.032),(math.cos(a)*(R-.068),y,math.sin(a)*(R-.068)),.0036,5,T)
    for i in range(6):
        a=(i+.5)/6*math.tau; rod('steel',(math.cos(a)*(R-.065),y,math.sin(a)*(R-.065)),(math.cos(a)*(R-.085),y+s*.055,math.sin(a)*(R-.085)),.007,6,T)
def wheelchair(T,hero=True):
    """車いす。前が +x、高さ 1.25 が実物の 0.9m"""
    k=10 if hero else 6; n=36 if hero else 10; R=.42; ax=-.12
    for s in(-1,1):
        wheel(T@Matrix.Translation((ax,0,R)),s*.37,R,n,hero); y=s*.285
        def f(P,r=.021,m='yellow'): pipe(m,[(p[0],y+(p[2] if len(p)>2 else 0),p[1]) for p in P],r,k,T)
        f([(-.44,1.2),(-.38,1.215),(-.345,1.17),(-.32,1.0),(-.29,.64),(-.28,.24)])                                  # 背の柱と押し手
        f([(-.6,1.19),(-.52,1.2),(-.43,1.2)],.029,'dark'); f([(-.58,1.16),(-.5,1.13),(-.42,1.15)],.008,'steel')
        f([(-.31,.62),(.26,.62),(.33,.6),(.37,.54),(.46,.3),(.5,.17)])                                             # 座の横棒から足台へ
        f([(-.28,.25),(.2,.25),(.27,.27),(.3,.33),(.3,.61)])
        f([(-.32,.87),(.16,.87),(.22,.85),(.245,.8),(.25,.62)],.017)
        box('dark',(-.05,y,.9),(.4,.06,.04),.016,T)                                                                # ひじ掛け
        box('blue',(-.05,y+s*.004,.745),(.44,.01,.19),.004,T); box('steel',(-.05,y+s*.011,.66),(.44,.004,.01),0,T)
        # 前の小さな車輪
        rod('steel',(.3,y,.24),(.3,y,.36),.022,12,T); [box('steel',(.275,y+q*.032,.16),(.05,.01,.16),.004,T) for q in(-1,1)]
        pipe('dark',[(.262+math.cos(i/20*math.tau)*.082,y,.106+math.sin(i/20*math.tau)*.082) for i in range(20)],.024,8,T,True); rod('steel',(.262,y-.012,.106),(.262,y+.012,.106),.07,18,T); rod('yellow',(.262,y-.044,.106),(.262,y+.044,.106),.014,10,T)
        prof('dark',[(.45,.15),(.68,.19),(.685,.21),(.45,.17)],y-.02-s*.1-.1,y-.02-s*.1+.12,T,.004)                # 足台
        if hero:
            for q in range(5): bar('steel',(.49+q*.04,y-s*.1-.1,.183+q*.0068),(.49+q*.04,y-s*.1+.08,.183+q*.0068),.008,.006,T)
            rod('red',(.12,y+s*.03,.62),(.17,y+s*.05,.76),.011,8,T); ball('red',(.17,y+s*.05,.77),.02,10,T); box('dark',(.13,y+s*.04,.62),(.07,.03,.04),.006,T); rod('steel',(ax+R*.93,y+s*.05,.6),(ax+R*.93,y+s*.12,.6),.011,8,T)   # 止め具
            for px,pz in((-.29,.64),(-.3,.87),(.26,.62),(.3,.45),(-.28,.25),(.3,.27)): rod('steel',(px,y-.026,pz),(px,y+.026,pz),.014,8,T); rod('dark',(px,y-.03,pz),(px,y+.03,pz),.007,6,T)
    rod('steel',(ax,-.37,R),(ax,.37,R),.016,10,T)
    for s in(-1,1):
        for x in((-.18,.16) if hero else (0,)): rod('steel',(x,-s*.27,.27),(x,s*.27,.6),.0145,10,T)                  # 折りたたみの X
    for x in(-.18,.16): rod('dark',(x-.03,0,.435),(x+.03,0,.435),.02,10,T)
    q=lambda u:(2*u-1)
    surf('blue',lambda u,v:(-.29+.6*v,q(u)*.275,.61-.03*(1-q(u)**2)),10,4,T)
    box('blue',(.015,0,.655),(.57,.5,.085),.03,T); [box('dark',(.015,s*.12,.699),(.5,.006,.004),0,T) for s in(-1,1)]
    for d in(0,.03): surf('blue',lambda u,v:(-.29-.075*v**1.2-.05*(1-q(u)**2)+d*(1-q(u)**6)*(1-q(v)**6),q(u)*.28,.66+.47*v),14,8,T)
    for z in(.78,.9,1.02): pipe('dark',[(-.29-.075*((z-.66)/.47)**1.2-.05*(1-q(u)**2)+.031*(1-q(u)**6),q(u)*.27,z) for u in[i/12 for i in range(13)]],.005,5,T)
    box('dark',(-.41,0,.93),(.02,.3,.2),.008,T)
def sit(T,m,body,legs='dark'):
    """車いすに座る人。前が +x、原点は座面の奥"""
    P=T@Matrix.Scale(m,4)
    lathe(body,[(.0001,-.02),(.15,.0),(.16,.2),(.19,.44),(.13,.55),(.05,.58)],18,P@Matrix.Translation((.12,0,0))@Matrix.Diagonal((.7,1,1,1))); rod('cream',(.12,0,.55),(.12,0,.64),.045,10,P); ball('cream',(.13,0,.72),.1,16,P,1.15); ball('white',(.105,0,.755),.102,14,P,1.0)
    for s in(-1,1): rod(legs,(.12,s*.09,.05),(.52,s*.09,.07),.075,12,P,.06); rod(legs,(.52,s*.09,.08),(.6,s*.09,-.34),.055,12,P,.045); box('dark',(.66,s*.09,-.36),(.24,.09,.07),.025,P); rod(body,(.12,s*.21,.46),(.2,s*.26,.2),.05,10,P,.042); rod(body,(.2,s*.26,.2),(.45,s*.22,.17),.042,10,P,.034); ball('cream',(.47,s*.22,.17),.042,10,P)
# ---- 主役の車いす
wheelchair(at(-.1,-.25,.0,-30,1.12))
# ---- 玄関のある建物
D=.12; hy=.86
box('concrete',(.05,.7,D/2),(.86,.52,D),.006); box('plank',(.05,.7,D+.004),(.84,.5,.008),.002)
for k in range(12): box('steel',(.05,.455+k*.043,D+.009),(.84,.003,.002))
W=.4; F=hy-.02
prof('white',[(-W+.05,D),(W+.05,D),(W+.05,.72),(.05,.95),(-W+.05,.72)],hy-.02,hy+.1,None,.003)
box('light',(-.02,F-.004,.13+.42),(.4,.006,.02)); 
for i in range(2): x=-.115+i*.2; box('glass',(x,F-.012,.33),(.19,.01,.4)); [box('plank',(x+s*.093,F-.014,.33),(.014,.016,.42),.002) for s in(-1,1)]; [box('plank',(x,F-.014,z),(.19,.016,.014),.002) for z in(.13,.53)]; box('light',(x,F-.002,.33),(.17,.004,.38)); rod('steel',(x+(.06 if i==0 else -.06),F-.03,.27),(x+(.06 if i==0 else -.06),F-.03,.4),.006,8)
lathe('light',[(.0001,0),(.07,0),(.07,.006),(.0001,.006)],28,Matrix.Translation((.05,F-.002,.75))@Matrix.Rotation(math.pi/2,4,'X')); pipe('yellow',[(.05+math.cos(i/28*math.tau)*.074,F-.008,.75+math.sin(i/28*math.tau)*.074) for i in range(28)],.009,6,None,True)
for a in((-.07,0,.07,0),(0,-.07,0,.07)): bar('plank',(.05+a[0],F-.01,.75+a[1]),(.05+a[2],F-.01,.75+a[3]),.008)
box('light',(.32,F-.002,.42),(.14,.004,.18)); [box('plank',(.32,F-.008,z),(.17,.012,.014)) for z in(.325,.42,.515)]; [box('plank',(.32+x,F-.008,.42),(.014,.012,.2)) for x in(-.078,0,.078)]
for s in(-1,1):   # 屋根
    a,b=V((.05,.0,.985)),V((.05+s*(W+.09),.0,.69)); n=(b-a).normalized(); up=V((-n.z*s,0,n.x*s))
    for o,m in((0,'cream'),): _add_(m,[a+V((0,hy-.13,0)),b+V((0,hy-.13,0)),b+V((0,hy+.13,0)),a+V((0,hy+.13,0)),a+V((0,hy-.13,-.03)),b+V((0,hy-.13,-.03)),b+V((0,hy+.13,-.03)),a+V((0,hy+.13,-.03))],[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6]])
    for k in range(9): p=a.lerp(b,(k+.5)/9); rod('plank',p+V((0,hy-.135,.004)),p+V((0,hy+.13,.004)),.006,6)
rod('plank',(.05,hy-.14,.99),(.05,hy+.13,.99),.016,10)
box('blue',(.0,hy-.13,.58),(.56,.24,.018),.004); [rod('steel',(x,hy-.23,D),(x,hy-.23,.58),.011,10) for x in(-.26,.26)]   # ひさし
# ---- スロープと手すり
A,B=V((-.93,.1,.006)),V((-.36,.66,D+.006)); dx=B-A; L=dx.length; ux=V((dx.x,dx.y,0)).normalized(); pv=V((-ux.y,ux.x,0)); hw=.165
_add_('concrete',[A+pv*hw,A-pv*hw,B-pv*hw,B+pv*hw,V((B.x,B.y,.005))-pv*hw,V((B.x,B.y,.005))+pv*hw],[[0,1,2,3],[1,2,4],[0,3,5],[2,3,5,4]])
for k in range(20): p=A.lerp(B,(k+.5)/20)+V((0,0,.003)); bar('steel',p-pv*(hw-.01),p+pv*(hw-.01),.006,.003)
for s in(-1,1):
    e=pv*s*(hw-.012); bar('yellow',A+e+V((0,0,.012)),B+e+V((0,0,.012)),.014,.02)
    for h,r in((.36,.0125),(.26,.009)):
        q=V((0,0,h)); C=B+ux*.0; P=[A-ux*.05+e+q-V((0,0,.05)),A-ux*.055+e+q-V((0,0,.015)),A-ux*.03+e+q,A+e+q,C+e+q]
        if s>0: P+=[V((-.36,.93,D+h))]
        else: P+=[V((-.2,.47,D+h)),V((.0,.462,D+h)),V((.44,.462,D+h))]
        pipe('plank' if h>.3 else 'steel',P,r,8)
    for k in range(5): p=A.lerp(B,k/4)+e; rod('steel',p,p+V((0,0,.355)),.009,8); rod('steel',p,p+V((0,0,.012)),.02,10)
for x in(-.2,.0,.22,.44): rod('steel',(x,.462,D),(x,.462,D+.355),.009,8); rod('steel',(x,.462,D),(x,.462,D+.012),.02,10)
g=math.degrees(math.atan2(ux.y,ux.x)); p=A.lerp(B,.62); S=Matrix.Translation(p+V((0,0,.004)))@Matrix.Rotation(math.radians(g),4,'Z')@Matrix.Rotation(-math.atan2(dx.z,V((dx.x,dx.y,0)).length),4,'Y')
w=m1*.72; wheelchair(S@Matrix.Scale(w,4),False); sit(S@Matrix.Translation((-.28*w,0,.7*w)),m1,'red')
q=A.lerp(B,.62-.62*m1/L*1.0); person(Matrix.Translation(q)@Matrix.Rotation(math.radians(g+90),4,'Z'),m1,'green',None,42)
# ---- すべり台
T=at(.76,.36,0,8); h=.52
for x in(-.13,.13):
    for y in(-.12,.12): rod('yellow',(x,y,0),(x,y,.86),.017,10,T); ball('red',(x,y,.87),.026,10,T)
box('blue',(0,0,h),(.29,.27,.022),.006,T)
for x in(-.13,.13):
    for z in(.62,.7,.78): rod('red' if z==.7 else 'yellow',(x,-.12,z),(x,.12,z),.009,8,T)
for x in(-.075,.075): rod('steel',(x,.31,0),(x,.13,h),.011,8,T); pipe('yellow',[(x*1.5,.31,.2),(x*1.5,.2,.62),(x*1.5,.12,.72)],.009,7,T)
for k in range(6): t=(k+.6)/6; rod('steel',(-.075,.31-.18*t,h*t),(.075,.31-.18*t,h*t),.01,8,T)
def chute(u,v):
    y=-.12-.62*v; z=.02+(h-.0)*(1-v)**1.35*(1-.0*v)+.02*v; z=max(z,.045); e=2*u-1; return (e*.1,y,z+.055*abs(e)**6)
surf('blue',chute,14,18,T)
for s in(0,1): pipe('red',[V(chute(s,i/18))+V((0,0,.004)) for i in range(19)],.013,8,T)
for v in(.45,.9): x,y,z=chute(.5,v); [rod('steel',(s*.09,y,0),(s*.09,y,z+.04),.009,8,T) for s in(-1,1)]
person(T@at(0,.0,h+.012),.23,'orange',None,60)
person(at(.98,.02,0,-70),m1*.95,'cream',None,60)
# ---- 積み木と輪投げ形のおもちゃ
def tri(m,T,w,d,h): prof(m,[(-w/2,0),(w/2,0),(0,h)],-d/2,d/2,T,.006)
U=at(.85,-.55,0,30,.82); c=.13
box('red',(-.2,0,c/2),(c,c,c),.014,U); box('blue',(-.05,.01,c/2),(c,c,c),.014,U); box('yellow',(.1,-.01,c/2),(c,c,c),.014,U)
box('green',(-.125,.0,c*1.5),(c,c,c),.014,U); lathe('orange',[(.0001,c),(.06,c),(.065,c+.006),(.065,c*2-.006),(.06,c*2),(.0001,c*2)],26,U@at(.03,.0)); tri('yellow',U@at(-.125,0,c*2),c*1.1,c,.11); ball('red',(.03,0,c*2+.05),.05,18,U)
for x,m in((-.2,'white'),(-.05,'white'),(.1,'white')): box(m,(x,-.0655+(.01 if x==-.05 else -.01 if x==.1 else 0),c/2),(.07,.004,.07),.0,U)
ar=[(-.12,0),(-.12,.12),(.12,.12),(.12,0),(.06,0)]+[(.06*math.cos(i/8*math.pi),.06*math.sin(i/8*math.pi)) for i in range(1,8)]+[(-.06,0)]
prof('blue',ar,-.045,.045,at(-.16,-1.0,0,-6),.005); box('orange',(-.16,-1.0,.135),(.2,.08,.03),.008,None,math.radians(-6))
Q=at(.16,-.98); lathe('plank',[(.0001,0),(.085,0),(.085,.016),(.0001,.018)],24,Q); rod('plank',(0,0,0),(0,0,.2),.012,10,Q); ball('red',(0,0,.205),.022,12,Q)
for i,m in enumerate(('blue','green','yellow','orange')): pipe(m,[(math.cos(a/24*math.tau)*(.056-.008*i),math.sin(a/24*math.tau)*(.056-.008*i),.04+i*.038) for a in range(24)],.0195,10,Q,True)
# ---- 杖の人
O=at(-1.0,-.17,0,10); person(O,m1*.92,'cream',None,30); pipe('plank',[(.104,-.1,.37),(.104,-.15,.38),(.104,-.175,.368),(.104,-.175,.0)],.009,8,O)
soft()
finish()
