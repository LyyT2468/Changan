/* Six local photographic scenes; a new image is shown only after it loads. */
(() => {
  'use strict';
  const assetRoot = new URL('传智杯图片收集/', document.baseURI);
  const pictureRoot = '/v8/landing-photos/';
  const scenes = [
    {key:'wall',title:'西安城墙',subtitle:'暮色漫过城门，长安灯火次第亮起',coordinates:"SHAANXI · XI'AN · 34.26°N 108.95°E",alt:'西安城墙上的灯笼与古城'},
    {key:'bell',title:'西安钟楼',subtitle:'古城中轴线上，钟声与街巷相望',coordinates:"SHAANXI · XI'AN · 34.26°N 108.95°E",alt:'西安钟楼的暮色'},
    {key:'pagoda',title:'大雁塔',subtitle:'雁塔光影里，收藏一段大唐回响',coordinates:"SHAANXI · XI'AN · 34.22°N 108.96°E",alt:'西安大雁塔',localImage:'建筑/大雁塔/1792585112887.png'},
    {key:'warriors',title:'秦始皇兵马俑',subtitle:'地下军阵无声，千年气象扑面而来',coordinates:"SHAANXI · XI'AN · 34.38°N 109.28°E",alt:'秦始皇陵兵马俑陶俑队列'},
    {key:'danfeng-night',title:'大明宫 · 丹凤门',subtitle:'万灯映照宫门，遥想盛唐万象',coordinates:"SHAANXI · XI'AN · 34.28°N 108.96°E",alt:'西安大明宫丹凤门夜景'},
    {key:'huaqing',title:'华清宫',subtitle:'骊山叠翠，曲水花影诉说旧日长安',coordinates:"SHAANXI · XI'AN · 34.37°N 109.21°E",alt:'华清宫的山色与花园'}
  ].map(scene=>({...scene,image:pictureRoot+scene.key+'.webp'}));
  const landing = document.getElementById('landing');
  const photo = document.getElementById('scenePhoto');
  const title = document.getElementById('sceneTitle');
  const subtitle = document.getElementById('sceneSubtitle');
  const index = document.getElementById('sceneIndex');
  const coordinates = document.getElementById('sceneCoordinates');
  const credit = document.getElementById('sceneCredit');
  const thumbs = [...document.querySelectorAll('.scene-thumb')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const intervalMs = 3800;
  const cache = new Map();
  let activeScene = 0, requestedScene = 0, requestId = 0;
  let autoplayTimer, transitionTimer;

  function preload(src) {
    if (!cache.has(src)) {
      cache.set(src,new Promise(resolve=>{
        const image = new Image();
        image.onload=()=>resolve(true);
        image.onerror=()=>resolve(false);
        image.src=src;
      }));
    }
    return cache.get(src);
  }
  // First ensure all six photos can be displayed without a network request.
  scenes.forEach(scene=>preload(scene.image));
  // Keep the team's favourite original photo of the Giant Wild Goose Pagoda if present.
  // A real open-licensed local photograph is available even in the absence of the team asset.
  const pagoda = scenes[2];
  const originalPagoda = new URL(pagoda.localImage, assetRoot).href;
  preload(originalPagoda).then(ok=>{
    if (!ok) return;
    pagoda.image=originalPagoda;
    pagoda.teamPhoto=true;
    thumbs[2].querySelector('img').src=originalPagoda;
    if(activeScene===2 && requestedScene===2)showScene(2);
  });

  function updateScene(scene,next) {
    photo.src=scene.image;
    photo.alt=scene.alt;
    photo.dataset.motion=String(next);
    title.textContent=scene.title;
    subtitle.textContent=scene.subtitle;
    coordinates.textContent=scene.coordinates;
    activeScene=next;
    index.textContent=`${String(next+1).padStart(2,'0')} / ${String(scenes.length).padStart(2,'0')}`;
    credit.href='/v8/landing-photo-credits.html#'+(scene.teamPhoto?'team-pagoda':scene.key);
    thumbs.forEach((button,i)=>{
      const selected=i===next;
      button.classList.toggle('active',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
    landing.classList.remove('scene-changing');
  }
  async function showScene(sceneIndex) {
    const next=(sceneIndex+scenes.length)%scenes.length;
    requestedScene=next;
    const currentRequest=++requestId;
    clearTimeout(transitionTimer);
    landing.classList.remove('scene-changing');
    const scene=scenes[next];
    const ready=await preload(scene.image);
    if(currentRequest!==requestId || !ready)return;
    if(reduced.matches) {updateScene(scene,next);return;}
    landing.classList.add('scene-changing');
    transitionTimer=setTimeout(()=>{
      if(currentRequest===requestId)updateScene(scene,next);
    },180);
  }
  function stopAutoplay(){
    clearInterval(autoplayTimer);
    autoplayTimer=undefined;
  }
  function startAutoplay(){
    stopAutoplay();
    if (!reduced.matches && !document.hidden) {
      autoplayTimer=setInterval(()=>showScene(requestedScene+1),intervalMs);
    }
  }
  thumbs.forEach(button=>button.addEventListener('click',()=>{
    showScene(Number(button.dataset.scene));
    startAutoplay();
  }));
  reduced.addEventListener?.('change',startAutoplay);
  document.addEventListener('visibilitychange',startAutoplay);

  const mobileButton=document.getElementById('mobileNavButton');
  const mobileMenu=document.getElementById('mobileMenu');
  mobileButton.addEventListener('click',()=>{
    const open=mobileMenu.classList.toggle('open');
    mobileButton.setAttribute('aria-expanded',String(open));
    mobileButton.setAttribute('aria-label',open?'关闭导航':'打开导航');
  });
  mobileMenu.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
    mobileMenu.classList.remove('open');
    mobileButton.setAttribute('aria-expanded','false');
    mobileButton.setAttribute('aria-label','打开导航');
  }));
  photo.addEventListener('error',()=>{
    landing.classList.remove('scene-changing');
    photo.alt='照片暂时无法加载';
    showScene(requestedScene+1);
  });
  startAutoplay();
})();
