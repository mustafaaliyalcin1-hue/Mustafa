#!/bin/bash
# yayinla.sh <web çıktısı> : Kur.WebDerle çıktısını mahalle-efsanesi/ köküne mahalle.* adıyla koyar, sayfadaki dosya adlarını düzeltir.
set -e; W=${1%/}; Y=$(cd "$(dirname "$0")/.." && pwd); n=$(basename "$W"); mkdir -p "$Y/Build"
for u in data.unityweb framework.js.unityweb loader.js wasm.unityweb; do cp "$W/Build/$n.$u" "$Y/Build/mahalle.$u"; done
sed "s#Build/$n\.#Build/mahalle.#g" "$W/index.html" > "$Y/index.html"; echo "sayfadaki dosya adı: $(grep -c 'Build/mahalle\.' "$Y/index.html")"
