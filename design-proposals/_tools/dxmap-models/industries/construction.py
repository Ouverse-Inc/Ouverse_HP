# 建設・工事業: 建設中のビルとタワークレーン
from kit import *
random.seed(4)
base()
# ---- 建設中のビル
bx,by,W,D,FL,H=-.28,.12,.78,.6,9,.155
nx,ny=4,3; X=lambda i:bx-W/2+W*i/nx; Y=lambda j:by-D/2+D*j/ny
for f in range(FL+1):
    z=f*H; box('concrete',(bx,by,z+.009),(W+.05,D+.05,.02),.003)
    if f<FL:
        for i in range(nx+1):
            for j in range(ny+1): box('concrete',(X(i),Y(j),z+H/2+.01),(.03,.03,H-.02),.003)
        for j in range(ny+1): box('concrete',(bx,Y(j),z+H-.012),(W,.018,.026))
        for i in range(nx+1): box('concrete',(X(i),by,z+H-.012),(.018,D,.026))
        box('concrete',(bx+.02,by+.02,z+H/2+.01),(.18,.17,H),.002)   # 階段とエレベーターの芯
    if f<6:   # 仕上がった階: ガラスと方立
        for s in(-1,1):
            box('glass',(bx,by+s*(D/2+.018),z+H/2+.01),(W+.02,.004,H-.026)); box('glass',(bx+s*(W/2+.018),by,z+H/2+.01),(.004,D+.02,H-.026))
            for k in range(13): x=bx-W/2+W*k/12; box('steel',(x,by+s*(D/2+.021),z+H/2+.01),(.006,.008,H-.022))
            for k in range(10): y=by-D/2+D*k/9; box('steel',(bx+s*(W/2+.021),y,z+H/2+.01),(.008,.006,H-.022))
        for k in range(5):
            if random.random()<.62: box('light',(bx-W/2+W*(k+.5)/5,by-D/2+.05,z+H-.03),(.1,.02,.008))
    else:     # 手すり
        for s in(-1,1):
            for q in(.03,.055): bar('yellow',(bx-W/2,by+s*(D/2+.02),z+.02+q),(bx+W/2,by+s*(D/2+.02),z+.02+q),.003)
top=FL*H+.02
for i in range(nx+1):
    for j in range(ny+1):
        for a in(-1,1):
            for b in(-1,1): rod('rebar',(X(i)+a*.009,Y(j)+b*.009,top),(X(i)+a*.009,Y(j)+b*.009,top+.07+random.random()*.02),.0018,5)
# ---- 足場（右の面）
sx0,sx1=bx+W/2+.05,bx+W/2+.115; n=7
for k in range(n+1):
    y=by-D/2-.02+(D+.04)*k/n
    for x in(sx0,sx1): rod('steel',(x,y,0),(x,y,FL*H+.06),.0032,6)
for lv in range(1,17):
    z=lv*H/1.86
    if z>FL*H+.03: break
    for x in(sx0,sx1): rod('steel',(x,by-D/2-.03,z),(x,by+D/2+.03,z),.0022,5)
    box('plank',((sx0+sx1)/2,by,z+.004),(.056,D+.05,.005))
    rod('steel',(sx1,by-D/2-.03,z+.04),(sx1,by+D/2+.03,z+.04),.0018,5)
    for k in range(n):
        y=by-D/2-.02+(D+.04)*k/n; y2=y+(D+.04)/n
        if (k+lv)%2: rod('steel',(sx1,y,z-H/1.86),(sx1,y2,z),.0017,5)
box('mesh',(sx1+.006,by,FL*H*.36),(.002,D+.05,FL*H*.7))
# ---- タワークレーン
cx,cy,ch=.48,.5,1.7
box('concrete',(cx,cy,.02),(.26,.26,.05),.008); lattice('yellow',(cx,cy,.04),(cx,cy,ch),.085,26,.0062)
for k in range(6): z=.22+k*.28; box('yellow',(cx,cy,z),(.098,.098,.008))
rod('dark',(cx,cy,ch),(cx,cy,ch+.03),.058,28); rod('steel',(cx,cy,ch+.03),(cx,cy,ch+.045),.066,28)
SUF[0]='.crane'
C=Matrix.Translation((cx,cy,ch+.045))@Matrix.Rotation(math.radians(207),4,'Z')
box('yellow',(0,0,.03),(.13,.1,.06),.008,C); box('yellow',(.075,-.085,.012),(.085,.07,.1),.012,C); box('glass',(.119,-.085,.022),(.004,.058,.06),0,C); box('glass',(.078,-.122,.022),(.06,.004,.055),0,C)
lattice('yellow',(.05,0,.05),(1.12,0,.05),.056,30,.0044,.058,True,C); lattice('yellow',(-.05,0,.06),(-.42,0,.06),.07,8,.0044,.03,False,C)
lattice('yellow',(0,0,.06),(0,0,.3),.05,6,.0046,None,False,C); rod('light',(0,0,.3),(0,0,.315),.008,10,C)
for t in(.45,.92): rod('dark',(0,0,.295),(t,0,.108),.0022,5,C)
rod('dark',(0,0,.295),(-.39,0,.08),.0024,5,C)
for k in range(4): box('concrete',(-.4+k*.034,0,.0),(.028,.085,.13),.004,C)
box('dark',(-.2,0,.1),(.08,.05,.045),.006,C); rod('steel',(-.2,-.04,.13),(-.2,.04,.13),.018,14,C)
box('dark',(.74,0,.036),(.06,.05,.018),.004,C)
for s in(-1,1): rod('dark',(.74+s*.012,0,.03),(.74+s*.012,0,-.52),.0014,5,C)
box('yellow',(.74,0,-.535),(.04,.026,.04),.006,C); rod('dark',(.74,0,-.555),(.74,0,-.59),.004,8,C)
for s in(-1,1): rod('dark',(.74,0,-.59),(.74+s*.1,0,-.655),.0014,5,C)
for k in range(3): box('steel',(.74,-.018+k*.018,-.664),(.27,.012,.016),.002,C)
SUF[0]=''
# ---- 油圧ショベル
E=Matrix.Translation((.3,-.56,0))@Matrix.Rotation(math.radians(158),4,'Z')@Matrix.Scale(1.12,4)
def track(y):
    pts=[];R0=.036;L=.105
    for i in range(13): a=math.pi/2+math.pi*i/12; pts.append((-L+math.cos(a)*R0,.04+math.sin(a)*R0))
    for i in range(13): a=-math.pi/2+math.pi*i/12; pts.append((L+math.cos(a)*R0,.04+math.sin(a)*R0))
    prof('dark',pts,y-.026,y+.026,E); per=[V((p[0],0,p[1])) for p in pts]
    for i in range(len(per)):
        a,b=per[i],per[(i+1)%len(per)]; m=max(1,round((b-a).length/.014))
        for k in range(m):
            p=a.lerp(b,(k+.5)/m); d=(b-a).normalized(); ang=math.atan2(d.z,d.x); box('steel',(0,0,0),(.009,.056,.006),0,E@Matrix.Translation((p.x,y,p.z))@Matrix.Rotation(-ang,4,'Y'))
    for k in range(5): rod('steel',(-.084+k*.042,y-.029,.026),(-.084+k*.042,y+.029,.026),.013,14,E)
    for s in(-1,1): rod('yellow',(s*L,y-.03,.04),(s*L,y+.03,.04),.024,18,E)
track(-.075); track(.075); box('dark',(0,0,.055),(.12,.11,.035),.006,E); rod('dark',(0,0,.07),(0,0,.09),.05,24,E)
prof('yellow',[(-.15,.09),(.085,.09),(.085,.125),(.02,.13),(.02,.175),(-.13,.175),(-.15,.15)],-.082,.082,E,.005)
prof('yellow',[(-.158,.092),(-.12,.092),(-.12,.168),(-.158,.15)],-.086,.086,E,.008)
for k in range(5): box('dark',(-.075,-.083,.115+k*.01),(.07,.003,.004),0,E)
prof('dark',[(.0,.125),(.082,.125),(.09,.17),(.068,.238),(.0,.238)],.018,.08,E,.004); prof('glass',[(.008,.15),(.078,.15),(.08,.172),(.062,.23),(.008,.23)],.0165,.0815,E); box('glass',(.083,.049,.185),(.004,.05,.07),0,E); rod('dark',(-.09,-.045,.175),(-.09,-.045,.215),.007,12,E)
prof('yellow',[(.05,.115),(.075,.1),(.15,.22),(.27,.262),(.355,.215),(.362,.232),(.275,.292),(.135,.252)],-.034,-.008,E,.003)
prof('yellow',[(.335,.25),(.362,.262),(.378,.21),(.36,.06),(.34,.06),(.336,.2)],-.031,-.011,E,.003)
prof('yellow',[(.336,.075),(.366,.07),(.372,.02),(.335,-.0),(.285,.004),(.3,.03),(.33,.036)],-.052,.01,E,.002)
for k in range(5): box('steel',(.281,-.048+k*.0135,.004),(.018,.006,.006),0,E)
for a,b,r in[((.08,-.044,.13),(.2,-.044,.235),.0075),((.08,.002,.13),(.2,.002,.235),.0075),((.2,-.021,.285),(.33,-.021,.262),.0075),((.374,-.021,.2),(.372,-.021,.085),.006)]:
    a,b=V(a),V(b); rod('dark',a,a.lerp(b,.58),r,12,E); rod('steel',a.lerp(b,.5),b,r*.55,10,E)
# ---- 資材・仮囲い・コーン・仮設事務所
for k in range(9): rod('rebar',(-.72,-.6+k*.012+(k%2)*.002,.02+(k//5)*.012),(-.36,-.62+k*.012,.02+(k//5)*.012),.0045,7)
for k in range(5): box('plank',(-.12,-.72,.014+k*.017),(.2,.09,.013),.002)
for k in range(26):
    a=math.radians(196+k*6.2); a2=math.radians(196+(k+1)*6.2-.5); r=1.04; p,q=V((math.cos(a)*r,math.sin(a)*r,0)),V((math.cos(a2)*r,math.sin(a2)*r,0)); bar('white',p+V((0,0,.055)),q+V((0,0,.055)),.005,.1); rod('steel',p,p+V((0,0,.115)),.004,6)
    if k%3==1: bar('blue',p+V((0,0,.055))*1.0,q+V((0,0,.055)),.0062,.03)
for x,y in[(.0,-.42),(.08,-.36),(.62,-.4),(.66,-.52)]: box('dark',(x,y,.004),(.034,.034,.006),.001); rod('orange',(x,y,.006),(x,y,.052),.012,14,None,.003); rod('white',(x,y,.024),(x,y,.034),.0088,14,None,.0068)
O=Matrix.Translation((.78,-.04,0))@Matrix.Rotation(math.radians(80),4,'Z')
for l in range(2):
    box('white',(0,0,.065+l*.125),(.34,.15,.118),.004,O)
    for k in range(4): box('glass',(-.115+k*.077,-.0765,.078+l*.125),(.05,.004,.045),0,O); box('steel',(-.115+k*.077,-.0755,.078+l*.125),(.056,.004,.051),0,O)
box('blue',(0,0,.255),(.36,.17,.008),.002,O)
finish()
