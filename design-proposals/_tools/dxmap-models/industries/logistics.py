# 運輸・交通・物流業: 物流倉庫の荷受け口に着いた大型トラック
from kit import *
random.seed(21)
base()
G=at(.02,.02,0,-50)   # 局所座標: +x がトラックの前、−y が手前の側面
RX=Matrix.Rotation(math.pi/2,4,'X')
def tire(x,y,r,w,out,M,hub='steel',plain=False):
    """タイヤ。out は外側の向き（+1 / -1）"""
    A=M@Matrix.Translation((x,y,r))@Matrix.Rotation(-out*math.pi/2,4,'X')
    lathe('dark',[(r*.6,-w/2),(r*.92,-w/2),(r,-w*.36),(r,w*.36),(r*.92,w/2),(r*.62,w/2),(r*.56,w*.3)],28,A)
    if plain: return
    lathe(hub,[(r*.58,w*.2),(r*.57,w*.42),(r*.44,w*.3),(r*.3,w*.34),(r*.26,w*.56),(r*.1,w*.6)],20,A)
    if not LITE:
        for i in range(8 if r>.08 else 0): a=i/8*math.tau; rod('dark',(math.cos(a)*r*.41,math.sin(a)*r*.41,w*.3),(math.cos(a)*r*.41,math.sin(a)*r*.41,w*.42),r*.05,6,A)
        for i in range(18 if r>.08 else 0): a=i/18*math.tau; box('dark',(math.cos(a)*r,math.sin(a)*r,0),(r*.05,r*.1,w*.8),0,A,a)
def pallet(M,x=.2,y=.18):
    for k in range(5): box('plank',(0,-y/2+.016+k*(y-.032)/4,.027),(x,.028,.007),.001,M)
    for k in(-1,0,1): box('plank',(k*(x/2-.013),0,.0135),(.024,y,.02),.001,M)
def carton(c,s,M,m='cream',b=.003):
    box(m,(c[0],c[1],c[2]+s[2]/2),s,b,M); box('plank',(c[0],c[1],c[2]+s[2]+.0006),(s[0]*.99,.014,.0014),0,M)
    for q in(-1,1): box('plank',(c[0]+q*s[0]/2,c[1],c[2]+s[2]*.82),(.0014,.014,s[2]*.34),0,M)
def load(M,nx,ny,nz,s,z=.031,m='cream',miss=0,b=.003):
    for i in range(nx):
        for j in range(ny):
            for k in range(nz):
                if k==nz-1 and random.random()<miss: continue
                carton(((i-(nx-1)/2)*s[0]*1.03,(j-(ny-1)/2)*s[1]*1.03,z+k*s[2]*1.01),s,M,m,b)
# ---- 倉庫（手前の妻側を切り開く）
wx,bx0,by0,by1,BH=-.5,-.9,-.6,.6,1.1; fl=.21
box('concrete',((wx+bx0)/2,0,fl/2),(wx-bx0,by1-by0,fl),.004,G); box('concrete',(bx0,0,BH/2),(.02,by1-by0,BH),.003,G); box('concrete',((wx+bx0)/2,by1,BH/2),(wx-bx0,.02,BH),.003,G)
box('white',((wx+bx0)/2,0,BH),(wx-bx0+.04,by1-by0+.04,.03),.004,G)
for s,a,b in(('y',by0-.01,by1+.01),):
    for x in(wx+.012,bx0-.012): bar('blue',(x,a,BH+.03),(x,b,BH+.03),.02,.07,G)
    for y in(a,b): bar('blue',(bx0,y,BH+.03),(wx,y,BH+.03),.02,.07,G)
for k in range(40): bar('concrete',(bx0-.012,by0+(by1-by0)*(k+.5)/40,0),(bx0-.012,by0+(by1-by0)*(k+.5)/40,BH-.02),.01,None,G)
for k in range(5): box('glass',(bx0-.012,-.44+k*.22,.86),(.012,.13,.1),0,G); box('steel',(bx0-.016,-.44+k*.22,.805),(.016,.14,.01),0,G)
DW,DH=.36,.5; bays=(-.33,.14)   # 荷受け口の幅・高さ・位置
def wall(y0,y1,z0,z1):
    box('white',(wx,(y0+y1)/2,(z0+z1)/2),(.022,y1-y0,z1-z0),.002,G)
    n=max(1,round((y1-y0)/.03))
    for k in range(n): bar('steel',(wx+.013,y0+(y1-y0)*(k+.5)/n,z0),(wx+.013,y0+(y1-y0)*(k+.5)/n,z1),.004,.004,G)
ed=[by0]+[v for b in bays for v in(b-DW/2,b+DW/2)]+[by1]
for k in range(0,len(ed),2): wall(ed[k],ed[k+1],fl,fl+DH)
wall(by0,by1,fl+DH,BH)
box('blue',(wx+.018,0,BH-.1),(.012,by1-by0,.075),.002,G)
for b in bays:   # 扉の枠・よろい戸・緩衝材・段差の板
    for s in(-1,1): box('dark',(wx+.035,b+s*(DW/2+.012),fl+DH/2),(.06,.045,DH+.03),.008,G); box('dark',(wx+.03,b+s*.12,fl-.05),(.04,.05,.08),.006,G)
    box('dark',(wx+.035,b,fl+DH+.02),(.06,DW+.07,.05),.008,G); rod('steel',(wx-.05,b-DW/2,fl+DH-.02),(wx-.05,b+DW/2,fl+DH-.02),.032,18,G)
    for k in range(3): box('steel',(wx-.02,b,fl+DH-.05-k*.026),(.008,DW-.01,.023),.002,G)
    box('steel',(wx+.01,b,fl+.004),(.11,.24,.01),.002,G)
    for s in(-1,1): box('yellow',(wx+.052,b+s*(DW/2+.012),fl+.09),(.03,.034,.17),.005,G)
    box('light',(wx+.03,b,fl+DH+.115),(.05,.13,.016),.003,G); bar('steel',(wx,b,fl+DH+.13),(wx+.05,b,fl+DH+.13),.012,None,G)
box('white',(wx+.12,-.1,fl+DH+.165),(.24,1.0,.014),.003,G)   # ひさし
for k in range(6): y=-.58+k*.192; bar('steel',(wx,y,fl+DH+.26),(wx+.22,y,fl+DH+.175),.006,None,G); bar('steel',(wx,y,fl+DH+.155),(wx+.235,y,fl+DH+.155),.01,None,G)
for x in(wx,(wx+bx0)/2,bx0): box('steel',(x,by0,(BH+fl)/2),(.022,.022,BH-fl),.002,G)
lattice('steel',(bx0,by0+.02,BH-.06),(wx,by0+.02,BH-.06),.03,7,.005,.06,False,G)
for k in range(1):   # 倉庫の中の棚
    for lv in range(3):
        z=fl+.02+lv*.25
        for y in(-.5,-.2): 
            x=bx0+.13
            if lv: bar('orange',(x+.07,y-.13,z),(x+.07,y+.13,z),.012,.018,G); bar('orange',(x-.07,y-.13,z),(x-.07,y+.13,z),.012,.018,G)
            if k==0:
                A=G@at(x,y,z+(.008 if lv else 0)); pallet(A,.15,.22); load(A,1,2,2,(.13,.1,.075),.031,random.choice(('cream','cream','blue')),b=0)
for y in(-.35,-.05,-.59):
    for x in(bx0+.05,bx0+.21): box('blue',(x,y,fl+.35),(.016,.016,.7),.001,G)
for k in range(3): box('light',((wx+bx0)/2+.05,-.45+k*.35,BH-.1),(.03,.2,.012),0,G)
for y in(-.25,.3):   # 屋根の空調
    box('white',(-.66,y,BH+.075),(.2,.22,.12),.008,G); rod('dark',(-.66,y,BH+.135),(-.66,y,BH+.142),.075,28,G); rod('steel',(-.66,y,BH+.142),(-.66,y,BH+.148),.02,14,G)
    for k in range(6): box('dark',(-.558,y,BH+.035+k*.015),(.004,.18,.006),0,G)
tube('steel',[(-.76,-.25,BH+.05),(-.76,.3,BH+.05)],.012,8,G)
box('white',(wx+.02,.47,fl+.12),(.012,.12,.3),.003,G); box('glass',(wx+.028,.47,fl+.2),(.004,.08,.09),0,G)
for k in range(4): box('concrete',(wx+.17-k*.045,.47,.025+k*.05),(.045,.16,.05+k*.0),0,G); box('concrete',(wx+.17-k*.045,.47,.0+k*.025),(.045,.16,k*.05+.001),0,G)
# ---- 大型トラック
T=G@at(-.045,.14,0,0,1.07); b0,b1,hw,z0,z1=-.425,.6,.2,.25,.73
for s in(-1,1): bar('dark',(b0+.04,s*.075,.2),(.92,s*.075,.2),.03,.055,T)
for k in range(9): bar('dark',(b0+.08+k*.115,-hw+.01,.235),(b0+.08+k*.115,hw-.01,.235),.016,.02,T)
box('steel',((b0+b1)/2,0,z0),(b1-b0,2*hw,.02),.003,T); box('white',((b0+b1)/2,0,z1),(b1-b0,2*hw,.018),.004,T); box('white',(b1-.008,0,(z0+z1)/2),(.016,2*hw,z1-z0),.003,T); 
for y in(-hw+.004,hw-.002): box('yellow',((b0+b1)/2,y,(z0+z1)/2+.06),(b1-b0-.03,.008,z1-z0-.13),0,T); box('white',((b0+b1)/2,y*1.012,(z0+z1)/2+.07),(b1-b0-.04,.008,.12),0,T); box('blue',((b0+b1)/2,y*1.012,(z0+z1)/2-.01),(b1-b0-.04,.008,.026),0,T)
box('yellow',((b0+b1)/2,-hw+.004,z0+.062),(b1-b0,.014,.11),.003,T); box('yellow',((b0+b1)/2,hw-.002,z0+.062),(b1-b0,.014,.11),.003,T)
for k in range(5): box('steel',(b0+.1+k*(b1-b0-.2)/4,-hw-.005,z0+.062),(.012,.006,.1),.001,T); box('steel',(b0+.1+k*(b1-b0-.2)/4,-hw-.01,z0+.07),(.03,.008,.014),.002,T)
for y in(-hw,hw):
    for z in(z0,z1): bar('yellow',(b0,y,z),(b1,y,z),.022,.026,T)
    for x in(b0+.01,b1-.01): bar('yellow',(x,y,z0),(x,y,z1),.024,None,T)
    for k in range(1,8): bar('steel',(b0+(b1-b0)*k/8,y,z0+.12),(b0+(b1-b0)*k/8,y,z1),.007,.01,T)
    for k in range(7): box('orange',(b0+.07+k*(b1-b0-.14)/6,y*1.055,z0-.006),(.018,.006,.01),0,T)
for x in(b0+.01,b1-.01): bar('yellow',(x,-hw,z1),(x,hw,z1),.022,.026,T)
for k in range(1,12): bar('steel',(b0+(b1-b0)*k/12,-hw+.01,z1+.011),(b0+(b1-b0)*k/12,hw-.01,z1+.011),.008,.005,T)
arch=[(.8+math.cos(math.radians(a))*.113,.1+math.sin(math.radians(a))*.113) for a in range(140,39,-10)]
cab=[(.645,.17)]+arch+[(.985,.17),(1.0,.2),(1.0,.4),(.955,.655),(.93,.68),(.645,.68)]   # 運転台
prof('yellow',cab,-hw,hw,T,.012)
prof('yellow',[(.66,.68),(.9,.68),(.86,.705),(.74,.74),(.66,.747)],-hw+.025,hw-.025,T,.012)
fx=lambda z:1.0-(z-.4)*.045/.255+.004   # 前面の傾き
prof('glass',[(fx(.43),.43),(fx(.625),.625),(fx(.625)+.004,.625),(fx(.43)+.004,.43)],-hw+.02,hw-.02,T)
prof('dark',[(fx(.425)-.002,.425),(fx(.632)-.002,.632),(fx(.632)+.0015,.632),(fx(.425)+.0015,.425)],-hw+.012,hw-.012,T)
for s in(-1,0): bar('steel',(fx(.44)+.006,s*.13+.02,.44),(fx(.53)+.006,s*.13+.12,.53),.004,None,T)
box('dark',(1.002,0,.335),(.012,.3,.095),.004,T)
for k in range(5): box('steel',(1.009,0,.3+k*.018),(.006,.28,.006),0,T)
box('white',(1.0,0,.215),(.045,2*hw+.012,.08),.012,T); box('dark',(1.024,0,.2),(.004,.17,.03),.001,T); box('steel',(1.026,0,.235),(.004,.07,.026),.001,T)
for s in(-1,1):
    box('steel',(1.015,s*.155,.262),(.022,.085,.05),.008,T); rod('light',(1.022,s*.14,.262),(1.03,s*.14,.262),.018,18,T); rod('light',(1.022,s*.178,.262),(1.03,s*.178,.262),.013,16,T); box('orange',(1.008,s*.194,.262),(.03,.012,.035),.003,T); rod('light',(1.02,s*.14,.208),(1.027,s*.14,.208),.011,12,T)
    y=s*(hw+.002)   # 扉・窓・取っ手・踏み段・鏡
    prof('dark',[(.735,.43),(.945,.43),(.915,.62),(.735,.62)],min(y,y+s*.003),max(y,y+s*.003),T); prof('glass',[(.745,.44),(.932,.44),(.905,.61),(.745,.61)],min(y+s*.003,y+s*.006),max(y+s*.003,y+s*.006),T)
    for a,b in(((.715,.24),(.715,.64)),((.715,.64),(.93,.64)),((.955,.3),(.955,.42))): bar('dark',(a[0],y,a[1]),(b[0],y,b[1]),.004,None,T)
    box('steel',(.755,y+s*.004,.395),(.045,.012,.014),.003,T); bar('steel',(.7,y+s*.012,.42),(.7,y+s*.012,.6),.007,None,T)
    for z in(.13,.18): box('dark',(.925,s*(hw-.02),z),(.09,.05,.012),.002,T)
    tube('dark',[(.96,s*hw,.62),(1.03,s*(hw+.045),.625),(1.03,s*(hw+.045),.44),(.985,s*hw,.42)],.006,8,T); box('dark',(1.028,s*(hw+.048),.56),(.022,.055,.11),.007,T); box('glass',(1.015,s*(hw+.048),.56),(.004,.046,.098),0,T); box('dark',(1.028,s*(hw+.048),.47),(.022,.05,.045),.006,T)
    link=[(.8+math.cos(math.pi*i/12)*q,.1+math.sin(math.pi*i/12)*q) for q,d in((.115,1),(.102,-1)) for i in range(13)[::d]]; prof('dark',link,min(y-s*.03,y+s*.006),max(y-s*.03,y+s*.006),T)   # タイヤの覆い
    tire(.8,s*(hw-.035),.096,.07,s,T)
    for x in(-.08,-.29):
        tire(x,s*(hw-.03),.096,.055,s,T); tire(x,s*(hw-.095),.096,.055,-s,T,plain=True)
        tube('dark',[(x+math.cos(math.pi*i/10)*.108,s*(hw-.055),.1+math.sin(math.pi*i/10)*.108) for i in range(1,10)],.01,6,T)
    for z in(.11,.165): bar('steel',(.06,s*(hw-.012),z),(.4,s*(hw-.012),z),.01,.022,T)
    for x in(.08,.23,.38): bar('steel',(x,s*(hw-.02),.1),(x,s*(hw-.02),.235),.012,None,T)
for k in range(5): box('light',(.915,-.13+k*.065,.695),(.014,.022,.012),.002,T)
rod('steel',(.43,-hw+.06,.16),(.62,-hw+.06,.16),.056,28,T); box('dark',(.52,hw-.07,.16),(.17,.1,.09),.006,T)
for x in(.47,.58): rod('dark',(x,-hw+.06,.16),(x+.008,-hw+.06,.16),.058,28,T)
for x in(.8,-.08,-.29): rod('dark',(x,-.13,.096),(x,.13,.096),.02,14,T)
rod('steel',(.63,.14,.2),(.63,.14,.7),.014,14,T)
# ---- フォークリフト
def forklift(M,m,lift,cargo):
    prof(m,[(-.17,.05),(.1,.05),(.1,.1),(.03,.11),(-.01,.16),(-.15,.17),(-.18,.14)],-.062,.062,M,.008); prof('dark',[(-.2,.055),(-.165,.055),(-.155,.155),(-.19,.15),(-.205,.12)],-.06,.06,M,.01)
    box('dark',(-.065,0,.18),(.085,.08,.022),.008,M); box('dark',(-.112,0,.22),(.02,.08,.08),.008,M); box('dark',(.055,0,.125),(.05,.1,.05),.008,M)
    rod('dark',(.045,0,.14),(.012,0,.2),.005,8,M); rod('dark',(.015,0,.197),(.009,0,.206),.026,18,M)
    for s in(-1,1): tube('dark',[(.085,s*.056,.1),(.045,s*.056,.33),(-.125,s*.056,.33),(-.16,s*.056,.16)],.006,8,M); tire(.055,s*.066,.045,.034,s,M); tire(-.13,s*.056,.038,.03,s,M)
    for k in range(6): bar('dark',(.04-k*.032,-.056,.332),(.04-k*.032,.056,.332),.006,None,M)
    rod('orange',(-.1,0,.335),(-.1,0,.352),.01,12,M)
    for s in(-1,1): bar('steel',(.115,s*.036,.03),(.115,s*.036,.4),.014,.018,M); rod('steel',(.1,s*.02,.05),(.1,s*.02,.32),.007,10,M); box('light',(.095,s*.055,.29),(.012,.02,.02),.003,M)
    for z in(.06,.22,.4): bar('steel',(.115,-.04,z),(.115,.04,z),.012,None,M)
    for z in(lift+.02,lift+.075): bar('dark',(.13,-.062,z),(.13,.062,z),.012,.016,M)
    for s in(-1,1):
        bar('dark',(.13,s*.035,lift+.09),(.13,s*.035,lift),.012,.02,M); bar('dark',(.13,s*.035,lift),(.31,s*.035,lift),.02,.007,M)
        for k in range(2): bar('dark',(.13,s*(.02+k*.03),lift+.08),(.13,s*(.02+k*.03),lift+.17),.005,None,M)
    if cargo: A=M@at(.235,0,lift+.003); pallet(A,.18,.2); load(A,2,2,2,(.082,.092,.075))
forklift(G@at(.05,-.38,0,186),'blue',.13,True)
# ---- かご台車・荷・白線・コーン・木
def cage(M,full=True):
    for a in(-1,1):
        for b in(-1,1): rod('steel',(a*.065,b*.05,.03),(a*.065,b*.05,.27),.005,8,M); rod('dark',(a*.055,b*.042-.006,.012),(a*.055,b*.042+.006,.012),.012,12,M)
    box('steel',(0,0,.032),(.14,.11,.008),.001,M)
    for z in(.08,.145,.21,.27):
        for b in(-1,1): bar('steel',(-.065,b*.05,z),(.065,b*.05,z),.004,None,M)
        bar('steel',(-.065,-.05,z),(-.065,.05,z),.004,None,M)
    for k in range(1,5):
        for b in(-1,1): bar('steel',(-.065+k*.026,b*.05,.03),(-.065+k*.026,b*.05,.27),.003,None,M)
    if full:
        for k,m in enumerate(('cream','blue','cream')): carton((0,0,.037+k*.064),(.115,.085,.062),M,m)
for k in range(3): cage(G@at(.12+k*.17,-.72+k*.03,0,4+k*3))
A=G@at(.66,-.5,0,8); pallet(A); load(A,2,2,3,(.095,.085,.07),miss=.4)
A=G@at(.42,-.44,0,-5)
for k in range(5): pallet(A@at(0,0,k*.032,k*1.5))
for y in(-.13,.42,-.56): bar('white',(-.36,y,.006),(.72 if y>0 else .5,y,.006),.018,.004,G)
for k in range(9):
    a=math.radians(-92+k*13); r=1.02; bar('white',(math.cos(a)*r,math.sin(a)*r,.006),(math.cos(a+.13)*r,math.sin(a+.13)*r,.006),.022,.004)
for x,y in((.55,-.22),(.85,-.28),(.72,.5),(.45,.5)): box('dark',(x,y,.007),(.05,.05,.008),.001,G); rod('orange',(x,y,.01),(x,y,.085),.018,16,G,.004); rod('white',(x,y,.036),(x,y,.054),.0135,16,G,.0098)
for x,y,h in((.0,.78,.17),(.2,.85,.2),(.42,.82,.16)):
    rod('plank',(x,y,0),(x,y,h),.012,8,G); ball('green',(x,y,h+.07),.085,12,G,1.15); ball('green',(x+.03,y-.03,h+.02),.055,12,G)
person(G@at(-.05,-.7,0,95),.18,'blue','white',55); person(G@at(.87,-.5,0,20),.18,'orange','white',70)
box('white',(.945,-.572,.228),(.05,.035,.004),0,G)   # 送り状
for s in(-1,1):   # 運転台の継ぎ目・燃料の口・泥よけ
    y=s*(hw+.004)
    bar('dark',(.69,y,.2),(.69,y,.66),.003,None,T); bar('dark',(.7,y,.36),(.94,y,.36),.003,None,T); box('dark',(-.41,s*(hw-.05),.13),(.008,.09,.14),.002,T); box('red',(-.424,s*(hw-.06),.215),(.01,.07,.03),.003,T)
    for k in range(18): box('steel',(b0+.03+k*(b1-b0-.06)/17,y,z1),(.008,.006,.008),0,T)
rod('steel',(-.22,.7,0),(-.22,.7,1.0),.011,12,G); bar('steel',(-.22,.7,.99),(-.05,.62,1.0),.01,None,G); box('light',(-.05,.62,.99),(.09,.04,.012),.003,G)
finish()
