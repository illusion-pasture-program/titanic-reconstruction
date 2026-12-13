"""Browser regression for a resize between a PNG header and its final bytes.
Run with Python Playwright, Edge, and the local review server on port 5220.
Only GETs are used. No decisions or feedback are written.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
finish = Event()
FILES = {
    'aft-third&check=upper&sheet=nara-c': 'structures/a-nara-c.png',
    'forward-hatches': 'structures/f-B.png',
    'stern-tunnels&check=fan&sheet=profile': 'structures/a-profile.png',
    'firemen&check=heads&sheet=D': 'firemen/D.png',
}


class SplitScan(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ['/evidence/' + f for f in FILES.values()]:
            return self.send_error(404)
        data = (ROOT / self.path[1:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'image/png')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data[:4096])
        self.wfile.flush()
        finish.wait(20)
        self.wfile.write(data[4096:])


# Redirect just the scan request so the browser sees a real partial PNG.
PROBE = """
const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{...desc,set(url){
  if(url.startsWith('/evidence/')&&url.endsWith('.png')){
    this.crossOrigin='anonymous';
    window.scanImage=this;
    url='http://127.0.0.1:PORT'+url;
  }
  desc.set.call(this,url);
}});
window.paints=[];
const draw=CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  if(img===window.scanImage)window.paints.push(img.complete);
  return draw.call(this,img,...args);
};
"""


def check():
    with ThreadingHTTPServer(('127.0.0.1', 0), SplitScan) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--enable-unsafe-swiftshader'])
        try:
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            page.add_init_script(PROBE.replace('PORT', str(server.server_port)))
            for index, key in enumerate(FILES):
                finish.clear()
                page.goto('http://localhost:5220/index.html?review=' + key, wait_until='domcontentloaded')
                page.wait_for_function('window.scanImage?.naturalWidth > 0 && !scanImage.complete')
                page.set_viewport_size({'width': 1441 + index, 'height': 900})
                page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
                assert page.evaluate('!paints.length && !document.querySelector("#loading").hidden'), key
                finish.set()
                page.wait_for_function('paints.length && document.querySelector("#loading").hidden')
                assert page.evaluate('paints.every(Boolean)'), key
                print('Ready on first paint', key)
        finally:
            finish.set()
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    check()
