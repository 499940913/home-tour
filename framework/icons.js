const glyphs={
 ruler:'<path d="M3 15 15 3l6 6L9 21zM6 12l3 3m0-6 2 2m1-5 3 3" stroke-linejoin="round"/>' ,
 sunset:'<path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M3 10l1.6 1.6M21 10l-1.6 1.6M12 2v6m-2.7-2.6L12 8l2.7-2.6"/>',
 book:'<path d="M12 6C8 4 5 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-3-1-6-1-10 1v14M5 9h4M5 12h4M15 9h4M15 12h4"/>',
 moon:'<path d="M21 14.1A9.4 9.4 0 0 1 9.9 3 9.45 9.45 0 1 0 21 14.1Z"/>',
 bulb:'<path d="M9 17h6m-5 3h4m-4.8-5.7C9 12 6.8 11.6 6.8 8.6a5.2 5.2 0 1 1 10.4 0c0 3-2.2 3.4-2.4 5.7z" fill="currentColor" fill-opacity=".17"/><path d="m3.2 3.1 1 1M19.8 4.1l1-1M1.6 9H3m18 0h1.4"/>',
 unlit:'<path d="M9 17h6m-5 3h4M7.3 6.2a5.2 5.2 0 0 0-.5 2.4c0 3 2.2 3.4 2.4 5.7h5.6m1.5-3.1a5.2 5.2 0 0 0-7.1-7M3 3l18 18"/>',
 pano:'<ellipse cx="12" cy="12" rx="9.5" ry="6.3"/><path d="M3 13c4-2 14-2 18 0M9 6l3-2 3 2m-3-2v8m-2 6 2 2 2-2"/>',
 photo:'<rect x="3" y="4.5" width="18" height="15" rx="2.2"/><circle cx="8" cy="9.5" r="1.45"/><path d="m4 17 4-3.5 3.5 2.8L16 11l5 4.7"/>',
 live:'<path d="m12 2 9 5.2v9.6L12 22l-9-5.2V7.2L12 2Zm0 20v-9.8m-9-5 9 5 9-5M7.5 4.6l9 5"/>',
 bird:'<path d="M12 3 2 8.5 12 14l10-5.5Zm-10 10L12 18.5 22 13M2 17.5 12 23l10-5.5"/>',
 mep:'<path d="M5 19V7h5m4-3h5v6M9 19h10v-5"/><circle cx="5" cy="19" r="2.1"/><circle cx="19" cy="12" r="2.1"/><circle cx="12" cy="5.5" r="2.2"/>',
 map:'<path d="M10 3H3v18h5m5 0h8v-9M14 3h7v5M3 12h6V8m4 4h4m-3 0v5m7-5h-2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.25"/><rect x="14" y="3" width="7" height="7" rx="1.25"/><rect x="3" y="14" width="7" height="7" rx="1.25"/><rect x="14" y="14" width="7" height="7" rx="1.25"/>',
 settings:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.25"/><circle cx="15" cy="17" r="2.25"/>',
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2.5m0 15V22M2 12h2.5m15 0H22M4.9 4.9l1.8 1.8m10.6 10.6 1.8 1.8m0-14.2-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
 cloud:'<path d="M6 18a4.6 4.6 0 0 1-.4-9.2 6.4 6.4 0 0 1 12.2 1.5A3.9 3.9 0 1 1 18 18Z"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 unfull:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 focus:'<path d="M2 8V4h4m12 0h4v4M2 16v4h4m12 0h4v-4"/><circle cx="12" cy="12" r="3"/>',
 expand:'<path d="m4 9 8 8 8-8"/>',
 up:'<path d="m4 15 8-8 8 8"/>',
 back:'<path d="m14 6-6 6 6 6"/>',
 next:'<path d="m10 6 6 6-6 6"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',
 minus:'<path d="M4 12h16"/>',
 home:'<path d="M4 9a8.5 8.5 0 1 1 1 8m-1-8V3m0 6h6"/>',
 center:'<circle cx="12" cy="12" r="7.3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
 play:'<path fill="currentColor" d="M7 4 20 12 7 20Z"/>',
 pause:'<path stroke-width="3.5" d="M8 5v14m8-14v14"/>',
 dot:'<circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
 marker:'<path d="M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.45"/>',
 noMarker:'<path d="m3 3 18 18M7 5.1A7 7 0 0 0 5 10q0 5 7 12l4-4m2.2-4.1a7.1 7.1 0 0 0-7.4-10.8"/>',
 save:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 vertical:'<rect x="2.7" y="4.5" width="18.6" height="15" rx="2"/><path d="M12 5v14"/>',
 horizontal:'<rect x="4.5" y="2.7" width="15" height="18.6" rx="2"/><path d="M5 12h14"/>',
 compare:'<path d="M4 3h9v14H4zM16 8h4v13h-9v-1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
 tick:'<path d="m4 12 5 5L20 6"/>',
 more:'<path stroke-width="3.2" d="M5 12v.05M12 12v.05M19 12v.05"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 layer:'<rect x="4" y="5" width="12" height="15" rx="1.4"/><path d="M8 2h12v14M8 10h4m-4 4h4"/>',
 swap:'<path d="M3 7h17l-4-4M21 17H4l4 4"/>',
 cursor:'<path d="m12 3 7 17-7-3-7 3Z"/>',
 search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>'
};
const icon=(k,size=18)=>'<svg class="ico" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">'+(glyphs[k]||'')+'</svg>';
function btn(label,ico,txt='',cls='',fn=null){
 const b=el('button',cls);b.type='button';b.setAttribute('aria-label',label);b.title=label;
 b.innerHTML=(ico?icon(ico):'')+(txt?'<span>'+esc(txt)+'</span>':'');
 if(fn)b.onclick=fn;return b
}
function select(b,yes){b.classList.toggle('on',!!yes);b.setAttribute('aria-pressed',String(!!yes));return b}
function caption(id,label,ico,txt=''){
 const n=$(id);n.setAttribute('aria-label',label);n.title=label;n.innerHTML=(ico?icon(ico):'')+(txt?'<span>'+esc(txt)+'</span>':'')
 return n
}
function rule(root,label=''){
 const h=el('h3','subhead',label);root.append(h);return h
}
function note(root,txt,cls='aside-note'){
 const p=el('p',cls,txt);root.append(p);return p
}
function segment(root,name,arr,value,update){
 const set=el('div','seg');
 set.setAttribute('role','group');set.setAttribute('aria-label',name);
 for(const [k,txt,ico] of arr)set.append(select(btn(name+' · '+txt,ico,txt,'',()=>update(k)),k===value));
 root.append(set);return set
}
