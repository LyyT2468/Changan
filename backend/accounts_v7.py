"""SQLite user accounts. Only server-side password hashes and hashed session tokens."""
import sqlite3, secrets, hashlib, hmac, json, time, re, os
from pathlib import Path
from contextlib import contextmanager
from http.cookies import SimpleCookie
DB=Path(__file__).resolve().parent.parent/'data'/'changan.sqlite3'
STAMP_IDS={'ancient','relic','heritage','food','game','guide','route','quiz'}
@contextmanager
def db():
    DB.parent.mkdir(parents=True,exist_ok=True)
    con=sqlite3.connect(DB,timeout=5);con.row_factory=sqlite3.Row
    try:
        con.execute('PRAGMA foreign_keys=ON');con.execute('PRAGMA journal_mode=WAL')
        con.executescript('''CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, phone TEXT UNIQUE NOT NULL, name TEXT NOT NULL, salt BLOB NOT NULL, password BLOB NOT NULL, state TEXT NOT NULL DEFAULT '{}');CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER REFERENCES users(id) ON DELETE CASCADE, expiry INTEGER NOT NULL);CREATE TABLE IF NOT EXISTS trips(id INTEGER PRIMARY KEY, uid INTEGER REFERENCES users(id) ON DELETE CASCADE, fingerprint TEXT NOT NULL, plan TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(uid,fingerprint));''')
        with con:yield con
    finally:con.close()
def digest(p,s):return hashlib.pbkdf2_hmac('sha256',p.encode(),s,310000)
def token_hash(t):return hashlib.sha256(t.encode()).hexdigest()
def cookie_token(headers):
    try:
        c=SimpleCookie();c.load(headers.get('Cookie',''));return c['changan_session'].value if 'changan_session' in c else ''
    except Exception:return ''
def account(headers):
    t=cookie_token(headers)
    if not t or len(t)>128:return None
    with db() as c:return c.execute('SELECT u.id,u.phone,u.name,u.state FROM users u JOIN sessions s ON s.uid=u.id WHERE s.token=? AND s.expiry>?',(token_hash(t),int(time.time()))).fetchone()
def profile(u):
    if u is None:return {'account':None,'state':{},'trips':[]}
    with db() as c:
        trips=[{'id':r['id'],'created':r['created'],'plan':json.loads(r['plan'])} for r in c.execute('SELECT id,created,plan FROM trips WHERE uid=? ORDER BY id DESC LIMIT 12',(u['id'],))]
    return {'account':{'name':u['name'],'phone':u['phone']},'state':json.loads(u['state']),'trips':trips}
def login(b,register=False):
    phone=b.get('phone');password=b.get('password');name=b.get('name','')
    if not isinstance(phone,str) or not re.fullmatch(r'1[3-9]\d{9}',phone) or not isinstance(password,str) or not 8<=len(password)<=128:raise ValueError('请输入11位手机号及8–128位密码')
    if register and (not isinstance(name,str) or not 1<=len(name.strip())<=24):raise ValueError('昵称长度应为1–24字')
    with db() as c:
        if register:
            salt=secrets.token_bytes(16)
            try:c.execute('INSERT INTO users(phone,name,salt,password) VALUES(?,?,?,?)',(phone,name.strip(),salt,digest(password,salt)))
            except sqlite3.IntegrityError:raise ValueError('该账号已注册，请登录') from None
        u=c.execute('SELECT * FROM users WHERE phone=?',(phone,)).fetchone()
        d=digest(password,u['salt'] if u else b'\0'*16)
        if not u or not hmac.compare_digest(d,u['password']):raise ValueError('手机号或密码不正确')
        t=secrets.token_urlsafe(32);now=int(time.time());c.execute('DELETE FROM sessions WHERE expiry<=?',(now,));c.execute('INSERT INTO sessions VALUES(?,?,?)',(token_hash(t),u['id'],now+7*86400))
    return profile(u),t
def session_cookie(t,secure=False):return 'changan_session='+t+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+('604800' if t else '0')+('; Secure' if secure else '')
def logout(headers):
    with db() as c:c.execute('DELETE FROM sessions WHERE token=?',(token_hash(cookie_token(headers)),))
def state_patch(u,b):
    if not u:raise PermissionError('请先登录')
    changes={}
    if 'favorites' in b:
        f=b['favorites'];
        if not isinstance(f,list) or len(f)>300 or any(not isinstance(x,str) or not 1<=len(x)<=100 for x in f):raise ValueError('收藏数据格式错误')
        changes['favorites']=list(dict.fromkeys(f))
    if 'stamps' in b:
        d=b['stamps'];
        if not isinstance(d,dict) or any(k not in STAMP_IDS or not isinstance(v,dict) or not isinstance(v.get('date'),str) or len(v['date'])>40 or not isinstance(v.get('detail',''),str) for k,v in d.items()):raise ValueError('印章数据格式错误')
        changes['stamps']={k:{'date':v['date'],'detail':v.get('detail','')[:160]} for k,v in d.items()}
    with db() as c:
        c.execute('BEGIN IMMEDIATE');state=json.loads(c.execute('SELECT state FROM users WHERE id=?',(u['id'],)).fetchone()[0]);state.update(changes);c.execute('UPDATE users SET state=? WHERE id=?',(json.dumps(state,ensure_ascii=False),u['id']))
    return {'ok':True,'state':state}
def save_trip(u,p,validate):
    if not u:raise PermissionError('请先登录')
    if not isinstance(p,dict) or not isinstance(p.get('days'),list) or not 1<=len(p['days'])<=6:raise ValueError('行程无效')
    validate(p,len(p['days']));clean={'summary':p['summary'],'days':[{'title':d['title'],'stops':[{k:s[k] for k in ('time','title','text')} for s in d['stops']]} for d in p['days']],'mode':p.get('mode') if p.get('mode') in ('ai','local','edited') else 'edited','notice':str(p.get('notice',''))[:600]};raw=json.dumps(clean,ensure_ascii=False,sort_keys=True)
    with db() as c:
        c.execute('INSERT OR IGNORE INTO trips(uid,fingerprint,plan,created) VALUES(?,?,?,?)',(u['id'],token_hash(raw),raw,int(time.time())))
        c.execute('DELETE FROM trips WHERE uid=? AND id NOT IN (SELECT id FROM trips WHERE uid=? ORDER BY id DESC LIMIT 30)',(u['id'],u['id']))
    return {'ok':True}
