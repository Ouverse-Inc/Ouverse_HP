"""DX マップのモデルの共通の道具。使い方と決まりは README.md。
単位: 地面の円盤の半径が 1.12、z が上。材質は MATERIALS の名前だけを使う（色は src/three/dxmap/materials.ts）。"""
import bpy, bmesh, math, random, os, sys
from mathutils import Vector as V, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
LITE=os.environ.get('DX_LITE')=='1'   # 入口で読む軽い版。角の丸めと、円柱の分割を減らす
MATERIALS={'ground','concrete','steel','rebar','dark','yellow','plank','white','blue','orange','green','red','cream','water','glass','mesh','light'}
MATS={}
def mat(n):
    if n not in MATERIALS: raise SystemExit('知らない材質: '+n)
    if n not in MATS: MATS[n]=bpy.data.materials.new(n)
    return MATS[n]
BM={}
SUF=['']
def bm(n):
    n=n+SUF[0]
    if n not in BM: BM[n]=bmesh.new()
    return BM[n]
def _add(m,verts,faces,M=None):
    b=bm(m); vs=[b.verts.new((M@V(v)) if M else V(v)) for v in verts]
    for f in faces:
        try: b.faces.new([vs[i] for i in f])
        except ValueError: pass
def box(m,c,s,bev=0,M=None,rz=0):
    """角を落とした箱。c=中心 s=大きさ"""
    x,y,z=[k/2 for k in s]; b=0 if LITE else min(bev,x*.9,y*.9,z*.9)
    t=bmesh.new(); bmesh.ops.create_cube(t,size=1); bmesh.ops.scale(t,vec=s,verts=t.verts)
    if b>0: bmesh.ops.bevel(t,geom=t.edges[:],offset=b,segments=2,profile=.6,affect='EDGES')
    T=Matrix.Translation(V(c))@Matrix.Rotation(rz,4,'Z'); T=M@T if M else T
    t.verts.index_update(); _add(m,[v.co[:] for v in t.verts],[[v.index for v in f.verts] for f in t.faces],T); t.free()
def bar(m,a,b,w,h=None,M=None):
    """2点を結ぶ角材"""
    a,b=V(a),V(b); d=b-a; L=d.length
    if L<1e-6: return
    q=d.to_track_quat('X','Z').to_matrix().to_4x4(); box(m,(0,0,0),(L,w,h or w),0,(M or Matrix())@Matrix.Translation((a+b)/2)@q)
def rod(m,a,b,r,n=10,M=None,r2=None):
    """2点を結ぶ円柱。r2 を変えると円すい台"""
    if LITE: n=max(3 if r<.006 else 5,min(n,32 if r>.5 else 12 if r>.05 else 7))
    a,b=V(a),V(b); d=b-a; q=d.to_track_quat('Z','X').to_matrix().to_4x4(); T=(M or Matrix())@Matrix.Translation(a)@q; r2=r if r2 is None else r2
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,0) for i in range(n)]+[(math.cos(i/n*math.tau)*r2,math.sin(i/n*math.tau)*r2,d.length) for i in range(n)]
    _add(m,vs,[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]+[list(range(n))[::-1],list(range(n,2*n))],T)
def prof(m,pts,y0,y1,M=None,bev=0):
    """xz の輪郭を y 方向に押し出す"""
    t=bmesh.new(); vs=[t.verts.new((x,y0,z)) for x,z in pts]; f=t.faces.new(vs); r=bmesh.ops.extrude_face_region(t,geom=[f])
    bmesh.ops.translate(t,vec=(0,y1-y0,0),verts=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(t,faces=t.faces)
    if bev and not LITE: bmesh.ops.bevel(t,geom=t.edges[:],offset=bev,segments=2,profile=.6,affect='EDGES')
    t.verts.index_update(); _add(m,[v.co[:] for v in t.verts],[[v.index for v in f.verts] for f in t.faces],M); t.free()
def lattice(m,a,b,w,n,r,h=None,tri=False,M=None):
    """トラス。a→b の箱形（tri で三角断面）"""
    a,b=V(a),V(b); d=(b-a); up=V((0,0,1)) if abs(d.normalized().z)<.9 else V((1,0,0)); s=d.cross(up).normalized(); u=s.cross(d).normalized(); h=h or w
    cs=[(-w/2,0),(w/2,0),(0,h)] if tri else [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]; P=lambda k,c:a+d*k+s*c[0]+u*c[1]
    for c in cs: bar(m,P(0,c),P(1,c),r*1.5,M=M)
    for i in range(n):
        for j in range(len(cs)):
            c,e=cs[j],cs[(j+1)%len(cs)]; bar(m,P(i/n,c),P(i/n,e),r*.8,M=M); bar(m,P(i/n,c if i%2 else e),P((i+1)/n,e if i%2 else c),r*.8,M=M)
def lathe(m,pts,n=24,M=None):
    """(半径, 高さ) の並びを z 軸のまわりに回した形。びん・皿・ドーム・タンクに使う"""
    if LITE: n=min(n,10)
    vs=[(math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r,z) for r,z in pts for i in range(n)]; k=len(pts)
    fs=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]
    _add(m,vs,fs+[list(range(n))[::-1],list(range((k-1)*n,k*n))],M)
def ball(m,c,r,n=16,M=None,sq=1):
    """球。sq で縦につぶす"""
    k=max(4,n//2); lathe(m,[(max(1e-4,math.sin(math.pi*i/k))*r,c[2]-math.cos(math.pi*i/k)*r*sq) for i in range(k+1)],n,(M or Matrix())@Matrix.Translation((c[0],c[1],0)))
def tube(m,pts,r,n=8,M=None):
    """折れ線に沿う管。配管・手すり・ホース"""
    for a,b in zip(pts,pts[1:]): rod(m,a,b,r,n,M)
def at(x,y,z=0,deg=0,s=1):
    """置き場所。部品の M= に渡す"""
    return Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(deg),4,'Z')@Matrix.Scale(s,4)
def person(M,m,body='blue',helmet=None,arm=20):
    """顔の無い人形（身長 1.7m）。m=このモデルでの 1m の長さ。どのモデルでも、扉・車・棚の大きさをこの人形と見比べて決める"""
    P=M@Matrix.Scale(m,4); n=14
    for s in(-1,1):
        box('dark',(s*.09,-.04,.04),(.1,.27,.08),.03,P); rod('dark',(s*.09,0,.07),(s*.085,0,.86),.065,n,P,.085)
        a=math.radians(arm*(1 if s>0 else -.6)); e=V((s*.27,-math.sin(a)*.3,1.36-math.cos(a)*.3)); h=e+V((0,-math.sin(a+.5)*.26,-math.cos(a+.5)*.26))
        rod(body,(s*.21,0,1.38),e,.052,n,P,.045); rod(body,e,h,.045,n,P,.036); ball('cream',tuple(h),.045,10,P)
    lathe(body,[(.02,.82),(.15,.84),(.155,1.0),(.17,1.2),(.19,1.36),(.13,1.45),(.05,1.47)],18,P@Matrix.Scale(.68,4,V((0,1,0))))
    rod('cream',(0,0,1.45),(0,0,1.53),.045,10,P); ball('cream',(0,0,1.6),.1,16,P,1.15)
    if helmet: lathe(helmet,[(.135,1.62),(.13,1.64),(.12,1.7),(.08,1.75),(.01,1.765)],18,P); box(helmet,(0,-.13,1.625),(.16,.08,.014),.005,P)
def base():
    """24 体で共通の地面。どのモデルも最初に 1 回だけ呼ぶ"""
    rod('ground',(0,0,-.05),(0,0,0),1.12,96); rod('steel',(0,0,-.012),(0,0,.004),1.125,96)
# 大きさの枠: 惑星（半径 1）に入れたときの目安。サイトでは materials.ts の fitInBall が、1 体ごとに倍率と深さを決め直す
SCALE,LIFT,FIT_MAX=.6,-.4,.97
def finish(path=None):
    path=path or sys.argv[-1]; fit=0; top=0
    for n,b in sorted(BM.items()):
        for v in b.verts:
            x,y,z=v.co; fit=max(fit,math.sqrt((x*x+y*y)*SCALE**2+(z*SCALE+LIFT)**2)); top=max(top,z)
        me=bpy.data.meshes.new(n); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); me.materials.append(mat(n.split('.')[0])); o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o)
    tri=sum(len(p.vertices)-2 for o in bpy.data.objects for p in o.data.polygons)
    print(f'DXMODEL tris={tri} fit={fit:.3f} top={top:.2f}')
    if fit>FIT_MAX: raise SystemExit(f'大きさの枠を超えています fit={fit:.3f}（{FIT_MAX} 以下にする）')
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_texcoords=False,export_materials='EXPORT')
