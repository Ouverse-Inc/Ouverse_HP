# 在庫: 棚と箱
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
# ---- 棚
W,D0=1.56,.52; Y=.26; ZS=(.1,.6,1.1)
for x in(-1,1):
    for y in(-1,1): plate('blue',rect(.09,.09,.015),1.52,.012,T(x*(W/2-.045),Y+y*(D0/2-.045),.004))
    bar('blue',(x*(W/2-.045),Y-D0/2+.05,.65),(x*(W/2-.045),Y+D0/2-.05,1.05),.04)
for z in ZS: plate('steel',rect(W-.04,D0+.02,.02),.065,.012,T(0,Y,z))
def crate(M,w,d,h,c='cream',tape='plank'):
    plate(c,rect(w,d,.02),h,.014,M); a=min(.12,w*.24)
    plate(tape,rect(a,d+.016,.008),.012,.004,M@T(0,0,h-.004)); box(tape,(0,-d/2-.002,h-.09),(a,.014,.18),.003,M)
for i,row in enumerate((((-.44,.44,.36,'cream'),(.06,.42,.3,'white'),(.5,.36,.36,'cream')),((-.38,.54,.3,'white'),(.3,.66,.36,'cream')),((-.42,.46,.34,'cream'),(.12,.42,.26,'cream')))):
    for x,w,h,c in row: crate(T(x,Y-.02,ZS[i]+.064),w,.42,h,c,'blue' if c=='white' else 'plank')
# ---- 手前の大きな箱
crate(at(.3,-.52,.004,-14),.66,.52,.5,'yellow','white'); crate(at(-.46,-.5,.004,10),.44,.4,.3,'cream','plank')
spare(); finish()
