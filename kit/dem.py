import math,io,urllib.request,numpy as np,os,json
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
Z=10; LA0,LA1,LO0,LO1=8.0,13.0,74.5,78.0; S=360
tx=lambda lo:(lo+180)/360*2**Z
ty=lambda la:(1-math.log(math.tan(math.radians(la))+1/math.cos(math.radians(la)))/math.pi)/2*2**Z
X=range(int(tx(LO0)),int(tx(LO1))+1); Y=range(int(ty(LA1)),int(ty(LA0))+1)
def get(k):
    x,y=k
    for _ in range(4):
        try:
            a=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=30).read())).convert('RGB')).astype(np.float32); return k,a[...,0]*256+a[...,1]+a[...,2]/256-32768
        except Exception as e: err=e
    raise err
M=np.zeros((len(Y)*256,len(X)*256),np.float32)
with ThreadPoolExecutor(8) as ex:
    for (x,y),a in ex.map(get,[(x,y) for x in X for y in Y]): M[(y-Y[0])*256:(y-Y[0]+1)*256,(x-X[0])*256:(x-X[0]+1)*256]=a
la=LA0+np.arange(int((LA1-LA0)*S)+1)/S; lo=LO0+np.arange(int((LO1-LO0)*S)+1)/S
px=(np.array([tx(v) for v in lo])-X[0])*256-.5; py=(np.array([ty(v) for v in la])-Y[0])*256-.5
ix=np.clip(px.astype(int),0,M.shape[1]-2); iy=np.clip(py.astype(int),0,M.shape[0]-2); fx=(px-ix)[None,:]; fy=(py-iy)[:,None]
G=(M[np.ix_(iy,ix)]*(1-fx)+M[np.ix_(iy,ix+1)]*fx)*(1-fy)+(M[np.ix_(iy+1,ix)]*(1-fx)+M[np.ix_(iy+1,ix+1)]*fx)*fy
G=np.clip(np.round(G),-20,3000).astype(int); os.makedirs('out/dem',exist_ok=True); n=S//2; tot=0
for j in range(int((LA1-LA0)*2)):
    for i in range(int((LO1-LO0)*2)):
        a=G[j*n:(j+1)*n+1,i*n:(i+1)*n+1]+100
        if a.max()<=101: continue
        im=np.zeros(a.shape+(3,),np.uint8); im[...,0]=a>>8; im[...,1]=a&255; p=f'out/dem/{j}_{i}.png'; Image.fromarray(im).save(p,optimize=True); tot+=os.path.getsize(p)
at=lambda A,O:int(G[round((A-LA0)*S),round((O-LO0)*S)])
print('RESULT dem',G.shape,'max',G.max(),'bytes',tot,'files',len(os.listdir('out/dem')),'Munnar',at(10.088,77.06),'Kochi',at(9.97,76.28),'Anamudi',G[round((10.17-LA0)*S)-6:round((10.17-LA0)*S)+6,round((77.06-LO0)*S)-6:round((77.06-LO0)*S)+6].max())
