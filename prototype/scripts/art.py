from pathlib import Path
art=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 39 640 386" fill="none" stroke-linecap="round" stroke-linejoin="round">
<defs>
 <linearGradient id="tank" x1=".3" x2=".65" y2="1"><stop stop-color="#75f1c0"/><stop offset=".27" stop-color="#27cb96"/><stop offset=".6" stop-color="#06a87b"/><stop offset="1" stop-color="#026e68"/></linearGradient>
 <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#aab8c5"/><stop offset=".4" stop-color="#f2f5ef"/><stop offset="1" stop-color="#748299"/></linearGradient>
 <linearGradient id="metal" x2="0.2" y2="1"><stop stop-color="#515970"/><stop offset="1" stop-color="#172331"/></linearGradient>
 <g id="wheel">
 <circle r="74" fill="#1a2433"/><circle r="70" stroke="#354050" stroke-width="4" stroke-dasharray="3 5"/>
 <circle r="58" stroke="#111a27" stroke-width="3" fill="#c0d9d6"/><circle r="53" stroke="#566174" stroke-width="5"/><circle r="49" stroke="#1c2939" stroke-width="4"/>
''']
for n in range(10):
 art.append(f'<g transform="rotate({36*n})"><path d="M-1-8L-14-50H-6L6-8Z" fill="#273347"/><path d="M3-9L11-49" stroke="#657787" stroke-width="2"/></g>')
art.append('''<circle r="32" stroke="#8395a3" stroke-width="5" fill="#48566c"/>
 <circle r="31" stroke="#c5d1ce" stroke-dasharray="5 4" stroke-width="4"/>
 <circle r="23" fill="#344359" stroke="#18273a" stroke-width="5" stroke-dasharray="7 7"/>
 <circle r="11" fill="#bec7d4" stroke="#263344" stroke-width="4"/><circle r="4" fill="#394256"/>
 </g></defs>
 <rect width="640" height="436" fill="#e8f7f3"/>
 <ellipse cx="316" cy="372" rx="232" ry="14" fill="#739990" opacity=".22"/>
<g transform="translate(-3 -4)">
<use href="#wheel" x="166" y="304"/><use href="#wheel" x="480" y="304"/>
<g stroke="#19273a" stroke-width="7">
 <path d="M83 295q17-101 130-69l37 18-11 20c-44-41-125-63-156 31" fill="#2c3747"/>
 <path d="M410 266q24-57 101-43l27 15-32-5c-36-9-63 11-75 30Z" fill="url(#tank)" stroke-width="3"/>
 <path d="M173 307l103-4 72 14 56-120-202 20 87 96" stroke-width="13"/>
 <path d="M166 304l100-44-11 41z" fill="#293443"/><path d="M172 308l110-7" stroke="#76818e" stroke-width="4"/>
 <path d="M219 195l-40 102" stroke-width="14"/>
 <path d="M219 195l-40 102" stroke="#bfc2c4" stroke-width="7"/>
 <path d="M211 224l-22 59" stroke="#222a36" stroke-width="17"/>
 <path d="M211 224l-22 59" stroke="#eb9a33" stroke-width="17" stroke-dasharray="2 5"/>
 <path d="M369 301q35-17 43-107" stroke-width="12"/>
 <path d="M251 227l111-8-9 89-76 11-27-34z" fill="url(#metal)"/>
 <path d="M340 226l39-2-16 58-44-4z" fill="#637384"/>
</g>''')
for j in range(7):
 art.append(f'<path d="M{335-2*j} {231+6*j}l39 1" stroke="#172838" stroke-width="5"/><path d="M{335-2*j} {229+6*j}l39 1" stroke="#aabad0" stroke-width="1.7"/>')
art.append('''<path d="M375 237q40 27 11 67q-9 17-85 15h-77" stroke="#1b2c39" stroke-width="16"/>
<path d="M375 237q40 27 11 67q-9 17-85 15h-77" stroke="url(#chrome)" stroke-width="10"/>
<circle cx="309" cy="293" r="30" fill="#334258" stroke="#1a2536" stroke-width="7"/>
<circle cx="309" cy="293" r="20" stroke="#536278" stroke-width="3"/>
<path d="M298 294h22" stroke="#94a5ad" stroke-width="4"/>
<path d="M118 273L246 302 293 317l-9 11-127-13-42-23Z" fill="url(#metal)" stroke="#151f2e" stroke-width="4"/>
<path d="M138 282l118 28-9 6-102-17Z" fill="url(#chrome)"/>
<path d="M117 274l-2 18 16 7 3-20Z" fill="#8996a0"/>
<path d="M229 214L314 229 282 266 243 255Z" fill="url(#tank)" stroke="#19283c" stroke-width="5"/>
<path d="M249 236L288 242" stroke="#e8f3cc" stroke-width="4"/>
<path d="M96 198l9 9-24 29" stroke="#152335" stroke-width="7"/>
<path d="M92 199l23-1" stroke="#d8633f" stroke-width="9"/>
<path d="M103 185l36-5 35 11 75 6 40 15-12 17-160-29Z" fill="#088f74" stroke="#172b35" stroke-width="4"/>
<path d="M105 183q13-10 47-9l50 6q26 4 43 13c12 6 41 1 59-4l-5 21-83-5Z" fill="#242633" stroke="#202c3b" stroke-width="3"/>
<path d="M119 180q17-6 65 2m7 2q28 1 50 12l22 3" stroke="#806e5d" stroke-width="5"/>
<path d="M299 207c3-28 52-52 83-43 16 4 30 18 29 30-1 14-28 29-51 32l-31-1-36-10Z" fill="url(#tank)" stroke="#243a45" stroke-width="4"/>
<path d="M318 187q24-23 53-18" stroke="#a9f9da" stroke-width="5"/>
<path d="M320 205q38 10 74-17" stroke="#f4f3d4" stroke-width="5"/>
<path d="M398 161l28 5 54 139" stroke="#172637" stroke-width="16"/>
<path d="M412 165l16 4 49 127" stroke="#93a8b8" stroke-width="8"/>
<path d="M457 246l20 54" stroke="#364355" stroke-width="14"/>
<path d="M456 245l18 48" stroke="#b5c0c9" stroke-width="3"/>
<path d="M444 204l10 28" stroke="#191f2f" stroke-width="14"/>
<path d="M411 160l-21-21-36 1m29-1-15-28-15-9m60 61 19-30 26-4" stroke="#223244" stroke-width="6"/>
<path d="M361 107l-15-6m112 28 14-1" stroke="#222f3b" stroke-width="11"/>
<path d="M350 99l9 4" stroke="#697688" stroke-width="4"/>
<path d="M435 132l-3-28 12-11" stroke="#202d3c" stroke-width="3"/>
<ellipse cx="446" cy="93" rx="13" ry="7" fill="#2a3a46" transform="rotate(-18 446 93)"/>
<path d="M408 157l25-4" stroke="#2b3e50" stroke-width="12"/>
<path d="M424 172q24-8 32 15q1 24-26 18l-14-6-3-18Z" fill="#263341" stroke="#1a2837" stroke-width="3"/>
<ellipse cx="451" cy="186" rx="9" ry="18" fill="#fffad8" stroke="#8e9d9d" stroke-width="4" transform="rotate(-18 451 186)"/>
<circle cx="418" cy="196" r="7" fill="#ffb14c" stroke="#424651" stroke-width="3"/>
<circle cx="481" cy="303" r="6" fill="#8495b1" stroke="#222c3f" stroke-width="3"/>
<path d="M272 307l-11 26-8 4m19-47-19 3" stroke="#202c39" stroke-width="6"/>
</g></svg>''')
Path("dist/assets/bike.svg").write_text(''.join(art))
