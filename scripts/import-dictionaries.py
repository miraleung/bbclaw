"""Build local sense-preserving WikDict data (CC BY-SA 4.0); no runtime downloads."""
import concurrent.futures, hashlib, json, pathlib, sqlite3, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE='https://download.wikdict.com/dictionaries/sqlite/2_2026-06/'
PAIRS=['en-fr','en-zh','fr-en','fr-zh','zh-en','zh-fr']
def build(pair):
    db=pathlib.Path('/tmp')/(pair+'.sqlite3')
    if not db.exists(): urllib.request.urlretrieve(BASE+pair+'.sqlite3',db)
    c=sqlite3.connect(db)
    rows=c.execute('select written_rep, sense, trans_list from translation where lexentry is not null order by importance desc, score desc').fetchall()
    data={}
    for term,sense,translations in rows:
        if not term or not translations: continue
        key=term.casefold().strip()
        item=[sense or '',translations]
        bucket=data.setdefault(key,[])
        if item not in bucket: bucket.append(item)
    dest=ROOT/'assets/dictionary'/ (pair+'.json')
    dest.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    result={'pair':pair,'headwords':len(data),'senses':sum(map(len,data.values())),'source':BASE+pair+'.sqlite3','source_sha256':hashlib.sha256(db.read_bytes()).hexdigest()}
    print(result,flush=True)
    return result
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool: metadata=list(pool.map(build,PAIRS))
    (ROOT/'assets/dictionary/manifest.json').write_text(json.dumps(metadata,indent=2))
