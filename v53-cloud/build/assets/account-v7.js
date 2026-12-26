/* Account sync uses server HttpOnly cookie, no client password storage. */
(() => {
'use strict';
let profile=null,state={},queue=Promise.resolve(),generation=0;
const $=id=>document.getElementById(id), key='changan-passport-v6';
function status(t){const n=$('v7-sync-status');if(n)n.textContent=t;}
async function request(path,body){const r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok)throw Error(d.error||'服务不可用');return d;}
function refresh(){if(typeof updateSaved==='function')updateSaved();if(typeof renderSavedItems==='function'&&document.body.dataset.pageView==='saved')renderSavedItems();window.V6?.renderPassport();}
function apply(d){generation++;profile=d.account||null;state=d.state||{};refresh();status(profile?'数据库已连接 · 收藏与护照同步':'游客模式 · 数据保存在本浏览器');renderTrips(d.trips||[]);}
function patch(delta){if(!profile)return;const gen=generation;Object.assign(state,delta);status('正在同步…');queue=queue.catch(()=>{}).then(async()=>{if(gen!==generation)return;try{await request('account-state',delta);if(gen===generation)status('已保存到数据库');}catch(e){if(gen===generation)status('同步未完成，请重试：'+e.message);}});}
function renderTrips(trips){const list=$('v7-trip-list');if(!list)return;list.replaceChildren();if(!trips.length){list.textContent='暂无已保存的行程';return;}for(const t of trips){const b=document.createElement('button');b.type='button';b.className='v6-button';b.textContent=new Date(t.created*1000).toLocaleDateString('zh-CN')+' · '+t.plan.days.length+'天 · '+t.plan.summary.slice(0,32);b.onclick=()=>{window.changePage?.('itinerary');window.XixiLoadPlan?.(t.plan);$('personalCenterPanel')?.setAttribute('hidden','');};list.append(b);}}
async function login(b,register){if(window.XixiIsBusy?.())throw Error('请等待当前任务完成或停止后再切换账号');await queue;const d=await request(register?'register':'login',b);window.V6?.clearPlan?.();apply(d);window.dispatchEvent(new Event('changan-account-changed'));}
async function logout(){if(window.XixiIsBusy?.())throw Error('请等待当前任务完成或停止后再退出');await queue;await request('logout',{});try{sessionStorage.removeItem('changan-last-plan');}catch{}window.V6?.clearPlan?.();apply({account:null});window.dispatchEvent(new Event('changan-account-changed'));}
async function saveTrip(p){if(!profile)throw Error('请先在个人中心登录，再保存行程');await request('trip-save',{plan:p});const d=await request('account');renderTrips(d.trips||[]);return true;}
function readLocal(k,f){try{return JSON.parse(localStorage.getItem(k)||'null')||f;}catch{return f;}}
async function importLocal(){if(!profile)return;const favorites=[...new Set([...(state.favorites||[]),...readLocal('xian-guide-saved-v1',[]),...readLocal('xian-guide-saved-v1:'+encodeURIComponent(profile.phone),[])])].filter(x=>typeof x==='string').slice(0,300);const stamps={...readLocal(key,{}),...(state.stamps||{})};if(!confirm('将本浏览器中的旧收藏及护照印章合并到当前账号？旧数据仍保留。'))return;patch({favorites,stamps});await queue;refresh();}
window.ChanganAccount={get profile(){return profile;},get state(){return state;},patch,login,logout,saveTrip};
window.addEventListener('DOMContentLoaded',async()=>{ $('v7-import')?.addEventListener('click',importLocal);try{apply(await request('account'));}catch{status('数据库服务未连接 · 可使用游客模式');}});
})();
