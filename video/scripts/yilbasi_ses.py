# 2026 -> 2027 animasyonunun müziği ve efektleri (tamamen kodla üretilir). python3 scripts/yilbasi_ses.py
# 'yumusak' eki: 3B soft sürümün müziği (vuruşlar kısık, tizler törpülü, yankı bol) -> muzik-yumusak.wav
import numpy as np, wave, os, sys
SOFT='yumusak' in sys.argv; Y=lambda g,k: g*k if SOFT else g
SR=44100; N=SR*60; rng=np.random.default_rng(7)
L=np.zeros(N+SR*6); R=L.copy(); WL=L.copy(); WR=L.copy()
S={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    b=S[n[0]]+(1 if '#' in n else -1 if 'b' in n else 0)
    return 440*2**((b+12*(int(n[-1])+1)-69)/12)
def put(s,t,g=1,pan=0,wet=.3):
    i=int(t*SR); e=min(len(L),i+len(s)); s=s[:e-i]*g
    a=(pan+1)*np.pi/4; l,r=np.cos(a),np.sin(a)
    L[i:e]+=s*l; R[i:e]+=s*r; WL[i:e]+=s*l*wet; WR[i:e]+=s*r*wet
def T(d): return np.arange(int(d*SR))/SR
def box(f,d=2.2):
    t=T(d); s=sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in((1,1,2.6),(2,.35,4),(3.01,.22,7),(5.4,.12,14)))
    return s*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.05)
def pluck(f,d=1.1):
    t=T(d); return sum(np.sin(2*np.pi*f*m*t)/m**1.5*np.exp(-t*(3+m*1.5)) for m in range(1,7))*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.05)
def pad(f,d,br=6):
    t=T(d); s=0
    for de in(-.0035,0,.0035):
        ph=rng.random()*6
        s=s+sum(np.sin(2*np.pi*f*(1+de)*m*t+ph*m+.25*np.sin(2*np.pi*4.6*t))/m**1.9 for m in range(1,br))
    return s/3*np.minimum(1,t/.45)*np.minimum(1,(d-t)/.5)
def bell(f,d=5):
    t=T(d); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in((.5,.5,.6),(1,1,.9),(1.19,.5,1.2),(1.5,.3,1.6),(2,.45,2),(2.74,.25,3),(4.1,.12,5)))*np.minimum(1,t/.003)*np.minimum(1,(d-t)/.2)
def noise(d,lo,hi):
    n=int(d*SR); X=np.fft.rfft(rng.normal(size=n)); f=np.fft.rfftfreq(n,1/SR)
    X*=1/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1))**4)); s=np.fft.irfft(X,n); return s/np.abs(s).max()
CH={'F':('F2','A3 C4 F4'),'Dm':('D2','A3 D4 F4'),'Bb':('B2b','B3b D4 F4'),'C':('C2','G3 C4 E4'),'Am':('A2','A3 C4 E4'),'Gm':('G2','B3b D4 G4'),'C7':('C2','B3b C4 E4')}
fix=lambda n:n[0]+'b'+n[1] if n.endswith('b') and len(n)==3 else n
prog='F Dm Bb C F Am Bb F Gm Bb C7 Dm Bb F C7 F Dm Bb C C7 Bb Bb Gm C7 C7 F Bb C7 F F'.split()
mel=['A5:2 G5:1','F5:3','D5:1 F5:1 A5:1','G5:3',
 'C5:.5 F5:.5 A5:1 C6:1','E5:.5 A5:.5 C6:1 B5b:1','D6:1 C6:1 B5b:1','A5:1 C6:1 F5:1','G5:.5 A5:.5 B5b:1 D6:1','F6:1 D6:1 B5b:1','E5:1 G5:1 C6:1',
 'A5:2 F5:1','D5:1 F5:1 G5:1','A5:2 C5:1','E5:1 G5:1 B5b:1',
 'A5:3','F5:1 A5:1 D6:1','C6:1 B5b:1 F5:1','G5:2 E5:1','G5:1 C6:2',
 '','','','','',
 'F5:.5 A5:.5 C6:1 F6:1','D6:1 F6:1 D6:1','E6:1 G6:1 C6:1','F6:1 C6:1 A5:1','F6:3']
Q=2/3
for b,(c,m) in enumerate(zip(prog,mel)):
    t0=b*2.; ba,ch=CH[c]; ch=[fix(x) for x in ch.split()]
    run=4<=b<11; cd=20<=b<25; fin=b>=25
    lvl=.05+.03*fin+(.012*(b-19) if cd else 0)
    for x in ch: put(pad(hz(x),2.5,9 if fin or cd else 5),t0,lvl,(hz(x)-300)/400,.5)
    put(pad(hz(fix(ba)),2.5,5),t0,lvl*1.3,0,.2)
    if not cd and b<29:
        put(pluck(hz(fix(ba))*2),t0,.26 if run or fin else .15,-.1,.15)
        for k in(1,2):
            for x in ch: put(pluck(hz(x),.7),t0+k*Q,.07 if run or fin else .035,.25,.2)
    p=0
    for n in m.split():
        a,d=n.split(':'); f=hz(fix(a)); put(box(f),t0+p*Q,.2,.15,.45)
        if fin: put(box(f/2),t0+p*Q,.13,-.3,.45); put(pad(f,float(d)*Q+.3,5),t0+p*Q,.06,-.2,.5)
        p+=float(d)
# geri sayım: tik + yükselen notalar
up='C5 D5 E5 F5 G5 A5 B5b C6 D6 E6'.split()
for i,n in enumerate(up):
    t=40.+i; f=hz(fix(n)); put(box(f),t,.16+.012*i,0,.5); put(box(f*1.5),t+.5,.05,.4,.5)
    put(noise(.05,1500,6000)*np.exp(-T(.05)*90),t,Y(.35,.3),-.2,.2); put(noise(.04,900,3500)*np.exp(-T(.04)*110),t+.5,Y(.18,.25),.2,.2)
    d=T(.5); put(np.sin(2*np.pi*(55*d+9*(1-np.exp(-d*18))/2))*np.exp(-d*9),t,Y(.25+.03*i,.35),0,.1)
r=noise(2.5,300,5000)*(T(2.5)/2.5)**3; put(r,47.5,Y(.18,.45),0,.4)
# gece yarısı çanı ve havai fişekler (zamanlar Yilbasi.tsx FISEK ile aynı)
for t in(50,52,54,56): put(bell(hz('F4')),t,.3 if t==50 else .16,-.3,.5)
for i,t in enumerate([50.0,50.7,51.3,52.0,52.7,53.3,54.0,54.7,55.3,56.0,56.8,57.6]):
    pan=rng.uniform(-.7,.7); d=T(1.6)
    put(noise(1.6,25,420)*np.exp(-d*5),t,Y(.34,.38),pan,.5)
    c=noise(1.6,2500,9000)*(rng.random(len(d))>.9985).cumsum().__mod__(2)*np.exp(-d*2.6); put(c,t+.15,Y(.05,.4),pan,.4)
    if i: w=T(.5); put(np.sin(2*np.pi*(700*w+900*w*w))*np.sin(np.pi*w/.5)**2,t-.5,Y(.018,.3),pan,.4)
# küçük efektler
for t in(7.3,21.4,38.4): x=T(1.0); put(noise(1.,300,2600)*np.sin(np.pi*x)**2,t,.09,0,.4)
for t in(23.25,23.95,24.65,25.35): put(box(1400+300*(t%1),.5),t,.08,-.2,.4)
for t in(26.75,27.4): d=T(.35); put(np.sin(2*np.pi*80*d)*np.exp(-d*16)+.3*noise(.35,60,700)*np.exp(-d*18),t,.35,.3,.2)
for t in(28.0,28.12): put(noise(.05,900,4500)*np.exp(-T(.05)*80),t,.4,-.2,.2)
for k in range(24): put(noise(.12,300,1800)*np.exp(-T(.12)*30),8.3+k*.54,.035,(-1)**k*.2,.1)
for k in range(7): put(noise(.14,500,2600)*np.exp(-T(.14)*25),30.2+k*.4,.07,.5-.05*k,.2)
put(noise(1.6,100,900)*np.sin(np.pi*T(1.6)/1.6)**2,43.4,.12,.5,.3)
n=len(L); ir=int(2.4*SR); e=np.exp(-np.arange(ir)/SR*2.8)
def rev(x):
    h=rng.normal(size=ir)*e; m=n+ir; return np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m)[:n]*Y(.02,1.5)
L+=rev(WL); R+=rev(WR); st=np.stack([L,R],1)[:N]
if SOFT:
    F=np.fft.rfftfreq(N,1/SR); st=np.fft.irfft(np.fft.rfft(st,axis=0)*(1/(1+(F/3200)**2)**.75)[:,None],N,axis=0)
st/=np.abs(st).max()/(1.1 if SOFT else 1.5); st=np.tanh(st)*.93
f=np.ones(N); f[:SR//4]=np.linspace(0,1,SR//4); f[-SR*2:]=np.cos(np.linspace(0,np.pi/2,SR*2)); st*=f[:,None]
o=os.path.join(os.path.dirname(__file__),'../public/yilbasi/muzik'+('-yumusak' if SOFT else '')+'.wav')
w=wave.open(o,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes()); w.close()
