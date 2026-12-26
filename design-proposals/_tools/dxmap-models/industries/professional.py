# 士業・専門サービス業: 大きな天秤ばかりと、分厚い本・書類・万年筆・印鑑
from kit import *
from kit import _add
random.seed(5)
base()
def R(a,ax): return Matrix.Rotation(math.radians(a),4,ax)
def rev(m,pts,n,M=None,nl=24):
    """lathe と同じ。軽い版でも丸さを残す"""
    n=min(n,nl) if LITE else n; k=len(pts)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def tor(m,rr,r,M=None,n=40,k=8):
    if LITE: n,k=min(n,20),4
    vs=[((rr+math.cos(j/k*math.tau)*r)*math.cos(i/n*math.tau),(rr+math.cos(j/k*math.tau)*r)*math.sin(i/n*math.tau),math.sin(j/k*math.tau)*r) for i in range(n) for j in range(k)]
    _add(m,vs,[[i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k] for i in range(n) for j in range(k)],M)
def book(M,w,d,t,c,band='yellow'):
    """寝かせた本。背は手前（−y）。w=背の長さ d=奥行き t=厚み"""
    e=.012
    box('cream',(0,.004,t/2),(w-.03,d-.03,t-2*e-.006),0,M)
    for k in range(int((t-2*e-.02)/.014)+1): box('white',(0,.0055,e+.01+k*.014),(w-.028,d-.029,.003),0,M)
    for z in(e/2,t-e/2): box(c,(0,0,z),(w,d,e),.003,M)
    P=[(-t/2,0),(t/2,0)]; n=8; pts=[(math.cos(math.pi*i/n)*t/2,math.sin(math.pi*i/n)*.03+.0) for i in range(n+1)]+[(-t/2,-.014),(t/2,-.014)]
    T=M@Matrix.Translation((0,-d/2,t/2))@R(90,'Z')@R(-90,'X')@R(0,'Z')
    # 局所 x→厚み、z→手前 になるように並べ替える
    T=M@Matrix(((0,1,0,0),(0,0,-1,-d/2),(1,0,0,t/2),(0,0,0,1))); prof(c,pts,-w/2,w/2,T)
    for x in(-.38,-.27,.27,.38):
        q=[(math.cos(math.pi*i/n)*(t/2+.003),math.sin(math.pi*i/n)*.033+.0) for i in range(n+1)]; prof(band,q,x*w-.006,x*w+.006,T)
    box(band,(0,-d/2-.0305,t/2),(w*.3,.004,t*.42),0,M)
# ---- 台にした分厚い本
book(at(0,.1,.004,-7),1.0,.66,.13,'blue'); book(at(.02,.11,.134,5),.86,.58,.11,'red'); book(at(-.01,.1,.244,-3),.72,.5,.1,'blue')
# ---- 天秤
cx,cy,z0=0,.1,.344
S=at(cx,cy,z0)
rev('yellow',[(.2,0),(.205,.012),(.19,.03),(.15,.036),(.145,.055),(.085,.075),(.05,.11),(.04,.15),(.055,.165),(.055,.18),(.044,.2),(.038,.3),(.044,.45),(.058,.5),(.064,.52),(.05,.545),(.038,.57),(.032,.8),(.03,1.12),(.042,1.14),(.048,1.17),(.038,1.2),(.03,1.22)],48,S)
for z in(.172,.51): tor('yellow',.056,.008,S@Matrix.Translation((0,0,z)),36,8)
PZ=1.27; TL=5
rod('yellow',(0,-.045,PZ),(0,.045,PZ),.05,32,S); rod('steel',(0,-.055,PZ),(0,.055,PZ),.022,20,S)
rev('yellow',[(.02,1.31),(.03,1.33),(.014,1.36),(.012,1.4),(.034,1.44),(.03,1.475),(.004,1.51)],28,S)
B=S@Matrix.Translation((0,0,PZ))@R(TL,'Y'); L=.7
n=18; up=[];lo=[]   # 腕: 端で反り上がる輪郭
for i in range(n+1):
    t=i/n*2-1; x=t*L; z=.055*math.cos(t*math.pi)*-.6+.02*abs(t); h=.05*(1-.55*abs(t))+.006; up.append((x,z+h+.02)); lo.append((x,z-h+.02))
prof('yellow',up+lo[::-1],-.02,.02,B,.004)
for s in(-1,1):
    for r in(.03,): tor('yellow',.05,.009,B@Matrix.Translation((s*.2,0,-.055))@R(90,'X'),32,8); tor('yellow',.032,.007,B@Matrix.Translation((s*.315,0,-.022))@R(90,'X'),28,8)
    ball('yellow',(s*(L+.008),0,.075),.028,18,B)
box('yellow',(0,-.03,-.14),(.008,.004,.26),0,B); prof('steel',[(-.07,0),(.07,0),(.055,.02),(-.055,.02)],-.04,-.03,S@Matrix.Translation((0,0,.98)))   # 針と目盛り
def pan(s):
    e=B@V((s*L,0,.04)); H=.56; c=e-V((0,0,H)); r=.3
    tor('steel',.02,.005,Matrix.Translation(e-V((0,0,.024)))@R(90,'X'),18,6); ball('yellow',e-V((0,0,.055)),.016,12)
    T=Matrix.Translation(c); rev('yellow',[(.002,-.052),(.08,-.05),(.18,-.034),(.255,-.008),(r,.022),(r+.01,.026),(r,.032),(.25,.004),(.175,-.022),(.08,-.038),(.002,-.04)],56,T,28); tor('yellow',r+.004,.011,T@Matrix.Translation((0,0,.028)),56,8)
    for k in range(3):
        a=math.radians(90+k*120+(0 if s<0 else 60)); p,q=e-V((0,0,.06)),c+V((math.cos(a)*r,math.sin(a)*r,.03)); m=22
        rod('steel',p,q,.0045,6); 
        if not LITE:
            for i in range(m): ball('steel',p.lerp(q,(i+.5)/m),.0095,8)
        ball('yellow',q,.013,10)
    return T
T=pan(-1)   # 左の皿: 巻いた書類の束
for y,z,x in((-.05,-.0,0),(.05,-.0,.0),(0,.075,0)):
    rod('white',(x-.16,y,z+.02),(x+.16,y,z+.02),.044,26,T); rod('blue',(x-.016,y,z+.02),(x+.016,y,z+.02),.0465,26,T)
    for e in(-1,1): rod('cream',(x+e*.16,y,z+.02),(x+e*.163,y,z+.02),.03,20,T); rod('dark',(x+e*.163,y,z+.02),(x+e*.165,y,z+.02),.012,14,T)
T=pan(1)    # 右の皿: 分銅
for x,y,r,h in((-.06,.03,.07,.12),(.08,.05,.05,.085),(.04,-.09,.042,.065),(-.07,-.1,.034,.05)):
    rev('steel',[(r,-.03),(r*1.02,-.024),(r,h-.03),(r*.8,h-.02),(r*.3,h-.014),(r*.24,h+.004),(r*.42,h+.018),(r*.36,h+.032),(.003,h+.038)],30,T@Matrix.Translation((x,y,0)),14)
# ---- 後ろに立てた本の列（弧）
a=24; cols=['blue','green','cream','red','blue','white','green','red']; i=0
while a<156:
    t=random.choice([.1,.115,.13,.09]); h=random.choice([.54,.6,.66,.5]); d=.3; r=.86; da=math.degrees(t/2/(r-.13))
    A=math.radians(a+da); x,y=math.cos(A)*r,math.sin(A)*r+.02
    # 背を内側（手前）に向けて立てる
    M=at(x,y,.004,math.degrees(A)-90)@Matrix.Translation((-t/2,0,h/2))@R(90,'Y')@R(0,'Z')
    M=at(x,y,.004,math.degrees(A)-90)@Matrix(((0,0,1,-t/2),(0,1,0,0),(-1,0,0,h/2),(0,0,0,1)))
    book(M,h,d,t,cols[i%8],'yellow' if cols[i%8]!='cream' else 'red'); a+=da*2+.5; i+=1
# ---- 書類・印鑑・朱肉
def paper(x,y,rz,z,n=9,w=.3,h=.42):
    M=at(x,y,z,rz); box('white',(0,0,0),(w,h,.005),0,M); box('dark',(0,h*.38,.004),(w*.44,.014,.002),0,M)
    for k in range(n): box('steel',(-(.0 if k%4!=3 else .05),h*.27-k*.031,.0035),(w*(.78 if k%4!=3 else .44),.006,.002),0,M)
    return M
paper(.0,-.62,-20,.008); paper(.04,-.61,-10,.014); M=paper(.08,-.63,2,.02)
tor('red',.034,.004,M@Matrix.Translation((.08,-.15,.004)),28,6); box('red',(.08,-.15,.004),(.026,.026,.003),0,M)
H=at(.2,-.9,.004,0)   # 印鑑（立てたもの）と朱肉の入れ物
rev('red',[(.052,0),(.052,.012),(.046,.016),(.046,.13),(.05,.15),(.05,.24),(.044,.262),(.02,.272),(.003,.274)],30,H,16); tor('yellow',.048,.005,H@Matrix.Translation((0,0,.14)),30,6)
K=at(.02,-.95,.004); rev('dark',[(.085,0),(.09,.008),(.09,.03),(.078,.034),(.076,.026),(.003,.026)],36,K,18); rev('red',[(.074,.026),(.07,.036),(.003,.04)],32,K,16)
# ---- 相談の机と、向かい合う 2 人
m=.24; O=at(-.5,-.55,.004,-28)
box('plank',(0,0,.7*m),(1.7*m,.85*m,.05*m),.004,O)
for x in(-1,1):
    box('dark',(x*.74*m,0,.34*m),(.05*m,.7*m,.68*m),.002,O)
box('dark',(0,.1*m,.45*m),(1.45*m,.03*m,.4*m),0,O)
for k in range(3): box('white',(-.32*m+k*.02,(.1-k*.05)*m,(.73+k*.012)*m),(.21*m,.3*m,.008*m),0,O@Matrix.Rotation(.06*k,4,'Z'))
box('dark',(.36*m,-.04*m,.735*m),(.34*m,.24*m,.02*m),.001,O); T=O@Matrix.Translation((.36*m,.09*m,.74*m))@R(-15,'X'); box('dark',(0,0,.12*m),(.34*m,.015*m,.24*m),.001,T); box('light',(0,-.012*m,.12*m),(.3*m,.006*m,.2*m),0,T)
def chair(M):
    box('blue',(0,0,.46*m),(.48*m,.46*m,.08*m),.005,M); box('blue',(0,.23*m,.78*m),(.46*m,.06*m,.44*m),.005,M); rod('steel',(0,0,.08*m),(0,0,.44*m),.03*m,10,M)
    for k in range(5): a=k*math.tau/5; bar('dark',(0,0,.08*m),(math.cos(a)*.27*m,math.sin(a)*.27*m,.05*m),.035*m,M=M)
chair(O@at(-.62*m,-.95*m,0,165)); chair(O@at(.7*m,1.2*m,0,-12))
person(O@at(.36*m,-.78*m,0,180),m,'blue',None,60); person(O@at(-.3*m,.74*m,0,0),m,'green',None,50)
# ---- 万年筆（枕に寝かせる）
P=Matrix.Translation((.6,-.56,.088))@R(38,'Z')@R(90,'Y')@R(0,'Z'); rr=.04
rev('dark',[(.012,-.4),(.03,-.39),(rr,-.33),(rr+.003,-.1)],32,P,16); rev('yellow',[(rr+.005,-.1),(rr+.005,-.075)],32,P,16); rev('dark',[(rr+.002,-.075),(rr,.1),(rr*.92,.16)],32,P,16); rev('yellow',[(rr*.95,.16),(rr*.95,.172)],32,P,16); rev('dark',[(rr*.8,.172),(rr*.62,.25),(rr*.7,.262)],28,P,14)
nb=[(0,.0),(.03,.03),(.034,.06),(.022,.12),(.0,.175)]
for s in(-1,1):   # ペン先（真ん中に割れ目）
    vs=[(x_*.0-.016*(1-x_/.034)+.0, s*(x_+.0012),.255+z_) for x_,z_ in nb]; _add('yellow',vs+[(v[0]+.005,v[1],v[2]) for v in vs],[[0,1,2,3,4],[9,8,7,6,5]]+[[k,(k+1)%5,(k+1)%5+5,k+5] for k in range(5)],P)
bar('yellow',(-rr-.008,0,-.36),(-rr-.012,0,-.13),.014,.007,P); ball('yellow',(-rr-.008,0,-.13),.012,12,P)
for t in(-.22,.12):
    C=P@V((0,0,t)); Q=Matrix.Translation((C.x,C.y,.004))@R(38,'Z'); prof('steel',[(-.075,0),(.075,0),(.06,.07),(.034,.062),(.018,.05),(-.018,.05),(-.034,.062),(-.06,.07)],-.02,.02,Q@R(90,'Z'),.003)
# ---- 虫めがね
G=at(.7,-.12,.016,38); tor('yellow',.1,.011,G,44,8); rev('glass',[(.095,-.004),(.06,.006),(.003,.01)],36,G,18); rod('dark',(.11,0,0),(.3,0,0),.015,16,G); rod('yellow',(.105,0,0),(.13,0,0),.017,16,G)
finish()
