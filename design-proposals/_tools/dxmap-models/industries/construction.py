# 建設・工事業: 階ごとに違う作業が進むビルと、タワークレーン・生コン車・ポンプ車・ショベル
from kit import *
import kit
random.seed(4)
base()
U=.058   # このモデルでの 1m
FINE=not LITE
def bar(m,a,b,w,h=None,M=None):
    """kit の bar と同じ。細いものは、見えない端の面を省き、ごく細いものは三角の柱にする（数が多いので）"""
    a,b=V(a),V(b); d=b-a; h=h or w; t=max(w,h)
    if d.length<1e-6: return
    if t>.013 or M and M.to_scale().x<.5: return _bar(m,a,b,w,h,M)
    c=[(-.5,-.4),(.5,-.4),(0,.6)] if t<=(.0046 if FINE else .0075) else [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]; n=len(c); T=(M or Matrix())@Matrix.Translation(a)@d.to_track_quat('X','Z').to_matrix().to_4x4()
    kit._add(m,[(x,y*w,z*h) for x in(0,d.length) for y,z in c],[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],T)
_bar,kit.bar=kit.bar,bar
def post(m,a,b,w,h):
    """上下が隠れる柱"""
    kit._add(m,[(a[0]+x*w/2,a[1]+y*h/2,z) for z in(a[2],b[2]) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))],[[i,(i+1)%4,4+(i+1)%4,4+i] for i in range(4)])
def ring(m,rows,M=None,shut=True):
    """同じ数の点を並べた輪を、下から順につないだ面"""
    n=len(rows[0]); k=len(rows); fs=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]
    kit._add(m,[p for r in rows for p in r],fs+([list(range(n))[::-1],list(range((k-1)*n,k*n))] if shut else []),M)
def cloth(m,f,nu,nv,t=.0012,M=None):
    """f(u,v)→点。裏からも見えるように、厚みのある布にする"""
    if LITE: nu,nv=max(1,nu//3),max(1,nv//3)
    P=[[V(f(i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)]; w=nu+1; N=((P[0][-1]-P[0][0]).cross(P[-1][0]-P[0][0])).normalized()*t; c=w*(nv+1); o=[]
    for j in range(nv):
        for i in range(nu): a=j*w+i; o+=[[a,a+1,a+w+1,a+w],[c+a+w,c+a+w+1,c+a+1,c+a]]
    for j in range(nv): a=j*w; b=a+nu; o+=[[a+w,c+a+w,c+a,a],[b,c+b,c+b+w,b+w]]
    for i in range(nu): a=nv*w+i; o+=[[i,c+i,c+i+1,i+1],[a+1,c+a+1,c+a,a]]
    kit._add(m,[p for r in P for p in r]+[p+N for r in P for p in r],o,M)
def hand(M,arm,s=1):
    """person() の手の位置（道具を持たせる）"""
    a=math.radians(arm*(1 if s>0 else -.6)); e=V((s*.27,-math.sin(a)*.3,1.36-math.cos(a)*.3)); return M@((e+V((0,-math.sin(a+.5)*.26,-math.cos(a+.5)*.26)))*U)
_rod,_ball=kit.rod,kit.ball
def small(on):
    """人は小さく映るので、手足と頭の分割を減らす"""
    kit.LITE=on or LITE
    kit.rod=(lambda m,a,b,r,n=7,M=None,r2=None:tube7(m,a,b,r,M,r2)) if on else _rod
    kit.ball=(lambda m,c,r,n=8,M=None,sq=1:lathe(m,[(math.sin(math.pi*i/k)*r+1e-4,c[2]-math.cos(math.pi*i/k)*r*sq) for k in((3 if r<.06 else 5),) for i in range(k+1)],5 if r<.06 else 8,M@Matrix.Translation((c[0],c[1],0)))) if on else _ball
def tube7(m,a,b,r,M,r2):
    a,b=V(a),V(b); d=b-a; T=M@Matrix.Translation(a)@d.to_track_quat('Z','X').to_matrix().to_4x4(); n=5 if LITE else 7
    kit._add(m,[(math.cos(i/n*math.tau)*q,math.sin(i/n*math.tau)*q,z) for q,z in((r,0),(r if r2 is None else r2,d.length)) for i in range(n)],[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],T)
def man(x,y,z,deg,body='blue',helmet='yellow',arm=40,extra=False):
    """extra の人は、軽い版では省く"""
    M=at(x,y,z,deg)
    if extra and LITE: return M
    small(True); person(M,U,body,helmet,arm); small(False); return M
def bent(x,y,z,deg,body='blue',helmet='yellow'):
    """しゃがんで手もとの仕事をする人。寸法は person() と同じ"""
    P=at(x,y,z,deg,U); n=7; small(True); rod,ball=kit.rod,kit.ball
    for s in(-1,1):
        box('dark',(s*.12,-.08,.04),(.1,.27,.08),.03,P); rod('dark',(s*.12,-.02,.07),(s*.14,-.24,.46),.06,n,P,.075); rod('dark',(s*.14,-.24,.46),(s*.09,.14,.5),.08,n,P,.09)
        rod(body,(s*.2,-.2,.9),(s*.25,-.36,.68),.052,n,P,.045); rod(body,(s*.25,-.36,.68),(s*.1,-.52,.52),.045,n,P,.036); ball('cream',(s*.1,-.52,.52),.045,8,P)
    T=P@Matrix.Translation((0,.12,.46))@Matrix.Rotation(math.radians(42),4,'X'); lathe(body,[(.02,-.04),(.15,0),(.155,.14),(.17,.34),(.19,.5),(.13,.59),(.05,.61)],16,T@Matrix.Scale(.68,4,V((0,1,0))))
    ball('cream',(0,-.34,1.08),.1,14,P,1.15); Q=P@Matrix.Translation((0,-.34,1.08))@Matrix.Rotation(math.radians(25),4,'X')
    lathe(helmet,[(.135,.02),(.13,.04),(.12,.1),(.08,.15),(.01,.165)],16,Q); box(helmet,(0,-.13,.025),(.16,.08,.014),0,Q); small(False)
# ======== ビル
bx,by,W,D,FL,H=-.3,.22,.78,.56,6,.2
nx,ny=4,3; X=lambda i:bx-W/2+W*i/nx; Y=lambda j:by-D/2+D*j/ny
L_,R_,F_,B_=bx-W/2,bx+W/2,by-D/2,by+D/2; TOP=FL*H+.02; Z=lambda f:f*H+.02
def rail(a,b,z,n=None,m='yellow'):
    """手すり: 支柱・2 段の横棒・つま先の板"""
    a,b=V((*a,z)),V((*b,z)); n=n or max(1,round((b-a).length/(.1 if FINE else .2)))
    for q in(.032,.06): bar(m,a+V((0,0,q)),b+V((0,0,q)),.0034)
    bar('plank',a+V((0,0,.007)),b+V((0,0,.007)),.003,.012)
    for k in range(n+1): p=a.lerp(b,k/n); bar(m,p,p+V((0,0,.064)),.0042)
for f in range(FL+1):
    z=f*H; box('concrete',(bx,by,z+.01),(W+.05,D+.05,.02),.003)
    if f==FL: break
    for i in range(nx+1):
        for j in range(ny+1):
            if LITE and 0<i<nx and 0<j<ny: continue
            post('concrete',(X(i),Y(j),z+.02),(X(i),Y(j),z+H),.034,.034)
    if f>1:
        for j in range(0,ny+1,1 if FINE else ny): box('concrete',(bx,Y(j),z+H-.014),(W,.02,.03))
        for i in range(0,nx+1,1 if FINE else nx): box('concrete',(X(i),by,z+H-.014),(.02,D,.03))
    box('concrete',(bx+.02,by+.05,z+H/2+.01),(.18,.17,H),.002)   # 階段とエレベーターの芯
def side(k):
    """外まわりの 4 面。局所座標は x が右、-y が外"""
    return [at(L_,F_,0,0),at(R_,F_,0,90),at(R_,B_,0,180),at(L_,B_,0,270)][k],(W if k%2==0 else D)
def curtain(k,f,a=0,b=1,panes=None):
    """ガラスの外壁。panes で、もう入った所だけを選ぶ"""
    M,L=side(k); n=12 if k%2==0 else 9; z=Z(f)+(H-.02)/2; i0,i1=round(a*n),round(b*n)
    for i in range(i0,i1+1,1 if FINE else 3): bar('steel',(L*i/n,-.02,z-H/2+.01),(L*i/n,-.02,z+H/2-.01),.012,.006,M)
    for q in(-.088,-.03,.088) if FINE else(): bar('steel',(L*i0/n,-.021,z+q),(L*i1/n,-.021,z+q),.005,None,M)
    if panes is None: box('glass',(L*(a+b)/2,-.018,z),(L*(b-a),.003,H-.022),0,M)
    else:
        for i in panes: box('glass',(L*(i+.5)/n,-.018,z),(L/n-.006,.004,H-.026),0,M)
for f in(0,1):   # 1・2 階: 仕上がった階。ガラスと、内装の灯り
    for k in range(4): curtain(k,f)
    for i in range(nx):
        for j in range(ny):
            if (i,j)!=(2,1) and (FINE or j==0): box('light',(X(i)+W/nx/2,Y(j)+D/ny/2,Z(f+1)-.026),(.09,.014,.006))
    box('white',(bx-.2,by+.02,Z(f)+.05),(.006,.3,.1)); box('cream',(bx+.24,by+.1,Z(f)+.06),(.2,.006,.12))
    for x in(-.6,-.46,-.12,.0) if FINE else(): box('plank',(x,.05,Z(f)+.042),(.085,.045,.005)); box('dark',(x,.05,Z(f)+.02),(.07,.03,.04)); box('white',(x,.05,Z(f)+.056),(.03,.004,.02))
box('dark',(R_-.1,F_-.03,.075),(.1,.012,.11),.002); box('light',(R_-.1,F_-.037,.075),(.084,.003,.095)); bar('dark',(R_-.1,F_-.04,.02),(R_-.1,F_-.04,.13),.005)   # 玄関
box('white',(R_-.1,F_-.065,.142),(.17,.1,.01),.003); box('concrete',(R_-.1,F_-.06,.008),(.18,.1,.016),.003)
# 3 階: 窓を取り付け中
curtain(2,2); curtain(3,2); curtain(0,2,0,.5); curtain(0,2,.5,1,(6,7,8)); curtain(1,2,0,1,(4,5,7,8)); rail((X(2)+.21,F_-.004),(R_,F_-.004),Z(2),2)
def pane(M,w=.062,h=.165):
    box('glass',(0,0,h/2),(w,.004,h),0,M)
    for s in(-1,1): box('white',(s*w/2,0,h/2),(.004,.006,h),0,M); box('white',(0,0,h/2+s*h/2),(w,.006,.004),0,M)
Q=at(.045,F_-.034,Z(2)+.012,-9)@Matrix.Rotation(math.radians(7),4,'X'); pane(Q)
for s in(-1,1): rod('dark',(s*.016,.004,.09),(s*.016,.012,.09),.009,10,Q)   # 吸盤
man(.045,F_+.035,Z(2),0,'blue','white',72,True)
G=at(-.03,.12,Z(2),18)   # 窓ガラスの置き台
box('plank',(0,0,.008),(.12,.07,.012),0,G)
for k in range(4 if FINE else 1): pane(G@Matrix.Translation((0,-.022+k*.011,.014))@Matrix.Rotation(math.radians(-8),4,'X'),.1,.13)
# 4 階: 外壁の板を取り付け中
def wall(k,i,n,f=3):
    """窓の付いた外壁の板 1 枚"""
    M,L=side(k); w=L/n; M=M@Matrix.Translation((w*(i+.5),-.022,Z(f))); h=H-.022
    if LITE and k>1: return box('white',(0,0,h/2),(w-.005,.012,h),0,M)
    box('white',(0,0,.03),(w-.005,.012,.06),0,M); box('white',(0,0,h-.02),(w-.005,.012,.04),0,M)
    for s in(-1,1): box('white',(s*(w/2-.0175),0,h/2),(.03,.012,h),0,M)
    box('glass',(0,.002,(h+.02)/2),(w-.06,.003,h-.1),0,M); bar('steel',(0,-.002,.06),(0,-.002,h-.04),.004,None,M); box('steel',(0,-.009,.06),(w-.054,.012,.005),0,M)
for i in range(4): wall(2,i,4); 
for i in range(3): wall(3,i,3)
for i in(0,1,2): wall(0,i,4)
wall(1,2,3)
M,_=side(0)
for k in range(6): bar('steel',(X(3)+.02+k*.03,F_+.004,Z(3)),(X(3)+.02+k*.03,F_+.004,Z(4)-.03),.006)   # 下地
for z in(.05,.12): bar('steel',(X(3)+.01,F_+.004,Z(3)+z),(R_,F_+.004,Z(3)+z),.004)
box('cream',(X(3)+.05,F_+.01,Z(3)+.08),(.06,.012,.15)); 
A=at(X(3)+.115,F_-.05,Z(3)+.035,0)@Matrix.Rotation(math.radians(-5),4,'X')   # いま付ける板
man(.03,.02,Z(3),15,'orange','white',80,True)
rail((X(3)+.02,F_-.02),(R_+.01,F_-.02),Z(3),2)
FINE and tube('steel',[(L_+.06,.02,Z(4)-.05),(R_-.03,.02,Z(4)-.05)],.018,12); box('white',(-.05,.13,Z(3)+.03),(.12,.08,.06),.003); box('plank',(-.05,.13,Z(3)+.064),(.12,.08,.006))
# 5・6 階: 柱・はり・型枠・支え
def form(x,y,z,h,s=.056):
    """柱の型枠と、締める金物"""
    box('plank',(x,y,z+h/2),(s,s,h),0)
    for k in range(3 if FINE else 0):
        q=z+h*(k+.5)/(3 if FINE else 1)
        for a in(-1,1): bar('steel',(x-s*.72,y+a*s*.55,q),(x+s*.72,y+a*s*.55,q),.006); bar('steel',(x+a*s*.55,y-s*.72,q+.004),(x+a*s*.55,y+s*.72,q+.004),.006)
for f in(4,5):
    e=.02
    rail((L_-e,F_-e),(R_+e,F_-e),Z(f)); rail((R_+e,F_-e),(R_+e,B_+e),Z(f)); rail((L_-e,B_+e),(L_-e,F_-e),Z(f)); rail((R_+e,B_+e),(L_-e,B_+e),Z(f))
for i,j in((2,0),(4,0),(1,0),(3,1),(0,1),(4,2)): form(X(i),Y(j),Z(5),H-.05)
for i,j in((3,0),(0,0)): form(X(i),Y(j),Z(4),H-.05)
for i in range(9 if FINE else 5):   # 上の床を支える柱
    for j in range(6 if FINE else 3):
        x=L_+.05+(W-.1)*i/(8 if FINE else 4); y=F_+.045+(D-.09)*j/(5 if FINE else 2)
        if abs(x-bx-.02)<.1 and abs(y-by-.05)<.1: continue
        bar('orange',(x,y,Z(5)),(x,y,Z(5)+.1),.0085); bar('steel',(x,y,Z(5)+.1),(x,y,TOP-.045),.0046)
for j in range(6): y=F_+.045+(D-.09)*j/5; bar('plank',(L_,y,TOP-.042),(R_,y,TOP-.042),.01,.012)
for x,y,k in((-.12,.03,4),(-.52,.08,3)):   # 5 階の荷
    for q in range(k): box('plank',(x,y,Z(4)+.008+q*.012),(.13,.07,.009),.001)
man(-.02,-.012,Z(4),-65,'blue','yellow',70,True); man(-.21,.0,Z(5),20,'green','white',150,True)
# ======== 最上階: 左は打ったばかりのコンクリート、右は配筋
PX=-.36
box('plank',(bx,by,TOP+.003),(W+.04,D+.04,.006))
for a,b in(((L_-.02,F_-.02),(R_+.02,F_-.02)),((R_+.02,F_-.02),(R_+.02,B_+.02)),((R_+.02,B_+.02),(L_-.02,B_+.02)),((L_-.02,B_+.02),(L_-.02,F_-.02))): bar('plank',(*a,TOP+.012),(*b,TOP+.012),.008,.036)
edge=[(L_-.014,F_-.014),(L_-.014,B_+.014)]+[(PX+.03*math.sin(k*1.9)+.05*k/8,B_+.014-(D+.028)*k/8) for k in range(9)]
ring('concrete',[[(x,y,z) for x,y in edge] for z in(TOP+.006,TOP+.024)])
for k in range(25 if FINE else 9): x=PX-.03+(R_-PX+.03)*k/(24 if FINE else 8); bar('rebar',(x,F_-.01,TOP+.015),(x,B_+.01,TOP+.015),.0032)
for k in range(23 if FINE else 8): y=F_+D*k/(22 if FINE else 7); bar('rebar',(PX-.01,y,TOP+.018),(R_+.01,y,TOP+.018),.0032)
for i in range(nx+1):   # 柱の鉄筋
    for j in range(ny+1):
        h=.105+random.random()*.012
        for a in(-1,0,1):
            for b in(-1,0,1):
                if (a or b) and (FINE or a*b>0): bar('rebar',(X(i)+a*.012,Y(j)+b*.012,TOP),(X(i)+a*.012,Y(j)+b*.012,TOP+h),.0032)
        for q in((.035,.07) if FINE else ()):
            for s in(-1,1): bar('rebar',(X(i)-.014,Y(j)+s*.014,TOP+q),(X(i)+.014,Y(j)+s*.014,TOP+q),.0022); bar('rebar',(X(i)+s*.014,Y(j)-.014,TOP+q),(X(i)+s*.014,Y(j)+.014,TOP+q),.0022)
cx0,cy0=bx+.02,by+.05   # 芯の壁の型枠
for s in(-1,1):
    box('plank',(cx0+s*.094,cy0,TOP+.05),(.01,.2,.1)); box('plank',(cx0,cy0+s*.09,TOP+.05),(.19,.01,.1))
    for q in(.03,.075): bar('steel',(cx0-.115,cy0+s*.1,TOP+q),(cx0+.115,cy0+s*.1,TOP+q),.007); bar('steel',(cx0+s*.104,cy0-.11,TOP+q),(cx0+s*.104,cy0+.11,TOP+q),.007)
    for k in range(6 if FINE else 0): bar('plank',(cx0-.08+k*.032,cy0+s*.097,TOP),(cx0-.08+k*.032,cy0+s*.097,TOP+.1),.006)
e=.034
rail((L_-e,F_-e),(R_+e,F_-e),TOP); rail((R_+e,F_-e),(R_+e,B_+e),TOP); rail((L_-e,B_+e),(L_-e,F_-e),TOP); rail((R_+e,B_+e),(L_-e,B_+e),TOP)
FINE and bent(.0,.035,TOP+.018,-35,'blue','yellow')
S=man(.02,.3,TOP+.018,-20,'orange','white',150)   # 合図をする人
S=man(-.45,.37,TOP+.024,-25,'blue','yellow',55,True); h=hand(S,55); bar('plank',h,(-.5,.225,TOP+.03),.0045); bar('steel',(-.54,.215,TOP+.032),(-.46,.235,TOP+.032),.0045,.014)   # ならす人
for x,y in((-.24,.4),(-.06,.42)) if FINE else(): 
    for k in range(5): bar('rebar',(x-.05,y-.012+k*.006,TOP+.026),(x+.09,y-.012+k*.006,TOP+.026),.004)
# ======== 落下防止の網
def net(p,q,o,n):
    p,q,o=V(p),V(q),V(o); g=lambda u,v:p.lerp(q,u)+o*v-V((0,0,math.sin(v*math.pi)*.022+math.sin(u*n*math.pi)**2*.004*v)); cloth('mesh',g,n*3,4)
    for i in range(n+1): bar('steel',p.lerp(q,i/n),p.lerp(q,i/n)+o,.0045); bar('steel',p.lerp(q,i/n)+V((0,0,-.05)),p.lerp(q,i/n)+o*.7,.0035)
    bar('green',p+o,q+o,.005)
    if LITE: return
    c=round((q-p).length/.022)
    for i in range(c+1): 
        for v in(0,.5): bar('green',g(i/c,v),g(i/c,v+.5),.0016)
    for v in(.2,.4,.6,.8): bar('green',g(0,v),g(1,v),.0016)
net((X(2)+.03,F_-.026,.812),(R_+.02,F_-.026,.812),(0,-.105,.045),3); net((L_-.026,B_,.812),(L_-.026,F_,.812),(-.105,0,.045),5)
# ======== 足場
LF=H*2/3
def scaffold(M,n,bw,lv,stair):
    """局所座標: x に沿って並び、-y が外"""
    dp=.056; top=lv*LF+.07
    for k in range(n+1):
        for y in(0,dp) if FINE or k in(0,n) else(0,): rod('steel',(k*bw,y,0),(k*bw,y,top),.0034,5,M); box('dark',(k*bw,y,.003),(.018,.018,.006),0,M)
        for l in range(1,lv+1) if FINE else(): bar('steel',(k*bw,0,l*LF-.006),(k*bw,dp,l*LF-.006),.004,None,M)
    for l in range(1,lv+1):
        z=l*LF
        for y in(0,dp) if FINE else(0,): bar('steel',(0,y,z-.006),(n*bw,y,z-.006),.0042,None,M)
        for q in((.034,.062) if FINE else(.05,)): bar('steel',(0,0,z+q),(n*bw,0,z+q),.0032,None,M)
        for k in range(n):
            if k==stair and l<lv: box('plank',(k*bw+(.008 if l%2 else bw-.008),dp/2,z),(.022,dp-.006,.005),0,M)
            elif FINE and stair: 
                for y in(.015,.04): box('plank',(k*bw+bw/2,y,z),(bw-.004,.022,.005),0,M)
            else: box('plank',(k*bw+bw/2,dp/2,z),(bw,dp-.006,.005),0,M)
    for l in range(lv):
        for k in range(n):
            z=l*LF
            if k==stair:
                a,b=(k*bw+.012,k*bw+bw-.012)[::1 if l%2 else -1]
                for y in(.01,.044): bar('steel',(a,y,z+.004),(b,y,z+LF),.004,.009,M)
                for i in range(1,6 if FINE else 1): t=i/6; box('plank',(a+(b-a)*t,.027,z+LF*t),(.014,.034,.003),0,M)
                bar('yellow',(a,.006,z+.05),(b,.006,z+LF+.045),.0036,None,M)
            elif FINE and ((k+l)%2 or stair): bar('steel',(k*bw,-.001,z),(k*bw+bw,-.001,z+LF),.0028,None,M); FINE and stair and bar('steel',(k*bw+bw,-.001,z),(k*bw,-.001,z+LF),.0028,None,M)
def sheet(M,x0,x1,z0,z1,curl=0):
    """養生シート 1 枚。curl で下の隅をめくる"""
    def g(u,v):
        c=curl*max(0,u-.25)**1.5*max(0,.8-v)**1.3
        return (x0+(x1-x0)*u-c*.5*(x1-x0),-.008-math.sin(u*math.pi)*math.sin(v*math.pi)*.009-c*.16,z0+(z1-z0)*v+c*.75*(z1-z0))
    for _ in range(2): cloth('mesh',g,*((5,6) if curl else (3,2)),.0014,M)
    if FINE:
     for a,b in(((0,0),(1,0)),((1,0),(1,1)),((1,1),(0,1)),((0,1),(0,0)),((0,.34),(1,.34)),((0,.67),(1,.67))):
         q=6 if curl else 2; p=[g(a[0]+(b[0]-a[0])*t/q,a[1]+(b[1]-a[1])*t/q) for t in range(q+1)]
         for q,r in zip(p,p[1:]): bar('blue',q,r,.003,None,M)
FM,FB=at(L_-.04,F_-.105),.108; scaffold(FM,4,FB,9,3)
for k,l,c in((0,0,0),(0,3,0),(0,6,0),(1,0,1),(1,6,0)): sheet(FM,k*FB+.003,(k+1)*FB-.003,l*LF+.012,(l+3)*LF-.004,c)
rod('blue',(FB+.006,-.012,6*LF-.012),(2*FB-.006,-.012,6*LF-.012),.01,12,FM)   # 巻き上げたシート
for x in(.03,.075): bar('white',(FB+x,-.023,6*LF-.012),(FB+x,-.001,6*LF-.012),.003,.022,FM)
RM,RB=at(R_+.105,F_-.02,0,90),.108; FINE and scaffold(RM,3,RB,9,0)
for k,l,c in((1,0,0),(2,0,0),(2,3,1),(2,6,0)) if FINE else (): sheet(RM,k*RB+.003,(k+1)*RB-.003,l*LF+.012,(l+3)*LF-.004,c)
man(L_-.04+FB*1.5,F_-.078,4*LF+.003,170,'orange','yellow',75,True)
# ======== タワークレーン
cx,cy,ch=.48,.5,1.7
box('concrete',(cx,cy,.02),(.26,.26,.05),.008); lattice('yellow',(cx,cy,.04),(cx,cy,ch),.085,26 if FINE else 18,.0062)
for a in(-1,1) if FINE else():
    for b in(-1,1): box('dark',(cx+a*.043,cy+b*.043,.052),(.032,.032,.014),.002); rod('steel',(cx+a*.1,cy+b*.1,.045),(cx+a*.1,cy+b*.1,.056),.008,8)
for k in range(6): z=.22+k*.28; box('yellow',(cx,cy,z),(.098,.098,.008))
if FINE:   # はしご
    for s in(-1,1): bar('steel',(cx+s*.012,cy-.02,.05),(cx+s*.012,cy-.02,ch),.003)
    for k in range(30): bar('steel',(cx-.012,cy-.02,.07+k*.054),(cx+.012,cy-.02,.07+k*.054),.002)
for z in(.61,1.01):   # ビルとつなぐ支え
    for a,b in((-.03,.0),(.03,-.02)): bar('yellow',(cx-.045,cy+a,z),(R_+.02,cy-.02+a*.6,z),.009)
    bar('yellow',(cx-.05,cy-.03,z),(R_+.1,cy+.0,z),.006); box('yellow',(cx,cy,z),(.112,.112,.014))
rod('dark',(cx,cy,ch),(cx,cy,ch+.03),.058,28); rod('steel',(cx,cy,ch+.03),(cx,cy,ch+.045),.066,28)
SUF[0]='.crane'
C=Matrix.Translation((cx,cy,ch+.045))@Matrix.Rotation(math.radians(207),4,'Z')
box('yellow',(0,0,.03),(.13,.1,.06),.008,C); box('yellow',(.075,-.085,.012),(.085,.07,.1),.012,C); box('glass',(.119,-.085,.022),(.004,.058,.06),0,C); box('glass',(.078,-.122,.022),(.06,.004,.055),0,C)
lattice('yellow',(.05,0,.05),(1.12,0,.05),.056,30 if FINE else 20,.0044,.058,True,C); lattice('yellow',(-.05,0,.06),(-.42,0,.06),.07,8,.0044,.03,False,C)
lattice('yellow',(0,0,.06),(0,0,.3),.05,6,.0046,None,False,C); rod('light',(0,0,.3),(0,0,.315),.008,10,C)
for t in(.45,.92): rod('dark',(0,0,.295),(t,0,.108),.0022,5,C)
rod('dark',(0,0,.295),(-.39,0,.08),.0024,5,C)
for k in range(4): box('concrete',(-.4+k*.034,0,.0),(.028,.085,.13),.004,C)
box('dark',(-.2,0,.1),(.08,.05,.045),.006,C); rod('steel',(-.2,-.04,.13),(-.2,.04,.13),.018,14,C)
for s in(-1,1): bar('steel',(-.24,s*.05,.12),(-.06,s*.05,.12),.003,None,C); bar('steel',(-.24,s*.05,.075),(-.24,s*.05,.12),.003,None,C); bar('steel',(-.07,s*.05,.075),(-.07,s*.05,.12),.003,None,C)
tx=.68; box('dark',(tx,0,.036),(.06,.05,.018),.004,C)
for s in(-1,1): rod('dark',(tx+s*.012,0,.03),(tx+s*.012,0,-.09),.0014,5,C)
box('yellow',(tx,0,-.105),(.04,.026,.04),.006,C); rod('dark',(tx,0,-.125),(tx,0,-.15),.004,8,C)
for s in(-1,1): rod('dark',(tx,0,-.15),(tx+s*.09,0,-.2),.0014,5,C)
for k in range(3):   # 吊り荷の H 形鋼
    y=-.02+k*.02
    for z in(-.203,-.219): box('steel',(tx,y,z),(.26,.016,.003),0,C)
    box('steel',(tx,y,-.211),(.26,.003,.014),0,C)
for s in(-1,1): box('dark',(tx+s*.09,0,-.211),(.006,.062,.022),0,C)
SUF[0]=''
# ======== 油圧ショベル
E=at(.75,-.2,0,172,1.12)
def track(y):
    pts=[];R0=.036;L=.105
    for i in range(13): a=math.pi/2+math.pi*i/12; pts.append((-L+math.cos(a)*R0,.04+math.sin(a)*R0))
    for i in range(13): a=-math.pi/2+math.pi*i/12; pts.append((L+math.cos(a)*R0,.04+math.sin(a)*R0))
    prof('dark',pts,y-.026,y+.026,E); per=[V((p[0],0,p[1])) for p in pts]
    for i in range(0,len(per),1 if FINE else 3):
        a,b=per[i],per[(i+1)%len(per)]; m=max(1,round((b-a).length/(.017 if FINE else .06)))
        for k in range(m):
            p=a.lerp(b,(k+.5)/m); d=(b-a).normalized(); ang=math.atan2(d.z,d.x); box('steel',(0,0,0),(.011 if FINE else .024,.056,.006),0,E@Matrix.Translation((p.x,y,p.z))@Matrix.Rotation(-ang,4,'Y'))
    for k in range(5): rod('steel',(-.084+k*.042,y-.029,.026),(-.084+k*.042,y+.029,.026),.013,14,E)
    for s in(-1,1): rod('yellow',(s*L,y-.03,.04),(s*L,y+.03,.04),.024,18,E)
track(-.075); track(.075); box('dark',(0,0,.055),(.12,.11,.035),.006,E); rod('dark',(0,0,.07),(0,0,.09),.05,24,E)
prof('yellow',[(-.15,.09),(.085,.09),(.085,.125),(.02,.13),(.02,.175),(-.13,.175),(-.15,.15)],-.082,.082,E,.005)
prof('yellow',[(-.158,.092),(-.12,.092),(-.12,.168),(-.158,.15)],-.086,.086,E,.008)
for s in(-1,1):
    for k in range(5): box('dark',(-.075,s*.083,.115+k*.01),(.07,.003,.004),0,E)
prof('dark',[(.0,.125),(.082,.125),(.09,.17),(.068,.238),(.0,.238)],.018,.08,E,.004); prof('glass',[(.008,.15),(.078,.15),(.08,.172),(.062,.23),(.008,.23)],.0165,.0815,E); box('glass',(.083,.049,.185),(.004,.05,.07),0,E); rod('dark',(-.09,-.045,.175),(-.09,-.045,.215),.007,12,E)
box('light',(.07,.03,.243),(.012,.014,.009),0,E); tube('yellow',[(-.12,.075,.175),(-.12,.075,.205),(-.02,.075,.205),(-.02,.075,.175)],.0028,6,E)
prof('yellow',[(.05,.115),(.075,.1),(.15,.22),(.27,.262),(.355,.215),(.362,.232),(.275,.292),(.135,.252)],-.034,-.008,E,.003)
prof('yellow',[(.335,.25),(.362,.262),(.378,.21),(.36,.06),(.34,.06),(.336,.2)],-.031,-.011,E,.003)
prof('yellow',[(.336,.075),(.366,.07),(.372,.02),(.335,-.0),(.285,.004),(.3,.03),(.33,.036)],-.052,.01,E,.002)
for k in range(5): box('steel',(.281,-.048+k*.0135,.004),(.018,.006,.006),0,E)
for a,b,r in[((.08,-.044,.13),(.2,-.044,.235),.0075),((.08,.002,.13),(.2,.002,.235),.0075),((.2,-.021,.285),(.33,-.021,.262),.0075),((.374,-.021,.2),(.372,-.021,.085),.006)]:
    a,b=V(a),V(b); rod('dark',a,a.lerp(b,.58),r,12,E); rod('steel',a.lerp(b,.5),b,r*.55,10,E)
# ---- 掘った穴と土の山
def soil(x,y,rows,sx=1,sy=1,n=20,j=.2,m='plank'):
    if LITE: n=10
    s=[1+random.uniform(-j,j) for _ in range(n)]
    ring(m,[[(x+math.cos(i/n*math.tau)*r*sx*(s[i]*.7+.3+random.uniform(-j,j)*.4),y+math.sin(i/n*math.tau)*r*sy*(s[i]*.7+.3+random.uniform(-j,j)*.4),z+(z-rows[0][1])*random.uniform(-j,j)) for i in range(n)] for r,z in rows])
px,py=.35,-.165
soil(px,py,[(.165,0),(.15,.018),(.128,.034),(.112,.036),(.1,.02),(.095,.004)],1,.95)
box('dark',(px,py,.004),(.15,.14,.006))
for s in(-1,1):
    box('steel',(px+s*.08,py,.022),(.005,.15,.05)); box('steel',(px,py+s*.075,.022),(.16,.005,.05))
    for k in range(6 if FINE else 0): box('steel',(px+s*.083,py-.0625+k*.025,.024),(.008,.012,.054)); box('steel',(px-.0665+k*.0266,py+s*.078,.024),(.012,.008,.054))
bar('yellow',(px-.078,py-.05,.038),(px+.078,py-.05,.038),.009); bar('yellow',(px-.078,py+.055,.038),(px+.078,py+.055,.038),.009)
soil(.38,.14,[(.14,0),(.12,.03),(.085,.062),(.045,.088),(.012,.1)],1.05,.85); soil(.27,.2,[(.07,0),(.055,.022),(.03,.04),(.008,.046)])
# ======== 車（局所座標は m、+x が前）
def wheel(T,x,s,near,r=.5,w=.34,y=1.0):
    if LITE or not near: rod('dark',(x,s*y-w/2,r),(x,s*y+w/2,r),r,14 if FINE else 9,T); return FINE and near and rod('white',(x,s*(y+w*.3),r),(x,s*(y+w*.52),r),r*.55,8,T)
    A=T@Matrix.Translation((x,s*y,r))@Matrix.Rotation(-s*math.pi/2,4,'X')
    lathe('dark',[(r*.55,-w/2),(r*.93,-w/2),(r,-w*.3),(r,w*.3),(r*.93,w/2),(r*.62,w/2)],18,A); lathe('white',[(r*.6,w*.3),(r*.6,w*.48),(r*.5,w*.34),(r*.3,w*.3),(r*.26,w*.56),(r*.05,w*.58)],10,A)
def truck(T,xf,xr,axles,m,near,low=2.85):
    """運転席・台枠・タイヤ。xf=前の端 xr=後ろの端 near=手前に見える側"""
    b=.05 if low>2.6 else 0; prof(m,[(xf-1.75,.72),(xf-.06,.72),(xf,1.0),(xf-.02,1.75),(xf-.26,low-.12),(xf-.4,low),(xf-1.75,low)],-1.18,1.18,T,b)
    prof('dark',[(xf-.03,1.8),(xf+.02,1.8),(xf-.2,low-.25),(xf-.27,low-.25)],-1.04,1.04,T); box('dark',(xf+.01,0,1.18),(.05,1.5,.4),0,T); box('dark',(xf-.05,0,.62),(.3,2.4,.3),0,T)
    for s in(-1,1):
        prof('dark',[(xf-1.35,1.75),(xf-.14,1.75),(xf-.36,low-.28),(xf-1.35,low-.28)],min(s*1.17,s*1.2),max(s*1.17,s*1.2),T); box('steel',(xf-1.2,s*1.2,1.55),(.2,.04,.06),0,T)
        for x in(xf-1.45,xf-.1) if FINE else(): bar('dark',(x,s*1.186,.85),(x,s*1.186,1.7),.03,None,T)
        box('light',(xf+.02,s*.92,1.15),(.06,.3,.2),0,T); box('orange',(xf+.0,s*1.1,1.4),(.06,.14,.12),0,T)
        FINE and bar('dark',(xf-.15,s*1.18,2.3),(xf+.12,s*1.42,2.3),.05,None,T); box('dark',(xf+.12,s*1.42,2.1),(.08,.22,.42),0,T); box('steel',(xf-.95,s*1.15,.5),(.5,.2,.06),0,T)
        box('dark',((xf+xr)/2-.4,s*.42,.88),(xf-xr-.9,.14,.26),0,T); box('red',(xr-.02,s*.85,.85),(.06,.4,.14),0,T)
        for x in axles: wheel(T,x,s,s==near)
        for x in axles[1:] if FINE else(): prof(m,[(x+math.cos(a/8*math.pi)*.62,.5+math.sin(a/8*math.pi)*.62) for a in range(0,9,2)]+[(x+math.cos(a/8*math.pi)*.57,.5+math.sin(a/8*math.pi)*.57) for a in range(8,-1,-2)],s*1.0-.2,s*1.0+.2,T)
    for x in axles: rod('dark',(x,-.95,.5),(x,.95,.5),.1,8,T)
# ---- 生コン車
T=at(-.335,-.535,.006,4,U); truck(T,4.1,-3.7,(2.9,-1.3,-2.6),'blue',-1)
DT=T@Matrix.Translation((2.05,0,1.95))@Matrix.Rotation(math.radians(-77),4,'Y')
dp=[(.3,0),(.8,.1),(1.12,.7),(1.24,1.5),(1.24,2.4),(1.08,3.2),(.76,4.3),(.58,4.95),(.66,4.98),(.66,5.12),(.5,5.12)]; lathe('white',dp,30,DT)
def rad(l):
    for (r0,a),(r1,b) in zip(dp,dp[1:]):
        if a<=l<=b: return r0+(r1-r0)*(l-a)/(b-a)
for h0 in(0,.5):   # らせんの羽根
    k=40 if FINE else 16
    f=lambda l,e,h:(math.cos((h0+(l-.45)/2)*math.tau)*(rad(l+e)+h),math.sin((h0+(l-.45)/2)*math.tau)*(rad(l+e)+h),l+e)
    ring('blue',[[f(.45+4.2*t/k,e,h) for e,h in((-.09,-.02),(0,.11),(.09,-.02))] for t in range(k+1)],DT)
rod('steel',(0,0,3.32),(0,0,3.5),1.06,32,DT); box('dark',(2.05,0,1.5),(.5,1.2,1.2),0,T); rod('dark',(0,0,-.2),(0,0,.05),.34,16,DT)
for s in(-1,1):
    bar('blue',(-1.9,s*.75,1.0),(-1.5,s*.75,2.0),.16,None,T); bar('blue',(-3.4,s*.7,1.0),(-2.9,s*.6,2.4),.14,None,T); bar('blue',(-3.4,s*.7,1.0),(-1.6,s*.75,1.7),.1,None,T); rod('dark',(-1.62,s*.62,2.02),(-1.42,s*.62,2.02),.16,12,T)
    rod('steel',(1.55,s*1.0,1.05),(.55,s*1.0,1.05),.27,16,T)
box('blue',(-.0,0,.99),(4.6,1.9,.08),0,T)
ring('blue',[[(-3.15+a*q,b*q,z) for a,b in((-.5,-.55),(.5,-.55),(.5,.55),(-.5,.55))] for q,z in((.55,3.15),(1,3.75),(.9,3.75),(.5,3.2))],T)   # 投入口
prof('steel',[(-3.05,2.75),(-3.05,2.5),(-3.45,2.0),(-3.6,2.05),(-3.3,2.7)],-.35,.35,T)
def chute(a,b,w,T):
    a,b=V(a),V(b); u=V((0,1,0)); n=(b-a).cross(u).normalized(); n=n if n.z>0 else -n
    c=[(math.cos(math.pi+i/8*math.pi)*w,math.sin(math.pi+i/8*math.pi)*w) for i in range(9)]; c+=[(x*.86,z*.86) for x,z in c[::-1]]; ring('steel',[[p+u*x+n*z for x,z in c] for p in(a,b)],T)
chute((-3.4,0,2.2),(-4.75,-.05,1.72),.32,T); bar('dark',(-3.6,0,1.0),(-4.2,0,1.72),.07,None,T)
for s in(-1,1): bar('steel',(-3.75,s*.28+.75,.8),(-3.3,s*.2+.75,3.5),.05,None,T)
for k in range(7 if FINE else 0): z=1.0+k*.36; x=-3.75+.45*(z-.8)/2.7; bar('steel',(x,.48,z),(x,1.02,z),.04,None,T)
# ---- コンクリートポンプ車
T=at(-.765,-.415,0,130,U); truck(T,4.1,-3.4,(2.9,-1.2,-2.4),'white',1)
box('steel',(-.9,0,1.12),(5.0,2.2,.14),0,T); rod('steel',(1.5,0,1.1),(1.5,0,2.4),.42,20,T); box('dark',(1.5,0,2.5),(1.0,.9,.4),.06,T)
box('white',(-1.2,.6,1.5),(2.8,.7,.6),.04,T); box('white',(-1.2,-.8,1.42),(2.4,.45,.45),.04,T); tube('steel',[(-3.3,0,1.3),(-2.6,0,1.55),(.9,0,1.75),(1.5,0,2.3)],.11,10,T)
for k in range(5): box('dark',(-1.9+k*.35,-1.03,1.42),(.2,.02,.3),0,T)
ring('orange',[[(-3.85+a*q,b*q,z) for a,b in((-.55,-1),(.55,-1),(.55,1),(-.55,1))] for q,z in((.5,.75),(1,1.45),(.93,1.45),(.45,.85))],T); box('concrete',(-3.85,0,1.3),(.85,1.55,.06),0,T)
for x,o in((1.6,2.3),(-2.95,1.9)):   # 張り出しの足
    for s in(-1,1): bar('yellow',(x,s*.9,1.0),(x-.1,s*o,1.0),.2,None,T); rod('steel',(x-.1,s*o,.1),(x-.1,s*o,1.1),.09,10,T); box('plank',(x-.1,s*o,.05),(.6,.6,.1),0,T)
b0=T@V((1.5,0,2.6)); tip=V((-.44,.09)); d=tip-b0.xy; BT=at(b0.x,b0.y,0,math.degrees(math.atan2(d.y,d.x))); dl=d.length
arm=[((0,b0.z),(-.07,.8),.05,.042),((-.07,.8),(.13,1.4),.04,.034),((.13,1.4),(.42,1.61),.034,.026),((.42,1.61),(dl,1.5),.026,.018)]
for i,(a,b,wa,wb) in enumerate(arm):
    a,b=V((a[0],0,a[1])),V((b[0],0,b[1])); n=(b-a).cross(V((0,1,0))).normalized(); y=(.014,-.014,.012,-.012)[i]; w=(.032,.026,.022,.018)[i]
    prof('white',[((q).x,(q).z) for q in(a+n*wa/2,b+n*wb/2,b-n*wb/2,a-n*wa/2)],y-w/2,y+w/2,BT,.002); rod('steel',a+V((0,-.036,0)),b+V((0,-.036,0)),.0065,8,BT)
    rod('dark',b+V((0,-.04,0)),b+V((0,.034,0)),.019-.003*i,16,BT)
    if FINE:
        for t in(.25,.5,.75): box('steel',tuple(a.lerp(b,t)+V((0,-.026,0))),(.008,.024,.012),0,BT)
    if i<3: c=a.lerp(b,.55)+n*(wa*.5+.012)*(1 if i==0 else -1); e=V((arm[i+1][0][0],0,arm[i+1][0][1])).lerp(V((arm[i+1][1][0],0,arm[i+1][1][1])),.18); rod('dark',c,c.lerp(e,.6),.008,10,BT); rod('steel',c.lerp(e,.55),e,.0045,8,BT)
hs=[(dl,-.036,1.5),(dl+.018,-.03,1.46),(dl+.02,-.02,1.38),(dl+.012,-.012,1.3),(dl,-.01,1.262)]; tube('dark',hs,.0095,10,BT)
h=BT@V(hs[-1]); man(h.x-.03,h.y+.05,TOP+.024,30,'orange','yellow',62); soil(h.x,h.y,[(.045,TOP+.02),(.035,TOP+.032),(.012,TOP+.038)],j=.05,m='concrete')
# ---- 外壁の板を届けに来た小型トラック
T=at(.4,-.585,.006,163,U); truck(T,2.7,-2.9,(1.7,-1.6),'white',1,2.5); box('blue',(-1.05,0,1.08),(3.7,2.2,.12),0,T); box('steel',(.78,0,1.6),(.06,2.1,.9),0,T)
for s in(-1,1): box('blue',(-1.05,s*1.08,1.24),(3.7,.06,.26),0,T)
for x in(.2,-2.2): bar('yellow',(x,-.9,1.15),(x,0,2.5),.09,None,T); bar('yellow',(x,.9,1.15),(x,0,2.5),.09,None,T)
for s in(-1,1):
    for k in range(3): A=T@Matrix.Translation((-1.0,s*(.95-k*.13),1.16))@Matrix.Rotation(s*math.radians(24),4,'X'); box('white' if k!=1 else 'cream',(0,0,.62),(3.2,.09,1.24),0,A)
for x in(-.3,-1.7): bar('dark',(x,1.06,1.2),(x,.0,2.62),.05,None,T); bar('dark',(x,-1.06,1.2),(x,0,2.62),.05,None,T)
# ======== 地上
def plate(x,y,deg,w=.1,l=.215):
    box('dark',(x,y,.0015),(l+.008,w+.008,.003),0,None,math.radians(deg)); box('steel',(x,y,.004),(l,w,.006),0,None,math.radians(deg)); M=at(x,y,0,deg)
    if FINE:
        for a in(-1,1): rod('dark',(a*l*.42,0,.007),(a*l*.42,0,.0076),.007,6,M)
for k in range(9): plate(-.6+k*.104,-.53+k*.006,93)
for k in range(5): plate(.33+k*.066,-.52-k*.078,40)
# 仮囲い。手前の左は中が見える柵、右前は開いた搬入口
RF=1.045; pol=lambda a,r=RF:V((math.cos(math.radians(a))*r,math.sin(math.radians(a))*r,0)); up=lambda z:V((0,0,z))
def panel(a,b,m):
    p,q=pol(a),pol(b); bar(m,p+up(.06),q+up(.06),.005,.11); bar('steel',p+up(.117),q+up(.117),.008,.005); bar('steel',p,p+up(.12),.007)
    if FINE:
        i=lambda t,z:p.lerp(q,t)*.9955+up(z)
        for t in(.5,): bar('steel',i(t,.008),i(t,.112),.003)
        c=pol((a+b)/2,RF-.05); bar('steel',p*.996+up(.09),c*1.0+up(.004),.003)
n0=0
for k in range(41):
    if LITE and k%2: continue
    a=321+k*6.2; b=a+(5.9 if FINE else 12.1)
    if b>568+1: break
    panel(a,b,'blue' if k%5==2 else 'white')
def grill(a,b):
    p,q=pol(a),pol(b)
    for z in(.012,.1): bar('yellow',p+up(z),q+up(z),.005)
    for t in(0,1) if FINE else(0,): r=p.lerp(q,t); bar('yellow',r,r+up(.1),.005); bar('dark',r*.965+up(.004),r*1.03+up(.004),.012,.008)
    cloth('mesh',lambda u,v:p.lerp(q,u)+up(.014+v*.084),1,1)
    if FINE:
        for k in range(1,8): r=p.lerp(q,k/8); bar('steel',r+up(.012),r+up(.1),.0016)
        for z in(.04,.07): bar('steel',p+up(z),q+up(z),.0016)
for k in range(8): grill(211+k*9.6,211+k*9.6+9.1)
for a,s in((288.5,1),(320,-1)):   # 搬入口の柱と、たたんだ門
    p=pol(a); box('white',tuple(p+up(.09)),(.026,.026,.18)); rod('dark',p+up(.18),p+up(.188),.011,12); lathe('orange',[(.009,.188),(.009,.2),(.005,.208),(.001,.209)],12,at(p.x,p.y))
    d=(-p.normalized()+V((-p.y,p.x,0)).normalized()*s*.25)
    for k in range(6 if FINE else 3):
        c=p+d*(.018+k*.016); e=c+d*.016; bar('yellow',c+up(.01),e+up(.12),.0035); bar('yellow',c+up(.12),e+up(.01),.0035); bar('steel',c+up(.004),c+up(.125),.004)
def cone(x,y):
    box('dark',(x,y,.004),(.034,.034,.006)); rod('orange',(x,y,.006),(x,y,.052),.012,9,None,.003); FINE and rod('white',(x,y,.024),(x,y,.034),.0088,9,None,.0068)
def cones(*p):
    for a in p: cone(*a)
    for a,b in zip(p,p[1:]):
        for k in range(5 if FINE else 0): q,r=V((*a,.045)).lerp(V((*b,.045)),k/5),V((*a,.045)).lerp(V((*b,.045)),(k+1)/5); rod('yellow' if k%2 else 'dark',q,r,.004,6)
cones((.2,-.32),(.33,-.345),(.46,-.33)); cones((.17,-.77),(.27,-.82),(.31,-.93)); cone(.8,-.52); cone(.72,-.66)
# 資材: 鉄筋・型枠・管・パレット・袋
def bundle(m,M,l,n,r,seg=7):
    if LITE: r*=1.6; n=max(2,n-2)
    for z in range(n):
        for k in range(n+3-z): rod(m,(-l/2+random.uniform(-.006,.006),(k-(n+2-z)/2)*r*2.05,.016+r+z*r*1.75),(l/2+random.uniform(-.006,.006),(k-(n+2-z)/2)*r*2.05,.016+r+z*r*1.75),r,seg,M)
    for s in(-1,1): box('plank',(s*l*.32,0,.008),(.016,(n+4)*r*2.1,.016),0,M); box('dark',(s*l*.18,0,.016+n*r*.9),(.004,(n+3)*r*2.05,n*r*1.8+.004),0,M)
def pallet(M,x=.075,y=.075):
    if LITE: return box('plank',(0,0,.006),(x,y,.012),0,M)
    for k in range(5): box('plank',(0,-y/2+.007+k*(y-.014)/4,.0105),(x,.011,.003),0,M)
    for k in(-1,0,1): box('plank',(k*(x/2-.005),0,.0045),(.009,y,.009),0,M)
def bag(M):
    """トンバッグ"""
    ring('white',[[(a*q,b*q,z) for a,b in((-1,-.7),(-.7,-1),(.7,-1),(1,-.7),(1,.7),(.7,1),(-.7,1),(-1,.7))] for q,z in((.026,.0),(.032,.012),(.032,.045),(.024,.058),(.01,.06))],M)
    for s in(-1,1) if FINE else(): tube('blue',[(s*.026,-.018,.045),(s*.02,-.01,.075),(s*.02,.01,.075),(s*.026,.018,.045)],.0022,5,M)
bundle('rebar',at(-.5,-.72,0,-14),.34,5,.0046,5); bundle('steel',at(.06,-.73,0,4),.25,3,.0095,7)
M=at(-.22,-.735,0,-8)   # 型枠の板
for k in range(7): box('plank',(random.uniform(-.004,.004),0,.02+k*.0105),(.15,.09,.0085),0,M); 
for s in(-1,1): box('steel',(s*.05,0,.007),(.014,.09,.014),0,M); box('dark',(s*.045,0,.052),(.004,.093,.078),0,M)
for x,y,d in((-.05,-.89,5),(.03,-.9,-12),(-.13,-.875,20))[:3 if FINE else 2]: bag(at(x,y,0,d))
for x,y,d in((-.33,-.88,-20),(-.42,-.855,-28)):
    M=at(x,y,0,d); pallet(M)
    for k in range(4):
        for i in(-1,1): box('white' if y<-.87 else 'cream',((i*.018,0,.017+k*.011) if k%2 else (0,i*.018,.017+k*.011)),(.034,.07,.01) if k%2 else (.07,.034,.01),0,M)
for x in(-.42,-.3,-.18) if FINE else(): box('plank',(x,.74,.03),(.09,.12,.05)); box('dark',(x,.74,.031),(.01,.122,.052))
for x,y,d,k in((-.13,-.27,4,4),(-.035,-.285,-6,2)):   # 玄関の前のブロック
    M=at(x,y,0,d); pallet(M,.08,.07)
    for q in range(k): 
        for i in(-1,0,1): box('concrete' if k>2 else 'cream',(i*.0255,0,.02+q*.0165),(.024,.066,.0155),0,M)
if FINE:
 A=at(.095,-.3,.034,20)@Matrix.Rotation(math.pi/2,4,'X')   # 電線の巻き枠
 lathe('plank',[(.034,-.022),(.034,-.017),(.014,-.017),(.014,.017),(.034,.017),(.034,.022)],16,A); lathe('dark',[(.025,-.017),(.025,.017)],16,A); tube('dark',[(.11,-.33,.008),(.14,-.36,.004),(.12,-.39,.004),(.07,-.385,.004)],.003,5)
 W_=at(.02,-.4,0,150); prof('green',[(-.02,.04),(.018,.04),(.034,.066),(-.036,.066)],-.02,.02,W_); rod('dark',(.03,-.006,.014),(.03,.006,.014),.014,12,W_)   # 一輪車
 for q in(-1,1): tube('steel',[(.03,q*.009,.014),(-.01,q*.018,.038),(-.07,q*.018,.05)],.0024,5,W_); bar('steel',(-.024,q*.016,.038),(-.032,q*.018,0),.003,None,W_)
# 投光器・発電機・仮設の電気・手洗い
def flood(x,y,deg,h=.34):
    M=at(x,y,0,deg); box('yellow',(0,.02,.035),(.075,.055,.045),0,M); box('dark',(0,.02,.01),(.085,.065,.01),0,M); rod('steel',(0,0,.05),(0,0,h),.0045,8,M); bar('steel',(-.045,0,h),(.045,0,h),.006,None,M)
    for a in(-1,1): A=M@Matrix.Translation((a*.028,-.008,h+.002))@Matrix.Rotation(math.radians(-25),4,'X'); box('dark',(0,0,0),(.045,.014,.034),0,A); box('light',(0,-.008,0),(.037,.003,.026),0,A)
flood(-.95,-.06,60); flood(.86,-.44,-50,.3)
M=at(-.88,.12,0,75); box('blue',(0,0,.055),(.15,.075,.085),.006,M); box('dark',(0,0,.008),(.16,.08,.014),0,M)   # 発電機
for k in range(6): box('dark',(-.045+k*.011,-.0385,.055),(.005,.003,.05),0,M)
box('white',(.045,-.0385,.06),(.035,.003,.04),0,M); rod('dark',(.045,.01,.097),(.045,.01,.12),.007,10,M)
for x,y in((-.88,.27),(-.7,.68),(.62,.76)):   # 仮設の電柱と分電盤
    rod('steel',(x,y,0),(x,y,.42),.0065,8); bar('steel',(x-.03,y,.4),(x+.03,y,.4),.007); box('cream',(x,y-.014,.12),(.045,.02,.065)); box('red',(x+.01,y-.0255,.135),(.008,.003,.008))
for a,b in(((-.88,.27),(-.7,.68)),((-.7,.68),(.62,.76))):
    for s in(-.026,.026) if FINE else(): tube('dark',[V((a[0]+(b[0]-a[0])*t/7+s,a[1]+(b[1]-a[1])*t/7,.407-math.sin(t/7*math.pi)*.05)) for t in range(8)],.0018,3)
for x in(-.93,-.865): box('blue',(x,.4,.075),(.058,.06,.14)); box('white',(x,.4,.15),(.064,.066,.012)); box('white',(x,.369,.07),(.042,.003,.115))
# 仮設事務所
O=at(.79,.3,0,-16)
for l in range(2):
    z=l*.15; box('white',(0,0,.012+z+.066),(.29,.14,.134),.003,O); box('steel',(0,0,.008+z),(.296,.146,.012),0,O)
    for x in(-.143,.143): box('steel',(x,-.07,.08+z),(.009,.009,.14),0,O)
    for k in range(3): x=-.1+k*.07; box('light' if (k+l)%3==1 else 'glass',(x,-.072,.088+z),(.05,.004,.05),0,O); box('steel',(x,-.071,.088+z),(.056,.004,.056),0,O); bar('steel',(x,-.075,.063+z),(x,-.075,.113+z),.003,None,O)
    box('dark',(.108,-.071,.066+z),(.046,.004,.1),0,O); box('steel',(.093,-.075,.066+z),(.004,.005,.014),0,O)
box('blue',(0,-.005,.308),(.31,.165,.01),0,O); box('steel',(0,-.095,.155),(.29,.045,.006),0,O)
for q in(.03,.058): bar('yellow',(-.145,-.116,.158+q),(.145,-.116,.158+q),.0035,None,O)
for k in range(6): x=-.145+k*.058; bar('yellow',(x,-.116,.0 if k in(0,5) else .155),(x,-.116,.218),.004,None,O)
for y in(-.122,-.15): bar('steel',(-.14,y,.0),(.06,y,.158),.004,.01,O)   # 階段
for k in range(9): t=(k+1)/10; box('steel',(-.14+.2*t,-.136,.158*t),(.018,.028,.003),0,O)
bar('yellow',(-.14,-.152,.055),(.06,-.152,.213),.0035,None,O); bar('yellow',(-.14,-.152,.0),(-.14,-.152,.057),.0035,None,O); box('steel',(.09,-.136,.155),(.06,.036,.006),0,O)
box('white',(-.09,.02,.325),(.05,.035,.026),0,O)
# ======== 地上の人
G=man(.44,-.83,0,40,'orange','white',95); h=hand(G,95); d=G.to_3x3()@V((0,-1,.5)); rod('red',h,h+d.normalized()*.035,.0035,8)   # 誘導員
man(-.535,-.648,0,225,'blue','yellow',65)
M=man(.6,-.4,0,65,'blue','white',58,True)   # 測量
for a in range(3): rod('yellow',(.64+math.cos(a*2.1)*.026,-.38+math.sin(a*2.1)*.026,0),(.64,-.38,.075),.0028,6)
box('dark',(.64,-.38,.084),(.014,.014,.018),.002); rod('steel',(.63,-.384,.086),(.652,-.374,.086),.005,10)
if LITE:   # 圧縮で三角形を半分に間引かれても見える面が崩れないように、先に消える平らな面を、地面の板の中に隠しておく
    for m,q in(('ground',4),('concrete',1.2),('plank',.9),('white',.4),('steel',1),('glass',.7),('yellow',.4),('blue',.4)):
        k=max(6,round((sum(len(f.verts)-2 for f in bm(m).faces)*q/2)**.5)); g=[(-.5+i/k,-.5+j/k,-.03) for j in range(k+1) for i in range(k+1)]; kit._add(m,g,[[j*(k+1)+i,j*(k+1)+i+1,(j+1)*(k+1)+i+1,(j+1)*(k+1)+i] for j in range(k) for i in range(k)])
finish()
