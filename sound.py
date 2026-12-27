"""Music, effects and final mix for the whole film. All sounds are synthesised here. Run: python sound.py
Writes ../Audio/fx.wav, ../Audio/music.wav, ../Audio/mix.wav (voice + music + effects, about -14 LUFS)."""
import sys,json,re,subprocess,numpy as np,soundfile as sf
from pathlib import Path
SR=48000; DUR=1054.84; N=int(round(DUR*SR)); rng=np.random.default_rng(7)
A=Path('../Audio'); fx=np.zeros((N,2),np.float32); mu=np.zeros((N,2),np.float32); NOTES={}
W=json.loads(re.search(r'lines=(\{.*?\});?\s*(?:\n|$|export)',Path('src/film/timing.js').read_text(encoding='utf-8'),re.S).group(1))
def at(n,w,k=1): return [x for x in W[str(n)] if x[0]==w][k-1][1]
def put(b,s,t,g=1,p=0):
    i=int(t*SR); s=s[:max(0,N-i)]; a=(p+1)*np.pi/4; b[i:i+len(s),0]+=(s*g*np.cos(a)*1.414).astype(np.float32); b[i:i+len(s),1]+=(s*g*np.sin(a)*1.414).astype(np.float32)
tt=lambda d:np.arange(int(d*SR))/SR
def lp(x,k): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/k)**2),len(x))
def hp(x,k): return x-lp(x,k)
noise=lambda d:rng.standard_normal(int(d*SR))
def tone(f,d,dec): t=tt(d); return np.sin(2*np.pi*f*t)*np.exp(-t*dec)*np.minimum(1,t/.003)
def thud(d=.9,a=95,b=38): t=tt(d); return np.sin(2*np.pi*np.cumsum(b+(a-b)*np.exp(-t*18))/SR)*np.exp(-t*5.5)*np.minimum(1,t/.004)
def wood(): return sum(tone(f,.3,d)*a for f,d,a in [(620,34,.9),(1130,46,.6),(1870,60,.35),(260,26,.6)])+hp(noise(.3),2500)*np.exp(-tt(.3)*140)*.25
def scatter(d,n,grain,sp=.09):
    o=np.zeros(int(d*SR))
    for _ in range(n): k=int(min(rng.exponential(sp),d*.85)*SR); s=grain(); o[k:k+len(s)]+=(s*rng.uniform(.2,.9))[:len(o)-k]
    return o
crack=lambda:scatter(.6,26,lambda:hp(noise(.03),900)*np.exp(-tt(.03)*190))
glass=lambda:scatter(.9,26,lambda:tone(rng.uniform(2400,6200),.16,rng.uniform(22,50)),.12)
def echo(s,gap=.13,n=5,g=.45):
    o=np.zeros(len(s)+int(gap*n*SR))
    for i in range(n): k=int(i*gap*SR); o[k:k+len(s)]+=(lp(s,6000/(i+1)) if i else s)*g**i
    return o
def whoosh(d=.5,k=1400): t=tt(d); return (lp(noise(d),k)-lp(noise(d),k/5))*np.sin(np.pi*t/d)**2
def slide(a,b,d): t=tt(d); return np.sin(2*np.pi*np.cumsum(a*(b/a)**(t/d))/SR)*np.sin(np.pi*np.minimum(1,t/d))**.5
def creak(d,f=88): t=tt(d); c=np.sin(2*np.pi*np.cumsum(f+14*np.sin(2*np.pi*.9*t)+5*np.sin(2*np.pi*7*t))/SR); return np.tanh(c*3)*lp(np.abs(noise(d)),14)*np.sin(np.pi*t/d)
def pop(): return slide(320,980,.07)+hp(noise(.07),1500)*np.exp(-tt(.07)*80)*.4
def splat(): return lp(noise(.22),1100)*np.exp(-tt(.22)*22)*1.2+slide(260,90,.22)*.3
def bark(): t=tt(.16); f=np.interp(t,[0,.03,.16],[520,900,430]); return np.tanh(3*np.sin(2*np.pi*np.cumsum(f)/SR))*np.sin(np.pi*t/.16)**.7*.6+hp(noise(.16),1200)*np.sin(np.pi*t/.16)*.25
def cough(): return np.tanh(2*lp(noise(.28),420))*np.exp(-tt(.28)*13)+thud(.28,90,50)*.5
def engine(d): t=tt(d); f=31+3*np.sin(2*np.pi*.7*t); p=2*np.pi*np.cumsum(f)/SR; return np.tanh(2*(np.sin(p)+.6*np.sin(2*p+.4)+.3*np.sin(5*p)))*np.minimum(1,np.minimum(t/.4,(d-t)/.5))
def cheer(d): t=tt(d); o=(lp(noise(d),1900)-lp(noise(d),420))*.9; o=o*(.75+.25*np.sin(2*np.pi*3.1*t)); return o*np.minimum(1,np.minimum(t/.35,(d-t)/.8))
def gasp(): return whoosh(.45,2600)
def scrape(d): t=tt(d); return (lp(noise(d),900)-lp(noise(d),160))*(.6+.4*np.sin(2*np.pi*11*t))*np.minimum(1,np.minimum(t/.1,(d-t)/.15))
def tick(f=1500): return tone(f,.06,70)
ding=lambda f=2093:tone(f,.9,6)+tone(f*1.5,.9,8)*.5
def whistle(notes):
    f=np.concatenate([np.full(int(l*SR),h) for h,l in notes]); k=int(.03*SR); f=np.convolve(np.pad(f,(k,k),'edge'),np.ones(k)/k,'same')[k:-k]; q=np.arange(len(f))/SR
    e=np.concatenate([np.minimum(1,np.minimum(np.arange(int(l*SR))/(.025*SR),(int(l*SR)-np.arange(int(l*SR)))/(.04*SR))) for _,l in notes]); return (np.sin(2*np.pi*np.cumsum(f*(1+.006*np.sin(2*np.pi*6*q)))/SR)+hp(noise(len(f)/SR+.01)[:len(f)],3000)*.03)*e
TUNE=[(1568,.16),(1760,.13),(1976,.2),(1568,.13),(2349,.3)]
F=lambda s,t,g,p=0:put(fx,s,t,g,p)
def steps(a,b,gap,g=.1,hard=1):
    t=a
    while t<b: F(thud(.18,140,75)+wood()[:int(.18*SR)]*.1*hard,t,g*rng.uniform(.8,1.1),rng.uniform(-.15,.15)); t+=gap
def down(t,n=8,g=.05,gap=.08,f=1500): [F(tick(f-60*i),t+i*gap,g) for i in range(n)]
def up(t,n=8,g=.05,gap=.08,f=900): [F(tick(f+70*i),t+i*gap,g) for i in range(n)]
hit=lambda t,g=.45,a=110,b=34:F(thud(1.3,a,b),t,g)
def build():
    # ---- 0:00 opening, same cues as the approved opening
    F(creak(3.6),.6,.045); F(thud(),4.98,.34); F(tone(820,.7,7)+tone(1240,.7,9)*.5,5.58,.05); F(whoosh(1.6,700),6.75,.5)
    F(echo(wood()),9.30,.30); F(echo(wood()),9.57,.13); down(12.30,9,.05,.122); hit(13.40,.5); F(thud(.5,120,60),11.62,.22)
    for a,g in ((19.24,.42),(19.60,.26)): F(crack(),a,g); F(thud(.9,80,34),a,g*.8)
    for a in (20.98,21.62): F(thud(.35,70,45),a,.42); F(thud(.3,62,42),a+.17,.28)
    F(ding(),25.62,.035); [F(tick(1400),a,.06) for a in (25.98,26.10,26.22)]; steps(26.6,28.2,.36,.13); steps(28.6,30.4,.25,.13); F(whistle(TUNE),31.06,.085)
    # ---- one month ago
    F(pop(),at(6,'explodes'),.22); F(glass(),at(6,'explodes'),.22); F(splat(),at(6,'explodes')+.08,.35)
    F(creak(.5,140),at(8,'open'),.05); F(crack(),at(8,'comes'),.3); F(thud(.6),at(8,'comes')+.1,.3)
    F(ding(1568),at(9,'numbers'),.06); down(at(9,'drops'),2,.08); up(at(9,'jumps'),9,.06,.07); F(whistle([(1047,.12),(1319,.12),(1568,.24)]),57.4,.05)
    F(whoosh(3.2,500),60.0,.22); F(scrape(1.0),66.0,.06); steps(67.5,69.4,.62,.15); hit(72.2,.3); F(whoosh(1.0,400),83.2,.2)
    # ---- night and the car
    F(creak(.8),92.2,.04); F(creak(1.0,70),95.2,.05); F(tone(1250,.12,30),at(16,'drop'),.1); F(tone(1250,.12,30),at(16,'drop')+.13,.05); down(at(17,'eighty')-1.0,10,.05,.09)
    F(engine(3.2),120.0,.05); F(splat(),121.4,.12); F(splat(),122.5,.12); F(creak(1.6,60),133.6,.06); F(pop(),at(24,'pops'),.4); hit(at(24,'pops')+.55,.3); F(cheer(6.8),at(24,'kevin'),.10)
    # ---- shoelace to pickles
    F(slide(700,220,.12),at(28,'snaps'),.14); F(hp(noise(.05),2000)*np.exp(-tt(.05)*80),at(28,'snaps'),.2); F(ding(1760),at(31,'eighty'),.07)
    F(whoosh(.6),190.6,.35); F(crack(),191.15,.4); F(thud(),191.15,.3); F(slide(500,1700,1.6),192.5,.03)
    for a in (198.0,199.6,201.2,202.8,204.4): F(thud(.5,120,60),a,.3)
    F(pop(),at(37,'pop'),.35); F(ding(1319),at(37,'pop')+.05,.03)
    for i in range(4): F(pop(),215.6+i*.9,.1+.03*i,(-.4,.2,.4,-.1)[i])
    F(creak(2.6,55),226.6,.08); F(scrape(3.0),229.7,.03); F(ding(1047),233.2,.06); F(whistle([(1568,.16),(1760,.13),(1976,.2)]),252.4,.05); F(whoosh(.8,500),255.0,.12)
    # ---- Bruno and the wardrobe
    F(whoosh(.7,900),at(46,'falls')-.35,.4); T0=at(46,'lands')
    hit(T0,.6); F(crack(),T0,.45); F(glass(),T0+.08,.3); [F(tick(900),T0+.9+i*.33,.04) for i in range(3)]; F(bark(),at(47,'barks'),.3)
    # ---- the family van
    steps(312.0,314.6,.55,.12); F(cough(),335.6,.35); F(cough(),336.5,.28); F(engine(3.4),334.8,.05); steps(343.0,346.6,.42,.12); F(slide(140,90,.9),348.0,.10); F(slide(130,85,.9),349.6,.10)
    for i in range(5): F(ding(1319*1.122**(2*i)),352.7+i*.12,.03)
    for i in range(9): F(tick(900+60*i),363.8+i*.16,.05)
    F(slide(420,150,.3),370.2,.05)
    # ---- the door frame and the eggs
    R=at(60,'off')-.05; F(creak(.7,60),R-.7,.1); F(crack(),R,.6); hit(R,.45); F(scatter(1.2,18,lambda:wood()[:int(.06*SR)],.4),R+.2,.2); F(thud(.7),at(61,'fold')+.55,.35); down(385.4,9,.06,.13)
    F(thud(.4,150,80),389.72,.25); F(creak(.9,70),394.8,.05)
    for i,a in enumerate([at(64,'one')+.33]+[399.05+i*.15 for i in range(14)]): F(splat()+crack()[:int(.22*SR)]*.4,a,.34 if i==0 else .17,rng.uniform(-.3,.1))
    F(creak(1.0,80),402.6,.03); F(ding(1976),405.3,.05); F(thud(.5,120,60),412.9,.12); F(creak(.8,160),415.5,.06); F(whoosh(2.4,600),416.2,.2); F(thud(.6,130,60),419.75,.2); F(cheer(1.6),426.4,.05)
    # ---- Grand Hotel, round one
    [F(tick(700-30*i),434.5+i*.12,.04) for i in range(9)]; [F(tick(800+50*i),437.2+i*.12,.04) for i in range(10)]
    for i in range(9): F(thud(.15,220,140),439.85+i*.12,.10)
    F(whoosh(1.2,1100),at(72,'threw')-.1,.4); F(slide(900,250,1.6),at(72,'threw')+.1,.03)
    F(engine(5.5),450.0,.07); F(cough(),at(73,'coughs'),.4); F(cough(),459.1,.34); F(engine(3.2),455.9,.05)
    steps(469.6,472.2,.11,.07); B=at(76,'foot')-.12; hit(B,.55); F(wood(),B,.3); [F(thud(.2,130,70),B+.12+i*.35,.12) for i in range(3)]; steps(475.6,479.8,.4,.08)
    F(creak(2.2,62),488.5,.09); F(whoosh(.7,900),493.0,.2); F(whoosh(.7,1000),494.2,.2); F(creak(1.0,120),496.1,.05); F(slide(260,390,1.6),503.4,.04); up(at(80,'goes'),2,.09,.55); down(at(80,'drops'),6,.05,.13)
    # ---- the truck
    F(engine(2.4),514.2,.08); F(hp(lp(noise(.5),3500),900)*np.exp(-tt(.5)*4),515.75,.12); F(splat()+crack()[:int(.22*SR)]*.4,at(84,'egg')+.26,.35)
    F(scrape(4.2),526.3,.14); F(creak(4.0,48),526.4,.10); [F(tone(500,.1,40),a,.10) for a in (528.4,529.1,529.7,530.2)]; F(cheer(3.4),532.2,.07); down(539.35,12,.04,.09); F(thud(),at(87,'forty'),.25)
    steps(541.3,544.1,.62,.07); [F(wood(),541.55+i*.62,.10) for i in range(5)]; F(whoosh(1.4,900),547.4,.12); F(slide(700,420,.35),548.95,.05)
    # ---- the notebook and the photo
    F(hp(noise(.5),1800)*np.sin(np.pi*tt(.5)/.5)*.4,559.2,.05); F(whoosh(.35,3000),562.1,.12); F(whoosh(.5,3000),596.4,.14); F(whoosh(.4,2600),616.3,.08); F(tone(2600,.05,90),617.02,.1); F(tone(2600,.05,90),632.92,.07)
    [F(glass()[:int(.12*SR)],650.9+i*.42,.05) for i in range(5)]; down(664.4,16,.035,.34,1300); hit(at(106,'zero'),.35,80,30)
    steps(690.9,695.2,.3,.09); E2=at(111,'break'); F(splat()+crack()[:int(.22*SR)]*.5,E2+.06,.4)
    # ---- round two
    F(pop(),at(114,'monday'),.12); F(pop(),at(114,'sunday'),.12); [F(tone(f,.25,18),a,.05) for f,a in ((3400,708.3),(4100,708.36),(3750,708.45))]
    steps(728.7,732.8,.32,.09); [F(glass()[:int(.2*SR)],731.9+i*.2,.06) for i in range(5)]; F(slide(140,90,.9),736.8,.08); [F(ding(1319*1.122**(2*i)),739.73+i*.09,.03) for i in range(5)]; F(creak(3.2,70),741.5,.08); steps(741.6,745,.65,.13)
    [F(tick(900+40*i),748.6+i*.11,.04) for i in range(9)]; [F(tick(900+40*i),750.2+i*.11,.04) for i in range(7)]; hit(at(123,'thousand'),.4)
    F(creak(6.0,52),765.9,.09); [F(thud(.4,80,45),a,.18) for a in (767.0,768.6,770.1)]; C=at(125,'crack'); F(crack(),C,.55); hit(C,.4); f0=at(125,'falls')-.1; F(whoosh(.8),f0,.3); [F(thud(.35,130,60),f0+a,.3) for a in (.35,.65,.95)]; F(scrape(2.4),at(125,'sliding')-.3,.22)
    J,K=at(127,'jump'),at(127,'catch'); F(whoosh(K-J,1500),J,.35); hit(K-.02,.75,130,30); F(crack(),K+.02,.4); F(creak(3.5,55),K+.3,.09); F(creak(6,60),784,.05); F(whoosh(1.6,600),790.9,.3)
    for w in ('thirty','twenty','twelve'): F(thud(1.0,90,36),at(129,w),.42)
    H=at(130,'hits'); F(echo(wood()),H,.38); F(echo(wood()),H+.25,.16); F(wood(),H+.42,.08); hit(at(130,'dad')+.45,.55); hit(at(130,'three'),.4,70,28)
    F(creak(5,58),804,.05); F(crack(),815.1,.16); [F(thud(.35,64,42)+0,817.2+i*.95,.34) for i in range(4)]; [F(thud(.3,58,40),817.37+i*.95,.22) for i in range(4)]
    F(whoosh(.4,2500),822.3,.12); F(creak(1.8,50),at(134,'groan')-.2,.14); F(ding(1760),at(137,'up'),.06); F(ding(1760),at(138,'up'),.06)
    F(echo(thud(.6,120,60),.18,6,.5),at(140,'dad'),.12); F(echo(thud(.6,120,60),.18,6,.5),at(140,'help'),.16); F(ding(1568),at(142,'four')-.03,.10); F(ding(1760),at(143,'seven'),.09); F(wood(),at(143,'grabs'),.2); steps(877.1,886.4,.55,.13); [F(wood(),877.3+i*1.1,.12) for i in range(9)]
    for w,n in (('eleven',145),('forty',145),('one',147),('nine',149)): F(thud(.8,85,38),at(n,w),.3)
    F(scrape(.35),at(146,'slips'),.4); F(creak(3,64),898.5,.09); steps(902.2,905.3,.55,.12); F(echo(wood()),at(148,'hit'),.34); [F(wood(),at(148,'drop')+.4+i*.24,.26*.8**i,-.3) for i in range(6)]; steps(905.8,909.2,.33,.17)
    F(thud(.5,90,45),at(149,'hit'),.35); F(thud(.3,170,100),at(149,'hand')+.2,.3); X=at(150,'throws'); F(whoosh(.7,1600),X,.4); F(whoosh(.6,1600),at(150,'around'),.3); F(whoosh(.6,1600),at(150,'around',2),.3); F(creak(1.6,130),at(150,'pulls')-.1,.14); hit(at(150,'pulls'),.35)
    F(thud(.6,90,45),at(151,'give')+.4,.3); F(creak(1.0,150),928.3,.10); F(creak(3.0,110),933.2,.06); F(scrape(.9),936.4,.08)
    LA=at(156,'lands')+.05; F(slide(1500,420,1.7),948.7,.03); hit(LA,.55); F(crack(),LA,.35); F(glass(),LA+.05,.3); [F(tone(170,.2,24)+thud(.2,200,110),LA+a,.24*.8**i) for i,a in enumerate((1.0,1.55,2.18,2.8))]; F(bark(),at(157,'barks'),.32)
    # ---- going home
    F(thud(.4,100,50),958.7,.22); up(at(160,'jumps'),11,.06,.07); F(ding(1976),at(160,'eighty'),.09); F(whoosh(.7,800),976.7,.15); steps(980.8,987,.66,.11); F(whistle(TUNE+[(1976,.2),(1760,.2),(1568,.35)]),985.0,.05)
    F(cheer(6.2),987.4,.11); [F(tick(900+60*i),1006.4+i*.63,.045) for i in range(9)]; F(ding(1568)+ding(2093),at(166,'equally'),.07); F(engine(3.0),1007,.025); F(cough(),1009.5,.10)
    [F(thud(.15,220,140),1016.9,.12)]; hit(1018.86,.35,120,50); steps(1027.5,1029,.4,.12); F(whistle(TUNE),1027.85,.05)
    for i in range(28):
        a=1032.4+i*.145
        if not 1034.2<a<1035.3: F(hp(noise(.09),2200)*np.sin(np.pi*tt(.09)/.09),a,.035)
    F(thud(.3,170,90),1037.05,.12); [F(tick(1400),a,.07) for a in (1047.1,1047.4,1047.7)]; F(pop(),at(171,'pop')-.02,.5); F(ding(2093),at(171,'pop')+.04,.045)
    # ================= music: a small set of moods, one cue list
    n=lambda m:440*2**((m-69)/12)
    def pluck(f,d=.9): q=tt(d); return sum(np.sin(2*np.pi*f*k*q)*np.exp(-q*(4+2.6*k))/k**1.3 for k in range(1,7))*np.minimum(1,q/.002)
    def bell(f,d=2.6): q=tt(d); return sum(np.sin(2*np.pi*f*r*q)*np.exp(-q*k)*a for r,k,a in ((1,1.5,1),(2,2.6,.35),(3.01,4.5,.14)))*np.minimum(1,q/.006)
    def pad(fs,d): q=tt(d); e=np.minimum(1,np.minimum(q/min(1.6,d/3),(d-q)/min(1.6,d/3))); return sum(np.sin(2*np.pi*f*q+.7*np.sin(2*np.pi*.17*q+i)+i)+.35*np.sin(2*np.pi*f*2.003*q) for i,f in enumerate(fs))*e/len(fs)
    def cached(k,f):
        if k not in NOTES: NOTES[k]=f()
        return NOTES[k]
    P=lambda m,d=.9:cached(('p',m,d),lambda:pluck(n(m),d)); L=lambda m:cached(('b',m),lambda:bell(n(m)))
    def sunny(a,b,g=1,beat=.36,key=0,seq=(72,76,79,76,74,77,81,77,71,74,79,74,72,76,79,84),bass=(48,53,55,48)):
        i=0
        while a+i*beat<b-.4:
            t=a+i*beat; put(mu,P(seq[i%16]+key),t,.040*g*(seq[i%16]>0),.25 if i%2 else -.15)
            if i%4==0: put(mu,P(bass[(i//4)%4]+key,1.2),t,.07*g)
            if i%4==2: put(mu,P(seq[i%16]-12+key),t+beat/2,.026*g*(seq[i%16]>0),-.3)
            i+=1
    def sneaky(a,b,g=1,key=0): sunny(a,b,g,.42,key,(69,0,72,71,69,0,76,74,72,0,71,69,68,0,71,64),(45,45,40,40))
    def drive(a,b,g=1,key=0):
        beat=.3;i=0;bs=(45,45,48,43)
        while a+i*beat<b-.2:
            t=a+i*beat; put(mu,P(bs[(i//8)%4]+key,.9),t,.06*g); put(mu,P((69,72,76,72,71,74,77,74)[i%8]+key),t,.026*g,.3 if i%2 else -.3)
            if i%2==0: put(mu,cached('kick',lambda:thud(.3,95,45)),t,.10*g)
            i+=1
    def soft(a,b,g=1,key=0,mel=(76,74,72,67,69,72,71,67),ch=((48,55,64),(45,52,60),(41,48,57),(43,50,59))):
        i=0;bar=3.2
        while a+i*bar<b-1:
            t=a+i*bar;d=min(bar+1.2,b-t); put(mu,pad([n(m+key) for m in ch[i%4]],d),t,.045*g); put(mu,L(mel[(2*i)%8]+key),t+.1,.034*g,-.2)
            if t+1.7<b-1: put(mu,L(mel[(2*i+1)%8]+key),t+1.7,.028*g,.2)
            i+=1
    def dread(a,b,g=1,pulse=.84,rise=False):
        d=b-a;q=tt(d);e=np.minimum(1,np.minimum(q/1.5,(d-q)/.35))*((.6+.6*q/d) if rise else 1)
        put(mu,sum(np.sin(2*np.pi*f*q+.6*np.sin(2*np.pi*.11*q+i))*k for i,(f,k) in enumerate([(55,1),(82.4,.55),(110.3,.4),(130.8,.22),(164.8,.12)]))*e,a,.05*g)
        t=a+.4
        while t<b-.3: put(mu,cached('beat',lambda:thud(.3,60,44)),t,.06*g); t+=pulse
    CUES=[(dread,0,22.2,1),(sunny,22.7,56.8,1),(sunny,57,59.8,.9),(soft,60,63.8,.8),(sunny,64.2,82.3,.8),(dread,82.5,90.2,.8),
    (sneaky,90.4,101,1),(soft,101,107.2,.7),(sneaky,107.4,119.4,1),(sunny,119.8,139,.9),(drive,142.9,151.1,1),(soft,151.3,179.2,1),(sunny,179.4,183.7,.9),
    (drive,183.8,211.3,.8),(sunny,211.5,237.9,1),(soft,238.1,258.1,.9),(sneaky,258.3,281.4,1),(soft,293,303.3,.8),(soft,303.5,311.2,.8),
    (sneaky,311.4,330.6,1),(sunny,330.8,365.8,1),(soft,366,371.2,.8),(sneaky,371.4,380.2,1),(dread,382.6,389.2,.9),(sunny,389.4,433.3,.9),
    (drive,433.6,472.6,.9),(sunny,475.5,487,.9),(sneaky,487.2,493,.9),(soft,493,513.2,1),(sneaky,517.2,524.2,.9),(drive,526.1,535.7,1.2),(dread,536,541,.8),(sunny,541.1,554.2,.8),
    (soft,556.3,613.1,.9),(soft,613.3,641,.8),(dread,641,659.8,.7),(dread,663,671.2,.9),(soft,671.8,687.2,.8),(sunny,687.4,696,.8),(soft,697.4,720.3,.8),
    (drive,720.5,759.4,.9),(dread,759.6,777.9,1),(dread,782,821.3,1.1),(soft,821.6,834,.6),(dread,834.2,843.2,1.1),(soft,843.4,858.8,1),(dread,866.8,872.3,.7)]
    for f,a,b,g in CUES: f(a,b,g)
    dread(872.4,915.5,1.1,.55,True); drive(918.6,925.6,1.4,2); soft(929.8,938.3,1,0); sunny(938.5,948.4,.9); soft(956.4,981,1); sunny(981,1005.6,.9); soft(1005.8,1029,1.1); soft(1029.1,1048.2,.9)
    for i,m in enumerate((72,76,79,84,88)): put(mu,L(m),1052.55+i*.11,.05,-.3+.15*i)
    put(mu,pad([n(m) for m in (48,55,64,72)],2.2),1052.5,.06)
if 'mix' not in sys.argv: build()
# ================= mix (python sound.py mix = remix the saved music and effects only)
if 'mix' in sys.argv: fx,mu=(sf.read(A/f,dtype='float32')[0] for f in ('fx.wav','music.wav'))
else: sf.write(A/'fx.wav',np.clip(fx,-1,1),SR,'PCM_16'); sf.write(A/'music.wav',np.clip(mu,-1,1),SR,'PCM_16')
v,_=sf.read(A/'voice.wav',dtype='float32'); v=v[:N] if len(v)>=N else np.pad(v,(0,N-len(v)))
import warnings; warnings.filterwarnings('ignore')
h=int(.02*SR); e=np.sqrt(np.convolve(v**2,np.ones(h)/h,'same')[::h]); g=np.zeros(len(e)); s=0.0
for i,x in enumerate(np.clip(e/.03,0,1)): s=x if x>s else s+(x-s)*.035; g[i]=s   # ducks fast, returns slowly
duck=np.interp(np.arange(N),np.arange(len(g))*h,1-.45*g).astype(np.float32)[:,None]
def limit(x,c):  # look-ahead peak limiter on short blocks
    b=int(.002*SR); pk=np.abs(x).max(1); m=np.pad(pk,(0,-len(pk)%b)).reshape(-1,b).max(1); m=np.maximum.reduce([np.roll(m,k) for k in (-2,-1,0,1,2)]); r=np.minimum(1,c/np.maximum(m,1e-6))
    for i in range(1,len(r)): r[i]=min(r[i],r[i-1]+.004)
    for i in range(len(r)-2,-1,-1): r[i]=min(r[i],r[i+1]+.25)
    return x*np.interp(np.arange(len(x)),np.arange(len(r))*b+b/2,r)[:,None].astype(np.float32)
fade=np.ones(N,np.float32); fade[-int(.35*SR):]=np.linspace(1,0,int(.35*SR))
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(p),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; r=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',r)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',r)[1])
mix=(v[:,None]+mu*1.35*duck+fx*.8*(1-(1-duck)*.5))*fade[:,None]; gain=1.25; c=.72; out=A/'mix.wav'
for _ in range(3): sf.write(out,limit(mix*gain,c),SR,'PCM_16'); I,pk=lufs(out); print(f'loudness {I} LUFS, true peak {pk} dB'); gain*=10**((-14-I)/20); c*=10**(min(0,-1.3-pk)/20)
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9); sp=np.repeat(e>.02,h)[:N]; sp=np.pad(sp,(0,N-len(sp)))
print('under speech: voice %.1f dB, music %.1f dB, effects %.1f dB'%(db(v[sp]),db((mu*1.35*duck)[sp]),db((fx*.8)[sp])))
