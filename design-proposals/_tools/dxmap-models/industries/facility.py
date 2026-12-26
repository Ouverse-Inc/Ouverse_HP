# 施設管理・警備業: 大きな監視カメラの柱と、外壁を掃除するゴンドラ・警備の小屋とゲート
from kit import *
from kit import _add
random.seed(3)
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
def hull(m,st,n,M=None,p=4,z0=-9):
    """x 方向に (位置, 横の半径, 縦の半径) をつないだ、角の丸い箱。カメラの胴"""
    n=min(n,24) if LITE else n; k=len(st); f=lambda c:math.copysign(abs(c)**(2/p),c)
    vs=[(x,f(math.cos(i/n*math.tau))*a,max(z0,f(math.sin(i/n*math.tau))*b)) for x,a,b in st for i in range(n)]
    _add(m,vs,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
m=.13   # 1m の長さ
# ---- ビル（1 階は高く、上は 3 階）
bx,by,W,D=-.36,.25,.78,.52; F=[0,.42,.77,1.12,1.47]; y0=by-D/2; x0=bx-W/2; x1=bx+W/2
for z in F: box('concrete',(bx,by,z+.012),(W+.03,D+.03,.024),.003)
for i in range(4):
    a,b=F[i]+.024,F[i+1]; h=b-a; z=(a+b)/2
    for x in(x0+.02,bx,x1-.02):
        for y in(y0+.03,by+D/2-.03): box('concrete',(x,y,z),(.036,.036,h))
    box('concrete',(bx+.1,by+.08,z),(.2,.18,h))
    nx,ny=8,5
    if i==0: rng=[k for k in range(nx) if k not in(5,6)]
    else: rng=range(nx)
    for k in rng: box('glass',(x0+W*(k+.5)/nx,y0,z),(W/nx-.008,.006,h))
    box('glass',(bx,by+D/2,z),(W-.01,.006,h))
    for x in(x0,x1): box('glass',(x,by,z),(.006,D-.01,h))
    for k in range(nx+1): x=x0+W*k/nx; box('steel',(x,y0-.004,z),(.009,.016,h))
    for k in range(ny+1):
        for x,s in((x0,-1),(x1,1)): box('steel',(x+s*.004,y0+D*k/ny,z),(.016,.009,h))
    if i:
        box('steel',(bx,y0-.004,a+h*.3),(W,.012,.007))
        for x,s in((x0,-1),(x1,1)): box('steel',(x+s*.004,by,a+h*.3),(.012,D,.007))
        for k in range(nx):
            if random.random()<.55: box('light',(x0+W*(k+.5)/nx,y0+.07,b-.018),(.066,.02,.007))
            if random.random()<.4: q=random.choice([.4,.6,.3])*h; box('cream',(x0+W*(k+.5)/nx,y0+.014,b-q/2),(W/nx-.02,.003,q))   # 巻き上げの日よけ
rf=F[4]+.024
for s in(-1,1): box('concrete',(bx,by+s*(D/2+.005),rf+.03),(W+.03,.02,.06),.003); box('concrete',(bx+s*(W/2+.005),by,rf+.03),(.02,D+.03,.06),.003)
box('white',(bx+.1,by+.08,rf+.075),(.2,.18,.15),.004); box('dark',(bx+.1,by-.012,rf+.06),(.07,.004,.115),0)
for k in range(2):
    T=at(x0+.13+k*.15,by+.13,rf); box('white',(0,0,.05),(.13,.13,.085),.005,T); rod('dark',(0,0,.093),(0,0,.099),.048,24,T); tor('steel',.05,.004,T@Matrix.Translation((0,0,.099)),24,6)
    for j in range(5): box('dark',(0,-.066,.024+j*.013),(.11,.003,.005),0,T)
# 入口の自動扉とひさし
ex=x0+W*6/8
for s in(-1,1): box('glass',(ex+s*.05,y0+.004,.18),(.09,.006,.3)); box('steel',(ex+s*.097,y0-.004,.18),(.008,.014,.31)); box('steel',(ex+s*.008,y0-.004,.18),(.006,.012,.3)); rod('yellow',(ex+s*.02,y0-.016,.13),(ex+s*.02,y0-.016,.22),.0035,8)
box('steel',(ex,y0-.004,.337),(.2,.014,.01)); box('white',(ex,y0-.07,.375),(.3,.16,.016),.005); box('light',(ex,y0-.07,.365),(.2,.05,.005))
for s in(-1,1): rod('steel',(ex+s*.13,y0-.135,.37),(ex+s*.13,y0,.42),.003,6)
# ---- 外壁のゴンドラ
gx,gz,GW,GD=x0+.24,.74,.4,.1; gy=y0-.09
for s in(-1,1):   # 屋上の腕とつり綱
    x=gx+s*.16; box('yellow',(x,y0+.12,rf+.03),(.07,.16,.05),.005); rod('yellow',(x,y0+.1,rf+.05),(x,y0+.1,rf+.15),.011,12); bar('yellow',(x,y0+.17,rf+.15),(x,gy-.012,rf+.17),.02); bar('yellow',(x,y0+.17,rf+.06),(x,y0-.02,rf+.158),.01)
    rod('dark',(x-.008,gy,rf+.155),(x+.008,gy,rf+.155),.02,18)
    for d in(-.006,.006): rod('steel',(x+d,gy,gz+.13),(x+d,gy,rf+.155),.0022,5)
    box('dark',(x,gy,gz+.105),(.045,.05,.075),.006); rod('steel',(x-.026,gy,gz+.115),(x+.026,gy,gz+.115),.016,14)
    for z in(0,.13): rod('dark',(x+s*.045,gy+GD/2-.01,gz+z),(x+s*.045,gy+GD/2+.018,gz+z),.013,12)
box('steel',(gx,gy,gz-.012),(GW,GD,.012),.003)
for s in(-1,1):
    for z in(.045,.09,.135): rod('yellow',(gx-GW/2,gy+s*GD/2,gz+z),(gx+GW/2,gy+s*GD/2,gz+z),.0048 if z>.1 else .0032,8)
    for k in range(6): x=gx-GW/2+GW*k/5; rod('yellow',(x,gy+s*GD/2,gz-.01),(x,gy+s*GD/2,gz+.135),.004,8)
    for z in(.045,.135): rod('yellow',(gx+s*GW/2,gy-GD/2,gz+z),(gx+s*GW/2,gy+GD/2,gz+z),.004,8)
box('blue',(gx,gy-GD/2-.003,gz+.025),(GW,.004,.055),.0)
for x,b in((-.075,'orange'),(.07,'blue')): person(at(gx+x,gy-.012,gz-.006,180 if x<0 else 172),m,b,'white',100)
for x,z in((-.09,.19),(.055,.2)):   # 水切りの柄
    rod('dark',(gx+x,gy+.03,gz+z),(gx+x,y0-.014,gz+z+.045),.004,8); box('yellow',(gx+x,y0-.014,gz+z+.047),(.07,.008,.01),.002)
rev('blue',[(.016,0),(.021,.035),(.022,.037)],16,at(gx+.0,gy-.02,gz-.006),8)
for k in range(9): ball('white',(gx-.16+random.random()*.34,y0-.007,gz+.07+random.random()*.22),.011+random.random()*.014,10,None,1)   # 泡
# ---- 監視カメラ（主役）
px,py=.5,-.04; CZ=1.42
rev('concrete',[(.15,0),(.15,.05),(.13,.065),(.1,.07)],40,at(px,py)); rev('steel',[(.085,.07),(.085,.085),(.05,.09),(.046,.4),(.04,1.18),(.055,1.19),(.055,1.215)],36,at(px,py))
for k in range(8): a=k/8*math.tau; rod('dark',(px+math.cos(a)*.07,py+math.sin(a)*.07,.085),(px+math.cos(a)*.07,py+math.sin(a)*.07,.1),.008,6)
box('white',(px-.03,py-.075,.44),(.15,.08,.22),.008); box('dark',(px-.03,py-.117,.44),(.125,.004,.195),0); box('steel',(px+.02,py-.121,.44),(.01,.008,.04),.002); rod('light',(px-.075,py-.118,.515),(px-.075,py-.122,.515),.007,10)
for z in(.36,.52): tor('dark',.05,.006,at(px,py,z),28,6)
tube('dark',[(px+.03,py-.06,.55),(px+.055,py-.03,.6),(px+.052,py-.02,1.12)],.007,8)
for z in(.72,.92,1.1): tor('steel',.046,.007,at(px,py,z),28,6)
rev('dark',[(.05,1.215),(.05,1.235),(.03,1.245),(.03,1.262)],28,at(px,py)); ball('steel',(px,py,1.275),.038,18)
C=Matrix.Translation((px,py,CZ+.03))@R(216,'Z')@R(3,'Y')@Matrix.Scale(1.18,4)
box('dark',(0,0,-.137),(.18,.09,.024),.005,C); prof('dark',[(-.05,-.175),(.05,-.175),(.08,-.135),(-.08,-.135)],-.035,.035,C,.003)
hull('yellow',[(-.33,.085,.085),(-.325,.108,.108),(-.3,.122,.122),(.27,.122,.122),(.285,.118,.118)],60,C)
hull('dark',[(.28,.126,.126),(.284,.132,.132),(.318,.132,.132),(.322,.126,.126)],60,C)   # 前の枠
for x in(-.2,-.17,-.14,.21): hull('steel',[(x,.1245,.1245),(x+.009,.1245,.1245)],48,C)
prof('yellow',[(-.29,.138),(.37,.138),(.37,.15),(-.29,.15)],-.115,.115,C,.004)   # 日よけ: 天板と両わきの垂れ
for s in(-1,1):
    prof('yellow',[(-.29,.03),(.31,.03),(.37,.138),(-.29,.138)],s*.146-.005,s*.146+.005,C,.002); bar('yellow',(-.29,s*.13,.142),(.37,s*.13,.142),.034,.012,C)
    for x in(-.2,.02,.24): rod('dark',(x,s*.118,.07),(x,s*.157,.07),.011,10,C); rod('steel',(x,s*.09,.148),(x,s*.09,.156),.008,8,C)
box('white',(.04,0,.1515),(.6,.05,.004),0,C)
L=C@Matrix.Translation((.322,0,-.004))@R(90,'Y')   # 鏡胴とレンズ、まわりの灯り
rev('steel',[(.082,-.004),(.082,.03),(.072,.038),(.066,.02)],48,L); rev('blue',[(.064,.012),(.056,.03),(.038,.042),(.004,.047)],44,L); rev('dark',[(.03,.043),(.027,.048),(.004,.05)],28,L); ball('light',(.026,-.026,.042),.011,10,L)
tor('light',.093,.0055,L@Matrix.Translation((0,0,.004)),48,8)
for a in(45,135,225,315):
    c,s=math.cos(math.radians(a))*.148,math.sin(math.radians(a))*.148; rod('red',(c,s,-.002),(c,s,.006),.013,12,L)
rod('dark',(-.33,0,-.03),(-.37,0,-.03),.02,14,C); tube('dark',[C@V((-.365,0,-.03)),C@V((-.4,0,-.09)),C@V((-.33,0,-.2)),V((px+.035,py,1.16))],.009,8)
for k in range(7): box('dark',(-.336,0,-.06+k*.02 if k>2 else .0+k*.02),(.012,.13,.006),0,C)
# ---- 警備の小屋とゲート
O=at(.3,-.62,.004,0); w,d,h=.24,.24,2.45*m
box('concrete',(0,0,.012),(w+.05,d+.05,.024),.004,O)
for x in(-1,1):
    for y in(-1,1): box('blue',(x*(w/2-.008),y*(d/2-.008),h/2+.02),(.018,.018,h),0,O)
for s in(-1,1):
    box('white',(0,s*(d/2-.006),.085),(w-.03,.01,.125),.002,O); box('glass',(0,s*(d/2-.006),.235),(w-.03,.006,.16),0,O); box('steel',(0,s*(d/2-.006),.15),(w-.02,.02,.008),0,O)
    box('white',(s*(w/2-.006),0,.085),(.01,d-.03,.125),.002,O); box('glass',(s*(w/2-.006),0,.235),(.006,d-.03,.16),0,O); box('steel',(s*(w/2-.006),0,.15),(.02,d-.02,.008),0,O)
box('steel',(0,-d/2,.235),(.007,.012,.16),0,O); box('white',(0,0,h+.03),(w+.08,d+.08,.022),.007,O); box('blue',(0,0,h+.047),(w+.03,d+.03,.014),.004,O); box('light',(0,0,h+.013),(.12,.03,.008),0,O)
rev('dark',[(.02,0),(.02,.012)],20,O@Matrix.Translation((.05,-.05,h+.054)),10); rev('red',[(.016,.012),(.016,.03),(.008,.042),(.002,.044)],20,O@Matrix.Translation((.05,-.05,h+.054)),10)
box('plank',(0,-.06,.145),(.19,.07,.008),0,O); box('dark',(-.03,-.05,.18),(.07,.006,.05),0,O); box('light',(-.03,-.046,.18),(.06,.002,.042),0,O); person(O@at(.02,.03,.024,0),m,'blue','blue',55)
G=at(.08,-.66,.004); box('yellow',(0,0,.075),(.075,.085,.15),.008,G); box('dark',(0,0,.158),(.082,.092,.016),.004,G); box('dark',(0,-.0435,.08),(.045,.003,.06),0,G); rod('steel',(0,-.045,.125),(0,-.075,.125),.016,18,G)
BL=.68
for k in range(8): box('yellow' if k%2 else 'dark',(-BL*(k+.5)/8+.03,-.066,.125),(BL/8,.012,.03),.002,G)
box('dark',(.07,-.066,.125),(.07,.02,.045),.004,G)
for k in(2,5): rod('red',(-BL*(k+.5)/8+.03,-.0725,.125),(-BL*(k+.5)/8+.03,-.076,.125),.009,12,G)
rod('steel',(-BL+.05,-.066,0),(-BL+.05,-.066,.105),.007,10,G); prof('steel',[(-BL+.025,.1),(-BL+.075,.1),(-BL+.075,.125),(-BL+.065,.108),(-BL+.035,.108),(-BL+.025,.125)],-.08,-.05,G); box('steel',(-BL+.05,-.066,.004),(.05,.05,.008),.001,G)
# 車路・矢印・車止め
box('dark',(-.24,-.5,.009),(.46,.84,.004))
for s in(-1,1): box('white',(-.24+s*.21,-.5,.0125),(.01,.8,.003))
prof('white',[(-.265,0),(-.215,0),(-.215,.1),(-.175,.1),(-.24,.18),(-.305,.1),(-.265,.1)],-.0145,-.0125,Matrix.Translation((0,-.97,0))@R(-90,'X'))
for x in(-.62,-.54): rev('steel',[(.018,0),(.018,.1),(.012,.112),(.002,.116)],16,at(x,-.3,.004),8); tor('yellow',.0185,.004,at(x,-.3,.075),16,6)
# 植え込み（ビルの右）
for k in range(4):
    T=at(.13,.06+k*.14,.004); box('concrete',(0,0,.03),(.09,.12,.06),.006,T)
    for q in range(5): ball('green',(random.uniform(-.02,.02),-.04+q*.02,.075+random.random()*.02),.032,12,T)
# 柵（左右の弧）
def fence(a0,a1,n):
    r=1.04; P=lambda a,z:V((math.cos(math.radians(a))*r,math.sin(math.radians(a))*r,z))
    for k in range(n):
        a=a0+(a1-a0)*k/n; b=a0+(a1-a0)*(k+1)/n; rod('steel',P(a,0),P(a,.19),.007,8); ball('steel',P(a,.193),.009,8)
        for z in(.03,.17): rod('steel',P(a,z),P(b,z),.004,6)
        for j in range(1,7): t=a+(b-a)*j/7; rod('steel',P(t,.03),P(t,.17),.0026,5)
    rod('steel',P(a1,0),P(a1,.19),.007,8)
fence(200,236,6); fence(-50,14,10)
# 誘導の警備員・清掃の台車・足元注意の札
Q=at(-.56,-.62,.004,150); person(Q,m*1.05,'blue','blue',85); person(at(-.52,-.17,.004,205),m,'green',None,50)
E=at(-.63,-.14,.004,20); box('blue',(0,0,.05),(.13,.075,.05),.006,E); box('yellow',(.035,0,.105),(.055,.07,.07),.008,E); box('dark',(0,0,.022),(.15,.08,.01),.002,E)
for x in(-.06,.06):
    for y in(-.03,.03): rod('dark',(x,y-.006,.011),(x,y+.006,.011),.011,12,E)
tube('steel',[(-.07,-.03,.03),(-.085,-.03,.13),(-.085,.03,.13),(-.07,.03,.03)],.004,8,E); rod('plank',(-.03,.02,.05),(-.045,.03,.24),.004,8,E); rod('white',(-.03,.02,.075),(-.028,.019,.045),.018,10,E)
for s in(-1,1): prof('yellow',[(-.032,0),(.032,0),(.022,.09),(-.022,.09)],-.002,.002,at(ex-.16,y0-.17,.006,12)@Matrix.Translation((0,s*.018,0))@R(s*11,'X')); 
for x,y in((.16,-.93),(.62,-.75)): box('dark',(x,y,.007),(.05,.05,.007),.001); rod('orange',(x,y,.01),(x,y,.085),.018,16,None,.004); rod('white',(x,y,.035),(x,y,.052),.0135,16,None,.0105)
finish()
