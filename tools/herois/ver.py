"""render rapido: blender -b --factory-startup --python ver.py -- arquivo.blend saida.png cx cy cz dist az el [w h]"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
with bpy.data.libraries.load(a[0]) as (f, t): t.scenes = [f.scenes[0]]
s = t.scenes[0]; bpy.context.window.scene = s
c = Vector(map(float, a[2:5])); dist, az, el = map(float, a[5:8]); az, el = math.radians(az), math.radians(el)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 60; s.collection.objects.link(cam); s.camera = cam
cam.location = c + dist * Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.light = 'STUDIO'; s.display.shading.show_cavity = True
s.render.resolution_x, s.render.resolution_y = (int(a[8]), int(a[9])) if len(a) > 9 else (700, 900)
s.render.filepath = a[1]; bpy.ops.render.render(write_still=True, scene=s.name)
