"""Deterministic, source-linked gift concierge; no model, retail prices or inventory required."""
import json,re
from pathlib import Path
CATALOG=json.loads((Path(__file__).resolve().parent.parent/'web/v8/gift-catalog.json').read_text(encoding='utf-8'))
GIFT=r'伴手礼|特产|手信|纪念品|送礼|礼物|礼盒|送人|带回去|带回家|买点什么|带什么'
REC=r'长辈|父母|老人|爷爷|奶奶|同事|朋友|好友|小孩|孩子|儿童|老师|领导|爱人|自己|家人'
def has(q,p):return bool(re.search(p,q))
def handle(question,history=()):
    q=str(question).strip()
    named=[p for p in CATALOG if any(x in q for x in [p['name'],*p['aliases']] if len(x)>1)]
    context=' '.join(t.get('question','') for t in history[-3:] if isinstance(t,dict))
    # General history or itinerary questions continue through the original assistant.
    specific=[p for p in named if p['name'] in q or any(x in q for x in p['aliases'] if x not in {'秦腔','皮影','兵马俑','秦俑','秦文化','玉石','手办','冰箱贴','茶叶','茶具','青瓷','瓷器','苹果','石榴','猕猴桃','脸谱','玉佩'} )]
    direct=bool(specific and has(q,r'特产|伴手礼|购买|哪里买|在哪买|去哪买|怎么选|怎么带|礼物|礼盒|介绍|来历|历史|送人|保质期|产地'))
    if not (has(q,GIFT) or direct or (has(context,GIFT) and has(q,REC))):return None
    if has(q,r'规划行程|安排行程|几日游|[一二三四五六1-6]天游|路线规划') and not has(q,r'推荐.{0,10}(特产|伴手礼|礼物)|送给|送人|送礼'):return None
    if direct and not has(q,r'推荐|对比|送给|送长辈|送同事|送老师|适合.{0,8}送|哪些|什么礼物|不要|不吃|不喜欢|不想|只要'):
        p=specific[0]
        answer=f"{p['name']}｜{p['origin']}\n\n风物故事：{p['story']}\n特色：{p['features']}\n去哪买："+'；'.join(x['label']+'（高德搜索：'+x['keyword']+'）' for x in p['buyers'])+f"。\n选购与携带：{p['tips']}\n送礼建议：{p['gift']}\n\n购买地点是查询方向，并非实时库存或价格。"
        return result(answer,[(p,'查看详情、文化来源及地图入口')])
    # Carry forward recipient only when a follow-up clearly refers to prior gifts.
    basis=q if has(q,REC) else q+' '+context[-500:] if has(context,GIFT) else q
    elder=has(basis,r'长辈|父母|老人|爷爷|奶奶'); colleague=has(basis,r'同事'); kid=has(basis,r'孩子|儿童|小孩'); teacher=has(basis,r'老师|领导|文化爱好者'); friend=has(basis,r'朋友|好友|爱人')
    craft=has(q,r'只.{0,3}文创|偏文创|偏好文创|不要吃|不送吃|非食品|不买食品|只.{0,3}手作|文创类')
    food=has(q,r'只.{0,3}(美食|食品)|偏美食|偏好美食|吃的特产|只.{0,3}吃')
    nosugar=has(q,r'不要甜|不喜欢甜|不爱甜|不吃甜|不甜|无糖|忌甜|不想要甜|不吃糖|控糖')
    notea=has(q,r'不要茶|不喝茶|不喜欢茶|不想喝茶')
    tea=has(q,r'茶礼|喜欢喝茶|偏好茶|爱喝茶')
    light=has(q,r'易携带|轻便|长途|飞机|行李|方便带|便于携带|远途')
    alerg=has(q,r'过敏|过敏原'); nomeat=has(q,r'不吃肉|不要肉|不喜欢肉|素食|清真')
    onlyxian=has(q,r'只要西安本地|只推荐西安本地|仅西安本地')
    options=[]
    for p in CATALOG:
        t=set(p['tags'])
        if (craft or alerg or nosugar) and 'food' in t and (craft or alerg or not t.intersection({'tea','savory'})):continue
        if food and 'food' not in t or notea and 'tea' in t or nomeat and 'meat' in t:continue
        if onlyxian and p['area']!='西安':continue
        if kid and ('tea' in t or 'craft' in t or 'meat' in t or 'sweet' in t):continue
        if light and ('fresh' in t or 'fragile' in t):continue
        score=0
        if 'portable' in t:score+=3
        if elder and 'elder' in t:score+=5
        if colleague and 'colleague' in t:score+=5
        if teacher and 'teacher' in t:score+=5
        if friend and 'friend' in t:score+=3
        if kid and 'fruit' in t:score+=8
        if tea and 'tea' in t:score+=12
        if p in named and has(q,r'类似|其他礼物'):continue
        if p in named:score+=8
        if craft and 'craft' in t:score+=4
        if food and 'food' in t:score+=3
        options.append((score,p))
    options.sort(key=lambda pair:(-pair[0],pair[1]['art']))
    recipient='孩子' if kid else '长辈' if elder else '同事' if colleague else '老师' if teacher else '朋友' if friend else '自己' if '自己' in basis else '亲友'
    chosen=[]
    for _,p in options[:3]:
        reason=p['gift']
        if light:reason+=' 可优先选择轻巧规格。'
        if kid:reason='可由家长挑选适龄水果并处理后分享；注意过敏和噎食风险。'
        if nosugar and 'food' not in p['tags']:reason+=' 非食品，不涉及甜度。'
        chosen.append((p,reason))
    if not chosen:
        return result('这些条件叠加后，当前图鉴没有足够匹配的特产。可以放宽携带条件、改选文创或告知西西具体偏好。',[])
    answer=f'西西为{recipient}挑了{len(chosen)}件伴手礼（本地特产图鉴匹配）：\n'
    for i,(p,r) in enumerate(chosen,1):
        answer+=f"\n{i}. {p['name']}｜{p['origin']}\n推荐理由：{r}\n购买方向：{p['buyers'][0]['label']}。\n"
    if has(q,r'预算|\d+\s*元|百元|便宜|价格'):answer+='\n我已记录你提到的预算，但图鉴没有实时价格；请查看门店报价、选择规格，不保证某件符合金额。'
    if nosugar:answer+='\n已避开甜点和鲜果；食品仍须看配料与个人需要。'
    if alerg:answer+='\n考虑到过敏信息，优先选择非食品；材质也需确认。'
    answer+='\n\n点击下方特产卡可以查看文化故事、高德选购入口和携带提示。库存、价格、包装与运输条件请向商家确认。'
    return result(answer,chosen)
def result(answer,chosen):
    return dict(mode='gift',answer=answer,gifts=[dict(id=p['id'],reason=reason) for p,reason in chosen],sources=[dict(id=f"G{p['art']+1:03d}",title=p['name'],text=p['origin']+' · '+p['story'],source_url=p['source']['url'],source_name=p['source']['label']) for p,_ in chosen])
