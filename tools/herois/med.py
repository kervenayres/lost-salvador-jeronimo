import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=a[0])
for n in ('pele','cabelo','sobrancelha'):
    m = bpy.data.objects[n].data; v = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', v); v = v.reshape(-1,3); g = np.stack([v[:,0], v[:,2], -v[:,1]], 1)
    f=[]; [f.append(list(p.vertices)) for p in m.polygons]
    tri=[]; [tri.extend([[p[0],p[i],p[i+1]] for i in range(1,len(p)-1)]) for p in f]
    np.savez(a[1]+'/'+n+'.npz', v=g, f=np.array(tri,np.int32)); print(n, g.min(0).round(3), g.max(0).round(3))
    if n=='pele': P=g
P=P[P[:,0]>-0.55]
for y in np.arange(.02,1.74,.06):
    s=P[(abs(P[:,1]-y)<.012)&(P[:,0]>0)]
    if len(s)<3: continue
    # separa braco: maior vazio em x
    xs=np.sort(s[:,0]); g=np.diff(xs); k=g.argmax() if len(g) else 0; cut=xs[k]+g[k]/2 if g[k]>.02 else 9
    A=s[s[:,0]<cut]; B=s[s[:,0]>=cut]
    f=lambda q: '' if len(q)<3 else f"x[{q[:,0].min():.3f},{q[:,0].max():.3f}] z[{q[:,2].min():.3f},{q[:,2].max():.3f}] n{len(q)}"
    print(f"{y:.2f} {f(A)}  | {f(B)}")
