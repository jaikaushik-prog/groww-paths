"""Build read-only fixture exports. Re-run engine/run_export.py first if inputs change."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
rows={r['id']:r for r in json.loads((root/'engine/scenarios.json').read_text()) if r['id'].startswith(('aarav_','kabir_')) or r['id']=='control_deeper_fall'}
fx=json.loads((root/'engine/fictional-examples.json').read_text())
(root/'dist/scenarios.js').write_text('const canon='+json.dumps(rows,ensure_ascii=False)+';\nconst fixtures='+json.dumps(fx,ensure_ascii=False)+';\n')
