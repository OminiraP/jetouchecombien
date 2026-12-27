import numpy as np
from PIL import Image
T=np.array([249,205,174.])
for q in('passer','vrac'):
    i=np.array(Image.open(f'g_{q}.png').convert('RGB')).astype('float32');h,w=i.shape[:2]
    Y,X=np.mgrid[0:h,0:w]/np.array([h,w])[:,None,None]
    m=(X<.03)|((X>.975)&(Y<.4))|(Y<.05)&(X<.55)|(Y>.94)
    F=lambda x,y:np.stack([np.ones(x.size),x,y,x*y,x*x,y*y],1)
    for c in range(3):i[...,c]*=T[c]/(F(X.ravel(),Y.ravel())@np.linalg.lstsq(F(X[m],Y[m]),i[...,c][m],rcond=None)[0]).reshape(h,w)
    a=np.clip(np.minimum(np.minimum(np.arange(h),h-1-np.arange(h))[:,None]/45,np.minimum(np.arange(w),w-1-np.arange(w))[None]/40),0,1)[...,None]
    o=Image.fromarray(np.clip(i*a+T*(1-a),0,255).astype('uint8'));o.save(f'up/pieces/guide-{q}.webp',quality=82,method=6);o.save(f'n_{q}.png')
