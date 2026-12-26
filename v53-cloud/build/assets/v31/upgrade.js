const make = (tag, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };
const btn = (text, fn) => { const b = make('button', text); b.type = 'button'; b.onclick = fn; return b; };
const dialog = make('dialog');
dialog.className = 'v31-panel v32-panel';
dialog.setAttribute('aria-label', '文化研学与辅助工具');
const output = make('section');
output.setAttribute('aria-live', 'polite');
const input = make('input');
input.placeholder = '例如：唐代文物、玄奘与大雁塔';
input.maxLength = 1000;
input.setAttribute('aria-label', '研学主题');
const status = make('p');
status.setAttribute('role', 'status');
let tasks = [];
let completed = new Set();
let request = 0;
async function study() { const id = ++request; status.textContent = '检索文化资料中…'; try {
    const r = await fetch('/api/study', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: input.value }), signal: AbortSignal.timeout(12000) });
    if (!r.ok)
        throw Error();
    const d = await r.json();
    if (id !== request)
        return;
    tasks = d.tasks;
    completed = new Set();
    output.replaceChildren(make('h3', d.mode));
    for (const t of tasks) {
        const article = make('article');
        article.append(make('h4', t.title), make('p', t.text), make('small', '资料编号：' + t.id));
        if (/^https?:\/\//.test(t.source_url)) {
            const a = make('a', '资料来源 ↗');
            a.href = t.source_url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            article.append(a);
        }
        const check = btn('标记已学习', () => { completed.add(t.id); check.disabled = true; status.textContent = `已学习 ${completed.size}/${tasks.length} 项（自我确认）`; });
        article.append(check, btn('朗读资料', () => { if (!window.speechSynthesis) {
            status.textContent = '浏览器不支持语音';
            return;
        } speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.text); u.lang = 'zh-CN'; speechSynthesis.speak(u); }), btn('进入展项', () => { if (location.pathname.includes('长安') || decodeURIComponent(location.pathname).includes('长安')) {
            dialog.close();
            window.dispatchEvent(new CustomEvent('v32-open-target', { detail: t.target }));
        }
        else {
            location.href = '/长安一眼千年.html?studyTarget=' + t.target;
        } }));
        output.append(article);
    }
    status.textContent = tasks.length ? '已找到 ' + tasks.length + ' 项资料' : '没有匹配资料，请换一个主题';
}
catch {
    if (id === request)
        status.textContent = '检索失败，请检查本地服务或输入主题。';
} }
async function compare() { const id = ++request; status.textContent = '正在运行三种真实检索方案…'; try {
    const r = await fetch('/api/evaluation-compare', { signal: AbortSignal.timeout(15000) });
    if (!r.ok)
        throw Error();
    const d = await r.json();
    if (id !== request)
        return;
    output.replaceChildren(make('h3', '检索对照实验'), make('p', d.scope));
    for (const e of d.results) {
        const p = make('p', `${e.method} · ${e.count}题 · Hit@5 ${(e.hit_at_5 * 100).toFixed(1)}% · MRR ${e.mrr.toFixed(3)} · 平均 ${(e.cases.reduce((s, c) => s + c.ms, 0) / Math.max(1, e.count)).toFixed(2)}ms`);
        output.append(p);
    }
    status.textContent = '评测完成';
}
catch {
    if (id === request)
        status.textContent = '评测失败';
} }
const toggle = (cls) => { document.documentElement.classList.toggle(cls); try {
    localStorage.setItem(cls, String(document.documentElement.classList.contains(cls)));
}
catch { } };
for (const cls of ['v32-large', 'v32-contrast', 'v32-motion']) {
    try {
        if (localStorage.getItem(cls) === 'true')
            document.documentElement.classList.add(cls);
    }
    catch { }
}
const budget = make('input');
budget.type = 'number';
budget.min = '0';
budget.max = '1000000';
budget.placeholder = '总预算（元）';
budget.setAttribute('aria-label', '总预算');
const expense = make('input');
expense.type = 'number';
expense.min = '0';
expense.max = '1000000';
expense.placeholder = '自行估算支出（元）';
expense.setAttribute('aria-label', '估算支出');
dialog.append(make('h2', '长安 · 研学与辅助中心'), btn('关闭', () => { dialog.close(); if (window.speechSynthesis)
    speechSynthesis.cancel(); }), make('h3', '无障碍设置'), btn('切换大字', () => toggle('v32-large')), btn('切换高对比', () => toggle('v32-contrast')), btn('减少动态效果', () => toggle('v32-motion')), make('h3', '文化研学'), input, btn('生成研学任务', () => void study()), btn('停止朗读', () => window.speechSynthesis?.cancel()), btn('导出研学记录', () => { const data = JSON.stringify({ scope: '线上自我确认学习记录', completed: tasks.filter(t => completed.has(t.id)).map(t => ({ id: t.id, title: t.title })) }, null, 2); const url = URL.createObjectURL(new Blob([data], { type: 'application/json' })); const a = make('a'); a.href = url; a.download = '长安研学记录.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }), make('h3', '预算自查（手动估算，不是实时价格）'), budget, expense, btn('计算余额', () => { const a = budget.valueAsNumber, b = expense.valueAsNumber; status.textContent = Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a <= 1000000 && b <= 1000000 ? `预算余额 ${(a - b).toFixed(2)} 元${a < b ? '（超预算）' : ''}` : '请输入有效金额'; }), make('h3', '技术实验'), btn('运行检索对照', () => void compare()), status, output);
dialog.id = 'changan-study-dialog';
document.body.append(dialog);
if (new URLSearchParams(location.search).get("panel") === "changan-study-dialog")
    document.getElementById("changan-study-dialog").showModal();
export {};
