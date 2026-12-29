import numpy as np,json,sys,re; from data import *
rng=np.random.default_rng(1);B,DIM,H=6144,40,72
def fnv(s):
    h=2166136261
    for c in s.encode('utf-16-le'): h=((h^c)*16777619)&0xffffffff
    return h
def norm(t): return ' '.join(re.sub(r"[^\w\u0d00-\u0d7f\s]",' ',t.lower().replace("'",'')).split())
def feats(t):
    t=norm(t);w=t.split();F=set()
    for x in w:
        F.add(fnv('w'+x)%B);y='<'+x+'>'
        for n in(3,4):
            for i in range(len(y)-n+1): F.add(fnv(y[i:i+n])%B)
    for a,b in zip(w,w[1:]): F.add(fnv('b'+a+' '+b)%B)
    return sorted(F) or [0]
L,TR=make(26000,1);C=len(L)
TEST=[l.rstrip('\n').split('\t') for l in open('test.tsv') if l.strip()]
E=rng.normal(0,.05,(B,DIM)).astype(np.float32);W1=(rng.normal(0,1,(DIM,H))/DIM**.5).astype(np.float32);b1=np.zeros(H,np.float32);W2=(rng.normal(0,1,(H,C))/H**.5).astype(np.float32);b2=np.zeros(C,np.float32)
P=[E,W1,b1,W2,b2];M=[np.zeros_like(p) for p in P];V=[np.zeros_like(p) for p in P];st=0
FT=[feats(t) for t,_ in TR];Y=np.array([y for _,y in TR]);BS=128
def fwd(fs,drop=0):
    idx=np.concatenate(fs);ln=np.array([len(f) for f in fs]);seg=np.repeat(np.arange(len(fs)),ln);wt=(1/np.sqrt(ln)).astype(np.float32)
    m=np.ones(len(idx),np.float32)
    if drop: m=(rng.random(len(idx))>drop).astype(np.float32)/(1-drop)
    e=np.zeros((len(fs),DIM),np.float32);np.add.at(e,seg,E[idx]*m[:,None]);e*=wt[:,None];h=np.maximum(0,e@W1+b1);o=h@W2+b2;return idx,seg,wt,m,e,h,o
def acc(D): 
    o=np.vstack([fwd([feats(t)])[6] for t,_ in D]);p=np.exp(o-o.max(1,keepdims=True));p/=p.sum(1,keepdims=True);y=[L.index(k) for _,k in D];return (o.argmax(1)==y).mean(),p
EP=14
for ep in range(EP):
    pr=rng.permutation(len(TR));lr=.004*(1-ep/EP)+.0004;tl=0
    for i in range(0,len(pr)-BS+1,BS):
        j=pr[i:i+BS];idx,seg,wt,m,e,h,o=fwd([FT[k] for k in j],.25);p=np.exp(o-o.max(1,keepdims=True));p/=p.sum(1,keepdims=True);t=np.full_like(p,.04/C);t[np.arange(BS),Y[j]]+=.96;tl-=np.log(p[np.arange(BS),Y[j]]+1e-9).mean();g=(p-t)/BS;gW2=h.T@g;gb2=g.sum(0);gh=(g@W2.T)*(h>0);gW1=e.T@gh;gb1=gh.sum(0);ge=(gh@W1.T)*wt[:,None];gE=np.zeros_like(E);np.add.at(gE,idx,ge[seg]*m[:,None]);st+=1
        for q,(a,gr) in enumerate(zip(P,(gE,gW1,gb1,gW2,gb2))):
            gr=gr+1e-5*a;M[q]*=.9;M[q]+=.1*gr;V[q]*=.999;V[q]+=.001*gr*gr;a-=lr*(M[q]/(1-.9**st))/(np.sqrt(V[q]/(1-.999**st))+1e-7)
    if ep%3==0 or ep==EP-1: print(ep,round(tl/(len(pr)//BS),3),'unseen',round(float(acc(TEST)[0]),3),flush=True)
F=[l.rstrip('\n').split('\t') for l in open('fresh.tsv') if l.strip()];fa,fp=acc(F);print('FRESH',round(float(fa),3),[(t,L[q.argmax()]) for (t,k),q in zip(F,fp) if L[q.argmax()]!=k])
a,p=acc(TEST)
for (t,k),q in zip(TEST,p):
    if L[q.argmax()]!=k: print('  wrong:',t,'| wanted',k,'got',L[q.argmax()],round(float(q.max()),2))
import base64
def q8(a): s=float(np.abs(a).max())/127; return s,np.round(a/s).astype(np.int8)
out=b'';sc=[]
for a in(E,W1,b1,W2,b2): s,x=q8(a);sc.append(s);out+=x.tobytes()
open('/home/claude/play/public/engine/brain.bin','wb').write(out);json.dump(dict(B=B,D=DIM,H=H,L=L,s=sc),open('/home/claude/play/public/engine/brain.json','w'))
ref=[(t,[round(float(v),3) for v in sorted(q)[-1:]],L[q.argmax()]) for (t,_),q in zip(TEST[:12],p)];json.dump(ref,open('/tmp/ref.json','w'),ensure_ascii=False);print(len(out),'bytes',C,'meanings')
