# Une la app en un solo HTML que se abre con doble clic en el ordenador
import re,base64,sys,json
import os;A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','docs','');r=lambda f:open(A+f,encoding='utf-8').read();b=lambda f:base64.b64encode(open(A+f,'rb').read()).decode()
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:f'url(data:font/woff2;base64,{b(m[1])})',r('styles.css'))
h=r('index.html');js=lambda s:s.replace('</script','<\\/script')

h=h.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>').replace('<link rel="manifest" href="manifest.webmanifest">\n','')
h=h.replace('href="icon-192.png"','href="data:image/png;base64,'+b('icon-192.png')+'"')
s='<script>'+js(r('lib/mediabunny.min.js'))+'</script><script>'+js(r('lib/pptxgen.bundle.js'))+'</script><script>window.DEMO="data:video/mp4;base64,'+b('demo.mp4')+'"</script>'
s+='<script>window.IA='+js(json.dumps({'ort.mjs':r('ia/ort.mjs'),**{f:b('ia/'+f) for f in('ort.wasm.gz.bin','jugadores.onnx.gz.bin')}}))+'</script>'
for f in('draw.js','export.js','metrics-core.js','metrics.js','app.js'):s+='<script>'+js(r(f))+'</script>\n'
h=re.sub(r'(<script src="[^"]+"></script>\s*)+',lambda m:s,h)
open(sys.argv[1],'w',encoding='utf-8').write(h)
