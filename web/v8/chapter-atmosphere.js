/* One audio element lives for the entire in-document navigation session. */
(() => {
 'use strict';
 const audio = document.getElementById('atmosphereAudio');
 const music = document.getElementById('atmosphereMusic');
 const motion = document.getElementById('atmosphereMotion');
 const volume = document.getElementById('atmosphereVolume');
 const status = document.getElementById('atmosphereStatus');
 if (!audio || !music || !motion || !volume || !status) return;
 let pending = false, waitingForGesture = false, playToken = 0;
 const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
 const get = key => {try{return localStorage.getItem(key)}catch{return null}};
 const set = (key,value) => {try{localStorage.setItem(key,value)}catch{}};
 // A new tab starts with music enabled. Honor deliberate pause for the
 // life of the tab, including refresh and same-tab navigation to the guide.
 const musicKey = 'changan.atmosphere.music';
 let wantsMusic = true;
 try {wantsMusic = sessionStorage.getItem(musicKey) !== 'paused';}catch{}
 function rememberMusic(enabled) {
   wantsMusic = enabled;
   try {sessionStorage.setItem(musicKey,enabled?'playing':'paused');}catch{}
 }
 const motionKey = 'changan.atmosphere.motion';
 const volumeKey = 'changan.atmosphere.volume';
 function setMotion(paused) {
   document.body.dataset.atmosphereMotion = paused ? 'paused' : 'playing';
   motion.setAttribute('aria-pressed', String(paused));
   motion.querySelector('.at-label').textContent = paused ? '恢复动效' : '暂停动效';
   motion.querySelector('.at-icon').textContent = paused ? '▶' : 'Ⅱ';
   motion.title = paused ? '恢复背景缓慢动画' : '暂停背景缓慢动画';
 }
 const savedMotion = get(motionKey);
 setMotion(savedMotion === 'paused' || (savedMotion !== 'playing' && reduced.matches));
 motion.addEventListener('click', () => {
   const paused = document.body.dataset.atmosphereMotion !== 'paused';
   setMotion(paused);
   set(motionKey,paused ? 'paused' : 'playing');
 });
 reduced.addEventListener?.('change', event => {
   if (!get(motionKey)) setMotion(event.matches);
 });
 audio.loop = true;
 const savedVolume = get(volumeKey);
 let preferredVolume = savedVolume === null ? .27 : Math.min(1,Math.max(0,Number(savedVolume)||0));
 let introActive = document.body.dataset.heritageIntro === 'active';
 function applyVolume(){audio.volume = introActive ? preferredVolume * .08 : preferredVolume;}
 applyVolume();
 volume.value = String(Math.round(preferredVolume*100));
 volume.addEventListener('input', () => {
   preferredVolume = Math.min(1,Math.max(0,Number(volume.value)/100));
   set(volumeKey,String(preferredVolume));
   applyVolume();
 });
 document.addEventListener('changan:heritage-intro-start',()=>{introActive=true;applyVolume()});
 document.addEventListener('changan:heritage-intro-end',()=>{introActive=false;applyVolume()});
 function syncMusic() {
   const playing = !audio.paused && !audio.ended;
   music.setAttribute('aria-pressed',String(playing));
   music.querySelector('.at-label').textContent = playing ? '暂停音乐' : pending ? '取消播放' : '播放音乐';
   music.querySelector('.at-icon').textContent = playing ? 'Ⅱ' : pending ? '…' : '♫';
   music.title = playing ? '暂停背景音乐（保留进度）' : pending ? '取消正在加载的背景音乐' : '播放原创国风背景音乐（循环）';
 }
 async function requestPlay() {
   if (!wantsMusic || pending || !audio.paused) return;
   const token = ++playToken;
   pending = true;
   waitingForGesture = false;
   status.textContent = '';
   syncMusic();
   try {
     await audio.play();
   } catch(error) {
     if(token !== playToken) return;
     if(error?.name === 'NotAllowedError') {
       // Audible autoplay is browser-controlled; retry on a real user
       // activation, never bypass the browser or claim success prematurely.
       waitingForGesture = true;
       status.textContent = '点击页面任意操作或播放音乐，即可开启背景乐。';
     } else {
       status.textContent = '音乐暂时无法播放，请检查本地音频文件或再次点击。';
     }
   } finally {
     if(token === playToken) {pending = false;syncMusic();}
   }
 }
 music.addEventListener('click', () => {
   status.textContent = '';
   if (!audio.paused || pending) {
     rememberMusic(false);
     ++playToken;pending = false;waitingForGesture = false;
     audio.pause();syncMusic();return;
   }
   rememberMusic(true);
   return requestPlay();
 });
 function onUserActivation(event) {
   if(event.isTrusted !== true || !wantsMusic || !waitingForGesture || pending) return;
   if(event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
   // The dedicated control manages itself. Do not start music on its
   // click in capture phase and then immediately pause it on bubble.
   if(event.target?.closest?.('#atmosphereMusic')) return;
   return requestPlay();
 }
 document.addEventListener('click',onUserActivation,true);
 document.addEventListener('keydown',onUserActivation,true);
 audio.addEventListener('play', () => { status.textContent = '';syncMusic(); });
 audio.addEventListener('pause', syncMusic);
 audio.addEventListener('ended', syncMusic);
 audio.addEventListener('error', () => {status.textContent = '背景音乐加载失败，请重新启动网站。';syncMusic();});
 syncMusic();
 document.getElementById('atmosphereControls').hidden = false;
 // Always request audible playback on entering the main guide unless the
 // visitor has explicitly paused it in this tab.
 if(wantsMusic)requestPlay();
})();
