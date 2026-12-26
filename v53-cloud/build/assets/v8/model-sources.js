// Source links only; external meshes are not mirrored or represented as locally installed.
const source={
 2:{url:'https://funes.world/entities/yongning-gate-of-xi-an-city-wall/models/hqgwksmaymagebr6vpub90a2',archive:true,credit:'FUNES.WORLD · 西安城墙永宁门（CC BY-NC 4.0）'},
 3:{url:'https://funes.world/entities/giant-wild-goose-pagoda/models/abya6svig3kzhozcwzxz6q28',credit:'FUNES.WORLD · 大雁塔（CC BY-NC 4.0）',embed:'https://sketchfab.com/models/b4639f2800db4e35acb451a225d4255d/embed',embedPage:'https://sketchfab.com/3d-models/giant-wild-goose-pagoda-b4639f2800db4e35acb451a225d4255d',embedCredit:'香港恒生大学佛学文献翻译研究中心 · 大雁塔三维作品（在线预览；与 FUNES 测绘档案为不同来源）'},
 4:{url:'https://funes.world/entities/small-wild-goose-pagoda/models/xswej5jbjoqg0cy3ueso2ogy',archive:true,credit:'FUNES.WORLD · 小雁塔（CC BY-NC 4.0）'},
 9:{url:'https://funes.world/entities/bell-tower-of-xi-an/models/zcj83fz51tc5ar6lwytjwopw',archive:true,credit:'FUNES.WORLD · 西安钟楼（CC BY-NC 4.0）',previousPage:'https://sketchfab.com/3d-models/the-bell-tower-of-xian-aeab462f18ab4347bfa0b943efe97b8b'},
 12:{url:'https://sketchfab.com/3d-models/e93c5a0754074da09bb547313f28936e',credit:'barnett2010 · 大明宫丹凤门旧在线参考作品（未核实测绘性质；不再自动嵌入）'},
 10:{url:'https://funes.world/entities/drum-tower-of-xi-an/models/y8snfqbtfwfb2huwtcm4rtiw',archive:true,credit:'FUNES.WORLD · 西安鼓楼（CC BY-NC 4.0）'},
 1:{url:'https://sketchfab.com/3d-models/kneeling-terracotta-warrior-ea80533356114cd4974f010af778cbcd',embed:'https://sketchfab.com/models/ea80533356114cd4974f010af778cbcd/embed',credit:'Ryoji Kagi · 跪射俑小型塑像三维作品（CC BY；参考模型，不是秦陵馆藏原件测绘）'},
 37:{url:'https://sketchfab.com/3d-models/tri-colored-camel-with-musicians-3e6791caac1143e8968dc0c40f754887',embed:'https://sketchfab.com/models/3e6791caac1143e8968dc0c40f754887/embed',credit:'Sketchfab · 邵青 · 三彩载乐骆驼俑在线三维预览（第三方作品，未确认测绘方式）'}
}
export const modelSource=id=>source[id]||null
export const referenceSource=id=>id===9?{label:'钟楼建筑形制资料 ↗',url:'https://xa.ify.cn/content/151.aspx',extra:{label:'钟楼研究模型资料（外部，加载未验证） ↗',url:'https://www.darmk.com.cn/projects/xian-bell-tower/'}}:id===12?{label:'丹凤门遗址官方介绍 ↗',url:'https://qjxq.xa.gov.cn/zjqj/gyqj/tsqj/5df21c62fd8508098d284f14.html',extra:{label:'丹凤门复原模型资料（非实测） ↗',url:'https://www.cgmodel.com/model/956249.html'}}:id>=23&&id<=43?{label:'陕西历史博物馆 · 官方云展览 ↗',url:'https://mec.sxhm.com/'}:null
