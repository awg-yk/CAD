#!/bin/sh
# usage: build.sh <dir containing node_modules with three + esbuild>
set -e
D="$(cd "$(dirname "$0")" && pwd)"
NODE_PATH="$1/node_modules" "$1/node_modules/.bin/esbuild" "$D/main.js" --bundle --minify --format=iife --outfile="$D/bundle.js"
python3 - "$D" <<'PY'
import sys;d=sys.argv[1]
t=open(d+"/template.html").read().replace("/*BUNDLE*/",open(d+"/bundle.js").read().replace("</script>","<\\/script>"))
open(d+"/../fig1_interactive.html","w").write(t)
PY
rm "$D/bundle.js"
