# 原価: 硬貨と小さなビルを載せた上皿ばかり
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
# ---- 上皿ばかりの台
plate('dark',rect(1.3,.72,.12),.07,.02,T(0,.02,.003))
prof('blue',rnd([(-.52,0),(.52,0),(.3,.6),(-.3,.6)],.06),-.22,.24,T(0,.02,.07),.0)
D=up(0,-.2,.36,0,0)
hoop('yellow',[(.205,0),(.265,0),(.265,.035),(.25,.05),(.22,.05),(.205,.035)],D,72,40); disc('white',.215,.025,D,.004,40)
TL=-7
for k in range(7): a=math.radians(90+(k-3)*32); bar('dark',(math.cos(a)*.15,math.sin(a)*.15,.027),(math.cos(a)*.19,math.sin(a)*.19,.027),.018,.01,D)
a=math.radians(90-TL*5); bar('red',(-math.cos(a)*.05,-math.sin(a)*.05,.038),(math.cos(a)*.17,math.sin(a)*.17,.038),.03,.014,D); disc('dark',.035,.02,D@T(0,0,.03),.005,14)
# ---- さおと 2 枚の皿
L=.62; PZ=.72; B=T(0,.02,PZ)@R(TL,'Y')
plate('steel',rnd([(-L-.06,-.03),(0,-.075),(L+.06,-.03),(L+.06,.03),(0,.075),(-L-.06,.03)],.025),.12,.015,B@R(90,'X')@T(0,0,-.06))
rod('yellow',(0,-.1,PZ),(0,.14,PZ),.075,32)
def pan(s):
    e=B@V((s*L,0,0)); P=T(e.x,e.y,e.z); rev('steel',[(.05,-.02),(.05,.08),(.09,.1)],32,P,18)
    rev('steel',[(.1,.09),(.34,.1),(.41,.135),(.43,.15),(.42,.165),(.4,.16),(.33,.13),(.003,.125)],72,P,44); return P@T(0,0,.125)
P=pan(-1)
for x,y,c,r in((-.13,.1,4,.19),(.16,.0,6,.19),(-.1,-.2,2,.17)):
    coins(r,.078,c,P@T(x,y))
P=pan(1)   # 小さなビル
plate('concrete',rect(.46,.4,.03),.04,.008,P); w,d,h=.36,.3,.58
plate('white',rect(w,d,.02),h,.01,P@T(0,0,.035)); plate('concrete',rect(w+.05,d+.05,.02),.04,.01,P@T(0,0,h+.03)); plate('blue',rect(.15,.13,.02),.08,.01,P@T(.05,.03,h+.065))
for z in range(3):
    for x in(-1,1): box('blue',(x*.085,-d/2,.17+z*.17),(.1,.024,.1),.004,P); box('blue',(-w/2,x*.07,.17+z*.17),(.024,.085,.1),.004,P); box('blue',(w/2,x*.07,.17+z*.17),(.024,.085,.1),.004,P)
spare(); finish()
