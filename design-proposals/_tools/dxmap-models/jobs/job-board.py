# 予定表: 段違いの帯の板と、大きな目覚まし時計
from kit import *
from kit import _add
base(); BM.clear()   # 地面は、軽い版でも縁が角張らないように同じ大きさで作り直す（下の GROUND）
def R(a,ax): return Matrix.Rotation(math.radians(a),4,ax)
def T(x,y,z=0): return Matrix.Translation((x,y,z))
def up(x,y,z=0,deg=0,lean=0):
    """立てた板の置き場所。局所の x=右、y=上、z=手前。lean 度だけ後ろへ倒す"""
    return at(x,y,z,deg)@R(90-lean,'X')
def rnd(p,r,k=None):
    """輪郭（反時計回り）の角を丸める"""
    k=k or (3 if LITE else 8); q=[]
    for i,c in enumerate(p):
        a,c,b=V(p[i-1]),V(c),V(p[(i+1)%len(p)]); u,v=(a-c).normalized(),(b-c).normalized(); s,e=c+u*r,c+v*r
        q+=[tuple(s*(1-t)**2+c*2*t*(1-t)+e*t*t) for t in(j/k for j in range(k+1))]
    return q
def rect(w,h,r=.04,cx=0,cy=0): return rnd([(cx-w/2,cy-h/2),(cx+w/2,cy-h/2),(cx+w/2,cy+h/2),(cx-w/2,cy+h/2)],r)
def plate(m,p,t,ch=.012,M=None):
    """輪郭 p（xy）を z=0〜t の板にする。軽い版でも縁に面取りを付ける"""
    n=len(p); P=[V(a) for a in p]; mit=[]
    for i in range(n):
        d1,d2=(P[i]-P[i-1]).normalized(),(P[(i+1)%n]-P[i]).normalized(); a,b=V((-d1.y,d1.x)),V((-d2.y,d2.x)); mit.append((a+b)/max(.3,1+a.dot(b)))
    K=1 if LITE else 4; arc=[(ch*(1-math.sin(j/K*math.pi/2)),ch*(1-math.cos(j/K*math.pi/2))) for j in range(K+1)]
    rg=arc+[(o,t-z) for o,z in arc[::-1]]
    if not LITE: rg=[(ch*1.5,0)]+rg[:K+1]+[(0,ch*1.5),(0,t-ch*1.5)]+rg[K+1:]+[(ch*1.5,t)]
    vs=[(*(P[i]+mit[i]*o),z) for o,z in rg for i in range(n)]; k=len(rg)
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def rev(m,pts,n=64,M=None,nl=52):
    """(半径, 高さ) を z 軸のまわりに回す。軽い版でも丸さを残す"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def disc(m,r,t,M=None,ch=.015,nl=52): rev(m,[(r-ch,0),(r,ch),(r,t-ch),(r-ch,t)],72,M,nl)
def hoop(m,pts,M=None,n=72,nl=52):
    """輪の断面 (半径, 高さ) を一周させた、穴のあいた形"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,((j+1)%k)*n+(i+1)%n,((j+1)%k)*n+i] for j in range(k) for i in range(n)],M)
def coins(r,t,n,M,nl=40):
    """縁の高い硬貨を n 枚積む。模様は無し。見えない重なりの面は省く"""
    c=t*.16
    for k in range(n):
        p=[(r-c,0),(r,c),(r,t-c),(r-c,t)]+([(r*.8,t),(r*.76,t*.86)] if k==n-1 else []); rev('yellow',p,64,M@T((k%2)*r*.035,-(k%3)*r*.03,k*(t+.001)),nl)
def line(m,x0,x1,y,h,z,M,t=.03):
    """書類の行。角の丸い帯"""
    plate(m,rect(x1-x0,h,h*.35,(x0+x1)/2,y),t,.007,M@T(0,0,z))
for q in(('ground',[(1.12,-.05),(1.12,-.012)]),('steel',[(1.125,-.012),(1.125,.004)])): rev(*q,96,None,80)   # GROUND
def check(m,s,t,M):
    """済みの印（レ点）。s=大きさ"""
    a,b,c=V((-.52,.02,0))*s,V((-.14,-.36,0))*s,V((.54,.38,0))*s; w=.24*s
    for p,q in((a,b),(b,c)): d=q-p; plate(m,rect(d.length+w,w,w*.2),t,.005,M@Matrix.Translation((p+q)/2)@Matrix.Rotation(math.atan2(d.y,d.x),4,'Z'))
def spare():
    """build.mjs は軽い版の三角形を半分に減らす。先に消えてよい三角形を平らな面にだけ足して、面取りと丸みを残す"""
    if not LITE: return
    for b in BM.values():
        bmesh.ops.triangulate(b,faces=b.faces[:]); b.normal_update(); need=len(b.faces)
        fl=[f for f in b.faces if all(len(e.link_faces)<2 or not .02<e.calc_face_angle(0)<.67 for e in f.edges)]
        while fl and need>0:
            fl=sorted(fl,key=lambda f:-f.calc_area())[:need//2+1]; need-=2*len(fl); fl=bmesh.ops.poke(b,faces=fl)['faces']
# ---- 予定表の板（後ろ）
W,H,t=1.62,1.06,.07
B=up(0,.36,.46,0,8)
plate('dark',rect(W,H,.06,0,H/2),t,.016,B)
F=B@T(0,0,t-.004); plate('white',rect(W-.11,H-.11,.03,0,H/2),.024,.006,F)
F=F@T(0,0,.022)
plate('blue',rect(W-.11,.15,.03,0,H-.13),.026,.007,F)
for k in range(1,5): box('steel',(-W/2+.055+k*(W-.11)/5,H*.42,.002),(.012,H*.7,.012),0,F)
for m,a,b,y in(('blue',-.7,-.2,.71),('yellow',-.42,.2,.53),('green',-.04,.42,.35),('orange',.26,.7,.17)): line(m,a,b,y,.125,0,F,.05)
# 脚と受け桟
for s in(-1,1):
    bar('plank',(s*.62,.34,.5),(s*.72,.24,.0),.075); bar('plank',(s*.5,.5,1.1),(s*.5,.86,.0),.065)
bar('plank',(-.74,.31,.45),(.74,.31,.45),.07,.16); bar('plank',(-.5,.72,.42),(.5,.72,.42),.05)
# ---- 目覚まし時計（手前）。文字盤は見る人の側へ向ける
R0,D=.43,.24
C=up(.24,-.5,.0,-10,7)@T(0,.55,-D/2)
hoop('yellow',[(R0-.02,0),(R0,.02),(R0,D-.03),(R0-.03,D),(R0-.07,D),(R0-.08,D-.03),(R0-.08,.02),(R0-.06,0)],C,80,60)
disc('yellow',R0-.04,.05,C,.01); disc('white',R0-.07,.03,C@T(0,0,D-.075),.006,60)
F=C@T(0,0,D-.046)
for k in range(12):
    a=k/12*math.tau; big=k%3==0; L,w=(.085,.034) if big else (.045,.022)
    box('dark',(0,R0-.095-L/2,.006),(w,L,.016),.004,F@Matrix.Rotation(a,4,'Z'))
def hand(deg,L,w,z,m='dark'): plate(m,rect(w,L+.06,w*.45,0,L/2-.03),.02,.005,F@Matrix.Rotation(math.radians(-deg),4,'Z')@T(0,0,z))
hand(-58,.17,.05,.016); hand(62,.255,.038,.034); disc('orange',.042,.04,F@T(0,0,.03),.008,24)
# 鐘 2 つ・槌・取っ手・足
for s in(-1,1):
    B2=C@T(0,0,D/2)@Matrix.Rotation(math.radians(-s*34),4,'Z')
    bar('steel',(0,R0-.02,0),(0,R0+.08,0),.03,.03,B2)
    rev('yellow',[(.17,0),(.175,.012),(.165,.05),(.135,.095),(.085,.125),(.03,.137),(.012,.139)],48,B2@T(0,R0+.045,0)@R(-90,'X'),34)
    bar('steel',(s*.16,-.33,D/2),(s*.27,-.545,D/2),.06,.06,C); ball('dark',(s*.27,-.53,D/2),.045,16,C)
bar('steel',(0,R0-.02,D/2),(0,R0+.16,D/2),.028,.028,C); rod('dark',(-.05,R0+.16,D/2),(.05,R0+.16,D/2),.034,16,C)
N=8 if LITE else 18; tube('steel',[(math.cos(math.pi*(1-i/N))*.17,R0+.15+math.sin(math.pi*i/N)*.13,D/2) for i in range(N+1)],.02,10,C)
spare(); finish()
