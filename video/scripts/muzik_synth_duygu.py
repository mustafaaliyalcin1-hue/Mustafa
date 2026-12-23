# DUYGU-OKU tanıtım müziği: sakin müzik kutusu + yumuşak yastık, 76 BPM, Re majör. Tamamı sentez, örnek ses yok.
# python3 muzik_synth_duygu.py cikti.wav [süre]
import numpy as np, wave, sys
SR=44100; BPM=76; b=60/BPM; bar=4*b; DUR=float(sys.argv[2]) if len(sys.argv)>2 else 44.0
N=int(SR*(DUR+4)); L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(3)
f=lambda n:440*2**((n-69)/12)
def ekle(s,at,g=1,pan=0):
    i=int(at*SR); j=min(N,i+len(s))
    if 0<=i<N: L[i:j]+=s[:j-i]*g*np.sqrt((1-pan)/2); R[i:j]+=s[:j-i]*g*np.sqrt((1+pan)/2)
def kutu(n,g=1): # müzik kutusu dili: uyumsuz üst kısmiler çabuk söner
    t=np.arange(int(SR*2.6))/SR; w=f(n); s=sum(a*np.sin(2*np.pi*w*k*t)*np.exp(-t*d) for k,a,d in ((1,1,2.1),(2.0,.28,3.4),(3.01,.16,6),(5.4,.09,13),(8.9,.04,24)))
    return s*np.minimum(1,t/.003)*g
def yastik(n,d):
    t=np.arange(int(SR*d))/SR; s=sum(np.sin(2*np.pi*f(n)*(1+e)*t+p)*a for e,p,a in ((-.0016,0,.5),(.0016,1,.5))); s+=.22*np.sin(2*np.pi*f(n)*2*t+.4*np.sin(2*np.pi*.2*t))
    return s*np.sin(np.pi*np.clip(t/d,0,1))**.7
def bas(n,d):
    t=np.arange(int(SR*d))/SR; return (np.sin(2*np.pi*f(n)*t)+.18*np.sin(4*np.pi*f(n)*t))*np.minimum(1,t/.03)*np.exp(-t*.75)
# Bm7  Gmaj7  D/F#  A  ... sonunda G  A  D
ak=[[62,66,69,73],[59,62,66,69],[55,59,62,66],[57,61,64,69]]; bs=[38,35,31,33]
ez=[[81,None,78,None,76,78,None,None],[74,None,78,None,81,None,None,83],[83,None,81,None,78,None,74,None],[76,None,None,78,76,None,73,None],
    [81,None,85,None,86,None,81,None],[78,None,None,81,78,None,74,None],[79,None,78,None,74,None,71,None],[73,None,76,None,81,None,None,None]]
nb=int(np.ceil(DUR/bar))
for i in range(nb):
    t0=i*bar; son=i>=nb-2; c=ak[0] if son else ak[i%4]
    for k,n in enumerate(c): ekle(yastik(n-12,bar*1.5),t0-.35 if i else 0,.05*min(1,.5+i*.12),(-.6,.5,-.2,.6)[k]); 
    if i>=2: ekle(bas(38 if son else bs[i%4],bar),t0,.17); 
    if i>=4 and not son: ekle(bas(bs[i%4]+12,b*2),t0+2.5*b,.07)
    if i>=1: # kırık akor
        for q in range(8):
            if son and q>4: break
            n=c[[0,2,1,3,2,1,3,2][q]]+(12 if i%2 and q==6 else 0); ekle(kutu(n,.07 if i<4 else .085),t0+q*b/2+rng.normal(0,.006),1,(-.45,.4)[q%2])
    if i>=2 and not son:
        for q,n in enumerate(ez[i%8]):
            if n: ekle(kutu(n,.17+rng.normal(0,.012)),t0+q*b/2+rng.normal(0,.007),1,.08)
    if son and i==nb-2:
        for q,n in enumerate((74,78,81,86)): ekle(kutu(n,.16),t0+q*b/2*1.12,1,.05)
def yanki(x,sd): # yayılı oda: üstel sönen gürültü
    r=np.random.default_rng(sd); m=int(SR*2.6); t=np.arange(m)/SR; h=r.standard_normal(m)*np.exp(-t*2.5)*np.minimum(1,t/.02); h=np.convolve(h,np.ones(6)/6,'same'); h/=np.sqrt((h**2).sum()); n=len(x)+m; return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:len(x)]
o=np.stack([L+.34*yanki(L*.7+R*.3,1),R+.34*yanki(R*.7+L*.3,2)],1)[:int(SR*DUR)]; n=len(o); t=np.arange(n)/SR
o*=(np.minimum(1,t/.4)*np.clip((DUR-t)/2.5,0,1)**1.3)[:,None]; o/=np.abs(o).max()/.86
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o*32767).astype('<i2').tobytes()); w.close()
