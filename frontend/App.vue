<script setup lang="ts">
import {useStudy} from './study'
import {storeToRefs} from 'pinia'
const study=useStudy()
const {question,result,busy,error,submitted}=storeToRefs(study)
const prompts=['大雁塔与丝绸之路有什么联系？','怎样欣赏三彩骆驼载乐俑？','西安城墙有哪些防御设施？']
const modes={local:'本地资料',draft:'仅初稿 · 未复核',dual:'双模型复核完成'}
</script>
<template>
<header><nav><a href="/长安一眼千年.html">‹ 返回长安</a><a href="/v8/hall.html">三维展厅 ↗</a></nav>
<section><small>长 安 一 眼 千 年　 /　研 学</small><h1>西西双模型研学</h1>
<p>从一件器物、一座古建出发，读讲解，查依据。</p></section></header>
<main>
<form @submit.prevent="study.ask()">
<label for="q">想了解什么？</label>
<div class="row"><input id="q" v-model="question" maxlength="300" :disabled="busy" required><button :disabled="busy||!question.trim()">{{busy?'正在研读…':'开始研学'}}</button></div>
<div class="chips"><button type="button" v-for="q in prompts" :key="q" :disabled="busy" @click="question=q">{{q}}</button></div>
<p>配置百炼后，问题与匹配资料将发给起草模型，初稿交由另一模型复核。调用可能计费。</p>
</form>
<div role="status">{{error||(busy?'正在检索项目资料，请稍候…':result?.message)}}</div>
<template v-if="result">
<h2>{{submitted}}</h2><b>{{modes[result.mode]}}</b>
<article v-if="result.review"><small>复核稿 · {{result.reviewer}}</small><p>{{result.review.answer}}</p>
<strong>复核说明</strong>　{{result.review.note}}<p>依据　{{result.review.ids.join(' · ')}}</p></article>
<details v-if="result.draft" :open="!result.review"><summary>初稿 · {{result.writer}}</summary>{{result.draft.answer}}<p>依据　{{result.draft.ids.join(' · ')}}</p></details>
<h3 v-if="result.sources.length">查阅原资料</h3>
<details v-for="(s,i) in result.sources" :key="s.id" :open="i===0"><summary>{{s.id}}　{{s.title}}</summary>{{s.text}}
<p v-if="s.source_url && /^https?:/.test(s.source_url)"><a :href="s.source_url" target="_blank" rel="noopener">{{s.source_name||'查看出处'}} ↗</a></p></details>
</template>
</main></template>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5efe2;color:#392e26;font:16px/1.85 system-ui}
header{color:#ffe6af;background:linear-gradient(90deg,#082d2c 8%,#103432ab 62%,#10343244),url('/v8/competition-art/changan-scroll.webp') center 45%/cover,#143936}
nav,section,main{width:min(920px,92%);margin:auto}nav{display:flex;justify-content:space-between;padding:20px 0;border-bottom:1px solid #ffe6af55}a{color:inherit}nav a{text-decoration:none}
section{padding:36px 0 65px}h1,h2,h3,label{font-family:STSong,SimSun,serif}h1{font-size:clamp(32px,6vw,56px);line-height:1.25;margin:14px 0;letter-spacing:.07em}section p{margin:0;color:#fff9eb}
main{margin:-34px auto 64px}form,article,details{background:#fffcf4;padding:clamp(15px,3vw,28px);border:1px solid #ddceb1;border-radius:13px;box-shadow:0 7px 22px #51392309;margin-bottom:14px}
label{font-size:21px;font-weight:bold}.row,.chips{display:flex;gap:10px;margin:12px 0}.chips{flex-wrap:wrap}button,input{font:inherit;padding:11px 16px;border-radius:8px;border:1px solid #d6c4a6}input{flex:1;min-width:0}button{cursor:pointer;background:#903f2d;color:white}button:disabled{opacity:.6}.chips button{background:transparent;color:#754734;font-size:14px;padding:5px 10px}.chips button:hover{background:#faebce}form p{font-size:13px;color:#70675d;margin-bottom:0}b,small{letter-spacing:.1em}b{color:#8b3922;display:block;margin-bottom:14px}summary{cursor:pointer;color:#13524b;font-weight:600}details[open] summary{margin-bottom:12px}article{border-left:4px solid #24665b}h2{margin-bottom:4px}main{overflow-wrap:anywhere}
@media(max-width:560px){.row{flex-direction:column}input{flex:auto}}
</style>
