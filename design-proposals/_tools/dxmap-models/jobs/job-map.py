# 地図: 折り目のある地図と大きなピン（地形は架空）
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
# ---- 折り目のある地図
A=15; w=.47; H=1.22; B=at(0,-.58,.05,0)@R(13,'X')
riv=[.36,.5,.34,.6,.78]; road=[1.06,.86,.98,.62,.3]
x=-2*w*math.cos(math.radians(A)); z=0
for i in range(4):
    s=1 if i%2==0 else -1; M=B@T(x,0,z)@R(-s*A,'Y'); x+=w*math.cos(math.radians(A)); z+=s*w*math.sin(math.radians(A))
    plate('white',rect(w,H,.012,w/2,H/2),.05,.01,M); G=M@T(0,0,.047); e=.004
    def strip(m,q,h,t): plate(m,[(e,q[i]-h/2),(w-e,q[i+1]-h/2),(w-e,q[i+1]+h/2),(e,q[i]+h/2)],t,.004,G)
    strip('blue',riv,.17,.014); strip('yellow',road,.085,.022)
    for p in(([(.06,.06),(.4,.06),(.4,.32),(.06,.2)],[(.06,.62),(.4,.68),(.4,.72),(.06,.84)]),([(.05,1.0),(.42,1.08),(.42,1.16),(.05,1.16)],[(.06,.06),(.4,.06),(.4,.2),(.06,.3)]),([(.08,.05),(.42,.05),(.42,.4),(.08,.2)],[(.2,1.0),(.42,.86),(.42,1.16),(.2,1.16)]),([(.1,.98),(.42,1.0),(.42,1.16),(.1,1.16)],[(.06,.06),(.4,.06),(.4,.14),(.06,.24)]))[i]: plate('green',rnd(p,.03),.014,.004,G)
# 下の支え
plate('dark',[(0,0),(1.0,0),(1.0,.2)],1.5,.01,at(0,-.52,.003)@Matrix(((0,0,1,-.75),(1,0,0,0),(0,1,0,0),(0,0,0,1))))
# ---- ピン
P=at(.02,.06,.2); r=.34; c=.98; prf=[(.012,0),(.03,.02)]; a0=math.radians(-38)
prf+=[(r*math.cos(a0)*(k/8)**.82*1.0+.02*(1-k/8),.02+(c+r*math.sin(a0)-.02)*(k/8)) for k in range(1,8)]
prf+=[(max(.003,r*math.cos(a)),c+r*math.sin(a)) for a in(a0+(math.pi/2-a0)*k/14 for k in range(15))]
rev('red',prf,72,P,48); rev('dark',[(.16,0),(.18,.015),(.16,.03)],48,P@R(13,'X')@T(0,0,-.03),36)
Q=P@T(0,0,c)@R(72,'X'); rev('white',[(.17,.25),(.17,r-.02),(.15,r+.015),(.08,r+.03),(.003,r+.034)],56,Q,40)
spare(); finish()
