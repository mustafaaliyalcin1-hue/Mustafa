#!/bin/bash
# yayinla.sh <web çıktısı> : Kur.WebDerle çıktısını mahalle-efsanesi/ köküne mahalle.* adıyla koyar, oda dosyalarını kopyalar, sayfadaki dosya adlarını düzeltir.
set -e; W=${1%/}; Y=$(cd "$(dirname "$0")/.." && pwd); n=$(basename "$W"); mkdir -p "$Y/Build"
for u in data.unityweb framework.js.unityweb loader.js wasm.unityweb; do cp "$W/Build/$n.$u" "$Y/Build/mahalle.$u"; done
cp "$W/oda.js" "$W/oda-pencere.js" "$W/arkadas.js" "$W/foto.js" "$Y/"   # çevrim içi oda, arkadaşlar ve fotoğraf penceresi (şablondaki dosyalar)
sed "s#Build/$n\.#Build/mahalle.#g" "$W/index.html" > "$Y/index.html"; echo "sayfadaki dosya adı: $(grep -c 'Build/mahalle\.' "$Y/index.html")"
