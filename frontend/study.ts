import {defineStore} from 'pinia'
interface Source {id:string;title:string;text:string;source_url?:string;source_name?:string}
interface Answer {answer:string;ids:string[];note:string}
interface Result {mode:'local'|'draft'|'dual';message:string;writer:string;reviewer:string;sources:Source[];draft?:Answer;review?:Answer}
const item=new URLSearchParams(location.search).get('item')?.slice(0,90)
export const useStudy=defineStore('study',{
 state:()=>({
   question:item?'观察'+item+'时，有哪些细节值得留意？':'大雁塔与丝绸之路有什么联系？',
   submitted:'',busy:false,error:'',result:null as Result|null
 }),
 actions:{
   async ask(){
     if(this.busy||!this.question.trim())return
     this.submitted=this.question.trim()
     this.busy=true
     this.error=''
     this.result=null
     try{
       const r=await fetch('/api/dual',{method:'POST',headers:{'Content-Type':'application/json'},
         body:JSON.stringify({question:this.submitted}),signal:AbortSignal.timeout(70000)})
       const data=await r.json()
       if(!r.ok||!Array.isArray(data.sources))throw Error(data.error||'接口没有返回资料')
       this.result=data
     }catch(e){this.error='未能完成研学，请检查本地服务并重试。'+(e instanceof Error?e.message:'')}
     finally{this.busy=false}
   }
 }
})
