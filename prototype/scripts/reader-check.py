"""Create a local QA-only page with the release OCR assets and a fictional PNG."""
from pathlib import Path
import base64,sys
sample=base64.b64encode(Path(__file__).with_name('listing-example.png').read_bytes()).decode()
qa="""<script>
(async function(){
 document.body.innerHTML='<p role="status">Checking the sample listing…</p>';
 const el=document.querySelector('p');
 try{
 const bytes=Uint8Array.from(atob('SAMPLE_DATA'),a=>a.charCodeAt(0));
 const f=new File([bytes],'listing-example.png',{type:'image/png'});
 const raw=await recognise(f),fields=extract(raw);
 el.textContent=(fields.price===120000&&fields.months===24?'Passed':'Check')+' · '+raw;
 }catch(e){ el.textContent='OCR failed · '+e.message; }
})();
</script>""".replace('SAMPLE_DATA',sample)
Path(sys.argv[2]).write_text(Path(sys.argv[1]).read_text().replace('</body>',qa+'</body>'))
