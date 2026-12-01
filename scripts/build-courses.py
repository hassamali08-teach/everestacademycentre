import json,re,sys,html
src=sys.argv[1]; p=json.load(open(src,encoding='utf8'))
def txt(h):
    h=re.sub(r'<(br|/p|/div|/li|/h\d)[^>]*>','\n',h or '')
    return html.unescape(re.sub(r'<[^>]+>','',h)).replace('\xa0',' ')
out=[]; fees=[]
for x in p:
    cat=html.unescape(x['categories'][0]['name']) if x['categories'] else ''
    name=html.unescape(x['name']).replace('\ufffd',"'").strip()
    price=int(x['prices']['price'])/100
    img=x['images'][0]['src'].split('/uploads/')[1] if x['images'] else None
    if cat.startswith('Registration'):
        fees.append({'id':x['id'],'slug':x['slug'],'name':name,'price':price,'description':re.sub(r'\s+',' ',txt(x['description'])).strip()}); continue
    m=re.search(r'\b([A-Z]{3}[A-Z0-9]{2})\b',name)
    code=m.group(1) if m else (x['sku'] or '')
    title=name
    title=re.sub(r'\(?\b'+re.escape(code)+r'\b\)?','',title) if code else title
    title=re.sub(r'\(\s*(Grade\s*\d+|Level\s*\d)\s*\)','',title)
    title=re.sub(r',\s*Grade\s*\d+.*$','',title)
    title=re.sub(r',?\s*(University/College|University|College)\s*Preparation.*$','',title)
    title=re.sub(r'\s+',' ',title).strip(' ,')
    d=txt(x['description']); d=re.sub(r'[ \t]+',' ',d)
    info={}
    for k,key in (('Discipline','discipline'),('Course type','courseType'),('Prerequisite','prerequisite')):
        mm=re.search(k+r'\s*:\s*([^\n]+)',d,re.I)
        if mm: info[key]=mm.group(1).strip()
    body=re.split(r'Course information',d,flags=re.I)[0]
    paras=[q.strip() for q in body.split('\n') if q.strip()]
    lvl=re.search(r'Level\s*(\d)',name)
    out.append({'id':x['id'],'slug':x['slug'],'code':code,'title':title,'fullName':name,'grade':cat,'level':int(lvl.group(1)) if lvl else None,'price':price,'image':img,'description':paras,**info})
order={'Grade 9':0,'Grade 10':1,'Grade 11':2,'Grade 12':3,'ESL':4}
out.sort(key=lambda c:(order.get(c['grade'],9),c['code']))
json.dump({'courses':out,'fees':fees},open('src/content/courses.json','w',encoding='utf8'),indent=1,ensure_ascii=False)
print(len(out),len(fees))
for c in out: print(c['grade'],'|',c['code'],'|',c['title'],'|',c.get('courseType'),'|',c.get('discipline'),'|',len(c['description']),'|',c['image'])
for f in fees: print('FEE',f['name'],f['price'],f['description'][:150])
