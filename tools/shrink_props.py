# blender -b --python tools/shrink_props.py : art-src/raw/*.glb -> public/models/*.glb
# Each model ends up 1 unit long along X, centred, standing on y=0, with a 512px texture.
import bpy, glob, math, os, sys, mathutils
os.makedirs('public/models', exist_ok=True)
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for src in sorted(glob.glob('art-src/raw/*.glb') + glob.glob('art-src/raw/*/model.fbx')):
    name = os.path.basename(src) if src.endswith('.glb') else os.path.basename(os.path.dirname(src)) + '.glb'
    if only and name[:-4] not in only: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if src.endswith('.glb'):
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
    else:  # FBX: give every mesh one plain material with the colour texture
        bpy.ops.import_scene.fbx(filepath=os.path.abspath(src))
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(os.path.abspath(os.path.join(os.path.dirname(src), 'color.png')))
        mat.node_tree.links.new(tex.outputs['Color'], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        for o in bpy.context.scene.objects:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(mat)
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
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris > 3300:  # hundreds can be parked at once, so keep each one light
        mod = o.modifiers.new('decimate', 'DECIMATE')
        mod.ratio = 3000 / tris
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # Only the colour texture is used: dropping the other maps keeps the files small.
    for m in o.data.materials:
        if not m or not m.use_nodes: continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf: continue
        for key in ('Normal', 'Metallic', 'Roughness', 'Emission Color'):
            for link in list(bsdf.inputs[key].links): m.node_tree.links.remove(link)
        bsdf.inputs['Metallic'].default_value = 0.1
        bsdf.inputs['Emission Strength'].default_value = 0
    for img in bpy.data.images:
        if img.size[0] > 512: img.scale(512, 512)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/models/' + name), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)
    lo, hi = bounds()
    # Medium and Low quality: fewer triangles and a quarter of the texture. Weld the split edges first, or the cut tears holes.
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=max(o.dimensions) * 1e-4)
    bm.to_mesh(o.data); bm.free()
    mod = o.modifiers.new('low', 'DECIMATE')
    mod.ratio = 1400 / max(1400, sum(len(p.vertices) - 2 for p in o.data.polygons))
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for img in bpy.data.images:
        if img.size[0] > 256: img.scale(256, 256)
    os.makedirs('public/models/low', exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/models/low/' + name), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=80)
    print('PROP', name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'width %.2f height %.2f' % (hi[1] - lo[1], hi[2]))
