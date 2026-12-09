#!/bin/sh
# ставит новую версию в version.txt и в index.html — телефон сравнивает их и сам подтягивает свежую игру
cd "$(dirname "$0")/.." && V=$(date +%s) && printf '%s' "$V" > version.txt && sed -i -E "s/const BUILD='[0-9]+'/const BUILD='$V'/" index.html && echo "$V"
