"""Start the complete local website and open the actual bound address."""
import webbrowser, threading, os, sys
from pathlib import Path
from urllib.parse import quote
from http.server import ThreadingHTTPServer

def main():
    if sys.version_info < (3, 10):
        raise SystemExit('Python 3.10+ is required.')
    try:
        import server
    except (FileNotFoundError, ImportError) as exc:
        raise SystemExit('Project files missing. Extract the full project first: ' + str(exc))
    base = Path(__file__).resolve().parent
    print('Project folder: '+str(base), flush=True)
    for file in ('web/长安一眼千年.html', 'web/xixi.js', 'web/v7.js', 'knowledge.json', 'web/v8/main-cloud.js','web/v8/model-sources.js','web/v8/gifts.css','web/v8/gifts/longan-gifts.png','web/v8/gift-sources.html','web/v8/study-models/2.glb','web/v8/study-models/4.glb','web/v8/study-models/6.glb','web/v8/study-models/9.glb','web/v8/study-models/12.glb', 'web/v8/photo-ring.html', 'web/v8/study-models/25.glb', 'web/v8/heritage-games.js', 'web/food-game.css', 'web/v8/audio/drum-hit.wav', 'web/v8/practical.js', 'web/v8/practical.css','web/v8/guide-targets.json','web/v8/guide-links.js','web/v8/competition.css','web/v8/competition-art/changan-scroll.webp','web/v8/competition-art/collection-scroll.webp','web/v8/competition-art/food-scroll.webp','web/v8/chapter-atmosphere.js','web/v8/heritage-intro.js','web/v8/chapter-atmosphere.css','web/v8/personal-opera.css','web/xixi-assets/portrait-smile.webp','web/v8/audio/changan-serene.mp3','web/v8/audio/changan-serene-quickstart.mp3','web/首页图片轮播.html','web/v8/landing-carousel.js','web/v8/landing-photo-credits.html','web/v8/landing-photos/wall.webp', 'web/v8/landing-photos/wall-thumb.webp', 'web/v8/landing-photos/bell.webp', 'web/v8/landing-photos/bell-thumb.webp', 'web/v8/landing-photos/pagoda.webp', 'web/v8/landing-photos/pagoda-thumb.webp', 'web/v8/landing-photos/warriors.webp', 'web/v8/landing-photos/warriors-thumb.webp', 'web/v8/landing-photos/danfeng-night.webp', 'web/v8/landing-photos/danfeng-night-thumb.webp', 'web/v8/landing-photos/huaqing.webp', 'web/v8/landing-photos/huaqing-thumb.webp', 'web/v8/competition-art/living-changan.webp','web/v8/competition-art/heritage-scroll.webp','web/v8/competition-art/itinerary-scroll.webp','web/v8/competition-art/practical-scroll.webp','web/v8/competition-art/passport-scroll.webp','web/v8/competition-art/saved-scroll.webp','web/v8/final-journey.js','web/v8/final-journey.css','web/v8/culture-graph.json'):
        if not (base / file).is_file():
            raise SystemExit('File missing: ' + file)
    for port in range(8916, 8936):
        try:
            h = ThreadingHTTPServer(('127.0.0.1', port), server.Handler)
            break
        except OSError:
            continue
    else:
        raise SystemExit('No available port between 8916 and 8935. Close old services.')
    url = f'http://127.0.0.1:{port}'
    print('Changan V30 FINAL | digital heritage guide', flush=True)
    path='/'+quote('长安一眼千年.html')+'?v=30'
    print('Website: '+url+path, flush=True)
    print('Health:  '+url+'/api/health', flush=True)
    print('Do not use VS Code Live Server or open HTML directly. Keep this window running.', flush=True)
    if not os.getenv('DASHSCOPE_API_KEY','').strip():
        print('BaiLian key is NOT configured. Local knowledge only. Run configure-v7.cmd, then restart.', flush=True)
    else:
        print('BaiLian key configured. A real question validates network, model and permissions.', flush=True)
    if not (base/'web'/'传智杯图片收集').is_dir():
        print('Original project photos/videos are missing; built-in era artwork will still work.', flush=True)
    print('Ctrl+C to stop this server.', flush=True)
    threading.Timer(.3, lambda: webbrowser.open(url+path)).start()
    try:
        h.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        h.server_close()

if __name__ == '__main__':
    main()
