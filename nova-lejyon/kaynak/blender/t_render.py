import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_monkey_add(); m=bpy.context.object
bpy.ops.object.modifier_add(type='SUBSURF'); bpy.ops.object.shade_smooth()
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(cam); cam.location=(0,-4,0.5); cam.rotation_euler=(1.45,0,0)
l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); bpy.context.scene.collection.objects.link(l); l.rotation_euler=(0.8,0.2,0.5)
s=bpy.context.scene; s.camera=cam; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=16; s.render.resolution_x=320; s.render.resolution_y=240; s.render.filepath='/home/user/blender/out/t.png'
import os; os.makedirs('/home/user/blender/out',exist_ok=True)
bpy.ops.render.render(write_still=True); print('OK', bpy.app.version_string)
