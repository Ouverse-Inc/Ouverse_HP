# 返事: 受話器と吹き出し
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
# ---- 吹き出し（右・後ろ）
S=up(.28,.3,.0,-2,5)
plate('white',rnd([(-.68,.46),(.72,.46),(.72,1.4),(-.68,1.4)],.17,7 if LITE else 14),.16,.028,S); plate('white',rnd([(-.2,.02),(.2,.48),(-.27,.48)],.025),.12,.02,S@T(0,0,.02))
for k in range(3): disc('blue',.105,.05,S@T(.02+(k-1)*.32,.93,.155),.016,36)
plate('dark',rect(.62,.36,.08),.09,.02,at(.06,.24,.003,-2))
# ---- 受話器（左・手前。台に立てる）
rev('dark',[(.3,0),(.32,.02),(.32,.07),(.28,.1)],72,at(-.5,-.36,.004),52)
P=up(-.4,-.36,.79,0,4)@R(6,'Z'); cx,rad=.42,.74; N=16 if LITE else 40; n=16 if LITE else 32; vs=[]
for i in range(N+1):
    t=i/N*2-1; a=math.pi+t*math.radians(52); g=(.1+.05*abs(t)**3)*math.sqrt(1-.8*max(0,(abs(t)-.72)/.28)**2); h=.125+.03*abs(t)**3
    for j in range(n): b=j/n*math.tau; r=rad+math.copysign(abs(math.cos(b))**.75,math.cos(b))*g; vs.append((cx+math.cos(a)*r,math.sin(a)*r,math.copysign(abs(math.sin(b))**.75,math.sin(b))*h))
_add('yellow',vs,[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(N) for j in range(n)]+[list(range(n)),list(range(N*n,N*n+n))],P)
for s in(-1,1):
    C=P@T(-.12,s*.5,0)@R(-s*12,'Z')@R(90,'Y'); rev('yellow',[(.08,-.06),(.16,-.03),(.2,.04),(.215,.12),(.215,.2),(.2,.215)],64,C,44); rev('dark',[(.19,.2),(.185,.24),(.16,.255),(.003,.255)],56,C,40)
spare(); finish()
