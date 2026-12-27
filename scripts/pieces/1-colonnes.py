import bpy,sys,math,random
from mathutils import Vector
a=sys.argv[1:];samples=int(a[0]);W=1800;seul=a[1:]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def metal(n,col,rough):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=1
    tc=t.nodes.new('ShaderNodeTexCoord');oi=t.nodes.new('ShaderNodeObjectInfo');ad=t.nodes.new('ShaderNodeVectorMath');ad.operation='ADD'
    t.links.new(tc.outputs['Object'],ad.inputs[0]);t.links.new(oi.outputs['Location'],ad.inputs[1])
    no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5;no.inputs['Detail'].default_value=9;t.links.new(ad.outputs[0],no.inputs['Vector'])
    r=t.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.3;r.inputs['From Max'].default_value=.72;r.inputs['To Min'].default_value=rough-.1;r.inputs['To Max'].default_value=rough+.2;t.links.new(no.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Roughness'])
    c=t.nodes.new('ShaderNodeValToRGB');c.color_ramp.elements[0].position=.32;c.color_ramp.elements[0].color=tuple(x*.8 for x in col)+(1,);c.color_ramp.elements[1].position=.6;c.color_ramp.elements[1].color=col+(1,);t.links.new(no.outputs[0],c.inputs[0]);t.links.new(c.outputs[0],b.inputs['Base Color'])
    n2=t.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=60;t.links.new(ad.outputs[0],n2.inputs['Vector']);bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.06;t.links.new(n2.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal']);return m
brass=metal('brass',(.83,.56,.2),.27);nick=metal('nick',(.72,.69,.64),.27);cop=metal('cop',(.72,.33,.18),.3);dark=metal('dark',(.2,.19,.19),.36)
R=.5;H=.1
def lathe(prof,reed,mat):
    n=120;v=[];f=[]
    for i in range(n):
        q=i/n*2*math.pi
        for (r,z,e) in prof:
            rr=r-(.007 if(reed and e and i%2) else 0);v.append((rr*math.cos(q),rr*math.sin(q),z))
    k=len(prof)
    for i in range(n):
        for j in range(k-1):
            a_,b_=i*k+j,((i+1)%n)*k+j;f.append((a_,b_,b_+1,a_+1))
    me=bpy.data.meshes.new('c');me.from_pydata(v,[],f);me.materials.append(mat);me.update()
    for p in me.polygons:p.use_smooth=True
    return me
ring=[(0.001,.012,0),(R-.075,.012,0),(R-.06,0,0),(R-.012,0,0),(R,.01,1),(R,H-.01,1),(R-.012,H,0),(R-.06,H,0),(R-.075,H-.013,0),(.33,H-.013,0),(.001,H-.013,0)]
core=[(.335,H-.0135,0),(.33,H-.006,0),(.315,H-.004,0),(.001,H-.004,0)]
def kind(m1,m2):
    a_=lathe(ring,True,m1);b_=lathe(core,False,m2);c=bpy.data.curves.new('e','FONT');c.body='€';c.size=.44;c.extrude=.006;c.bevel_depth=.004;c.align_x='CENTER';c.align_y='CENTER';c.materials.append(m2);return a_,b_,c
K=[kind(brass,nick),kind(nick,nick),kind(cop,cop),kind(dark,dark)]
random.seed(11)
def coin(x,y,z,k,top,tilt=(0,0),rz=None):
    e=bpy.data.objects.new('p',None);S.collection.objects.link(e);e.location=(x,y,z);e.rotation_euler=(tilt[0],tilt[1],random.uniform(-.6,.6) if rz is None else rz)
    for i,d in enumerate(K[k] if top else K[k][:1]):
        o=bpy.data.objects.new('m',d);S.collection.objects.link(o);o.parent=e
        if i==2:o.location=(0,0,H-.004)
def col(x,y,n,k):
    for i in range(n):coin(x+random.gauss(0,.013),y+random.gauss(0,.013),i*H,k,i==n-1)
# sol
m=bpy.data.materials.new('sol');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.93,.60,.40,1);b.inputs['Roughness'].default_value=.8
no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=140;bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.05;t.links.new(no.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=120);SOL=bpy.context.object;SOL.data.materials.append(m)
def area(loc,tgt,sx,sy,e,c):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
l=bpy.data.lights.new('s','SUN');l.energy=4.2;l.angle=.035;l.color=(1,.94,.85);o=bpy.data.objects.new('s',l);S.collection.objects.link(o);o.rotation_euler=(Vector((0,0,0))-Vector((-9,5,5.6))).to_track_quat('-Z','Y').to_euler()
area((0,-14,10),(0,0,.4),16,3,500,(.95,.97,1))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.74,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;c.lens=88
co.location=(.58,-37,12.2);tg=Vector((.58,0,1.25));co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler();c.dof.use_dof=True;c.dof.focus_distance=(tg-co.location).length;c.dof.aperture_fstop=.9
S.render.engine='CYCLES';S.cycles.samples=samples;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.render.resolution_x=W;S.render.resolution_y=int(W*.36);S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35

import os
S.render.use_border=True;S.render.use_crop_to_border=True
def bord(u0,u1):
    S.render.border_min_x=.5+u0/15.96;S.render.border_max_x=.5+u1/15.96;S.render.border_min_y=.025;S.render.border_max_y=.571
def vide():
    for o in list(S.collection.objects):
        if o.name.startswith(('p','m')) :bpy.data.objects.remove(o)
def rendre(n,visible):
    f='spr/'+n+'.png'
    S.render.filepath=f;bpy.ops.render.render(write_still=True)
noms=['or','argent','cuivre','sombre']
SOL_C=bpy.context.scene.collection
def pile(n,k,x=.58,cam=True):
    av=set(S.collection.objects);col(x,0,n,k)
    for o in set(S.collection.objects)-av:o.visible_camera=cam
jobs=[('ombre',0,n,0,0) for n in range(1,11)]
for k in range(4):
    for n in range(1,11):
        jobs.append(('tete',k,n,0,0))
        if k<3 or n<10:jobs.append(('suite',k,n,1,0))
    for v in range(1,3 if k==0 else 2):jobs.append(('suite',k,10,1,v))
for t,k,n,vois,v in jobs:
    nom=f"ombre-{n}" if t=='ombre' else f"{noms[k]}-{n}-{t}"+("bc"[v-1] if v else "")
    if seul and nom not in seul:continue
    if os.path.exists('spr/'+nom+'.png'):continue
    vide();random.seed(hash((k,n,v,vois))%9999)
    pile(n,k,cam=t!='ombre')
    if vois:pile(10,k,.58-1.09,False)
    SOL.visible_camera=t=='ombre';S.render.film_transparent=t!='ombre';S.render.image_settings.color_mode='RGB' if t=='ombre' else 'RGBA'
    bord(-.75,2.55) if t=='ombre' else bord(-.6,.6)
    rendre(nom,1)
