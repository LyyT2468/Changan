"""Cloudflare Tunnel launcher for the existing Changan project (no asset upload)."""
import os, sys, re, shutil, subprocess, threading, queue, time, webbrowser, argparse
from pathlib import Path
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit, unquote, quote
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)

def main():
    p=argparse.ArgumentParser(); p.add_argument('--hostname'); p.add_argument('--ai',action='store_true'); p.add_argument('--port',type=int,default=8916); a=p.parse_args()
    if not (ROOT/'web'/'长安一眼千年.html').is_file() or not (ROOT/'backend'/'server.py').is_file(): raise SystemExit('Extract this patch into the existing project root first.')
    exe=shutil.which('cloudflared') or next((str(x) for x in (ROOT/'cloudflared.exe',ROOT/'cloudflared') if x.is_file()),None)
    if not a.hostname and not exe: raise SystemExit('cloudflared not found. Install it using winget install --id Cloudflare.cloudflared -e, then reopen this window.')
    from backend import server
    from backend import accounts_v7
    accounts_v7.DB=ROOT/'data'/'public-v52.sqlite3'
    os.environ['COOKIE_SECURE']='1'
    if not a.ai:
        for key in ('DASHSCOPE_API_KEY','AMAP_WEB_KEY'): os.environ.pop(key,None)
    else: print('WARNING: public visitors can incur AI API charges. Set provider quotas before continuing.',flush=True)
    allowed=set()
    class PublicHandler(server.Handler):
        def host_ok(self):
            try: return urlsplit('//'+self.headers.get('Host','')).hostname in allowed
            except ValueError: return False
        def safe_path(self):
            path=unquote(urlsplit(self.path).path)
            if any(x.startswith('.') for x in path.split('/') if x): return False
            target=Path(self.translate_path(self.path)).resolve()
            return target.is_relative_to((ROOT/'web').resolve()) and target.suffix.lower() not in {'.sqlite','.sqlite3','.db','.pem','.key','.env','.py','.cmd','.bat'}
        def do_GET(self):
            if not self.host_ok(): return self.send_error(403)
            if not self.safe_path(): return self.send_error(404)
            if urlsplit(self.path).path=='/':
                self.send_response(302); self.send_header('Location','/'+quote('长安一眼千年.html')); self.end_headers(); return
            return super().do_GET()
        def do_HEAD(self):
            if not self.host_ok(): return self.send_error(403)
            if not self.safe_path(): return self.send_error(404)
            return super().do_HEAD()
    httpd=ThreadingHTTPServer(('127.0.0.1',a.port),PublicHandler)
    proc=None
    try:
        if a.hostname:
            host=a.hostname.strip().lower()
            if not re.fullmatch(r'[a-z0-9][a-z0-9.-]+\.[a-z]{2,}',host): raise SystemExit('Enter a hostname only, without https:// or paths.')
            url='https://'+host
        else:
            proc=subprocess.Popen([exe,'tunnel','--url',f'http://127.0.0.1:{a.port}'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace')
            lines=queue.Queue()
            def reader():
                for line in proc.stdout:
                    print(line.rstrip(),flush=True); lines.put(line)
            threading.Thread(target=reader,daemon=True).start()
            deadline=time.monotonic()+90; url=None
            while time.monotonic()<deadline and proc.poll() is None:
                try: line=lines.get(timeout=1)
                except queue.Empty: continue
                m=re.search(r'https://[a-z0-9-]+\.trycloudflare\.com',line)
                if m: url=m.group(); break
            if not url: raise SystemExit('Tunnel did not return a public URL. Check network and cloudflared output.')
            host=urlsplit(url).hostname
        allowed.update({host,'localhost','127.0.0.1'}); os.environ['ALLOWED_HOSTS']=host
        print('\nPUBLIC URL: '+url+'\nHealth: '+url+'/api/health\nKeep this window open. Ctrl+C stops the website.\nAI mode: '+('configured if key exists' if a.ai else 'local knowledge only')+'\n',flush=True)
        if proc:
            def monitor():
                proc.wait(); httpd.shutdown()
            threading.Thread(target=monitor,daemon=True).start()
        httpd.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        httpd.server_close()
        if proc and proc.poll() is None: proc.terminate()
if __name__=='__main__': main()
