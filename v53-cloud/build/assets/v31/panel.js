const node = (tag, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };
class CompetitionPanel {
    dialog = node('dialog');
    trace = node('ol');
    result = node('section');
    status = node('p');
    constructor() { this.dialog.className = 'v31-panel'; this.dialog.setAttribute('aria-label', '技术验证中心'); const close = node('button', '关闭'); close.onclick = () => this.dialog.close(); const run = node('button', '运行本地检索评测'); run.onclick = () => void this.evaluate(); this.dialog.id = 'changan-technical-dialog'; this.status.setAttribute('role', 'status'); this.dialog.append(node('h2', '长安 · 技术验证中心'), close, node('p', '真实执行事件与可复现检索评测。在线模型与本地规则分别标记。'), run, this.status, this.result, node('h3', '本次智能体事件（不保存问题内容）'), this.trace); document.body.append(this.dialog); window.addEventListener('changan-agent-event', e => this.record(e.detail)); }
    record(e) { if (e.step === 'intent-start')
        this.trace.replaceChildren(); if (!['progress', 'plan', 'map', 'journal', 'answer', 'journey', 'done', 'error'].includes(e.type))
        return; this.trace.append(node('li', `${e.elapsed_ms ?? '—'} ms · ${e.label ?? e.type}${e.mode ? ' · ' + e.mode : ''}`)); while (this.trace.children.length > 40)
        this.trace.firstElementChild?.remove(); }
    async evaluate() { this.status.textContent = '正在运行真实检索…'; try {
        const r = await fetch('/api/evaluation', { signal: AbortSignal.timeout(15000) });
        if (!r.ok)
            throw Error('评测接口不可用');
        const d = await r.json();
        this.result.replaceChildren(node('h3', `${d.method} · ${d.count} 题`), node('p', `Hit@5 ${(d.hit_at_5 * 100).toFixed(1)}% · MRR ${d.mrr.toFixed(3)}`), node('p', d.scope));
        const list = node('ul');
        for (const c of d.cases)
            list.append(node('li', `${c.question}：${c.rank === null ? '未命中' : '第 ' + c.rank + ' 位'} · ${c.ms} ms · ${c.returned.join(', ')}`));
        this.result.append(list);
        this.status.textContent = '评测完成';
    }
    catch {
        this.status.textContent = '评测失败，请确认 Python 服务正在运行。';
    } }
}
new CompetitionPanel();
if (new URLSearchParams(location.search).get("panel") === "changan-technical-dialog")
    document.getElementById("changan-technical-dialog").showModal();
export {};
