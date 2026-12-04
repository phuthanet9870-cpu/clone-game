#!/bin/bash
cd "$(dirname "$0")/src"
python3 - <<'PY'
t=open('template.html').read()
js=''.join(open(f).read()+'\n' for f in ['data.js','sprites.js','game.js','ui.js'])
open('../index.html','w').write(t.replace('/*JS*/',js.replace('</script>','<\\/script>')))
PY
