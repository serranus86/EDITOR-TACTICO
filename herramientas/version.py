# Pone un número de versión nuevo en todos los sitios. Uso: python3 version.py 1.4
import re,sys,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');v=sys.argv[1];assert re.fullmatch(r'\d+\.\d+',v)
def c(f,a,b):
    p=os.path.join(R,f);s=open(p,encoding='utf-8').read();n,k=re.subn(a,b,s);assert k==1,f;open(p,'w',encoding='utf-8').write(n)
c('docs/version.json',r'"v": "[^"]+"',f'"v": "{v}"');c('docs/sw.js',r"const V = '[^']+'",f"const V = '{v}'");c('docs/app.js',r"const VERSION = '[^']+'",f"const VERSION = '{v}'")
c('android/AndroidManifest.xml',r'versionCode="(\d+)" android:versionName="[^"]+"',lambda m:f'versionCode="{int(m[1])+1}" android:versionName="{v}"')
