"""Unyo private preview. Run behind HTTPS or on localhost."""
import hashlib, json, os, re, secrets, sqlite3, time, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from contextlib import closing

ROOT = Path(__file__).resolve().parent
STATIC = Path(os.getenv('UNYO_PUBLIC', ROOT/'public')).resolve()
DATA = Path(os.getenv('UNYO_PRIVATE', ROOT/'private')).resolve()
if DATA.is_relative_to(STATIC):
    raise RuntimeError('Database cannot be public')
DATA.mkdir(mode=0o700, exist_ok=True)
DB = DATA/'users.sqlite3'
with closing(sqlite3.connect(DB)) as db:
    db.executescript("""
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE, salt BLOB, pw BLOB,
      backup TEXT, payload TEXT, rev INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, uid INTEGER, expires INTEGER);
    """)
lock = threading.Lock()
limits = {}

def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()

def derive(password,salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3, maxmem=67108864)

class App(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(STATIC),**kwargs)

    def list_directory(self,path):
        self.send_error(404)

    def do_GET(self):
        if self.path=='/':
            self.send_response(302)
            self.send_header('Location','/app/')
            self.end_headers()
        else:
            super().do_GET()

    def reply(self,status=200,data=None,token=None):
        body=json.dumps(data or {}).encode()
        self.send_response(status)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        if token is not None:
            self.send_header('Set-Cookie',f'unyo_sid={token}; Path=/app/; Max-Age={604800 if token else 0}; HttpOnly; Secure; SameSite=Strict')
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if not self.path.startswith('/app/api/') or self.headers.get('X-Unyo')!='1':
            return self.reply(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=2000000:
                return self.reply(413)
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict):
                return self.reply(400)
            with closing(sqlite3.connect(DB)) as db, db:
                self.handle_api(db,self.path.split('/')[-1],data)
        except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OverflowError):
            self.reply(400)

    def handle_api(self,db,action,data):
        now=int(time.time())
        cookie=SimpleCookie(self.headers.get('Cookie',''))
        old=digest(cookie['unyo_sid'].value if 'unyo_sid' in cookie else '')
        token=None
        if action in ('register','login','recover'):
            email=data['email'].strip().lower()
            password=data['password']
            if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email) or len(email)>254 or not 10<=len(password)<=256:
                return self.reply(400)
            with lock:
                addr=self.client_address[0]
                limits[addr]=[x for x in limits.get(addr,[]) if x>now-60]
                if len(limits[addr])>=18:
                    return self.reply(429)
                limits[addr].append(now)
                db.execute('BEGIN IMMEDIATE')
                row=db.execute('SELECT id,salt,pw,backup FROM users WHERE email=?',(email,)).fetchone()
                if action=='login':
                    trial=derive(password,row[1] if row else secrets.token_bytes(16))
                    if not row or not secrets.compare_digest(trial,row[2]):
                        return self.reply(401)
                    uid=row[0]
                else:
                    backup=secrets.token_urlsafe(18)
                    salt=secrets.token_bytes(16)
                    if action=='register':
                        if row:
                            return self.reply(409)
                        uid=db.execute('INSERT INTO users(email,salt,pw,backup,payload) VALUES(?,?,?,?,?)',
                           (email,salt,derive(password,salt),digest(backup),json.dumps(data['state']))).lastrowid
                    else:
                        if not row or not secrets.compare_digest(row[3],digest(data['code'].strip())):
                            return self.reply(401)
                        uid=row[0]
                        db.execute('UPDATE users SET salt=?,pw=?,backup=? WHERE id=?',(salt,derive(password,salt),digest(backup),uid))
                        db.execute('DELETE FROM sessions WHERE uid=?',(uid,))
                token=secrets.token_urlsafe(32)
                db.execute('DELETE FROM sessions WHERE token=? OR expires<=?',(old,now))
                db.execute('INSERT INTO sessions VALUES(?,?,?)',(digest(token),uid,now+604800))
        elif action=='logout':
            db.execute('DELETE FROM sessions WHERE token=?',(old,))
            db.commit()
            return self.reply(token='')
        else:
            row=db.execute('SELECT uid FROM sessions WHERE token=? AND expires>?',(old,now)).fetchone()
            if not row:
                return self.reply(401)
            uid=row[0]
            if action=='save':
                if uid!=data['id']:
                    return self.reply(403)
                changed=db.execute('UPDATE users SET payload=?, rev=rev+1 WHERE id=? AND rev=?',
                    (json.dumps(data['state']),uid,data['rev'])).rowcount
                db.commit()
                return self.reply(200 if changed else 409)
            if action!='session':
                return self.reply(404)
        email,payload,rev=db.execute('SELECT email,payload,rev FROM users WHERE id=?',(uid,)).fetchone()
        db.commit()
        out=dict(id=uid,email=email,state=json.loads(payload),rev=rev)
        if action in ('register','recover'):
            out['code']=backup
        self.reply(200,out,token)

if __name__=='__main__':
    ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT',3000))),App).serve_forever()
