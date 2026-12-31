#!/bin/sh
# sh build.sh <dossier build-tools> <android.jar> <cle.jks> <mot de passe> <sortie.apk>
set -e
cd "$(dirname "$0")"
BT=$1; JAR=$2; CLE=$3; export MDP=$4; SORTIE=$5
T=$(mktemp -d)
cp -r assets res "$T"
cp ../img/logo-nouveau.png "$T/assets/logo.png"
cp ../img/place.webp "$T/assets/fond.webp"
cp ../fonts/titan-one-latin-400-normal.woff2 "$T/assets/titan.woff2"
cp ../fonts/rubik-latin-400-normal.woff2 "$T/assets/rubik.woff2"
mkdir -p "$T/res/drawable"
cp icone.png "$T/res/drawable/icone.png"
"$BT/aapt2" compile --dir "$T/res" -o "$T/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A "$T/assets" -o "$T/base.apk" "$T/res.zip"
mkdir "$T/classes"
javac -nowarn -source 8 -target 8 -classpath "$JAR:$BT/core-lambda-stubs.jar" -d "$T/classes" src/fr/smhsmp/launcher/*.java
"$BT/d8" --min-api 24 --lib "$JAR" --output "$T" $(find "$T/classes" -name '*.class')
(cd "$T" && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 "$T/base.apk" "$T/aligne.apk"
"$BT/apksigner" sign --ks "$CLE" --ks-pass env:MDP --out "$SORTIE" "$T/aligne.apk"
"$BT/apksigner" verify "$SORTIE"
rm -rf "$T"
