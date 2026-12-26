const mobile='https://touch.piao.qunar.com/touch/detail.htm?id='
const page='https://touch.piao.qunar.com/touch/detail_'
const desktop='https://piao.qunar.com/ticket/detail_'
const items=[
 [9,'西安钟楼','碑林 · 城市中心','在城心登楼，看四条大街从脚下向远处伸展。',mobile+'22350'],
 [3,'大雁塔 · 大慈恩寺','雁塔 · 古塔','在南广场看塔身全貌，留意寺院与登塔的票种区别。',mobile+'1105942423'],
 [12,'大明宫国家遗址公园','遗址公园 · 唐代宫城','从丹凤门走进宫城中轴线，按需选择展馆与游览项目。',mobile+'2972581121'],
 [2,'西安城墙','明城 · 城垣','从永宁门登城，沿着垛口和箭楼看古城街巷。',mobile+'23613'],
 [1,'秦始皇帝陵博物院（兵马俑）','临潼 · 秦俑','从一号坑的军阵到陶俑的发髻，近看秦代匠人的手艺。',mobile+'12052'],
 [5,'陕西历史博物馆','雁塔 · 博物馆','先确认馆区与参观要求，注意区分入馆预约和讲解服务。',mobile+'22690'],
 [101,'《长恨歌》','华清宫 · 实景舞剧','以骊山为幕、以湖水为台，查看当日演出场次和分区。',mobile+'1562343914'],
 [102,'《赳赳大秦》','西安 · 大型史诗演出','在变换的舞台上重访秦人故事，按场次与座区选票。',mobile+'527188'],
 [103,'易俗社剧场 · 秦腔','新城 · 戏曲剧场','感受秦腔唱腔与锣鼓，具体剧目请在剧场页确认。',page+'609069.html'],
 [104,'陕西秦腔非遗《秦娃娃》','永兴坊 · 戏曲体验','进入永兴坊票务页，查找《秦娃娃》演出票与时段。',page+'1772810818.html'],
 [6,'大唐芙蓉园','曲江 · 园林','沿湖赏灯，留意游园与演艺套票的差别。',page+'1509067984.html'],
 [11,'华清宫','临潼 · 温泉园林','白天游宫苑，夜间演出另选《长恨歌》。',page+'2005661316.html'],
 [4,'小雁塔 · 荐福寺','碑林 · 古迹','在古树与砖塔间散步，查询园区当日参观安排。',desktop+'187247.html'],
 [10,'西安鼓楼','莲湖 · 明清建筑','沿鼓楼北侧走入街巷，与钟楼串成一段步行路线。',page+'15468.html'],
 [7,'大唐不夜城','雁塔 · 步行街','逛夜景街区，查看周边演艺和体验项目。',desktop+'189381.html'],
 [8,'回民街','莲湖 · 市井风味','从鼓楼一路逛进回坊，查看街区介绍和周边游览。',desktop+'31156.html']
]
const ticketAlbums={
 102:['daqin-2','daqin-1','daqin-3','daqin-4'],
 103:['yisu-3','yisu-1','yisu-2'],
 104:['qinwawa-1','qinwawa-2']
}
export const tickets=items.map(([id,name,area,note,url])=>({id,name,area,note,url,photos:(ticketAlbums[id]||[]).map(n=>'/v8/ticket-photos/'+n+'.jpg')}))
export const panos=[
 [9,'钟楼广场','zh/image/xi-an-bell-tower-plaza-shaanxi-province'],
 [3,'大雁塔','en/image/xian-big-wild-goose-pagoda-11-2012'],
 [2,'西安城墙','zh/image/xi-an-wall-china'],
 [1,'秦始皇兵马俑','en/image/terracotta-warriors-and-horses-lintong-xian'],
 [5,'陕西历史博物馆','zh/image/shaanxi-history-museum-1-shaanxi-province'],
 [11,'华清池 · 环园','zh/image/xian-huaqing-hot-spring-2-shaanxi-province'],
 [6,'大唐芙蓉园 · 展厅','en/image/shaanxi-xian-lotus-palace-of-tang-dynastythe-tang-dynasty-grand-exhibition-hall']
].map(([id,name,path])=>({id,name,url:'https://www.360cities.net/'+path}))
export const places=[2,3,4,9,12,1,5],relics=Array.from({length:21},(_,i)=>23+i)
export const tips={
 4:'从侧面看小雁塔密檐的弧线。下部塔身高大，上部层层收分，塔顶保留残缺轮廓。',
 2:'沿着拱券看砖石如何相接，再转向城台侧面。垛口、旗幡和重檐城楼在不同高度围合出城门。',
 3:'从塔基向上看，七层方形塔身逐层收小。把视角转到塔角，比较砖檐挑出的距离。',
 9:'试着从俯瞰切回正面，观察三重屋檐、绿色瓦垄和鎏金宝顶在轮廓上的变化。',
 12:'模型聚焦丹凤门的五个门道。沿正面横向转动，观察长屋脊、列柱和高大门台的关系。',
 1:'从侧面看五列陶俑的间距，再放大观察铠片、发髻与长兵器。这里选取一组军阵作展示。',
 5:'从中轴正面转到上方，对照中央大屋顶、两侧配楼和台阶的对称布局。'
}
