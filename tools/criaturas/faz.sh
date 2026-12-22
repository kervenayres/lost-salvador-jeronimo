#!/bin/bash
# esculpe uma ou mais criaturas, tres por vez:  bash tools/criaturas/faz.sh siri mula ...   ("tudo" = todas)
cd "$(dirname "$0")/../.."; BL="$(ls -d /c/Program\ Files/Blender\ Foundation/*/blender.exe | tail -1)"; L=("$@"); [ "$1" = tudo ] && L=($(ls tools/criaturas/tmp/*.json | xargs -n1 basename | sed 's/.json//'))
i=0; for k in "${L[@]}"; do ("$BL" -b --factory-startup --python tools/criaturas/esculpe.py -- $k public/criaturas > tools/criaturas/tmp/$k.log 2>&1; grep -E "EXPORTADO|Error|line [0-9]+" tools/criaturas/tmp/$k.log | tail -6) & i=$((i+1)); [ $((i%3)) = 0 ] && wait; done; wait
node -e "const f=require('fs');f.writeFileSync('public/criaturas/lista.json',JSON.stringify(f.readdirSync('public/criaturas').filter(x=>x.endsWith('.z')).map(x=>x.slice(0,-2))))"
