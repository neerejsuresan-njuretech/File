"""Turns what MapAnything saw (one depth picture per photo) into one light, upright, true-size building model for True City.
fuse(views, out.glb): views = list of dicts with img (H,W,3 uint8), depth (H,W metres, 0 = nothing), K (3x3), pose (4x4 camera-to-world, OpenCV)."""
import numpy as np, open3d as o3d, json
def level(M, ups):
    """the ground is found as the lowest large flat surface facing the average 'up' of the cameras"""
    up=np.mean(ups,0);up/=np.linalg.norm(up);P=M.sample_points_uniformly(30000);P.estimate_normals();best=None;Q=P
    for _ in range(5):
        if len(Q.points)<800: break
        pl,ix=Q.segment_plane(.06,3,800);n=np.array(pl[:3]);n/=np.linalg.norm(n);n=n if n@up>0 else -n
        if n@up>.94 and len(ix)>600:
            h=np.median(np.asarray(Q.points)[ix]@up)
            if best is None or h<best[0]: best=(h,n)
        Q=Q.select_by_index(ix,invert=True)
    return best[1] if best is not None else up
def fuse(views,out,voxel=.05,tris=40000,far=40.):
    c=o3d.core;V=o3d.t.geometry.VoxelBlockGrid(('tsdf','weight','color'),(c.float32,c.float32,c.float32),((1),(1),(3)),voxel,16,60000);ups,cams=[],[]
    for v in views:
        K,E=c.Tensor(v['K'].astype(np.float64)),c.Tensor(np.linalg.inv(v['pose']).astype(np.float64));d=o3d.t.geometry.Image(c.Tensor(np.ascontiguousarray(v['depth'].astype(np.float32))));I=o3d.t.geometry.Image(c.Tensor(np.ascontiguousarray(v['img'].astype(np.float32)/255)))
        b=V.compute_unique_block_coordinates(d,K,E,1.0,far);V.integrate(b,d,I,K,E,1.0,far);ups.append(-v['pose'][:3,1]);cams.append(v['pose'][:3,3])
    M=V.extract_triangle_mesh(weight_threshold=min(2.,len(views)*.5)).to_legacy()
    # keep the large pieces, drop floating crumbs
    lab,n,_=M.cluster_connected_triangles();lab,n=np.asarray(lab),np.asarray(n);M.remove_triangles_by_mask(n[lab]<max(60,.02*n.max()));M.remove_unreferenced_vertices()
    if len(M.triangles)>tris: M=M.simplify_quadric_decimation(tris)
    M.remove_degenerate_triangles();M.remove_unreferenced_vertices()
    up=level(M,ups);mid=np.asarray(M.vertices).mean(0);f=np.mean(cams,0)-mid;f-=up*(f@up);f/=np.linalg.norm(f);R=np.stack([np.cross(up,f),up,f]) # x right, y up, z towards the photographer
    p=(np.asarray(M.vertices)-mid)@R.T;p[:,1]-=np.percentile(p[:,1],8);M.vertices=o3d.utility.Vector3dVector(p)
    # the road and yard come from the game: keep what stands up from the ground, and put its middle at zero
    t=np.asarray(M.triangles);M.remove_triangles_by_mask((p[t][:,:,1]<.14).all(1));M.remove_unreferenced_vertices();lab,n,_=M.cluster_connected_triangles();lab,n=np.asarray(lab),np.asarray(n);M.remove_triangles_by_mask(n[lab]<max(60,.02*n.max()));M.remove_unreferenced_vertices()
    p=np.asarray(M.vertices).copy();q=p[p[:,1]>1];lo,hi=np.percentile(q,1,0),np.percentile(q,99,0);p[:,0]-=(lo[0]+hi[0])/2;p[:,2]-=(lo[2]+hi[2])/2;M.vertices=o3d.utility.Vector3dVector(p);M.compute_vertex_normals()
    import trimesh
    c=(np.clip(np.asarray(M.vertex_colors),0,1)*255).astype(np.uint8);T=trimesh.Trimesh(p,np.asarray(M.triangles),vertex_normals=np.asarray(M.vertex_normals),vertex_colors=np.c_[c,np.full(len(c),255,np.uint8)],process=False);T.export(out)
    s=np.ptp(p,0);print(f'{out}: {len(T.faces)} triangles, {s[0]:.1f} m wide, {s[1]:.1f} m high, {s[2]:.1f} m deep');return s
