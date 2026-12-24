"""Inline the local application, fonts, artwork and OCR. No remote dependency."""
from pathlib import Path
import sys,re,json,base64
d=Path(__file__).resolve().parents[1]/'dist'
def b64(name): return base64.b64encode((d/'assets'/name).read_bytes()).decode()
def js(m):
 s=(d/m[1]).read_text().replace('</script','<\\/script')
 if m[1]=='main.js':s=s.replace("'assets/bike.svg'","'data:image/svg+xml;base64,"+b64('bike.svg')+"'")
 return '<script>\n'+s+'\n</script>'
s=(d/'index.html').read_text()
s=s.split('<!--LOCAL-QA-->')[0] if '<!--LOCAL-QA-->' in s else s
s=s.strip()
if not s.endswith('</html>'): s+='\n</body></html>'
css=(d/'style.css').read_text()
for name in ['Regular.woff','Bold.woff']:
 css=css.replace('assets/'+name,'data:font/woff;base64,'+b64(name))
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
s=re.sub(r'<script src="([a-z]+\.js)"></script>',js,s)
ocr={f:b64(f) for f in ['tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata']}
licenses='\n'.join((d/'assets'/f).read_text() for f in ['font-license.txt','icons-license.txt','ocr-license.txt'])
s=s.replace('</body>','<script>window.embedded='+json.dumps(ocr)+'</script>\n<!--\n'+licenses.replace('--','—')+'\n-->\n</body>')
assert 'src="assets/' not in s
Path(sys.argv[1] if len(sys.argv)>1 else 'Groww-Paths-Aarav.html').write_text(s)
