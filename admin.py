"""Single-user editor. Only inventory.js and covers are needed by the storefront."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock, Thread
from urllib.parse import urlsplit
import base64, hashlib, json, os, secrets, sqlite3, sys, webbrowser

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv("LOCALAPPDATA", Path.home())) / "TreeCatalog" / hashlib.sha256(str(ROOT).encode()).hexdigest()[:12]
SITE = ROOT / "inventory.js"
HOST = "127.0.0.1:8850"
KEY = secrets.token_urlsafe(32)
LOCK = Lock()

def read_js(path):
    return json.loads(path.read_text("utf8").split("=",1)[1].strip().rstrip(";"))

def seed():
    if SITE.exists():
        return read_js(SITE)
    catalog = read_js(ROOT/"catalog.js")
    details = read_js(ROOT/"label.js")["details"]
    result = {"shop":[], "releases":[]}
    for kind,number in [("shop","463660712704"),("releases","167709568644")]:
        for item in catalog[number]["products"]:
            row = {key:item[key] for key in ("uid","title","gallery","price","quantity","descr","url")}
            if kind=="releases":
                row["details"]=details[item["url"].split("/")[0]]
                if not row["details"]["text"]:
                    row["details"]["text"]=item["text"].replace("<br />","\n").replace("&amp;","&")
            result[kind].append(row)
    return result

def revision(position,hidden,data):
    return hashlib.sha256(f"{position}:{hidden}:{data}".encode()).hexdigest()

def rows():
    return [dict(json.loads(data),kind=k,position=n,hidden=bool(h),revision=revision(n,h,data)) for k,n,h,data in
        db.execute("SELECT kind,position,hidden,data FROM items ORDER BY kind,position,rowid DESC")]

def publish():
    public={"shop":[],"releases":[]}
    for r in rows():
        if not r.pop("hidden"):
            r.pop("position")
            r.pop("revision")
            public[r.pop("kind")].append(r)
    tmp=SITE.with_suffix(".tmp")
    tmp.write_text("const inventory = "+json.dumps(public,ensure_ascii=False,indent=2)+";\n","utf8")
    tmp.replace(SITE)

def init():
    global db
    DATA.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(DATA/"catalog.sqlite3",check_same_thread=False)
    with db:
        if not db.execute("SELECT 1 FROM sqlite_master WHERE name='items'").fetchone():
            db.execute("BEGIN")
            db.execute("CREATE TABLE items(uid INTEGER PRIMARY KEY,kind TEXT,position INTEGER,hidden INTEGER,data TEXT)")
            for kind,items in seed().items():
                for pos,r in enumerate(items,1):
                    db.execute("INSERT INTO items VALUES(?,?,?,0,?)",(r["uid"],kind,pos,json.dumps(r,ensure_ascii=False)))
        publish()

def save(f):
    kind=f["kind"]
    if kind not in ("shop","releases") or not f["title"].strip():raise ValueError("Нужно название")
    uid=int(f["uid"] or secrets.randbelow(900000000000)+100000000000)
    prior=db.execute("SELECT data,position,hidden FROM items WHERE uid=? AND kind=?",(uid,kind)).fetchone()
    if bool(f["uid"])!=bool(prior):raise ValueError("Обновите список")
    if prior and f.get("revision")!=revision(prior[1],prior[2],prior[0]):
        raise ValueError("Запись уже изменена в другой вкладке. Обновите список.")
    r=json.loads(prior[0]) if prior else dict(uid=uid,url=f"release-{uid}/index.html")
    r["title"]=f["title"].strip()
    if kind=="shop":
        r.update(price=int(f["price"]),quantity=int(f["quantity"]),descr=f["body"])
        if not 0<=r["price"]<=100000000 or not 0<=r["quantity"]<=1000000:raise ValueError("Проверьте цену и количество")
    else:
        old=r.get("details",{})
        logos={n:i for n,u,i in old.get("links",[])}
        links=[]
        for line in f["links"].splitlines():
            if not line.strip():continue
            name,_,url=line.partition("|")
            url=url.strip()
            if not name.strip() or urlsplit(url).scheme!="https" or not urlsplit(url).hostname:
                raise ValueError("Формат ссылки — Название | https://…")
            links.append([name.strip(),url,logos.get(name.strip(),"")])
        r["details"]=dict(text=f["body"],links=links,art=old.get("art",""))
    if f.get("image"):
        raw=base64.b64decode(f["image"],validate=True)
        if len(raw)>8388608:raise ValueError("Максимум 8 МБ")
        ext="jpg" if raw.startswith(b"\xff\xd8\xff") else "png" if raw.startswith(b"\x89PNG\r\n\x1a\n") else "webp" if raw[:4]==b"RIFF" and raw[8:12]==b"WEBP" else None
        if not ext:raise ValueError("Выберите JPEG, PNG или WebP")
        path="assets/"+hashlib.sha256(raw).hexdigest()[:24]+"."+ext
        (ROOT/path).write_bytes(raw)
        r["gallery"]=json.dumps([dict(img=path)])
        if kind=="releases":r["details"]["art"]=path
    if not r.get("gallery"):raise ValueError("Добавьте обложку")
    with db:
        values=(int(f["position"]),int(bool(f.get("hidden"))),json.dumps(r,ensure_ascii=False),uid,kind)
        if prior:
            db.execute("UPDATE items SET position=?,hidden=?,data=? WHERE uid=? AND kind=?",values)
        else:
            db.execute("INSERT INTO items(position,hidden,data,uid,kind) VALUES(?,?,?,?,?)",values)
        publish()

class Editor(BaseHTTPRequestHandler):
    timeout=10
    def log_message(self,*args):pass
    def reply(self,data,html=False,code=200):
        body=(data if html else json.dumps(data,ensure_ascii=False)).encode()
        self.send_response(code)
        self.send_header("Content-Type",("text/html" if html else "application/json")+"; charset=utf-8")
        self.send_header("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy","no-referrer")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.headers.get("Host")!=HOST:return self.send_error(403)
        if self.path=="/":return self.reply((ROOT/"editor.html").read_text("utf8"),True)
        if self.path=="/items" and self.headers.get("X-Editor")==KEY:
            with LOCK: result=rows()
            return self.reply(result)
        self.send_error(403)
    def do_POST(self):
        if self.path not in ("/items","/stop") or self.headers.get("Host")!=HOST or self.headers.get("Origin")!="http://"+HOST or self.headers.get("X-Editor")!=KEY:return self.send_error(403)
        try:
            if self.path=="/stop":
                self.reply(True)
                Thread(target=self.server.shutdown).start()
                return
            length=int(self.headers["Content-Length"])
            if not 0<length<=12000000:raise ValueError("Максимальный размер обложки 8 МБ")
            payload=json.loads(self.rfile.read(length))
            with LOCK:
                save(payload)
                result=rows()
            self.reply(result)
        except (ValueError,KeyError,TypeError,OverflowError,AttributeError) as e:self.reply(str(e),code=400)
        except (OSError,sqlite3.Error):self.reply("Ошибка записи. Проверьте права и место на диске.",code=500)

if __name__=="__main__":
    if "--init" in sys.argv:init()
    else:
        try:
            server=ThreadingHTTPServer(("127.0.0.1",8850),Editor)
        except OSError as error:
            if error.errno not in (98,48,10048):raise
            from http.client import HTTPConnection
            conn=HTTPConnection(HOST,timeout=3)
            conn.request("GET","/")
            if conn.getresponse().read(100000)!=(ROOT/"editor.html").read_bytes().replace(b"\r\n",b"\n"):
                sys.exit("Порт 8850 занят другой программой.")
            webbrowser.open("http://"+HOST+"/")
            sys.exit(0)
        with server:
            init()
            webbrowser.open("http://"+HOST+"/#"+KEY)
            print("Tree editor | Ctrl+C to stop")
            server.serve_forever()
