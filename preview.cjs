const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const root=__dirname
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:8849')
 const file=path.resolve(root,'.'+(url.pathname.replace(/^\/Bz_Site1\//,'/').replace(/\/$/,'/index.html')))
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 const size=fs.statSync(file).size
 const type={js:'text/javascript',css:'text/css',html:'text/html; charset=utf-8',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',mp3:'audio/mpeg',pdf:'application/pdf',ttf:'font/ttf',woff2:'font/woff2'}[file.split('.').pop()]
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
 if(start>end){res.writeHead(416);return res.end()}
 if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 res.writeHead(range?206:200,{'Content-Type':type||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'})
 fs.createReadStream(file,{start,end}).pipe(res)
}).listen(8849,'127.0.0.1')
