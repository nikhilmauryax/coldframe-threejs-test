"""Does every shot draw the same in any order? python order.py [from] [to]: tests whole parts STARTING in that range"""
import sys,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='.'));threading.Thread(target=srv.serve_forever,daemon=True).start()
A,B=(float(x) for x in (sys.argv[1:3] or ['0','99999']))
JS="""async([A,B,rev])=>{const f=await window.ready.then(()=>film);let L=[];f.parts.forEach((p,i)=>{if(p[0]>=A-1e-3&&p[0]<B)for(const s of f.get(i)){L.push(s[0]+.06,(s[0]+s[1])/2,s[1]-.06)}});L=L.map(t=>Math.round(t*25)/25);if(rev)L.reverse();const c=document.createElement('canvas');c.width=96;c.height=54;const x=c.getContext('2d',{willReadFrequently:true});const o={};for(const t of L){f.draw(t);x.drawImage(stage,0,0,96,54);o[t]=Array.from(x.getImageData(0,0,96,54).data)}return o}"""
exe=str(next(Path.home().glob('.cache/hyperframes/chrome/**/chrome-headless-shell.exe')))
with sync_playwright() as p:
    R=[]
    for rev in (False,True):
        b=p.chromium.launch(args=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'],executable_path=exe)
        g=b.new_page();g.on('pageerror',lambda e:print('PAGEERROR',e));g.on('console',lambda m:m.type in('error','warning') and print('CONSOLE',m.text[:200]));g.goto(f'http://127.0.0.1:{srv.server_port}/preview.html');g.wait_for_function('window.ready',timeout=60000);R.append(g.evaluate(JS,[A,B,rev]));print('lost' if g.evaluate('film.K.R.getContext().isContextLost()') else 'context ok',g.evaluate('JSON.stringify(film.K.R.info.memory)+film.K.R.info.programs.length'));b.close()
    if not R[0]:sys.exit(f'{A}-{B}: NOTHING COMPARED, no part starts in this range')
    bad=[]
    for t in R[0]:
        d=[abs(x-y) for x,y in zip(R[0][t],R[1][t])];m=sum(d)/len(d)
        if m>.25 or sum(v>24 for v in d)>12:bad.append((float(t),round(m,2)))
    print(f'{A}-{B}: {len(R[0])} frames compared, {len(bad)} depend on drawing order',sorted(bad))
