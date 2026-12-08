#!/usr/bin/env bash
# Ev Paneli kiosk APK'sını Android SDK/Gradle olmadan derler (JDK + internet yeterli).
# İndirilen araçlar: android.jar (API 19, github.com/Sable/android-platforms) · aapt2 (Maven Central, apktool-lib içinden)
#                    · dx (Maven Central, dalvik-dx). İmza: JDK jarsigner (v1 imza, Android 4.4 için yeterli).
# İmza anahtarı depoda tutulmaz: yoksa anahtar.jks burada üretilir (.gitignore'da). Şifre: EVPANELI_SIFRE ortam değişkeni.
# Kullanım: EVPANELI_SIFRE=... ./derle.sh   → EvPaneliKiosk.apk
set -euo pipefail
cd "$(dirname "$0")"
SIFRE="${EVPANELI_SIFRE:?EVPANELI_SIFRE ortam değişkenine imza anahtarı şifresini yaz}"
ARAC="${ARAC:-$HOME/.cache/evpaneli-arac}"; mkdir -p "$ARAC"
C=https://repo.maven.apache.org/maven2
al() { [ -s "$ARAC/$2" ] || curl -fsSL -o "$ARAC/$2" "$1"; }
al https://raw.githubusercontent.com/Sable/android-platforms/master/android-19/android.jar android-19.jar
al $C/org/apktool/apktool-lib/3.0.3/apktool-lib-3.0.3.jar apktool-lib.jar
al $C/com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar dx.jar
[ -x "$ARAC/aapt2" ] || { unzip -o -q -j "$ARAC/apktool-lib.jar" prebuilt/linux/aapt2 -d "$ARAC"; chmod +x "$ARAC/aapt2"; }
[ -f anahtar.jks ] || keytool -genkeypair -keystore anahtar.jks -storepass "$SIFRE" -keypass "$SIFRE" \
  -alias evpaneli -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Ev Paneli"

O=build/elle; rm -rf "$O"; mkdir -p "$O/sinif" "$O/gen"
sed 's|<manifest |<manifest package="com.evpaneli.kiosk" android:versionCode="1" android:versionName="1.0" |' \
  src/main/AndroidManifest.xml > "$O/AndroidManifest.xml"
"$ARAC/aapt2" compile --dir src/main/res -o "$O/res.zip"
"$ARAC/aapt2" link -o "$O/imzasiz.apk" -I "$ARAC/android-19.jar" --manifest "$O/AndroidManifest.xml" \
  --min-sdk-version 19 --target-sdk-version 19 --java "$O/gen" "$O/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$ARAC/android-19.jar" -d "$O/sinif" \
  $(find src/main/java "$O/gen" -name '*.java')
java -cp "$ARAC/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=19 --output="$O/classes.dex" "$O/sinif"
(cd "$O" && zip -q -j imzasiz.apk classes.dex)
jarsigner -keystore anahtar.jks -storepass "$SIFRE" -keypass "$SIFRE" -digestalg SHA-256 -sigalg SHA256withRSA \
  -signedjar EvPaneliKiosk.apk "$O/imzasiz.apk" evpaneli >/dev/null
echo "Hazır: $(pwd)/EvPaneliKiosk.apk"
