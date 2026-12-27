import numpy as np,glob,os,sys
from PIL import Image
out=sys.argv[1];os.makedirs(out,exist_ok=True);T=np.array([249,205,174.])
tot=0
for f in sorted(glob.glob('spr/*.png')):
    n=os.path.basename(f)[:-4];im=Image.open(f)
    if n.startswith('ombre'):
        i=np.array(im.convert('RGB')).astype('float32');h,w=i.shape[:2]
        # fond : plan ajuste sur les bords (sans la zone d'ombre)
        Y,X=np.mgrid[0:h,0:w];m=(Y<110)|(Y>290)|(X<20);A=np.stack([np.ones(m.sum()),X[m],Y[m],X[m]*Y[m],Y[m]**2.],1)
        B=np.stack([np.ones(h*w),X.ravel(),Y.ravel(),(X*Y).ravel(),Y.ravel()**2.],1)
        bg=np.stack([(B@np.linalg.lstsq(A,i[m][:,c],rcond=None)[0]).reshape(h,w) for c in range(3)],2)
        q=i/bg
        d=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y))
        q=1-(1-np.minimum(q,1))*np.clip(d/16,0,1)[...,None]
        q=np.minimum(1,q/.975)
        r=np.clip(T*q*1.0+np.where(q>=1,5,0),0,255).astype('uint8')
        Image.fromarray(r).crop((0,60,w,300)).save(f'{out}/{n}.webp',quality=82,method=6)
    else:
        im.crop((6,20,132,210)).save(f'{out}/{n}.webp',quality=80,method=6,alpha_quality=80)
    tot+=os.path.getsize(f'{out}/{n}.webp')
print(tot,len(glob.glob(out+'/*')))
