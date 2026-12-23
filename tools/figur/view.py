"""Schnellansicht mit Blender (Cycles auf der CPU)."""
import bpy,numpy as np,math
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.threads_mode='AUTO'
    try:s.cycles.use_denoising=True
    except Exception:pass
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.62,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7;return s
def mesh(name,V,F,col=(.8,.6,.5),smooth=True,rough=.6):
    m=bpy.data.meshes.new(name);m.from_pydata(np.asarray(V).tolist(),[],[list(map(int,f)) for f in F]);m.update()
    if smooth:m.shade_smooth()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);mt=bpy.data.materials.new(name);mt.use_nodes=True;b=mt.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;m.materials.append(mt);return o
def light(p,e,size=1.5,t=(0,1.2,0)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=size;o=bpy.data.objects.new('l',l);o.location=p;aim(o,t);bpy.context.collection.objects.link(o)
def aim(o,t):
    from mathutils import Vector,Matrix
    z=(Vector(o.location)-Vector(t)).normalized();x=Vector((0,1,0)).cross(z).normalized();y=z.cross(x);o.rotation_mode='QUATERNION';o.rotation_quaternion=Matrix((x,y,z)).transposed().to_quaternion()
def shot(p,t,fn,w=600,h=900,fov=30,samples=24):
    s=bpy.context.scene;c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle_y=math.radians(fov);o=bpy.data.objects.new('c',c);o.location=p;aim(o,t);bpy.context.collection.objects.link(o);s.camera=o;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=samples;s.render.filepath=fn;s.view_settings.view_transform='Standard';bpy.ops.render.render(write_still=True)
