# 生活関連・冠婚葬祭業: 花のアーチと、とがった屋根の式場
from kit import *
random.seed(21)
base()
MT=.205   # 1m
G=at(0,.02,0,9)
YAX=Matrix.Rotation(math.pi/2,4,'X')
U=random.uniform
def bloom(c,r,M=G,m=None):
    """花 1 輪: 花びら 5 枚と芯。軽い版は球"""
    m=m or random.choice(('red','cream','white','cream','white','orange'))
    if LITE: lathe(m,[(r*.2,c[2]-r*.6),(r,c[2]),(r*.2,c[2]+r*.6)],5,M@Matrix.Translation((c[0],c[1],0))); return
    T=M@Matrix.Translation(c)@Matrix.Rotation(U(0,6.28),4,'Z')@Matrix.Rotation(U(.2,1.5),4,'X'); f=bm(m); o=f.verts.new(T@V((0,0,-r*.25)))
    for k in range(5):
        a=k/5*math.tau; p=[f.verts.new(T@V((math.cos(a+d)*r*q,math.sin(a+d)*r*q,z*r))) for d,q,z in((-.6,.62,.25),(-.32,1.08,.42),(.32,1.08,.42),(.6,.62,.25))]; f.faces.new([o,*p])
    g=bm('yellow'); g.faces.new([g.verts.new(T@V((math.cos(k*1.047)*r*.3,math.sin(k*1.047)*r*.3,r*.16))) for k in range(6)])
def leaf(c,r,M=G):
    if LITE: return
    T=M@Matrix.Translation(c)@Matrix.Rotation(U(0,6.28),4,'Z')@Matrix.Rotation(U(-.9,.9),4,'X'); f=bm('green'); f.faces.new([f.verts.new(T@V(p)) for p in((0,-r*.3,0),(r*.8,-r*.45,r*.2),(r*1.7,0,0),(r*.8,r*.45,r*.2))])
def bouquet(c,R,n,r,M=G):
    ball('green',c,R*.72,10,M)
    for k in range(n):
        z=1-(k+.5)/n*1.45; q=math.sqrt(max(0,1-z*z)); a=k*2.4; p=(c[0]+math.cos(a)*q*R,c[1]+math.sin(a)*q*R,c[2]+z*R*.9); bloom(p,r,M)
        if k%3==0: leaf(p,r*1.1,M)
# ==== 式場
W,Y0,Y1,EH,RH=.6,.24,.92,.5,1.06     # 幅・手前・奥・軒・棟
box('steel',(0,(Y0+Y1)/2,.02),(W+.05,Y1-Y0+.05,.04),.005,G)
prof('white',[(-W/2,.03),(W/2,.03),(W/2,EH),(0,RH-.03),(-W/2,EH)],Y0,Y1,G,.003)
e=.055; sl=(RH-EH)/(W/2); oz=EH-e*sl
prof('blue',[(-W/2-e,oz),(0,RH),(W/2+e,oz),(W/2+e,oz+.035),(0,RH+.045),(-W/2-e,oz+.035)],Y0-.045,Y1+.045,G)
L=math.hypot(W/2+e,RH-oz)
for s in(-1,1):   # 屋根の板の段と、雨どい、軒の下の飾り
    for k in range(1,15):
        t=k/15; x=s*(W/2+e)*t; z=RH+.045-(RH-oz+.01)*t; bar('blue',(x,Y0-.047,z+.003),(x,Y1+.047,z+.003),.012,.009,G)
        for q in range(0 if LITE else 6):
            y=Y0-.02+(q+.5*(k%2))*(Y1-Y0+.04)/6; bar('dark',(x,y,z+.006),(x-s*(W/2+e)/15,y,z+.006+(RH-oz+.01)/15),.0025,.003,G)
    rod('steel',(s*(W/2+e+.01),Y0-.05,oz+.01),(s*(W/2+e+.01),Y1+.05,oz+.01),.011,8,G); tube('steel',[(s*(W/2+e+.01),Y0+.02,oz),(s*(W/2+.012),Y0+.02,oz-.05),(s*(W/2+.012),Y0+.02,.04)],.007,8,G)
    bar('white',(s*(W/2+e),Y0-.05,oz+.018),(0,Y0-.05,RH+.022),.016,.05,G); bar('white',(s*(W/2+e),Y1+.05,oz+.018),(0,Y1+.05,RH+.022),.016,.05,G)
    for k in range(5):   # 控えの柱
        y=Y0+.03+k*(Y1-Y0-.06)/4; box('white',(s*(W/2+.018),y,.21),(.036,.036,.36),.004,G); prof('steel',[(s*W/2,.39),(s*(W/2+.042),.39),(s*W/2,.45)],y-.021,y+.021,G)
rod('steel',(0,Y0-.05,RH+.045),(0,Y1+.05,RH+.045),.012,10,G)
def arch(w,h,n=5):
    """上がとがったアーチの輪郭（幅 w・高さ h）"""
    a=w/2; r=w*1.02; c=r-a; th=math.acos(c/r); H=r*math.sin(th); R=[(-c+math.cos(th*k/n)*r,h-H+math.sin(th*k/n)*r) for k in range(n+1)]
    return [(-a,0),(a,0)]+R[1:]+[(-x,z) for x,z in R[-2:0:-1]]
def window(T,w,h,m='light'):
    """面が −y 向きの窓。桟つき"""
    A=arch(w,h); prof(m,A,-.004,.0,T); n=len(A)
    for i in range(n): p,q=A[i],A[(i+1)%n]; bar('steel',(p[0],-.007,p[1]),(q[0],-.007,q[1]),.012,.014,T)
    bar('steel',(0,-.007,0),(0,-.007,h),.006,.008,T)
    for k in range(1,5): z=k*h/6; bar('steel',(-w/2,-.007,z),(w/2,-.007,z),.006,.005,T)
    box('white',(0,-.012,-.01),(w+.03,.026,.014),.002,T)
for s in(-1,1):
    for k in range(4): y=Y0+.03+(k+.5)*(Y1-Y0-.06)/4; window(G@Matrix.Translation((s*(W/2+.002),y,.13))@Matrix.Rotation(s*math.pi/2,4,'Z'),.088,.27)
for s in(-1,1): window(G@Matrix.Translation((s*.205,Y0-.002,.14)),.075,.27)
window(G@Matrix.Translation((0,Y1+.002,.16))@Matrix.Rotation(math.pi,4,'Z'),.2,.5)
# 塔: 入口・丸い窓・鐘・とがった屋根
TY,TW,TH=.2,.25,1.1
box('white',(0,TY,TH/2+.02),(TW,TW,TH),.005,G); f=TY-TW/2
for x in(-1,1):
    for y in(-1,1): box('steel',(x*TW/2,TY+y*TW/2,TH/2+.02),(.026,.026,TH),.004,G)
for z,w in((.52,.03),(.82,.03),(1.11,.05)): box('white',(0,TY,z),(TW+w,TW+w,.022),.004,G); box('yellow',(0,TY,z+.014),(TW+w*.6,TW+w*.6,.007),.001,G)
D=G@Matrix.Translation((0,f-.003,.045)); A=arch(.15,.37); prof('light',A,-.004,0,D)
for i in range(len(A)):
    if i: p,q=A[i],A[(i+1)%len(A)]; bar('yellow',(p[0],-.012,p[1]),(q[0],-.012,q[1]),.024,.018,D)
for s in(-1,1):   # 開いた扉
    A=arch(.15,.36); H=[(0,0),(s*.075,0)]+[p for p in A[1:] if p[0]*s>1e-4 and p[1]>0]+[(0,.36)]; H=[H[0],H[1]]+sorted(H[2:],key=lambda p:p[1])
    Q=D@Matrix.Translation((s*.075,-.014,0))@Matrix.Rotation(s*math.radians(105),4,'Z')@Matrix.Translation((-s*.075,0,0)); prof('plank',H,-.012,0,Q,.002)
    for z in(.07,.2): box('steel',(s*.04,-.014,z),(.05,.004,.09),.001,Q)
    ball('yellow',(s*.01,-.018,.16),.008,8,Q)
RO=G@Matrix.Translation((0,f-.002,.66))@YAX
rod('light',(0,0,0),(0,0,.005),.066,28,RO); lathe('yellow',[(.066,0),(.08,0),(.08,.014),(.066,.014),(.066,0)],32,RO); rod('steel',(0,0,.004),(0,0,.012),.016,14,RO)
for k in range(8): a=k/8*math.tau; bar('steel',(math.cos(a)*.014,math.sin(a)*.014,.008),(math.cos(a)*.066,math.sin(a)*.066,.008),.006,None,RO)
for s in(-1,1): window(G@Matrix.Translation((s*(TW/2+.002),TY-.02,.62))@Matrix.Rotation(s*math.pi/2,4,'Z'),.07,.17)
for z in(.88,.93,.98,1.03): box('steel',(0,f-.002,z),(TW-.05,.004,.005),0,G)
for x in(-1,1):
    for y in(-1,1): box('white',(x*.098,TY+y*.098,1.21),(.03,.03,.18),.003,G)
for q in range(4):
    T=G@Matrix.Translation((0,TY,1.125))@Matrix.Rotation(q*math.pi/2,4,'Z')@Matrix.Translation((0,-.112,0)); A=arch(.166,.165)[2:]
    for a,b in zip(A,A[1:]): bar('white',(a[0],.012,a[1]),(b[0],.012,b[1]),.02,.016,T)
    for k in range(7): rod('white',(-.075+k*.025,.012,0),(-.075+k*.025,.012,.045),.004,6,T)
    bar('white',(-.09,.012,.047),(.09,.012,.047),.01,None,T)
box('white',(0,TY,1.305),(.27,.27,.022),.004,G); box('yellow',(0,TY,1.32),(.25,.25,.008),.001,G)
rod('dark',(-.09,TY,1.275),(.09,TY,1.275),.007,8,G); lathe('yellow',[(.006,1.272),(.026,1.266),(.036,1.24),(.042,1.2),(.06,1.172),(.054,1.17),(.034,1.2),(.006,1.255)],26,G@Matrix.Translation((0,TY,0))); ball('dark',(0,TY,1.172),.013,10,G)
S0,S1=1.32,1.93   # 8 角のとがった屋根
for i in range(8):
    a,b=[(k+.5)/8*math.tau for k in(i,i+1)]; r=.142; p,q=[V((math.cos(t)*r,TY+math.sin(t)*r,S0)) for t in(a,b)]; ap=V((0,TY,S1)); f8=bm('blue'); f8.faces.new([f8.verts.new(G@v) for v in(p,q,ap)]); bar('steel',p,ap,.008,None,G)
    for k in range(1,11): t=k/12; bar('dark',p.lerp(ap,t),q.lerp(ap,t),.003,.005,G)
rod('yellow',(0,TY,S1-.03),(0,TY,S1+.03),.008,10,G); ball('yellow',(0,TY,S1+.035),.022,16,G)
for k in range(3): box('steel',(0,f-.03-k*.035,.035-k*.012),(.3+k*.05,.07+k*.0,.024),.003,G)
# ==== 芝と通路
AY0,AY1=-.93,f-.13
box('cream',(0,(AY0+AY1)/2,.006),(.19,AY1-AY0,.007),.001,G)
for s in(-1,1): box('green',(s*.35,-.56,.004),(.44,.55,.005),0,G); bar('yellow',(s*.098,AY0,.01),(s*.098,AY1,.01),.007,.004,G)
for k in range(34): leafy=G@Matrix.Translation((U(-.09,.09),U(AY0,AY1),.0115))@Matrix.Rotation(U(0,6),4,'Z'); rod(random.choice(('red','white','orange')),leafy@V((0,0,0)),leafy@V((0,0,.0015)),.0065,5)
# ==== 花のアーチ
RA,ZA,YA=.285,.42,-.15
path=[(-RA,0)]+[(-RA,ZA*k/6) for k in range(1,6)]+[(-math.cos(math.pi*k/16)*RA,ZA+math.sin(math.pi*k/16)*RA) for k in range(17)]+[(RA,ZA*k/6) for k in range(5,-1,-1)]
for y in(-.035,.035): tube('yellow',[(x,YA+y,z) for x,z in path],.007,8,G)
for x,z in path: rod('yellow',(x,YA-.035,z),(x,YA+.035,z),.005,6,G)
def along(t):
    n=len(path)-1; i=min(n-1,int(t*n)); q=t*n-i; return path[i][0]*(1-q)+path[i+1][0]*q,path[i][1]*(1-q)+path[i+1][1]*q
N=140 if LITE else 200
for k in range(N):
    t=(k+.5)/N; x,z=along(t); sw=.042+.026*math.sin(math.pi*t)+.012*math.sin(t*40); a=k*2.4; nx,nz=(x/RA,(z-ZA)/RA) if z>ZA else (math.copysign(1,x),0)
    c=(x+nx*math.cos(a)*sw,YA+math.sin(a)*(sw+.016),max(.02,z+nz*math.cos(a)*sw)); bloom(c,U(.018,.033))
    if k%2 or not LITE: leaf(c,.028)
for s in(-1,1): bouquet((s*RA,YA,.05),.08,22,.024)
# ==== 新郎と新婦、案内の人
person(G@at(-.055,-.2,.01,8),MT,'dark',None,12)
B=G@at(.06,-.2,.01,-8)@Matrix.Scale(MT,4)
lathe('white',[(.46,0),(.45,.03),(.36,.3),(.24,.7),(.13,1.0),(.15,1.2),(.17,1.33),(.06,1.42),(.045,1.45)],24,B@Matrix.Scale(.88,4,V((0,1,0))))
rod('cream',(0,0,1.42),(0,0,1.52),.04,10,B); ball('cream',(0,0,1.58),.095,16,B,1.15); ball('dark',(0,.045,1.63),.095,14,B); lathe('white',[(.5,.02),(.42,.5),(.27,1.1),(.13,1.6),(.05,1.72)],14,B@Matrix.Translation((0,.2,0))@Matrix.Scale(.55,4,V((0,1,0))))
for s in(-1,1): rod('cream',(s*.18,0,1.33),(s*.2,-.12,1.08),.038,8,B); rod('cream',(s*.2,-.12,1.08),(s*.04,-.27,1.08),.034,8,B)
bouquet((0,-.33,1.1),.13,14,.055,B)
person(at(.6,-.8,0,60),MT,'blue',None,55)
# ==== いす（奥の式場を向く）
CN=3 if LITE else 5
def chair(M):
    for x in(-.04,.04): rod('yellow',(x,-.04,0),(x,-.044,.185),.0048,CN,M); rod('yellow',(x,.04,0),(x,.038,.09),.0048,CN,M)
    box('white',(0,0,.094),(.094,.092,.014),0,M)
    for z in(.125,.182): bar('yellow',(-.04,-.043,z),(.04,-.043,z),.007,None,M)
    if LITE: box('yellow',(0,-.043,.155),(.075,.005,.05),0,M); return
    for k in range(2): rod('yellow',(-.014+k*.028,-.043,.125),(-.02+k*.02,-.043,.182),.003,max(3,CN-1),M)
    for y in(-.04,.04): rod('yellow',(-.04,y,.04),(.04,y,.04),.0035,max(3,CN-1),M)
for s in(-1,1):
    for r in range(4):
        for c in range(3): chair(G@at(s*(.215+c*.125),-.36-r*.135,.006,s*(2+c*2)))
        T=(s*.13,-.36-r*.135); rod('white',(*T,.01),(*T,.13),.007,8,G); lathe('yellow',[(.02,.125),(.03,.13),(.034,.155),(.03,.155),(.02,.13)],14,G@Matrix.Translation((*T,0))); bouquet((*T,.175),.036,11,.0155)
# ==== 段のあるケーキと丸いテーブル
def cloth(M,r,h):
    n=36; f=bm('white'); R=[]
    for q,z in((1,h),(1.02,h*.8),(1.07,h*.4),(1.12,.004)): R.append([f.verts.new(M@V((math.cos(i/n*math.tau)*r*(q+(h-z)/h*.07*math.sin(i/n*math.tau*9)),math.sin(i/n*math.tau)*r*(q+(h-z)/h*.07*math.sin(i/n*math.tau*9)),z))) for i in range(n)])
    f.faces.new(R[0])
    for a,b in zip(R,R[1:]):
        for i in range(n): f.faces.new([a[i],a[(i+1)%n],b[(i+1)%n],b[i]])
K=at(.86,-.3,0,0,1.22); cloth(K,.15,.15); rod('yellow',(0,0,.15),(0,0,.158),.115,28,K); z=.158
for i,(r,h) in enumerate(((.1,.085),(.075,.08),(.052,.075),(.031,.065))):
    lathe('cream',[(r,z),(r,z+h-.008),(r-.006,z+h),(.001,z+h)],28,K); lathe('red' if i%2 else 'yellow',[(r,z+.004),(r+.003,z+.004),(r+.003,z+.017),(r,z+.017),(r,z+.004)],28,K); m=int(r*140)
    for k in range(0 if LITE else m): a=k/m*math.tau; lathe('white',[(.001,z+h-.004),(.0065,z+h),(.001,z+h+.007)],5,K@Matrix.Translation((math.cos(a)*(r-.002),math.sin(a)*(r-.002),0)))
    for k in range(5): a=-1.9+i*.9+k*.26; bloom((math.cos(a)*(r+.004),math.sin(a)*(r+.004),z+.03+k*.009),.013,K)
    z+=h
bouquet((0,0,z+.018),.026,10,.013,K)
Q=at(-.79,-.42,0,-8,1.15); cloth(Q,.15,.145); bouquet((0,0,.215),.05,20,.018,Q); rod('steel',(0,0,.145),(0,0,.18),.012,10,Q)
for k in range(4):
    a=k*math.pi/2+.5; c,s=math.cos(a),math.sin(a); rod('yellow',(c*.1,s*.1,.146),(c*.1,s*.1,.15),.032,20,Q); rod('cream',(c*.1,s*.1,.15),(c*.1,s*.1,.153),.022,16,Q); g=Q@Matrix.Translation((math.cos(a+.45)*.1,math.sin(a+.45)*.1,.146)); lathe('water',[(.01,0),(.002,.004),(.002,.022),(.009,.03),(.01,.05)],10,g)
    if k!=2: chair(Q@at(c*.225,s*.225,0,math.degrees(a)+90))
# ==== 並木（四角い植木ばち）と、電球の飾り
def tree(x,y,s):
    M=at(x,y,0,U(0,90),s); prof('steel',[(-.05,0),(.05,0),(.06,.09),(-.06,.09)],-.055,.055,M,.004); box('plank',(0,0,.088),(.1,.1,.008),0,M); tube('plank',[(0,0,.09),(.006,.004,.2),(-.004,0,.3)],.013,8,M)
    for k in range(3): a=k*2.1; rod('plank',(0,0,.24),(math.cos(a)*.07,math.sin(a)*.07,.35),.006,6,M)
    n=8 if LITE else 13
    for k in range(n):
        z=1-(k+.5)/n*1.8; q=math.sqrt(1-z*z); a=k*2.4; ball('green',(0,0,0),U(.058,.074)*(1.2 if LITE else 1),6 if LITE else 8,M@Matrix.Translation((math.cos(a)*q*.085,math.sin(a)*q*.085,.4+z*.1))@Matrix.Rotation(U(0,3),4,'X')@Matrix.Rotation(U(0,3),4,'Y'))
for x,y,s in((-.62,.62,1.2),(-.8,.32,1.1),(-.92,.0,1.0),(.56,.72,1.2),(.78,.42,1.1),(.93,.08,.95)): tree(x,y,s)
for s in(-1,1):
    a,b=V((s*.62,-.68,.62)),V((s*(W/2+e),Y0-.04,oz+.02)); rod('steel',(a.x,a.y,0),a,.007,8,G); rod('dark',(a.x,a.y,0),(a.x,a.y,.014),.035,16,G); ball('yellow',tuple(a),.012,10,G); n=11; pr=None
    for k in range(n+1):
        t=k/n; p=a.lerp(b,t)-V((0,0,.13*4*t*(1-t)))
        if pr: rod('dark',pr,p,.0022,4,G)
        if 0<k<n: ball('light',(p.x,p.y,p.z-.014),.0125,6,G)
        pr=p
finish()
