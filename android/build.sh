#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BT=${BT:-$ANDROID_HOME/build-tools/36.0.0}
ANDROID_JAR=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}
BUNDLETOOL=${BUNDLETOOL:-$PWD/build/bundletool.jar}
mkdir -p build
if [[ ! -f "$BUNDLETOOL" ]]; then
  curl -fsSL --retry 3 https://github.com/google/bundletool/releases/download/1.18.2/bundletool-all-1.18.2.jar -o "$BUNDLETOOL"
fi
echo "378b5434cd1378bef6b2bc527b8c7f0ff2584b273830335bce54d6d0813c8584  $BUNDLETOOL" | sha256sum -c -
name=Mloci-$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
grep -Fq "'${name#Mloci-}'" ../js/verze.js
cd build
rm -rf module classes res
rm -f base.zip "$name".{aab,apk,apks}
mkdir -p module/{assets,dex,manifest} classes res/drawable-nodpi
cp ../../assets/ikona.png res/drawable-nodpi/
"$BT/aapt2" compile --dir res -o compiled.zip
"$BT/aapt2" link --proto-format -I "$ANDROID_JAR" --manifest ../AndroidManifest.xml -o base.apk compiled.zip
unzip -qo base.apk -d module
mv module/AndroidManifest.xml module/manifest/
javac --release 8 -classpath "$ANDROID_JAR" -d classes ../Game.java
jar cf classes.jar -C classes .
"$BT/d8" --min-api 26 --lib "$ANDROID_JAR" --output module/dex classes.jar
cp -R ../../{index.html,styl.css,js,vendor,assets,ZDROJE.md} ../mobile.{js,css} module/assets/
sed -i 's/width=device-width,initial-scale=1/width=1024,user-scalable=no/;s|</head>|<link rel="stylesheet" href="mobile.css"></head>|;s|</body>|<script type="module" src="mobile.js"></script></body>|' module/assets/index.html
sed -i "s/kval: .*filmy: true/kval: 'stredni', filmy: true/" module/assets/js/hlavni.js
(cd module && zip -qr ../base.zip .)
java -jar "$BUNDLETOOL" build-bundle --modules=base.zip --output="$name.aab"
java -jar "$BUNDLETOOL" validate --bundle="$name.aab"
if [[ -n ${KEYSTORE:-} ]]; then
  : "${PASSFILE:?}"
  jarsigner -keystore "$KEYSTORE" -storetype PKCS12 -storepass:file "$PASSFILE" "$name.aab" mloci
  jarsigner -verify "$name.aab" | grep 'jar verified'
  java -jar "$BUNDLETOOL" build-apks --mode=universal --bundle="$name.aab" --output="$name.apks" \
    --ks="$KEYSTORE" --ks-pass=file:"$PASSFILE" --ks-key-alias=mloci --key-pass=file:"$PASSFILE"
  unzip -p "$name.apks" universal.apk > "$name.apk"
  "$BT/apksigner" verify --verbose --print-certs "$name.apk"
fi
