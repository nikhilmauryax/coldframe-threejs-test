"""Quick contact sheet: python peek.py out.jpg t1 t2 ... (serves this folder on 127.0.0.1 only)"""
import sys,base64,io,threading,functools,time,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='.'));threading.Thread(target=srv.serve_forever,daemon=True).start()
out,ts=sys.argv[1],[float(x) for x in sys.argv[2:]]
with sync_playwright() as p:
    a=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
    b=p.chromium.launch(args=a,executable_path=str(next(Path.home().glob('.cache/hyperframes/chrome/**/chrome-headless-shell.exe'))))
    g=b.new_page(viewport={'width':1920,'height':1080});g.on('console',lambda m:print('console',m.type,m.text[:300]) if m.type in('error','warning') else None);g.on('pageerror',lambda e:print('PAGEERROR',e))
    g.goto(f'http://127.0.0.1:{srv.server_port}/preview.html');g.wait_for_function('window.ready',timeout=60000);g.evaluate('window.ready');t0=time.time()
    g.evaluate("""ts=>{const n=ts.length,c=Math.min(4,n),w=n>4?640:960,h=w*9/16,a=document.createElement('canvas');a.width=c*w;a.height=Math.ceil(n/c)*h;const x=a.getContext('2d');ts.forEach((t,i)=>{film.draw(t);x.drawImage(stage,i%c*w,Math.floor(i/c)*h,w,h);x.fillStyle='#000a';x.fillRect(i%c*w,Math.floor(i/c)*h,96,30);x.fillStyle='#fff';x.font='22px Arial';x.fillText(t.toFixed(2),i%c*w+8,Math.floor(i/c)*h+23)});window.sheet=a.toDataURL('image/jpeg',.9)}""",ts)
    open(out,'wb').write(base64.b64decode(g.evaluate('sheet').split(',')[1]));print('frames',len(ts),'in',round(time.time()-t0,1),'s');b.close()
