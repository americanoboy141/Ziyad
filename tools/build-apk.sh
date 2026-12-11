#!/usr/bin/env bash
# Builds the Android APK without Gradle.
# Needs: JDK 17, Android build-tools 34 and platform android-34.
#   ANDROID_SDK=/path/to/sdk   (default /tmp/android)
#   JAVA_HOME=/path/to/jdk     (default $ANDROID_SDK/jdk)
# Output: build/GoldMinerIdle-<version>.apk
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SDK="${ANDROID_SDK:-/tmp/android}"
JAVA_HOME="${JAVA_HOME:-$SDK/jdk}"
BT="${BUILD_TOOLS:-$SDK/android-14}"
ANDROID_JAR="${ANDROID_JAR:-$SDK/android-34/android.jar}"

export JAVA_HOME
PATH="$JAVA_HOME/bin:$BT:$PATH"
export PATH

for f in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$ANDROID_JAR"; do
  if [ ! -e "$f" ]; then
    echo "tapılmadı: $f" >&2
    echo "JDK və Android build-tools lazımdır. ANDROID_SDK dəyişənini yoxla." >&2
    exit 1
  fi
done

VERSION_CODE="$(sed -n 's/.*android:versionCode="\([0-9]*\)".*/\1/p' android/AndroidManifest.xml)"
VERSION_NAME="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' android/AndroidManifest.xml)"
OUT="$ROOT/build"
APK="$OUT/GoldMinerIdle-$VERSION_NAME.apk"

echo "== ikonlar =="
node tools/make-icons.js > /dev/null

echo "== hazırlıq =="
rm -rf "$OUT/apk"
mkdir -p "$OUT/apk/res/values" "$OUT/apk/res/mipmap-mdpi" "$OUT/apk/res/mipmap-hdpi" \
         "$OUT/apk/res/mipmap-xhdpi" "$OUT/apk/res/mipmap-xxhdpi" "$OUT/apk/res/mipmap-xxxhdpi" \
         "$OUT/apk/assets/www" "$OUT/apk/class" "$OUT/apk/dex"

cp android/AndroidManifest.xml "$OUT/apk/AndroidManifest.xml"
cp android/res/values/strings.xml "$OUT/apk/res/values/strings.xml"

for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  d="${pair%%:*}"; px="${pair##*:}"
  cp "build/icons/ic_launcher-$px.png" "$OUT/apk/res/mipmap-$d/ic_launcher.png"
done

# game files
cp index.html style.css manifest.json sw.js "$OUT/apk/assets/www/"
mkdir -p "$OUT/apk/assets/www/js" "$OUT/apk/assets/www/icons"
cp js/*.js "$OUT/apk/assets/www/js/"
cp icons/icon.svg "$OUT/apk/assets/www/icons/"

echo "== resurslar =="
"$BT/aapt2" compile --dir "$OUT/apk/res" -o "$OUT/apk/res.zip"
"$BT/aapt2" link \
  -o "$OUT/apk/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$OUT/apk/AndroidManifest.xml" \
  -A "$OUT/apk/assets" \
  --min-sdk-version 21 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay \
  "$OUT/apk/res.zip"

echo "== java =="
javac -source 8 -target 8 -nowarn -encoding UTF-8 \
  -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
  -d "$OUT/apk/class" \
  $(find android/src -name '*.java')

echo "== dex =="
"$BT/d8" --lib "$ANDROID_JAR" --min-api 21 --output "$OUT/apk/dex" \
  $(find "$OUT/apk/class" -name '*.class')

echo "== paket =="
cp "$OUT/apk/unsigned.apk" "$OUT/apk/app.apk"
(cd "$OUT/apk/dex" && zip -q -X "$OUT/apk/app.apk" classes.dex)

"$BT/zipalign" -f -p 4 "$OUT/apk/app.apk" "$OUT/apk/aligned.apk"

echo "== imza =="
KS="$OUT/keys/release.jks"
KS_PASS="${KEYSTORE_PASS:-goldmineridle}"
KS_ALIAS="${KEYSTORE_ALIAS:-goldminer}"
if [ ! -f "$KS" ]; then
  mkdir -p "$OUT/keys"
  keytool -genkeypair -v -keystore "$KS" -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=Gold Miner Idle, OU=Games, O=Gold Miner Idle, L=Baku, C=AZ" > /dev/null 2>&1
  echo "yeni imza açarı yaradıldı: $KS"
fi

"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$APK" "$OUT/apk/aligned.apk"

"$BT/apksigner" verify --print-certs "$APK" | head -4

echo
echo "APK: $APK"
ls -lh "$APK"
