# blender -b --python tools/shrink_props.py : art-src/raw/*.glb -> public/models/*.glb
# Each model ends up 1 unit long along X, centred, standing on y=0, with a 512px texture.
import bpy, glob, math, os, mathutils
os.makedirs('public/models', exist_ok=True)
for src in sorted(glob.glob('art-src/raw/*.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.context.view_layer.objects.active = meshes[0]
    for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(meshes) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    def bounds():
        pts = [v.co for v in o.data.vertices]
        return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
    lo, hi = bounds()
    if hi[1] - lo[1] > hi[0] - lo[0]:
        o.data.transform(mathutils.Matrix.Rotation(math.pi / 2, 4, 'Z'))
        lo, hi = bounds()
    s = 1 / (hi[0] - lo[0])
    o.data.transform(mathutils.Matrix.Scale(s, 4) @ mathutils.Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    for img in bpy.data.images:
        if img.size[0] > 512: img.scale(512, 512)
    name = os.path.basename(src)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/models/' + name), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)
    lo, hi = bounds()
    print('PROP', name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'width %.2f height %.2f' % (hi[1] - lo[1], hi[2]))
