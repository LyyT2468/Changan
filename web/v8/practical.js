(() => {
 const cards=[...document.querySelectorAll('#practical [data-prep]')],meter=document.getElementById('practical-meter'),count=document.getElementById('practical-count');
 if(!cards.length||!meter||!count)return;
 const key='changan-preparation-checklist';let state={};
 try{state=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 function refresh(){const n=cards.filter(c=>c.checked).length;meter.value=n;count.textContent=n+' / '+cards.length+' 已准备'}
 for(const checkbox of cards){checkbox.checked=state[checkbox.dataset.prep]===true;checkbox.addEventListener('change',()=>{state[checkbox.dataset.prep]=checkbox.checked;try{localStorage.setItem(key,JSON.stringify(state))}catch{}refresh()})}
 refresh();
})();
