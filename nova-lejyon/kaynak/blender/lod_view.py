# render LOD meshes (game-frame npz with v,f[,n]) with optional wireframe overlay
import sys, numpy as np, bpy
sys.path.insert(0, '/home/user/blender')
import rlib
args = sys.argv[sys.argv.index('--') + 1:]
files = args[0].split(',')
out = args[1]
wire = len(args) > 2 and args[2] == 'wire'
rlib.reset(); rlib.setup(res=(1500, 900), samples=20)
objs = []
for i, fn in enumerate(files):
    d = np.load(fn)
    n = d['n'] if 'n' in d.files else None
    mi = d['mat'] if 'mat' in d.files else np.zeros(len(d['f']), int)
    ob = rlib.add_mesh(f'm{i}', d['v'], d['f'], mat_idx=mi, normals=n)
    objs.append(ob)
if wire:
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree
        b = nt.nodes.get('Principled BSDF')
        if b is None: continue
        wf = nt.nodes.new('ShaderNodeWireframe'); wf.inputs[0].default_value = 0.0012; wf.use_pixel_size = False
        mix = nt.nodes.new('ShaderNodeMixRGB')
        col = b.inputs['Base Color'].default_value[:]
        mix.inputs[1].default_value = col; mix.inputs[2].default_value = (0.02, 0.02, 0.03, 1)
        nt.links.new(wf.outputs[0], mix.inputs[0]); nt.links.new(mix.outputs[0], b.inputs['Base Color'])
n = len(objs)
for i, ob in enumerate(objs):
    ob.location = ((i - (n - 1) / 2) * 1.45, 0, 0)
    ob.rotation_euler = (0, 0, np.radians(25))
rlib.camera((0, -10, 0.95), (0, 0, 0.95), ortho=max(2.2, n * 1.5))
rlib.render(out)
