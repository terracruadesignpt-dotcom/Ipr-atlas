# Junta src/app.html ao servidor: python3 build.py → _worker.js
import json, pathlib
d = pathlib.Path(__file__).parent
w = (d / 'src/worker.js').read_text()
app = (d / 'src/app.html').read_text()
(d / '_worker.js').write_text(w.replace('"__APP__"', json.dumps(app, ensure_ascii=False)))
print('ok', len(app))
