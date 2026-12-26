/* Preserve the original local opening recording. Foreground playback is
   independent of background music, and starts during trusted navigation. */
(() => {
 'use strict';
 const storageKey = 'heritageShadowIntroPlayedV24';
 const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const originalPath = '/传智杯图片收集/开场音频.mp3';
 const audio = new Audio(encodeURI(originalPath));
 audio.preload = 'auto';
 audio.volume = .95;
 let intro = null, endTimer = 0, closeTimer = 0, fadeTimer = 0, attempt = 0, objectUrl = '';
 let busy = false, loadTimer = 0;
 function markPlayed(){try{sessionStorage.setItem(storageKey,'1')}catch{}}
 function notify(active){
   if(active) document.body.dataset.heritageIntro='active';
   else delete document.body.dataset.heritageIntro;
   document.dispatchEvent(new CustomEvent(active?'changan:heritage-intro-start':'changan:heritage-intro-end'));
 }
 function closeIntro(){
   if(!intro) return;
   ++attempt;busy=false;
   clearTimeout(endTimer);clearTimeout(closeTimer);clearTimeout(fadeTimer);clearTimeout(loadTimer);
   audio.pause();try{audio.currentTime=0}catch{}
   intro.remove();intro=null;notify(false);markPlayed();
 }
 function feedback(message, missing=false){
   if(!intro)return;
   intro.querySelector('.shadow-audio-status').textContent=message;
   const sound=intro.querySelector('.shadow-sound');
   sound.hidden=false;sound.disabled=false;
   intro.querySelector('.shadow-choose').hidden=!missing;
 }
 function scheduleClosing(){
   clearTimeout(endTimer);clearTimeout(closeTimer);clearTimeout(fadeTimer);
   // Audio starts immediately at audible volume. Fade only near end.
   fadeTimer=setTimeout(()=>{if(intro&&!audio.paused)audio.volume=.45},3450);
   endTimer=setTimeout(()=>{
     if(!intro)return;
     intro.classList.add('is-opening','is-fading');
     closeTimer=setTimeout(closeIntro,580);
   },3900);
 }
 async function startAudio(){
   if(!intro||busy)return;
   const current=++attempt;busy=true;
   const sound=intro.querySelector('.shadow-sound');
   sound.disabled=true;
   intro.querySelector('.shadow-audio-status').textContent='';
   try{
     audio.muted=false;audio.volume=.95;
     try{audio.currentTime=0}catch{}
     clearTimeout(loadTimer);
     loadTimer=setTimeout(()=>{
       if(current!==attempt||!intro)return;
       ++attempt;busy=false;audio.pause();
       feedback('原开场音频读取超时，请重试或选择本机原文件。',true);
     },8000);
     await audio.play();
     if(current===attempt)clearTimeout(loadTimer);
     if(current!==attempt||!intro){if(!intro)audio.pause();return}
     sound.hidden=true;intro.querySelector('.shadow-choose').hidden=true;
     intro.classList.remove('waiting-for-sound');
     // Restart the original puppet's animation on explicit audio playback.
     const figure=intro.querySelector('.shadow-figure');
     if(figure){figure.style.animation='none';void figure.offsetWidth;figure.style.removeProperty('animation')}
     scheduleClosing();
   }catch(error){
     if(current!==attempt||!intro)return;
     const unavailable=!!audio.error || error?.name==='NotSupportedError';
     feedback(unavailable?'未能读取原开场音频，请选择本机原文件。':'浏览器需要点击后播放声音。',unavailable);
     // Don't dismiss the animation before the visitor can enable its sound.
   }finally{
     if(current===attempt){clearTimeout(loadTimer);busy=false;if(intro)sound.disabled=false;}
   }
 }
 function showIntro(force=false){
   if(intro||(!force&&reducedMotion)||document.body.dataset.pageView!=='heritage')return;
   if(!force){try{if(sessionStorage.getItem(storageKey)==='1')return}catch{}}
   audio.pause();try{audio.currentTime=0}catch{}
   busy=false;
intro = document.createElement('div');
			intro.id = 'heritage-shadow-intro';
            intro.classList.add('waiting-for-sound');
			intro.setAttribute('role', 'dialog');
			intro.setAttribute('aria-label', '秦腔皮影开场');
			intro.innerHTML = `
				<div class="shadow-curtain shadow-curtain-left" aria-hidden="true"></div>
				<div class="shadow-curtain shadow-curtain-right" aria-hidden="true"></div>
				<div class="shadow-stage" aria-hidden="true">
					<svg class="shadow-figure" viewBox="0 0 340 430" role="img" aria-label="杨门女将秦腔皮影亮相">
						<defs>
							<linearGradient id="shadowJade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#64d2cb"/><stop offset=".48" stop-color="#147c82"/><stop offset="1" stop-color="#07505c"/></linearGradient>
							<linearGradient id="shadowLacquer" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dc7551"/><stop offset=".45" stop-color="#8d251e"/><stop offset="1" stop-color="#4d1718"/></linearGradient>
							<linearGradient id="shadowIvory" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1c8"/><stop offset=".5" stop-color="#e9c985"/><stop offset="1" stop-color="#ad713d"/></linearGradient>
							<pattern id="shadowCutwork" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M6 1 11 6 6 11 1 6Z" fill="none" stroke="#f8d78e" stroke-width=".8"/><circle cx="6" cy="6" r="1.2" fill="#2a1308"/></pattern>
						</defs>
						<g class="shadow-flags" fill="none" stroke="#f5d38b" stroke-width="2">
							<path d="M111 153 94 32m118 121 34-115m-23 122 67-103m-155 94L58 65" stroke="#d7a958" stroke-width="3"/>
							<path d="M94 34Q70 46 72 91l34-14m35-17q-18 24-7 65l28-28m54-57q-19 27-9 63l29-30m7 4q-7 31 10 54l30-36" fill="url(#shadowJade)" stroke="#f4ce79" stroke-width="2"/>
							<path d="m74 87 27-10-16 18m61-28 17-20-8 36m65-31 16-22-9 40m25-9 26-21-19 36" stroke="#f6dda0" stroke-width="1.5"/>
							<path d="M93 93v33m70-28v40m78-57v39m31-32v34" stroke="#e9bd67" stroke-width="1.5"/>
						</g>
						<g class="shadow-body">
							<path d="M126 238Q170 251 214 238l27 38-25 111-46 17-45-17-27-111Z" fill="url(#shadowLacquer)" stroke="#f1cb7c" stroke-width="4"/>
							<path d="M111 278q59 18 118 0l-12 63q-48 21-95 0Z" fill="url(#shadowCutwork)" opacity=".8"/>
							<path d="M119 277q51 20 102 0m-95 20q44 16 88 0m-81 19q37 14 74 0m-66 18q29 10 58 0" fill="none" stroke="#f5d991" stroke-width="2"/>
							<path d="M120 344q50 15 100 0l-5 34q-46 25-92 0Z" fill="url(#shadowJade)" stroke="#f5d38b" stroke-width="3"/>
							<path d="m135 348 11 22 13-18 12 20 13-21 13 18 12-22" fill="none" stroke="#f8dfa0" stroke-width="2"/>
							<path d="m144 381-4 27 21 5 9-27 11 27 21-5-7-27" fill="#48191b" stroke="#efc979" stroke-width="3"/>
							<path d="M146 398h13m29 0h12m-47 8h13m27 0h12" stroke="#f3d795" stroke-width="2"/>
							<path d="M122 143Q170 125 218 143l16 92q-64 25-128 0Z" fill="url(#shadowJade)" stroke="#f9d98e" stroke-width="4"/>
							<path d="M130 151q40-15 80 0l8 69q-48 21-96 0Z" fill="url(#shadowCutwork)" opacity=".55"/>
							<path d="M170 145v82m-32-74q-8 35 0 68m64-68q8 35 0 68" fill="none" stroke="#f9d98e" stroke-width="3"/>
							<path d="m170 158 8 12-8 10-8-10Zm0 26 8 12-8 10-8-10Z" fill="#d73f35" stroke="#ffe3a3" stroke-width="2"/>
							<path d="M131 232q39 13 78 0l-3 27q-36 14-72 0Z" fill="url(#shadowLacquer)" stroke="#f9d98c" stroke-width="3"/>
							<path d="M137 241h66m-59 10 6 7 7-7 7 7 7-7 7 7 7-7 7 7" fill="none" stroke="#f5d891" stroke-width="2"/>
							<path d="M121 145q-22 3-24 29l22 23 25-10-8-35Zm98 0q22 3 24 29l-22 23-25-10 8-35Z" fill="url(#shadowLacquer)" stroke="#f5d38b" stroke-width="4"/>
							<path d="m108 158 15 7-11 12 16 6m89-25-15 7 11 12-16 6" fill="none" stroke="#f4d18a" stroke-width="2"/>
							<path d="M123 144q-19-9-27 8l-8 33 18 14 28-25Zm94 0q19-9 27 8l8 33-18 14-28-25Z" fill="url(#shadowJade)" stroke="#ffe0a0" stroke-width="3"/>
							<path d="m102 157-8 24m18-27-8 25m114-35 8 25m9-22 8 24" stroke="#f7db99" stroke-width="2"/>
							<g class="shadow-arm">
								<path d="M211 157q22-10 35 8l-13 31-25-8Z" fill="url(#shadowLacquer)" stroke="#ffe0a0" stroke-width="4"/>
								<path d="m218 163 16 7m-20 2 16 7m-15 0 13 7" stroke="#f6d990" stroke-width="2"/>
								<circle cx="242" cy="148" r="9" fill="url(#shadowIvory)" stroke="#fff0c1" stroke-width="2"/>
								<g class="shadow-sleeve">
									<path d="M242 148q24-9 39-48 9-25 28-39 0 49-20 83-15 25-39 25Z" fill="url(#shadowIvory)" stroke="#fff0c1" stroke-width="3"/>
									<path d="M250 158q22-26 30-58m-22 65q25-22 35-49m-46 36 42-19" fill="none" stroke="#147c82" stroke-width="2"/>
									<path d="m272 119 8 5-9 4m15-24 8 5-9 4" fill="none" stroke="#a42c28" stroke-width="2"/>
								</g>
							</g>
							<g class="shadow-left-sleeve">
								<path d="M126 157q-23-8-35 12l-9 26q21 24 45 4l16-22Z" fill="url(#shadowLacquer)" stroke="#f9da97" stroke-width="3"/>
								<path d="m103 172-10 18m22-21-10 19m21-18-10 19" stroke="#f6d990" stroke-width="2"/>
								<circle cx="94" cy="198" r="8" fill="url(#shadowIvory)" stroke="#fff0c1" stroke-width="2"/>
								<path d="M94 198q-32 12-38 49-4 24-24 43 2-50 24-74 17-21 38-20Z" fill="url(#shadowIvory)" stroke="#fff0c1" stroke-width="3"/>
								<path d="M84 207q-24 26-31 56m21-58q-20 25-27 43m47-46-36 23" fill="none" stroke="#147c82" stroke-width="2"/>
							</g>
							<path d="M145 125q-8 16-3 23h56q5-10-4-23Z" fill="url(#shadowIvory)" stroke="#6e2824" stroke-width="3"/>
							<path d="M151 124q19 10 38 0v-8h-38Z" fill="#17151a"/>
							<path d="M136 89q-13-19-4-39l19 8q18-17 37 0l19-9q10 22-5 42l-4 31q-29 17-58 0Z" fill="#16171c" stroke="#e4bd70" stroke-width="3"/>
							<path d="M140 97q29 12 59 0l-4 26q-25 14-51 0Z" fill="url(#shadowIvory)" stroke="#361719" stroke-width="3"/>
							<path d="M143 103q9-9 18 0m18 0q9-9 18 0" fill="none" stroke="#201319" stroke-width="4"/>
							<path d="M146 105q7-15 15 0m17 0q7-15 15 0" fill="none" stroke="#c63238" stroke-width="3"/>
							<path d="M151 108h5m28 0h5" stroke="#17141a" stroke-width="3" stroke-linecap="round"/>
							<path d="M166 107v10l-5 3 10 2 8-3" fill="none" stroke="#8d342b" stroke-width="2"/>
							<path d="M158 120q12 7 24 0" fill="none" stroke="#a52b2e" stroke-width="3"/>
							<path d="M120 82q-6-30 6-48l12 14 7-34 20 23 10-27 13 27 21-23 6 35 14-13q12 24 5 47l-17-6-9-23-14 17-20-22-18 24-18-13-9 24Z" fill="url(#shadowJade)" stroke="#ffe0a0" stroke-width="3"/>
							<path d="M125 70q44-25 89 0l-4 17q-40-17-81 0Z" fill="url(#shadowLacquer)" stroke="#ffe0a0" stroke-width="3"/>
							<path d="M134 69q36-16 71 0m-58-10 12 13 11-18 13 18 11-13" fill="none" stroke="#f5d995" stroke-width="2"/>
							<path d="M169 48v-24m-22 35-9-23m48 23 10-23m-64 43-15-14m91 14 15-14" stroke="#f5d995" stroke-width="2"/>
							<g fill="url(#shadowIvory)" stroke="#fff0c1" stroke-width="1"><circle cx="169" cy="22" r="5"/><circle cx="145" cy="38" r="4"/><circle cx="194" cy="38" r="4"/><circle cx="125" cy="55" r="4"/><circle cx="214" cy="55" r="4"/><circle cx="137" cy="81" r="3"/><circle cx="201" cy="81" r="3"/></g>
							<path d="M129 82q-19 19-7 52m89-52q19 19 7 52" fill="none" stroke="#f3d28a" stroke-width="2"/>
							<path d="M122 128v31m96-31v31" stroke="#f2d18a" stroke-width="2"/>
							<g fill="#d8a84f" stroke="#ffe8ae" stroke-width="1"><circle cx="122" cy="162" r="4"/><circle cx="218" cy="162" r="4"/></g>
						</g>
					</svg>
					<p class="shadow-title">杨 门 女 将 · 秦 腔 亮 相</p>
				</div>
				<div class="shadow-actions">
					<span class="shadow-audio-status" role="status"></span>
                    <button type="button" class="shadow-sound">播放开场声音</button>
                    <button type="button" class="shadow-choose" hidden>选择原开场音频</button>
                    <input type="file" class="shadow-audio-file" accept="audio/*" aria-label="选择原开场音频">
					<button type="button" class="shadow-skip">跳过</button>
				</div>`;
			   document.body.append(intro);
   const skip=intro.querySelector('.shadow-skip'),sound=intro.querySelector('.shadow-sound');
   const choose=intro.querySelector('.shadow-choose'),file=intro.querySelector('.shadow-audio-file');
   skip.addEventListener('click',closeIntro);
   sound.addEventListener('click',startAudio);
   choose.addEventListener('click',()=>file.click());
   file.addEventListener('change',()=>{
     if(!file.files?.[0])return;
     ++attempt;busy=false;audio.pause();
     if(objectUrl)URL.revokeObjectURL(objectUrl);
     objectUrl=URL.createObjectURL(file.files[0]);audio.src=objectUrl;
     audio.load();startAudio();
   });
   notify(true);
   startAudio();
 }
 // The route event runs synchronously inside the existing navigation click,
 // retaining the browser's user activation for the original intro recording.
 document.addEventListener('changan:route-change', event=>{
   if(event.detail.page==='heritage')showIntro();
   else closeIntro();
 });
 document.getElementById('heritageIntroReplay')?.addEventListener('click',()=>showIntro(true));
 // A direct URL can be blocked by autoplay rules; the overlay retains its
 // visible sound button and skip action instead of silently timing out.
 showIntro();
})();
