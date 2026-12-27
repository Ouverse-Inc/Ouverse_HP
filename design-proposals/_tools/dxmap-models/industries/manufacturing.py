# 製造業: 歯車をつかむ多関節の産業用ロボットアームと、のこぎり屋根の工場
from kit import *
random.seed(11)
base()
def hull(p):
    p=sorted(set(p)); c=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); r=[]
    for q in(p,p[::-1]):
        h=[]
        for k in q:
            while len(h)>1 and c(h[-2],h[-1],k)<=0: h.pop()
            h.append(k)
        r+=h[:-1]
    return r
def link(m,a,b,ra,rb,y0,y1,M,bev=.008):
    """2 つの円を包む輪郭の腕"""
    n=10 if LITE else 26
    prof(m,hull([(round(p[0]+math.cos(i/n*math.tau)*r,5),round(p[1]+math.sin(i/n*math.tau)*r,5)) for p,r in((a,ra),(b,rb)) for i in range(n)]),y0,y1,M,bev)
def gear(m,c,R,ri,h,T,M=None,rot=0):
    """寝かせた歯車（穴あき）"""
    if LITE: T=max(8,T//2)
    M=(M or Matrix())@Matrix.Translation(c)@Matrix.Rotation(rot,4,'Z'); o=[]
    for i in range(T):
        for f,q in((0,.84),(.3,.84),(.4,1),(.68,1),(.78,.84)): a=(i+f)/T*math.tau; o.append((math.cos(a),math.sin(a),q*R))
    n=len(o); v=[(x*k,y*k,z) for z in(0,h) for x,y,k in o]+[(x*ri,y*ri,z) for z in(0,h) for x,y,k in o]
    _f=[]
    for i in range(n): j=(i+1)%n; _f+=[[i,j,n+j,n+i],[2*n+j,2*n+i,3*n+i,3*n+j],[n+i,n+j,3*n+j,3*n+i],[j,i,2*n+i,2*n+j]]
    import kit; kit._add(m,v,_f,M)
def bolts(m,c,R,r,n,h,M):
    if LITE: return
    for i in range(n): a=(i+.5)/n*math.tau; p=(c[0]+math.cos(a)*R,c[1],c[2]+math.sin(a)*R); rod(m,p,(p[0],p[1]+h,p[2]),r,6,M)
# ---- 産業用ロボット（6 軸）。局所座標は腕の面が xz
R=at(-.3,.02,0,-34,1.2); S,EL,W=(.05,.44),(-.17,1.08),(.56,1.07)
box('concrete',(0,0,.018),(.52,.52,.036),.01,R); box('dark',(0,0,.045),(.4,.4,.022),.006,R)
for a in(-1,1):
    for b in(-1,1): rod('steel',(a*.17,b*.17,.05),(a*.17,b*.17,.07),.014,6,R)
lathe('yellow',[(.18,.056),(.18,.085),(.15,.11),(.14,.17),(.155,.19)],40,R); rod('dark',(0,0,.19),(0,0,.215),.165,40,R); rod('steel',(0,0,.198),(0,0,.207),.169,40,R)
lathe('yellow',[(.175,.215),(.18,.235),(.175,.27),(.12,.29)],40,R)
box('dark',(-.2,0,.13),(.1,.13,.09),.012,R)
for s in(-1,1):   # 肩の受け
    y0,y1=(s*.085,s*.145) if s>0 else (s*.145,s*.085)
    link('yellow',(.02,.27),S,.13,.125,y0,y1,R); rod('dark',(S[0],s*.143,S[1]),(S[0],s*.165,S[1]),.092,32,R); rod('steel',(S[0],s*.16,S[1]),(S[0],s*.176,S[1]),.05,24,R)
    bolts('steel',(S[0],s*.163,S[1]),.072,.007,10,s*.008,R)
rod('dark',(-.1,-.05,.24),(-.1,-.05,.42),.05,20,R); rod('steel',(-.1,-.05,.42),(-.1,-.05,.435),.042,20,R)   # 旋回のモーター
link('yellow',S,EL,.115,.09,-.075,.075,R,.012)
link('dark',(S[0]-.05,S[1]+.15),(EL[0]+.035,EL[1]-.14),.034,.028,-.079,.079,R,.003)   # 腕の肉抜き
link('yellow',(S[0]-.066,S[1]+.2),(EL[0]+.055,EL[1]-.2),.016,.014,-.082,.082,R,.002)
rod('steel',(-.15,.1,.36),(-.23,.1,.8),.018,14,R); rod('dark',(-.15,.1,.34),(-.2,.1,.62),.032,18,R)   # つり合いのばね
for s in(-1,1):   # ひじ
    rod('yellow',(EL[0],s*.07,EL[1]),(EL[0],s*.12,EL[1]),.115,36,R); rod('dark',(EL[0],s*.118,EL[1]),(EL[0],s*.138,EL[1]),.08,32,R); rod('steel',(EL[0],s*.135,EL[1]),(EL[0],s*.148,EL[1]),.04,20,R); bolts('steel',(EL[0],s*.136,EL[1]),.062,.006,8,s*.007,R)
F=(EL[0]+.03,EL[1]+.085); link('yellow',F,(.12,1.15),.115,.08,-.09,.09,R,.012)
for y in(-.05,.05): rod('dark',(EL[0]-.07,y,F[1]+.01),(EL[0]-.23,y,F[1]+.03),.036,20,R); rod('steel',(EL[0]-.23,y,F[1]+.03),(EL[0]-.245,y,F[1]+.032),.028,18,R)
rod('dark',(.196,0,1.139),(.215,0,1.136),.074,32,R); rod('yellow',(.16,0,1.143),(W[0]-.09,0,1.085),.07,32,R,.052); rod('steel',(.3,0,1.12),(.315,0,1.118),.067,32,R)
for s in(-1,1): link('yellow',(W[0]-.12,1.09),W,.05,.056,min(s*.04,s*.068),max(s*.04,s*.068),R,.005); rod('dark',(W[0],s*.066,W[1]),(W[0],s*.08,W[1]),.04,24,R)
rod('yellow',(W[0],-.04,W[1]),(W[0],.04,W[1]),.055,28,R); rod('yellow',(W[0],0,W[1]),(W[0],0,W[1]-.09),.044,28,R); rod('steel',(W[0],0,W[1]-.09),(W[0],0,W[1]-.11),.052,28,R)
g=W[1]-.11   # つかみ手
box('dark',(W[0],0,g-.028),(.2,.085,.056),.008,R); box('steel',(W[0],0,g-.062),(.25,.05,.014),.003,R)
for s in(-1,1):
    x=W[0]+s*.108; box('blue',(x,0,g-.085),(.034,.07,.04),.004,R); box('steel',(x+s*.004,0,g-.15),(.016,.055,.11),.003,R); box('dark',(x-s*.008,0,g-.186),(.014,.06,.034),.002,R)
gear('blue',(W[0],0,g-.205),.098,.036,.045,16,R); rod('steel',(W[0],0,g-.185),(W[0],0,g-.145),.03,20,R)
def smooth(p,n=6):
    if LITE: return p
    p=[V(k) for k in p]; q=[p[0]]+p+[p[-1]]; o=[]
    for a,b,c,d in zip(q,q[1:],q[2:],q[3:]):
        for i in range(n): t=i/n; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[p[-1]]
tube('dark',smooth([(-.08,-.16,.2),(-.14,-.17,.34),(-.1,-.165,.6),(-.24,-.15,.92),(-.3,-.13,1.12),(-.22,-.11,1.24),(-.04,-.09,1.27),(.14,-.07,1.225),(.32,-.055,1.19),(.47,-.06,1.17),(.56,-.075,1.13),(.6,-.07,1.03),(.58,-.05,.97)]),.015,10,R)
for x,z in((-.02,1.262),(.3,1.193)): box('steel',(x,-.075,z-.012),(.03,.05,.04),.003,R)
# ---- コンベヤ
cy=-.45; x0,x1=-.86,.88; zc=.27; w=.15
def stad(r,n=10): return [(x0+r*0+math.cos(math.pi/2+math.pi*i/n)*r,zc+math.sin(math.pi/2+math.pi*i/n)*r) for i in range(n+1)]+[(x1+math.cos(-math.pi/2+math.pi*i/n)*r,zc+math.sin(-math.pi/2+math.pi*i/n)*r) for i in range(n+1)]
prof('dark',stad(.036),cy-w+.012,cy+w-.012)
for s in(-1,1):
    y=cy+s*w; box('blue',((x0+x1)/2,y,zc),(x1-x0,.018,.06),.004); bar('steel',(x0,y,zc+.075),(x1,y,zc+.075),.008,.012)
    for k in range(9): x=x0+.05+(x1-x0-.1)*k/8; rod('steel',(x,y,zc+.02),(x,y,zc+.075),.005,8)
    for x in(x0,x1): rod('steel',(x,y-.014,zc),(x,y+.014,zc),.024,18)
    for x in(-.72,-.2,.32,.76): box('steel',(x,y,zc/2),(.028,.024,zc),.003); box('dark',(x,y,.006),(.05,.05,.012),.002)
for x in(-.72,-.2,.32,.76): bar('steel',(x,cy-w,.08),(x,cy+w,.08),.014)
for k in range(44): x=x0+(x1-x0)*(k+.5)/44; box('steel',(x,cy,zc+.0365),(.003,2*w-.03,.002))
box('dark',(.62,cy-w-.05,zc-.05),(.12,.075,.09),.008); rod('steel',(.62,cy-w-.09,zc-.05),(.62,cy-w-.1,zc-.05),.026,16)
top=zc+.038
for k,x in enumerate((-.76,-.54,-.32,-.1)):   # 加工前の丸い材料
    rod('cream',(x,cy,top),(x,cy,top+.045),.078,32); rod('dark',(x,cy,top+.045),(x,cy,top+.047),.026,18)
for k,x in enumerate((.13,.35,.78)): gear('steel',(x,cy,top),.094,.034,.04,16,None,k*.3); rod('blue',(x,cy,top),(x,cy,top+.055),.03,18)
x=.57   # 検査の門（カメラと照明）
for s in(-1,1): box('steel',(x,cy+s*(w+.035),.27),(.045,.03,.54),.004); box('dark',(x,cy+s*(w+.035),.008),(.08,.06,.016),.002)
box('white',(x,cy,.55),(.075,2*w+.1,.05),.006); box('dark',(x,cy,.505),(.045,.06,.05),.004); rod('steel',(x,cy,.48),(x,cy,.462),.017,18)
for s in(-1,1): box('light',(x,cy+s*.09,.522),(.03,.08,.008))
# ---- のこぎり屋根の工場（手前で切った断面）
fx0,fx1,y0,y1,ev,pk=-.74,.74,.42,.8,.98,1.3; T=4; tw=(fx1-fx0)/T
box('concrete',(0,(y0+y1)/2,.012),(fx1-fx0+.04,y1-y0+.04,.024),.004); box('concrete',(0,y1,ev/2),(fx1-fx0,.024,ev),.003)
for k in range(T):
    a=fx0+tw*k; b=a+tw
    prof('white',[(a,pk),(b,ev),(b,ev+.028),(a,pk+.028)],y0-.03,y1+.03,None,.002); prof('concrete',[(a,ev),(b,ev),(a,pk)],y1-.01,y1+.01)
    box('glass',(a+.004,(y0+y1)/2,(ev+pk)/2),(.004,y1-y0,pk-ev)); box('light',(a+.03,(y0+y1)/2,ev+.03),(.014,y1-y0-.06,.01))
    for j in range(7): y=y0+(y1-y0)*j/6; bar('steel',(a,y,ev),(a,y,pk),.007)
    for z in(ev+.1,ev+.2): bar('steel',(a,y0,z),(a,y1,z),.005)
    for j in range(1,9): t=j/9; bar('steel',(a+tw*t,y0-.03,pk+(ev-pk)*t+.032),(a+tw*t,y1+.03,pk+(ev-pk)*t+.032),.005)
    bar('blue',(a,y0-.02,pk+.01),(b,y0-.02,ev+.01),.018,.032); bar('steel',(a,y0,ev),(a,y0,pk),.018)   # 切り口の骨組み
    for j in range(1,5): t=j/5; z=pk+(ev-pk)*t; bar('steel',(a+tw*t,y0,ev),(a+tw*t,y0,z),.008); bar('steel',(a+tw*t,y0,ev),(a+tw*(t-.2),y0,pk+(ev-pk)*(t-.2)),.007)
    for j in range(2):   # 壁の窓
        x=a+tw*(j+.5)/2; box('glass',(x,y1-.015,.66),(.14,.006,.26)); 
        for q in(-.07,0,.07): bar('steel',(x+q,y1-.018,.53),(x+q,y1-.018,.79),.006)
        for q in(.53,.66,.79): bar('steel',(x-.07,y1-.018,q),(x+.07,y1-.018,q),.006)
bar('steel',(fx0,y0,ev),(fx1,y0,ev),.022,.03)
for k in range(T+1):
    x=fx0+tw*k; box('steel',(x,y0,ev/2),(.014,.036,ev)); 
    for s in(-1,1): box('steel',(x+s*.012,y0,ev/2),(.006,.044,ev))
    box('steel',(x,y1-.02,ev/2),(.03,.03,ev))
for k in range(25): x=fx0+.02+(fx1-fx0-.04)*k/24; box('concrete',(x,y1+.016,ev/2),(.012,.012,ev))
for x in(-.3,-.26,.5): tube('steel',[(x,y1+.035,.0),(x,y1+.035,.86),(x+.12,y1+.035,.86)],.01,10)
for x in(.08,.24): box('white',(x,y1+.05,.09),(.13,.08,.16),.006); rod('dark',(x,y1+.09,.095),(x,y1+.094,.095),.052,22); rod('steel',(x,y1+.093,.095),(x,y1+.097,.095),.015,12)
lathe('concrete',[(.062,0),(.045,1.62),(.052,1.625),(.052,1.65),(.038,1.65)],28,at(-.56,.7)); lathe('red',[(.0485,1.5),(.047,1.56)],28,at(-.56,.7))
# ---- 工作機械（右奥）
M=at(.42,.55,.024)
prof('white',[(-.25,.05),(.25,.05),(.25,.5),(-.18,.5),(-.25,.4)],-.13,.12,M,.01); box('dark',(0,0,.025),(.5,.26,.05),.005,M)
box('dark',(-.06,-.132,.28),(.26,.012,.24),.004,M); box('glass',(-.06,-.14,.28),(.23,.006,.21),0,M); box('light',(-.06,-.139,.365),(.18,.004,.012),0,M)
box('steel',(.055,-.145,.28),(.01,.014,.14),.002,M); box('blue',(.17,-.135,.33),(.1,.02,.15),.005,M); box('glass',(.17,-.148,.36),(.075,.004,.06),0,M)
for i in range(3):
    for j in range(3): box('light' if (i,j)==(1,0) else 'steel',(.145+i*.024,-.147,.275+j*.018),(.013,.005,.01),0,M)
for k,m in enumerate(('green','orange','red')): rod(m,(.2,0,.52+k*.03),(.2,0,.548+k*.03),.014,14,M)
rod('steel',(.2,0,.49),(.2,0,.52),.007,8,M); tube('steel',[(-.1,.05,.5),(-.1,.05,.6),(-.1,.18,.7),(-.1,.24,.7)],.028,16,M)
for k in range(7): box('dark',(.252,0,.15+k*.022),(.004,.15,.009),0,M)
# ---- 制御盤（左奥）
for k in range(3):
    x=-.62+k*.135; box('white',(x,.6,.265),(.125,.14,.48),.005); box('dark',(x,.6,.03),(.125,.14,.02)); box('steel',(x+.042,.527,.27),(.008,.01,.07),.002)
    for j in range(3): box('light' if j==k else 'green' if j<k else 'orange',(x-.03+j*.022,.528,.43),(.011,.006,.011))
    box('glass',(x-.01,.528,.375),(.07,.004,.05))
    for j in range(4): box('dark',(x,.5285,.1+j*.016),(.07,.004,.006))
for k in range(2): tube('steel',[(-.6+k*.27,.62,.5),(-.6+k*.27,.62,.86),(-.6+k*.27,.78,.86)],.009,8)
# ---- 安全柵
def fence(a0,a1,n,r=1.03):
    P=[V((math.cos(math.radians(a0+(a1-a0)*k/n))*r,math.sin(math.radians(a0+(a1-a0)*k/n))*r,0)) for k in range(n+1)]
    for p in P: rod('yellow',p,p+V((0,0,.33)),.0085,10); rod('dark',p,p+V((0,0,.01)),.02,12)
    for p,q in zip(P,P[1:]):
        for z in(.05,.31): bar('yellow',p+V((0,0,z)),q+V((0,0,z)),.008)
        for k in range(1,9): bar('steel',p.lerp(q,k/9)+V((0,0,.05)),p.lerp(q,k/9)+V((0,0,.31)),.0028)
        for k in range(1,7): bar('steel',p+V((0,0,.05+.26*k/7)),q+V((0,0,.05+.26*k/7)),.0028)
fence(152,190,4); fence(-10,28,4)
# ---- 部品の箱・台車・床の線
def crate(m,c,s,M=None,rz=0,fill=True):
    A=(M or Matrix())@at(c[0],c[1],c[2],rz); x,y,z=s; t=.008; box(m,(0,0,t/2),(x,y,t),0,A)
    for q in(-1,1): box(m,(q*(x-t)/2,0,z/2),(t,y,z),.002,A); box(m,(0,q*(y-t)/2,z/2),(x,t,z),.002,A); box(m,(0,q*y/2,z-.008),(x+.014,.012,.012),.002,A); box(m,(q*x/2,0,z-.008),(.012,y+.014,.012),.002,A)
    if fill:
        for i in(-1,1):
            for j in(-1,1): gear('steel',(i*x*.23,j*y*.23,z*.6),min(x,y)*.22,min(x,y)*.08,z*.25,12,A,random.random())
def pallet(M,x=.34,y=.28):
    for k in range(5): box('plank',(0,-y/2+.025+k*(y-.05)/4,.036),(x,.044,.009),.001,M)
    for k in(-1,0,1): box('plank',(k*(x/2-.02),0,.018),(.036,y,.028),.001,M)
P=at(-.36,-.81,0,12); pallet(P); 
for i in(-1,1): crate('blue',(i*.083,0,.042),(.155,.25,.095),P)
crate('green',(-.083,0,.139),(.155,.25,.095),P)
P=at(.3,-.84,0,-14)   # 部品の台車
for z in(.05,.2): box('blue',(0,0,z),(.32,.2,.012),.003,P)
for a in(-1,1):
    for b in(-1,1): rod('steel',(a*.15,b*.09,.03),(a*.15,b*.09,.3 if a>0 else .2),.007,8,P); rod('dark',(a*.13,b*.09-.008,.018),(a*.13,b*.09+.008,.018),.018,16,P)
rod('steel',(.15,-.09,.3),(.15,.09,.3),.007,8,P)
for i in range(3): gear('steel',(-.09+i*.09,-.03+(i%2)*.05,.206),.042,.014,.024,12,P,i); rod('cream',(-.09+i*.09,0,.056),(-.09+i*.09,0,.1),.036,20,P)
person(at(.62,-.78,0,150),.21,'blue','white',60); person(at(-.83,-.12,0,75),.21,'blue','white',50); box('dark',(-.745,-.145,.245),(.02,.06,.045),.004)   # 作業者と操作盤
rod('steel',(-.745,-.145,0),(-.745,-.145,.225),.008,10); box('dark',(-.745,-.145,.006),(.07,.07,.012),.003)
a=[(-.72,.36),(-.72,-.22),(.7,-.22),(.7,.36)]
for p,q in zip(a,a[1:]): bar('yellow',(*p,.005),(*q,.005),.018,.004)
finish()
