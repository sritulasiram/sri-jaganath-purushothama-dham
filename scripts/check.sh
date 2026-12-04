#!/usr/bin/env bash
# Static checks run in CI and locally: JS syntax, no external requests, referenced files exist.
set -euo pipefail
cd "$(dirname "$0")/.."
fail=0

for f in assets/js/house.js assets/js/ui.js; do
  node --check "$f" && echo "ok   syntax  $f"
done

if grep -nE 'https?://(cdn|fonts)\.' index.html assets/css/style.css assets/js/*.js; then
  echo "FAIL external CDN/font reference found (site must be self-contained)"; fail=1
else echo "ok   no CDN or font-host references"; fi

# every local src/href/url() referenced from index.html and the CSS must exist
refs=$( { grep -oE '(src|href)="[^"#:]+"' index.html | sed -E 's/^[a-z]+="//; s/"$//'; \
          grep -oE 'url\([^)]+\)' assets/css/style.css | sed -E 's/url\(//; s/\)//; s/"//g' | sed 's#^\.\./#assets/#'; } | sort -u )
for r in $refs; do
  [ -e "$r" ] && echo "ok   exists  $r" || { echo "FAIL missing $r"; fail=1; }
done
exit $fail
