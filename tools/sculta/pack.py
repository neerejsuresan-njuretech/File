import json,struct,base64,numpy as np
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
out={}
for n in ['ac','tank','dish','grille','meter','rail']:
    b=open(n+'.glb','rb').read();l=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+l]);B=b[28+l:]
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);k=NC[a['type']];assert 'byteStride' not in v or v['byteStride']==k*np.dtype(CT[a['componentType']]).itemsize
        return np.frombuffer(B,CT[a['componentType']],a['count']*k,o).reshape(-1,k)
    P,N,C,I=[],[],[],[];base=0
    def walk(i,M):
        global base
        q=J['nodes'][i];m=np.eye(4)
        if 'matrix' in q:m=np.array(q['matrix']).reshape(4,4).T
        else:
            if 'rotation' in q:
                x,y,z,w=q['rotation'];m[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
            if 'scale' in q:m[:3,:3]=m[:3,:3]*np.array(q['scale'])
            if 'translation' in q:m[:3,3]=q['translation']
        M=M@m
        if 'mesh' in q:
            for p in J['meshes'][q['mesh']]['primitives']:
                v=acc(p['attributes']['POSITION'])@M[:3,:3].T+M[:3,3];ix=acc(p['indices']).ravel()
                c=J['materials'][p['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3] if 'material' in p else [1,1,1]
                # flat facets under 35 degrees are smoothed, others stay sharp
                T=v[ix].reshape(-1,3,3);fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ln=np.linalg.norm(fn,axis=1,keepdims=True);ok=ln[:,0]>1e-12;T=T[ok];fn=fn[ok];u=fn/ln[ok]
                key=np.round(T.reshape(-1,3),4);_,g=np.unique(key,axis=0,return_inverse=True);g=g.ravel();F=np.repeat(np.arange(len(T)),3);by={}
                for k,(a,f) in enumerate(zip(g,F)):by.setdefault(a,[]).append(f)
                nn=np.array([sum((fn[h] for h in by[a] if u[h]@u[f]>.8),np.zeros(3)) for a,f in zip(g,F)]);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
                P.append(T.reshape(-1,3));N.append(nn);C.append(np.tile(c,(len(T)*3,1)))
        for k in q.get('children',[]):walk(k,M)
    for r in J['scenes'][J.get('scene',0)]['nodes']:walk(r,np.eye(4))
    A=np.hstack([np.round(np.vstack(P),4),np.round(np.vstack(N)*127),np.round(np.vstack(C)*255)]);U,ix=np.unique(A,axis=0,return_inverse=True);ix=ix.ravel();s=np.abs(U[:,:3]).max()
    out[n]=dict(s=float(s),v=len(U),p=base64.b64encode(np.round(U[:,:3]/s*32767).astype('<i2').tobytes()).decode(),n=base64.b64encode(U[:,3:6].astype('i1').tobytes()).decode(),c=base64.b64encode(U[:,6:].astype('u1').tobytes()).decode(),i=base64.b64encode(ix.astype('<u2').tobytes()).decode())
    print(n,len(U),len(ix)//3,U[:,:3].min(0),U[:,:3].max(0))
json.dump(out,open('/home/claude/play/public/assets/fit.json','w'))
