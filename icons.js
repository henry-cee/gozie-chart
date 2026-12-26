const P={channel:'<path d="m3 16 15-12M6 21 21 9M3 16l3 5M18 4l3 5"/><circle cx="3" cy="16" r="1.5"/><circle cx="18" cy="4" r="1.5"/>',pitchfork:'<path d="M3 20 20 3M3 12 12 3M11 20 22 9M3 12l8 8"/><circle cx="3" cy="20" r="1.5"/>',fibtime:'<path d="M3 3v18M8 3v18M15 3v18M22 3v18M3 16l5-8"/><circle cx="3" cy="16" r="1.3"/>',fibfan:'<path d="M3 20 21 3M3 20 21 9M3 20 21 15M3 20h18"/><circle cx="3" cy="20" r="1.5"/>',spiral:'<path d="M12 12c2-4 7-1 5 4-3 7-15 4-15-5 0-8 9-12 17-7"/><circle cx="12" cy="12" r="1.2"/>',gannbox:'<rect x="3" y="3" width="18" height="18"/><path d="M3 3l18 18M3 21 21 3M12 3v18M3 12h18"/>',pattern:'<path d="m3 17 4-12 5 9 5-6 4 12"/><circle cx="3" cy="17" r="1.2"/><circle cx="7" cy="5" r="1.2"/><circle cx="12" cy="14" r="1.2"/><circle cx="17" cy="8" r="1.2"/>',curve:'<path d="M3 20Q10 0 21 7"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="7" r="1.5"/>',arrowup:'<path d="m12 3-8 9h5v9h6v-9h5z"/>',arrowdown:'<path d="m12 21 8-9h-5V3H9v9H4z"/>',pin:'<path d="M12 22s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13z"/><circle cx="12" cy="9" r="2"/>',comment:'<path d="M4 5h16v11H9l-5 4z"/>',dot:'<circle cx="12" cy="12" r="3" fill="currentColor"/>',cursor:'<path d="m5 3 14 9-7 1-3 7z"/>',refresh:'<path d="M20 11A8 8 0 1 0 18 17M20 4v7h-7"/>',up:'<path d="M12 21V5m-6 6 6-6 6 6M4 2h16"/>',down:'<path d="M12 3v16m-6-6 6 6 6-6M4 22h16"/>',back:'<path d="M20 12H4m7 7-7-7 7-7"/>',charttab:'<path d="m3 12 5-4 4 3 8-8M3 17l5-4 4 3 8-8v13H3z"/>',share:'<circle cx="5" cy="12" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="m8 10 8-4M8 14l8 4"/>',angle:'<path d="M3 20h18M3 20 18 5M9 20a6 6 0 0 0-2-4"/><circle cx="3" cy="20" r="1.5"/>',vertical:'<path d="M12 2v20"/><circle cx="12" cy="12" r="2"/>',eraser:'<path d="m4 14 10-10 7 7-10 10H8zM6 12l7 7M12 21h9"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/>',moon:'<path d="M20.5 14.2A9 9 0 0 1 9.8 3.5 9 9 0 1 0 20.5 14.2z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>',play:'<path d="m8 4 13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',step:'<path d="m4 5 12 7-12 7z" fill="currentColor"/><path d="M19 5v14" stroke-width="2"/>',skip:'<path d="m3 5 10 7-10 7zM13 5l8 7-8 7z" fill="currentColor"/>',flag:'<path d="M4 3v18M4 4h15l-3 4 3 4H4"/>',grip:'<path d="M8 4h.01M16 4h.01M8 9h.01M16 9h.01M8 14h.01M16 14h.01M8 19h.01M16 19h.01" stroke-width="3"/>',cross:'<path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="3"/>',trend:'<path d="m3 20 18-16"/><circle cx="3" cy="20" r="2"/><circle cx="21" cy="4" r="2"/>',horizontal:'<path d="M2 12h20"/><circle cx="10" cy="12" r="2.5" fill="currentColor"/>',ray:'<path d="M5 12h17"/><circle cx="4" cy="12" r="2"/>',fib:'<path d="M3 4h18M3 8h18M3 12h18M3 16h18M3 20h18M3 4v16" />',rectangle:'<rect x="4" y="4" width="16" height="16" rx="1"/><circle cx="4" cy="4" r="1.6"/><circle cx="20" cy="20" r="1.6"/>',long:'<path d="m4 16 5-5 4 3 7-10M14 4h6v6M4 20h16"/>',short:'<path d="m4 7 5 5 4-3 7 10M14 19h6v-6M4 4h16"/>',brush:'<path d="m14 4 6 6-8 8-5-5zM13 5l4-4 6 6-4 4M7 13c-5 0-4 7-6 9 5 0 9-1 10-5z"/>',text:'<path d="M4 4v3M4 4h16v3M12 4v16M8 20h8"/>',measure:'<path d="m3 17 14-14 4 4L7 21zM8 12l3 3m0-6 3 3m0-6 3 3"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',magnet:'<path d="M5 3v9a7 7 0 0 0 14 0V3h-5v9a2 2 0 0 1-4 0V3zM5 7h5m4 0h5"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',layers:'<path d="m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',candles:'<path d="M6 2v4M6 15v7M12 2v9M12 17v5M18 2v3M18 12v10"/><rect x="3.5" y="6" width="5" height="9" rx=".7"/><rect x="9.5" y="11" width="5" height="6" rx=".7"/><rect x="15.5" y="5" width="5" height="7" rx=".7"/>',indicator:'<path d="M3 3v18h18M6 15l4-5 4 4 7-9M6 19v-2M10 19v-4M14 19v-1M18 19v-5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9M10 21h4M12 2v1"/>',replay:'<path d="m12 5-8 7 8 7zm8 0-8 7 8 7z"/>',undo:'<path d="M3 10h12a6 6 0 1 1 0 12M3 10l5-5M3 10l5 5"/>',redo:'<path d="M21 10H9a6 6 0 1 0 0 12M21 10l-5-5m5 5-5 5"/>',camera:'<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v12H2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',settings:'<circle cx="12" cy="12" r="4"/><path d="m10 2-1 3-3 1-3-1-2 4 3 2v3l-2 2 2 4 3-1 3 1 1 3h4l1-3 3-1 2 1 2-4-2-2v-3l2-2-2-4-3 1-3-1-1-3z"/>',more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',plus:'<path d="M12 4v16M4 12h16"/>',list:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 12h8M8 17h8"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',flask:'<path d="M9 2h6M10 2v7L4 19q-1 3 3 3h10q4 0 3-3L14 9V2M7 16h10"/><path d="M11 13h1M15 19h1"/>',wallet:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M2 7V5l15-3M22 10h-7a3 3 0 0 0 0 6h7"/><circle cx="16" cy="13" r=".7"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',line:'<path d="m3 17 5-6 5 3 8-10"/>',area:'<path d="m3 17 5-6 5 3 8-10v17H3z"/>',compare:'<path d="M3 20 8 9l5 7 8-11M3 12l5 5 6-9 7 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 18v3h16v-3"/>',folder:'<path d="M2 6h7l3 3h10v12H2z"/>',save:'<path d="M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-8h10v8"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 2v6M16 2v6M3 10h18"/>',lock:'<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',star:'<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>',cursor:'<path d="M4 2l14 12-7 1-4 7z"/>',arrow:'<path d="m3 20 18-16M12 4h9v9"/>',circle:'<circle cx="12" cy="12" r="9"/>',triangle:'<path d="m12 3 10 18H2z"/>',path:'<path d="m3 19 6-12 6 8 6-11"/><circle cx="3" cy="19" r="2"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="15" r="2"/><circle cx="21" cy="4" r="2"/>',chart:'<path d="M3 3v18h18M6 15l4-4 4 2 7-9"/>',check:'<path d="m4 12 5 5L20 6"/>',moon:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'};
export function ico(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(P[name]||P.more)+'</svg>'}
export function fillIcons(root=document){root.querySelectorAll('[data-icon]').forEach(x=>{x.innerHTML=ico(x.dataset.icon)})}

// Drawing glyphs are rendered from simplified geometric constructions, with
// hollow control points identifying each tool's actual anchor geometry.
const dot=(x,y,r=1.8)=>`<circle cx="${x}" cy="${y}" r="${r}" class="drawing-glyph-anchor"/>`;
const dots=(...pts)=>pts.map(([x,y])=>dot(x,y)).join('');
const path=d=>`<path d="${d}"/>`;
const letter=(s,x,y,size=8)=>`<text x="${x}" y="${y}" font-size="${size}" font-family="Arial,sans-serif" stroke="none" fill="currentColor" text-anchor="middle">${s}</text>`;
const seg=(p,anchors=[])=>path(p)+dots(...anchors);
const iconLines={
 trend:seg('M4 20 20 4',[[4,20],[20,4]]),
 'trend-ray':seg('M3 21 22 2',[[6,18],[15,9]]),
 'info-line':seg('M3 19 18 4 M14 14h7v7h-7z',[[3,19],[18,4]]),
 extended:seg('M2 22 22 2',[[8,16],[16,8]]),
 angle:seg('M3 20H22 M3 20 19 4 M10 20a7 7 0 0 0-2-5',[[3,20],[19,4]]),
 horizontal:seg('M2 12H22',[[12,12]]),
 ray:seg('M4 12H22',[[4,12]]),
 vertical:seg('M12 2V22',[[12,12]]),
 crossline:seg('M2 12H22 M12 2V22',[[12,12]]),
 crosshair:path('M12 2v7m0 6v7M2 12h7m6 0h7'),
 'cursor-horizontal':path('M2 12h20'),
 'cursor-vertical':path('M12 2v20'),
 arrow:seg('M3 21 20 4 M14 4h6v6',[[3,21],[13,11]]),
 parallel:seg('M3 17 17 3 M7 21 21 7',[[3,17],[17,3],[7,21],[21,7]]),
 regression:seg('M3 12 20 3v11L3 23z M3 17 20 9',[[3,12],[20,3],[20,14],[3,23]]),
 'flat-channel':seg('M3 12 21 4 M3 19h18',[[3,12],[21,4],[3,19],[21,19]]),
 disjoint:seg('M3 11 20 4 M3 15 20 22',[[3,11],[20,4],[3,15],[20,22]]),
 pitchfork:seg('M3 19 22 1 M4 9l11 12 M4 9 12 1 M15 21 23 13',[[3,19],[4,9],[15,21]]),
 schiff:seg('M2 18 22 1 M3 21h7 M4 9l12 12 M4 9 12 1 M16 21 23 14',[[2,18],[4,9],[16,21]]),
 'modified-schiff':seg('M2 20 23 2 M3 10l12 12 M3 10 11 2 M15 22 23 14 M2 20 6 15',[[2,20],[3,10],[15,22]]),
 'inside-pitchfork':seg('M3 18 11 4 M8 17 17 2 M16 21 22 7 M3 18 16 21',[[3,18],[11,4],[16,21]]),
 fib:seg('M2 4h20M2 9h20M2 14h20M2 20h20',[[2,20],[22,4]]),
 extension:seg('M2 8 15 3l6 5M2 12h20M2 17h20M2 22h20',[[2,8],[15,3],[21,8]]),
 'fib-channel':seg('M2 17 20 4M2 21 20 8M5 10 20 0M8 23 22 13',[[2,17],[20,4],[5,10]]),
 'fib-time':seg('M4 2v20M9 2v20M15 2v20M22 2v20M4 17 9 9',[[4,17],[9,9]]),
 'fib-trend-time':seg('M4 3v18M10 3v18M16 3v18M22 3v18M4 6l6 14',[[4,6],[10,20],[16,14]]),
 'fib-fan':seg('M3 21 21 3M3 21 21 10M3 21 21 16M3 21h19M3 21V3M8 3v18',[[3,21],[21,3]]),
 'fib-spiral':path('M11 12c0-4 6-4 6 0 0 7-10 9-14 2-4-8 4-15 12-12 3 1 4 4 6 4')+dot(11,12)+dot(21,6),
 'fib-circles':path('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6')+dots([12,12],[21,12]),
 'fib-arcs':path('M2 5a10 10 0 0 0 20 0M5 5a7 7 0 0 0 14 0M8 5a4 4 0 0 0 8 0M11 5a1 1 0 0 0 2 0')+dot(12,5),
 'fib-wedge':seg('M3 3v18h19M3 3a18 18 0 0 1 18 18M3 9a12 12 0 0 1 12 12M3 15a6 6 0 0 1 6 6',[[3,3],[3,21],[21,21]]),
 pitchfan:seg('M2 21 22 2M2 21 22 8M2 21 22 15M2 21 20 22M5 8l9 9',[[2,21],[5,8],[14,17]]),
 'gann-box':seg('M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',[[3,21],[21,3]]),
 'gann-square':seg('M3 3h18v18H3zM3 3l18 18M3 21 21 3M3 12h18M12 3v18M3 3l18 9-9 9M3 21l9-18',[[3,21],[21,3]]),
 'gann-fan':seg('M3 21 5 3M3 21 11 3M3 21 22 2M3 21 22 9M3 21 22 15M3 21 22 19',[[3,21],[11,3]]),
 xabcd:seg('M3 20 7 4 13 14 18 5 21 20 3 20 13 14 21 20',[[3,20],[7,4],[13,14],[18,5],[21,20]]),
 abcd:seg('M3 4 7 19 17 4 21 20 7 19 17 4 3 4',[[3,4],[7,19],[17,4],[21,20]]),
 cypher:seg('M3 19 7 4 12 12 19 4 21 21 3 19 12 12 21 21',[[3,19],[7,4],[12,12],[19,4],[21,21]]),
 'head-shoulders':seg('M2 17 5 10 8 17 12 3 16 17 19 10 22 17M2 17h20',[[2,17],[5,10],[8,17],[12,3],[16,17],[19,10],[22,17]]),
 'triangle-pattern':seg('M3 3v18L22 12 3 3M3 21 10 5 15 16',[[3,3],[3,21],[10,5],[15,16],[22,12]]),
 'three-drives':seg('M2 4 6 17 9 7 13 20 16 9 20 22 23 3M2 4 23 3M6 17 20 22',[[2,4],[6,17],[9,7],[13,20],[16,9],[20,22],[23,3]]),
 volume: path('M3 21v-8M8 21V6M13 21V9M18 21V3'),
 cycles:seg('M3 2v20M9 2v20M15 2v20M21 2v20',[[3,12],[9,12],[15,12]]),
 'time-cycles':path('M1 5q7 0 8 10c0 4-4 4-4 0Q6 5 12 5q7 0 8 10c0 4-4 4-4 0Q17 5 23 5'),
 sine:seg('M2 9Q5 0 9 9t6 8Q19 24 23 10',[[2,9],[9,9],[19,17]]),
 long:seg('M4 4h17M4 20h17M4 15h17',[[4,4],[4,20]])+letter('L',12,13,8.5),
 short:seg('M4 4h17M4 9h17M4 20h17',[[4,4],[4,20]])+letter('S',12,17,8.5),
 'price-range':seg('M4 3h17M4 21h17M12 5v14 M9 8l3-3 3 3 M9 16l3 3 3-3',[[20,3],[4,21]]),
 'date-range':seg('M3 4v17M21 4v17M5 13h14 M8 10l-3 3 3 3 M16 10l3 3-3 3',[[3,21],[21,4]]),
 'date-price-range':seg('M3 3h18v18H3zM6 12h12M12 6v12M9 9l3-3 3 3M9 15l3 3 3-3',[[3,21],[21,3]]),
 avwap:seg('M2 21 22 3M4 10v8M10 6v14M16 2v14M3 12h2v4H3zM9 9h2v7H9zM15 5h2v6h-2z',[[2,21]]),
 'arrow-marker':path('M3 21 7 13 17 3 21 7 11 17zM7 13l4 4'),
 'arrow-up':path('M12 3 3 12h6v9h6v-9h6z'),
 'arrow-down':path('M12 21 3 12h6V3h6v9h6z'),
 rectangle:seg('M4 4h16v16H4z',[[4,4],[20,4],[20,20],[4,20]]),
 'rotated-rect':seg('M2 13 13 2 22 11 11 22z',[[2,13],[13,2],[22,11],[11,22]]),
 ellipse:path('M2 12a10 7 0 1 0 20 0a10 7 0 1 0-20 0')+dots([2,12],[12,5],[22,12],[12,19]),
 circle:path('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18')+dots([12,12],[21,12]),
 triangle:seg('M3 4v17h18z',[[3,4],[3,21],[21,21]]),
 brush:path('M3 20c3-2 2-9 7-10 3-1 7 2 4 6-2 4-8 4-11 4zM13 10q3-7 9-8'),
 highlighter:path('M4 15l5-5 5 5-5 5zM9 10 17 2l5 5-8 8M4 15l-2 4 5 3 2-2'),
 path:seg('M1 17 8 10 14 16 22 7M16 7h6v6',[[8,10],[14,16]]),
 polyline:seg('M3 20 5 7 12 12 18 3 21 17 3 20 12 12 21 17',[[3,20],[5,7],[12,12],[18,3],[21,17]]),
 arc:seg('M3 20 20 4Q23 17 12 21 7 23 3 20',[[3,20],[20,4],[12,21]]),
 curve:seg('M3 21Q3 4 21 3',[[3,21],[3,9],[21,3]]),
 'double-curve':seg('M3 21C22 21 3 3 21 3',[[3,21],[17,17],[8,7],[21,3]]),
 text:path('M4 4h16M4 4v3M20 4v3M12 4v16M9 20h6'),
 note:path('M3 3h18v14H3zM12 17v4M9 6h6M12 6v8')+dot(12,22,1.1),
 'price-note':path('M3 3h18v14H3zM12 17v4')+letter('$',12,14,12)+dot(12,22,1.1),
 'price-label':seg('M5 3h16v14H5v4H2l3-4z',[[3,21]]),
 callout:path('M3 3h18v14H8l-5 5z'),
 comment:path('M3 18V12a7 7 0 0 1 7-7h5a6 6 0 0 1 0 13z'),
 'flag-mark':seg('M3 21V3h18l-6 6 6 6H3',[[3,21]]),
 pin:path('M12 22S5 14 5 9a7 7 0 1 1 14 0c0 5-7 13-7 13z')+dot(12,9,2.1),
 signpost:path('M12 18v4M12 2a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 5l1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.6-3 1.6.5-3.5L7 8.5l3.5-.5z'),
};
const wave=(labels,pts)=>seg('M'+pts.map(p=>p.join(' ')).join('L'),pts)+labels.map((l,i)=>letter(l,pts[i][0],Math.max(6,pts[i][1]-3),5.9)).join('');
iconLines['elliott-impulse']=wave(['','1','','','', '5'],[[2,21],[6,9],[9,15],[13,6],[17,13],[22,7]]);
iconLines['elliott-correction']=wave(['','A','','C'],[[2,19],[7,10],[13,18],[21,9]]);
iconLines['elliott-triangle']=wave(['','A','','','','E'],[[2,20],[6,9],[10,17],[14,10],[18,17],[22,11]]);
iconLines['elliott-double']=wave(['','W','','Y'],[[2,19],[7,10],[13,18],[21,9]]);
iconLines['elliott-triple']=wave(['','W','','','','Z'],[[2,20],[6,9],[10,17],[14,10],[18,17],[22,11]]);
export function drawingIcon(id,fallback=id){return '<svg class="ico drawing-glyph" viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+(iconLines[id]||P[fallback]||P.more)+'</svg>'}
