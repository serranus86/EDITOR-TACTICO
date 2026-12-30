#!/bin/bash
# Uso: CLAVE=contraseña SDK=/ruta/al/sdk ./build.sh salida.apk   (necesita build-tools 36, plataforma 34 y JDK 17+)
set -euo pipefail
cd "$(dirname "$0")"; BT=$SDK/build-tools/36.0.0; J=$SDK/platforms/android-34/android.jar; O=$(mktemp -d)
mkdir -p $O/assets/www $O/cls $O/dex; cp -r ../docs/. $O/assets/www/; rm -rf $O/assets/www/{sw.js,.nojekyll,cantera}
$BT/aapt2 compile --dir res -o $O/res.zip
$BT/aapt2 link -o $O/a.apk -I $J --manifest AndroidManifest.xml -A $O/assets -0 mp4 -0 png -0 woff2 $O/res.zip
javac -nowarn --release 11 -cp $J -d $O/cls src/app/tactico/*.java
$BT/d8 --release --min-api 29 --lib $J --output $O/dex $(find $O/cls -name '*.class')
(cd $O/dex && zip -q ../a.apk classes.dex)
$BT/zipalign -f 4 $O/a.apk $O/b.apk
[ -f clave.jks ] || keytool -genkeypair -keystore clave.jks -storepass "$CLAVE" -alias app -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Editor tactico"
$BT/apksigner sign --ks clave.jks --ks-pass env:CLAVE --out "$1" $O/b.apk; rm -rf $O
