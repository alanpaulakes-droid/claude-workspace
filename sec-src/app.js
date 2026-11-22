/* ============================================================
   APLICACIÓN: estado, router, render de módulos, quiz, simulador,
   calculadoras, buscador. Lee los objetos de datos (RIC, PREGUNTAS,
   FIG, QIMG, TEORIA, PRACTICA, PROYECTO, PRUEBAS, CASOS, ...).
   ============================================================ */
(()=>{"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const VF='<span class="vf" title="Dato a verificar en el pliego vigente publicado por la SEC">⚠ verificar</span>';
const fmt=s=>String(s).replace(/«((?:RIC|DS|IEC|NTCS|Ley)[^»]*)»/g,'<span class="ref">$1</span>').replace(/⚠(\s*verificar)?/g,VF);
const fmtRef=s=>esc(s).replace(/⚠(\s*verificar)?/g,VF);
const nf=(x,d=0)=>Number(x).toLocaleString("es-CL",{minimumFractionDigits:d,maximumFractionDigits:d});
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ricName=n=>({GEN:"Teoría y fundamentos",CERT:"Proceso de certificación",CASO:"Análisis de caso"})[n]||`RIC N°${n}`;
const uclOf=q=>q.u||RIC2UCL[q.ric]||0;
const uclName=n=>n?`UCL ${n}`:"General";
const pickQs=(pool,n)=>{const f=pool.filter(q=>S.fails[q.id]).sort((a,b)=>S.fails[b.id]-S.fails[a.id]),nu=shuffle(pool.filter(q=>!S.fails[q.id]&&!S.ans[q.id])),ok=shuffle(pool.filter(q=>!S.fails[q.id]&&S.ans[q.id]));return f.concat(nu,ok).slice(0,n)};

/* ---------- Estado persistente ---------- */
const KEY="secric.v2";
const S=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}return Object.assign({read:{},ans:{},fails:{},sims:[],mini:{},theme:null},d)})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const record=(q,ok)=>{const a=S.ans[q.id]||{n:0,ok:0};a.n++;if(ok)a.ok++;S.ans[q.id]=a;if(ok)delete S.fails[q.id];else S.fails[q.id]=(S.fails[q.id]||0)+1;save()};

/* ---------- Tema ---------- */
const applyTheme=()=>{if(S.theme)document.documentElement.dataset.theme=S.theme;else delete document.documentElement.dataset.theme};
applyTheme();
$("#themeBtn").onclick=()=>{const dark=S.theme?S.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;S.theme=dark?"light":"dark";applyTheme();save()};

/* ---------- Módulos ---------- */
const STUDY=[["plan","Plan para mañana","🗓"],["certificacion","Cómo es tu evaluación","🎯"],["estudiar","Ruta por UCL (5 unidades)","📘"],["ric","Fichas RIC 01–19","📄"],["teoria","Teoría eléctrica","⚡"],["diagramas","Diagramas","🖼"],["practica","Instalación paso a paso","🔧"],["proyecto","Proyecto y TE1","📐"],["pruebas","Pruebas y mediciones","📏"],["casos","Casos resueltos","🏠"],["hoja","Hoja de valores clave","📌"],["recursos","Glosario, tablas y checklist","📚"]];
const TESTS=[["evaluar","Centro de evaluación","★"],["simulador","Prueba de conocimientos","⏱"],["tarjetas","Tarjetas de repaso","🃏"],["caso","Análisis de caso","💬"],["terreno","Preparar observación en terreno","✅"],["banco","Banco de preguntas","📋"],["repaso","Repaso de falladas","↻"]];
const MOD=[["inicio","Inicio","⌂"],...STUDY,...TESTS];
const READKEYS=["certificacion",...UCL.map(u=>"ucl"+u.n),...RIC.filter(r=>r.prio).map(r=>"ric"+r.n),"teoria","diagramas","practica","proyecto","pruebas","casos","recursos"];
const progress=()=>Math.round(READKEYS.filter(k=>S.read[k]).length/READKEYS.length*100);
const setProg=()=>{const p=progress();const el=$("#progTop");el.setAttribute("aria-valuenow",p);el.firstElementChild.style.width=p+"%"};

function renderSide(cur){
  const L=(id,t,ic)=>`<a href="#/${id}" ${cur===id?'aria-current="page"':""}><span class="num">${ic}</span>${t}${S.read[id]?'<span class="done" aria-label="leído">✓</span>':""}</a>`;
  $("#side").innerHTML=`${L("inicio","Inicio","⌂")}
  <h2>📘 Estudiar</h2>${L(...STUDY[0])}${L(...STUDY[1])}${UCL.map(u=>`<a href="#/ucl/${u.n}" ${cur==="ucl/"+u.n?'aria-current="page"':""}><span class="num">U${u.n}</span>${esc(u.t.replace(/ en instalaciones.*$/,""))}${S.read["ucl"+u.n]?'<span class="done" aria-label="leído">✓</span>':""}</a>`).join("")}${STUDY.slice(3).map(m=>L(...m)).join("")}
  <h2>📝 Evaluarme</h2>${TESTS.map(m=>L(m[0],m[1]+(m[0]==="repaso"?` (${Object.keys(S.fails).length})`:""),m[2])).join("")}`;
}
const side=$("#side"),scrim=$("#scrim"),mb=$("#menuBtn");
const closeMenu=()=>{side.classList.remove("open");scrim.hidden=true;mb.setAttribute("aria-expanded","false")};
mb.onclick=()=>{const o=!side.classList.contains("open");side.classList.toggle("open",o);scrim.hidden=!o;mb.setAttribute("aria-expanded",String(o));if(o)side.querySelector("a")?.focus()};
scrim.onclick=closeMenu;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&side.classList.contains("open")){closeMenu();mb.focus()}});

/* ---------- Componentes ---------- */
let PARENT="inicio";
const crumbs=list=>{PARENT=list.length>1&&list[list.length-2][1]?list[list.length-2][1].slice(2):"inicio";return `<nav class="crumbs" aria-label="Ruta de navegación"><a href="#/inicio">Inicio</a>${list.map((c,i)=>` › ${i===list.length-1?`<span aria-current="page">${c[0]}</span>`:`<a href="${c[1]}">${c[0]}</a>`}`).join("")}</nav>`};
const table=t=>`<div class="tw"><table>${t.cap?`<caption>${fmt(t.cap)}</caption>`:""}<thead><tr>${t.cols.map(c=>`<th scope="col">${fmt(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${t.ref?`<p class="small muted">${fmt(t.ref)}</p>`:""}</div>`;
const fig=k=>{const f=FIG[k];if(!f)return"";return `<figure class="fig" id="fig-${k}"><div class="sv">${f.svg("ok")}</div><figcaption><b>${esc(f.t)}.</b> ${fmt(f.cap)}<br><span class="ref">${fmtRef(f.ref)}</span></figcaption>
 <div class="row no-print"><button class="btn sm errbtn" data-err="${k}" aria-pressed="false" aria-controls="eb-${k}">⚠ Ver error común</button></div>
 <div class="errbox" id="eb-${k}" hidden><div class="note bad"><b>Error común:</b> ${fmt(f.err)}</div></div></figure>`};
const readBtn=k=>`<div class="row no-print"><button class="btn ${S.read[k]?"":"pri"}" data-read="${k}" aria-pressed="${!!S.read[k]}">${S.read[k]?"✓ Marcado como leído":"Marcar como leído"}</button><button class="btn" data-print>Imprimir / PDF</button></div>`;
const pct=(o,n)=>n?Math.round(o/n*100):0;

/* ---------- Motor de preguntas ---------- */
function Quiz(el,qs,o={}){
  const st={i:0,ans:Array(qs.length).fill(null),done:Array(qs.length).fill(false),fin:false,t0:Date.now(),limit:o.minutes?o.minutes*60:0};
  let timer=null;
  const exam=o.mode==="exam";
  const qimg=q=>q.img&&QIMG[q.img]?`<div class="qimg fig" style="padding:8px;margin:0 0 10px">${QIMG[q.img]()}</div>`:"";
  const tick=()=>{if(!st.limit||st.fin)return;const left=st.limit-Math.floor((Date.now()-st.t0)/1000);const t=el.querySelector(".timer");if(t){const m=Math.max(0,left);t.textContent=`${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;t.classList.toggle("low",m<300)}if(left<=0)finish()};
  function draw(focus){
    if(st.fin)return drawEnd();
    const q=qs[st.i],a=st.ans[st.i],shown=!exam&&st.done[st.i];
    el.innerHTML=`<div class="card" aria-live="polite">
     <div class="row" style="margin-top:0;justify-content:space-between"><span class="tag">Pregunta ${st.i+1} de ${qs.length}</span>${st.limit?`<span class="timer" role="timer" aria-label="Tiempo restante">--:--</span>`:""}</div>
     <div class="qmeta" style="margin-top:8px"><span class="tag prio">${ricName(q.ric)}</span>${uclOf(q)?`<span class="tag">UCL ${uclOf(q)}</span>`:""}<span class="tag">Dificultad ${"●".repeat(q.d)}${"○".repeat(3-q.d)}</span>${q.img?'<span class="tag">Con imagen</span>':""}</div>
     <p class="q" id="qt">${esc(q.q)}</p>${qimg(q)}
     <div class="ops" role="radiogroup" aria-labelledby="qt">${q.o.map((t,i)=>`<button class="op ${shown?(i===q.a?"ok":i===a?"bad":""):(a===i?"sel":"")}" role="radio" aria-checked="${a===i}" data-op="${i}" ${shown?"disabled":""}><span class="ol">${"ABCD"[i]}</span><span>${esc(t)}</span></button>`).join("")}</div>
     ${shown?`<div class="fb ${a===q.a?"ok":"bad"}" tabindex="-1" id="fb"><b>${a===q.a?"✓ Correcto":"✗ Incorrecto · respuesta: "+"ABCD"[q.a]}</b><p style="margin:6px 0">${esc(q.e)}</p><span class="ref">${fmtRef(q.ref)}</span>${q.v?" "+VF:""}</div>`:""}
     <div class="row">${st.i>0&&exam?'<button class="btn" data-nav="-1">← Anterior</button>':""}
      ${exam?`<button class="btn ${st.i<qs.length-1?"pri":""}" data-nav="1" ${st.i>=qs.length-1?"disabled":""}>Siguiente →</button><button class="btn ${st.i>=qs.length-1?"pri":""}" data-submit>Entregar examen</button>`:
       shown?`<button class="btn pri" data-nav="1">${st.i<qs.length-1?"Siguiente →":"Ver resultado"}</button>`:`<button class="btn pri" data-check ${a==null?"disabled":""}>Responder</button>`}
     </div>
     ${exam?`<details class="no-print" style="margin-top:12px"><summary>Mapa de preguntas (${st.ans.filter(x=>x!=null).length}/${qs.length} respondidas)</summary><div class="row" style="margin:0 0 10px">${qs.map((_,i)=>`<button class="btn sm ${i===st.i?"pri":""}" data-go="${i}" aria-label="Ir a pregunta ${i+1}${st.ans[i]!=null?", respondida":""}">${i+1}${st.ans[i]!=null?"✓":""}</button>`).join("")}</div></details>`:""}
     <p class="small muted no-print" style="margin-top:8px">Atajo: teclas A–D o 1–4 para elegir; Enter para responder.</p></div>`;
    tick();
    if(focus==="fb")el.querySelector("#fb")?.focus();else if(focus)el.querySelector(".op")?.focus();
  }
  function choose(i){if(!exam&&st.done[st.i])return;st.ans[st.i]=i;draw();el.querySelector(`[data-op="${i}"]`)?.focus()}
  function check(){if(st.ans[st.i]==null)return;st.done[st.i]=true;record(qs[st.i],st.ans[st.i]===qs[st.i].a);draw("fb")}
  function finish(){if(st.fin)return;st.fin=true;clearInterval(timer);if(exam)qs.forEach((q,i)=>record(q,st.ans[i]===q.a));drawEnd();o.onDone&&o.onDone(res())}
  function res(){const ok=qs.filter((q,i)=>st.ans[i]===q.a).length;const by={},bu={};qs.forEach((q,i)=>{const b=by[q.ric]||(by[q.ric]={n:0,ok:0});b.n++;const u=bu[uclOf(q)]||(bu[uclOf(q)]={n:0,ok:0});u.n++;if(st.ans[i]===q.a){b.ok++;u.ok++}});return{ok,n:qs.length,by,bu,min:Math.round((Date.now()-st.t0)/60000)}}
  function drawEnd(){
    const r=res(),p=pct(r.ok,r.n),lim=o.pass||75,uw=Object.entries(r.bu).filter(([k])=>k!=="0"),allU=uw.every(([,b])=>pct(b.ok,b.n)>=lim),pass=o.pass?(p>=o.pass&&allU):null;
    const weak=uw.filter(([,b])=>pct(b.ok,b.n)<lim).sort((a,b)=>pct(a[1].ok,a[1].n)-pct(b[1].ok,b[1].n));
    el.innerHTML=`<div class="card" tabindex="-1" id="endc"><h2>${exam?"Resultado del simulador":"Resultado"}</h2>
     <div class="kpis"><div class="kpi ${pass===false?"bad":"ok"}"><span>Puntaje</span><b>${p} %</b></div><div class="kpi"><span>Correctas</span><b>${r.ok}/${r.n}</b></div>${pass!=null?`<div class="kpi ${pass?"ok":"bad"}"><span>Estado (≥ ${o.pass} % global y en cada UCL)</span><b>${pass?"Competente":"Aún no competente"}</b></div>`:""}<div class="kpi"><span>Minutos</span><b>${r.min}</b></div></div>
     ${uw.length?`<h3>Resultado por UCL (mínimo ${lim} % en cada una)</h3>${uw.sort().map(([k,b])=>`<div class="row" style="margin-top:6px"><span style="min-width:110px"><a href="#/ucl/${k}">UCL ${k}</a></span><span class="bar" aria-hidden="true"><i style="width:${pct(b.ok,b.n)}%;background:${pct(b.ok,b.n)>=lim?"var(--ok)":"var(--bad)"}"></i></span><span class="small">${b.ok}/${b.n} (${pct(b.ok,b.n)} %)</span></div>`).join("")}`:""}
     ${weak.length?`<div class="note warn" style="margin-top:14px"><b>Refuerza:</b> ${weak.map(([k])=>`<a href="#/ucl/${k}">UCL ${k} — ${esc(UCL[k-1].t)}</a>`).join(" · ")}</div>`:uw.length?`<div class="note ok" style="margin-top:14px">Todas las UCL sobre ${lim} % en esta sesión.</div>`:""}
     <details><summary>Detalle por pliego RIC</summary>${Object.entries(r.by).sort().map(([k,b])=>`<div class="row" style="margin-top:6px"><span style="min-width:170px">${/^\d/.test(k)?`<a href="#/ric/${k}">RIC N°${k}</a>`:ricName(k)}</span><span class="bar" aria-hidden="true"><i style="width:${pct(b.ok,b.n)}%"></i></span><span class="small">${b.ok}/${b.n}</span></div>`).join("")}</details>
     <details><summary>Revisión de respuestas</summary><ol class="rev">${qs.map((q,i)=>{const ok=st.ans[i]===q.a;return `<li><b>${ok?"✓":"✗"} ${esc(q.q)}</b><br>${ok?"":`<span class="small">Tu respuesta: ${st.ans[i]!=null?esc(q.o[st.ans[i]]):"sin responder"} · </span>`}<span class="small">Correcta: <b>${esc(q.o[q.a])}</b></span><br><span class="small">${esc(q.e)}</span> <span class="ref">${fmtRef(q.ref)}</span>${q.v?" "+VF:""}</li>`}).join("")}</ol></details>
     <div class="row no-print">${o.again?`<button class="btn pri" data-again>Repetir con otras preguntas</button>`:""}<a class="btn" href="#/repaso">Repasar falladas (${Object.keys(S.fails).length})</a></div></div>`;
    el.querySelector("#endc").focus();
  }
  el.onclick=e=>{const b=e.target.closest("button");if(!b||!el.contains(b))return;
    if(b.dataset.op!=null)choose(+b.dataset.op);
    else if(b.dataset.check!=null)check();
    else if(b.dataset.nav){const n=st.i+ +b.dataset.nav;if(n>=qs.length){finish();return}st.i=Math.max(0,n);draw(true)}
    else if(b.dataset.go!=null){st.i=+b.dataset.go;draw(true)}
    else if(b.dataset.submit!=null){const sin=st.ans.filter(x=>x==null).length;if(!sin||b.dataset.sure)finish();else{b.dataset.sure="1";b.classList.add("pri");b.textContent=`Quedan ${sin} sin responder · toca otra vez para entregar`}}
    else if(b.dataset.again!=null)o.again()};
  el.onkeydown=e=>{if(st.fin||e.target.closest("input,select,textarea,summary"))return;const k=e.key.toLowerCase();const m={a:0,b:1,c:2,d:3,1:0,2:1,3:2,4:3}[k];if(m!=null&&!e.ctrlKey&&!e.metaKey){e.preventDefault();choose(m)}else if(k==="enter"&&!exam&&!st.done[st.i]&&st.ans[st.i]!=null&&!e.target.closest("button")){e.preventDefault();check()}};
  if(st.limit)timer=setInterval(tick,1000);
  draw();
  return{stop:()=>clearInterval(timer)};
}
let activeQuiz=null;
const startQuiz=(el,qs,o)=>{activeQuiz&&activeQuiz.stop();activeQuiz=Quiz(el,qs,o)};

/* ---------- Calculadoras ---------- */
const izOf=(tc,met,s)=>IZ[tc][met][IZ.secc.indexOf(s)];
const ftOf=(tc,t)=>{const i=IZ.ft.t.findIndex(x=>t<=x);return IZ.ft[tc][i<0?IZ.ft.t.length-1:i]};
const fnOf=n=>IZ.fn.f[IZ.fn.hasta.findIndex(x=>n<=x)];
const protFor=(P,V,ib,min=6)=>IZ.prot.find(x=>x>=1.1*ib-1e-9&&x>=min&&P<=0.9*V*x+1e-9);
const dV=(tri,L,I,S,rho=0.018)=>(tri?Math.sqrt(3):2)*rho*L*I/S;
const OKB=t=>`<span class="badge ok">✓ ${t}</span>`,BADB=t=>`<span class="badge bad">✗ ${t}</span>`;
const steps=list=>`<ol class="calcsteps">${list.map(([t,body])=>`<li><b>${t}</b><div>${body}</div></li>`).join("")}</ol>`;
const fx=s=>`<span class="fx">${s}</span>`;
function calcCaida(el){
  el.innerHTML=`<div class="card calc"><h3>🧮 Calculadora: caída de tensión</h3><p class="muted">Te dice cuánto voltaje se «pierde» en el cable y si cumple la norma.</p><div class="form">
   <label class="f"><span>Sistema</span><select id="cc-s"><option value="m">Monofásico 220 V (vivienda)</option><option value="t">Trifásico 380 V</option></select></label>
   <label class="f"><span>Largo del cable (m)</span><input id="cc-l" type="number" min="1" value="25" inputmode="decimal"><small>Solo ida, del tablero al punto más lejano</small></label>
   <label class="f"><span>Corriente (A)</span><input id="cc-i" type="number" min="0.1" step="0.1" value="16" inputmode="decimal"><small>Lo que consume el circuito</small></label>
   <label class="f"><span>Sección del cable (mm²)</span><select id="cc-x">${IZ.secc.map(s=>`<option value="${s}" ${s===2.5?"selected":""}>${nf(s,s%1?1:0)} mm²</option>`).join("")}</select></label>
   <label class="f"><span>Caída que ya trae el alimentador (%)</span><input id="cc-p" type="number" min="0" step="0.1" value="0" inputmode="decimal"><small>Déjalo en 0 si no la sabes</small></label></div>
   <div id="cc-o" role="status" aria-live="polite"></div></div>`;
  const run=()=>{const tri=$("#cc-s").value==="t",V=tri?380:220,L=+$("#cc-l").value,I=+$("#cc-i").value,s=+$("#cc-x").value,pr=+$("#cc-p").value||0;
    if(!(L>0&&I>0)){$("#cc-o").innerHTML=`<div class="note warn">Ingresa largo y corriente mayores que cero.</div>`;return}
    const v=dV(tri,L,I,s),p=v/V*100,tot=p+pr,ok1=p<=3,ok2=tot<=5;
    $("#cc-o").innerHTML=`<div class="result ${ok1&&ok2?"ok":"bad"}"><span>Resultado</span><b>Se pierden ${nf(v,1)} V = ${nf(p,2)} %</b>${ok1&&ok2?OKB("Cumple la norma"):BADB("No cumple: usa un cable más grueso o acorta el recorrido")}</div>
    <h4>Paso a paso</h4>${steps([
     ["Fórmula",`${fx(tri?"ΔV = √3 × ρ × L × I ÷ S":"ΔV = 2 × ρ × L × I ÷ S")}<br><span class="muted">${tri?"En trifásico se multiplica por √3 (1,73).":"Se multiplica por 2 porque la corriente va por la fase y vuelve por el neutro."} ρ = 0,018 es la resistividad del cobre.</span>`],
     ["Reemplazamos los valores",fx(`${tri?"1,73":"2"} × 0,018 × ${nf(L)} m × ${nf(I,1)} A ÷ ${nf(s,1)} mm² = <b>${nf(v,2)} V</b>`)],
     ["Lo pasamos a porcentaje",fx(`${nf(v,2)} V ÷ ${V} V × 100 = <b>${nf(p,2)} %</b>`)],
     ["Comparamos con la norma «RIC N°03, 5.1.3»",`Este tramo: ${nf(p,2)} % (máx. 3 %) ${ok1?OKB("cumple"):BADB("no cumple")}<br>Total hasta el punto más lejano: ${nf(pr,2)} + ${nf(p,2)} = ${nf(tot,2)} % (máx. 5 %) ${ok2?OKB("cumple"):BADB("no cumple")}`]].map(([a,b])=>[fmt(a),b]))}`};
  el.querySelectorAll("input,select").forEach(i=>i.oninput=run);run();
}
function calcSecc(el){
  el.innerHTML=`<div class="card calc"><h3>🧮 Calculadora: ¿qué automático y qué cable uso?</h3><p class="muted">Ingresa la potencia del circuito y te dice la protección y la sección del conductor, explicando cada paso.</p><div class="form">
   <label class="f"><span>Potencia del circuito (W)</span><input id="cs-p" type="number" min="1" value="3000" inputmode="decimal"><small>Suma de todo lo que se conecta</small></label>
   <label class="f"><span>Tipo de circuito</span><select id="cs-u"><option value="1.5">Iluminación</option><option value="2.5" selected>Enchufes</option><option value="4">Alimentador (del medidor al tablero)</option></select></label>
   <label class="f"><span>Sistema</span><select id="cs-s"><option value="m">Monofásico 220 V</option><option value="t">Trifásico 380 V</option></select></label>
   <label class="f"><span>Largo (m)</span><input id="cs-l" type="number" value="20" min="1"></label>
   <details class="adv"><summary>Opciones avanzadas (instalación, temperatura, cos φ)</summary><div class="form">
   <label class="f"><span>¿Cómo va el cable?</span><select id="cs-m"><option value="A1">Dentro de tubo embutido en muro (A1)</option><option value="B1">Dentro de tubo sobrepuesto en muro (B1)</option><option value="E">Cable multiconductor al aire / bandeja (E)</option></select></label>
   <label class="f"><span>Tipo de cable</span><select id="cs-t"><option value="70">Normal 70 °C (THWN, H07V…)</option><option value="90">Alta temperatura 90 °C (THHN, RV-K…)</option></select></label>
   <label class="f"><span>Temperatura del lugar (°C)</span><input id="cs-a" type="number" value="30" min="10" max="60"></label>
   <label class="f"><span>Cables con corriente en el mismo tubo</span><input id="cs-n" type="number" value="2" min="1" max="60"><small>Monofásico = 2 (fase y neutro). La tierra no cuenta.</small></label>
   <label class="f"><span>Factor de potencia (cos φ)</span><input id="cs-c" type="number" min="0.5" max="1" step="0.01" value="1"><small>1 para cargas resistivas</small></label></div></details></div>
   <div id="cs-o" role="status" aria-live="polite"></div></div>`;
  const run=()=>{const P=+$("#cs-p").value,tri=$("#cs-s").value==="t",V=tri?380:220,c=+$("#cs-c").value||1,mn=+$("#cs-u").value,met=$("#cs-m").value,tc=$("#cs-t").value,ta=+$("#cs-a").value,n=+$("#cs-n").value||1,L=+$("#cs-l").value;
    const ib=P/((tri?Math.sqrt(3):1)*V*c),In=IZ.prot.find(x=>x>=1.1*ib-1e-9&&(tri||P<=0.9*V*x*c+1e-9));
    if(!(P>0)||!In){$("#cs-o").innerHTML=`<div class="note warn">${P>0?"La carga supera 125 A: divide el circuito.":"Ingresa una potencia mayor que cero."}</div>`;return}
    const ft=ftOf(tc,ta),fn=fnOf(n),cap=x=>izOf(tc,met,x)*ft*fn;
    const s=IZ.secc.find(x=>x>=mn&&cap(x)>=In&&dV(tri,L,ib,x)/V*100<=3);
    if(!s){$("#cs-o").innerHTML=`<div class="note warn">Ningún cable de la tabla cumple con ese largo: divide la carga o acorta el recorrido.</div>`;return}
    const sCap=IZ.secc.find(x=>cap(x)>=In),prev=IZ.secc[IZ.secc.indexOf(s)-1],d=dV(tri,L,ib,s)/V*100,curva=mn===1.5?"B":"C",S2=x=>nf(x,x%1?1:0)+" mm²";
    const why=s>sCap?(s===mn&&mn>sCap?`El cable de ${S2(sCap)} ya aguantaría la corriente, pero la norma exige mínimo <b>${S2(mn)}</b> para este tipo de circuito.`:`Por capacidad bastaba ${S2(sCap)}, pero se sube a ${S2(s)} para que la caída de tensión no pase del 3 %.`):"";
    $("#cs-o").innerHTML=`<div class="result ok"><span>Resultado</span><b>Automático ${In} A curva ${curva} + cable de ${S2(s)}</b>${OKB("Cumple capacidad, mínimo por uso y caída de tensión")}</div>
    <h4>Paso a paso</h4>${steps([
     ["1. ¿Cuánta corriente consume?",`${fx(`I = P ÷ ${tri?"(1,73 × V × cos φ)":"(V × cos φ)"} = ${nf(P)} W ÷ ${tri?"(1,73 × 380":"(220"} × ${nf(c,2)}) = <b>${nf(ib,1)} A</b>`)}`],
     ["2. ¿Qué automático va?",`La norma pide un automático de al menos <b>1,1 veces</b> la corriente: ${fx(`${nf(ib,1)} A × 1,1 = ${nf(1.1*ib,1)} A`)} El calibre comercial siguiente es <b>${In} A</b>, curva ${curva} (${curva==="B"?"iluminación":"enchufes y cargas mixtas"}). ${fmt("«RIC N°10, 5.1.4.1 y 5.1.4.2»")}`],
     ["3. ¿Hay que corregir por calor o por cables juntos?",`Temperatura ${ta} °C → factor <b>${nf(ft,2)}</b> ${ft<1?"(el calor reduce lo que aguanta el cable)":"(sin corrección)"}. ${n} cables con corriente en el tubo → factor <b>${nf(fn,2)}</b> ${fn<1?"(se calientan entre ellos)":"(sin corrección)"}. ${fmt("«RIC N°04, Tablas 4.6 y 4.7»")}`],
     ["4. ¿Qué cable aguanta ese automático?",`El cable debe aguantar <b>igual o más</b> que el automático (${In} A).${prev&&cap(prev)<In?` ${S2(prev)} aguanta ${nf(cap(prev),1)} A ${BADB("no alcanza")}.`:""} ${S2(s)} aguanta ${izOf(tc,met,s)} A${ft*fn<1?` × ${nf(ft*fn,2)} = ${nf(cap(s),1)} A`:""} ${OKB("sí alcanza")} ${fmt("«RIC N°04, Tabla 4.4»")}${why?`<br>${why}`:""}`],
     ["5. ¿Cuánto voltaje se pierde?",`${fx(`${tri?"1,73":"2"} × 0,018 × ${L} m × ${nf(ib,1)} A ÷ ${S2(s)} = ${nf(d,2)} %`)} Máximo 3 % ${OKB("cumple")} ${fmt("«RIC N°03, 5.1.3»")}`]])}
    <p class="small muted">Glosario rápido: <b>corriente</b> = lo que consume (Ib) · <b>automático</b> = protección (In) · <b>capacidad del cable</b> = lo que aguanta sin calentarse (Iz). Regla de oro: consumo ≤ automático ≤ capacidad del cable.</p>`};
  el.querySelectorAll("input,select").forEach(i=>i.oninput=run);run();
}
/* ---------- Casos prácticos (cálculo) ---------- */
function resolverCaso(c){
  const fd=P=>Math.min(P,3000)+Math.max(0,Math.min(P,120000)-3000)*.35+Math.max(0,P-120000)*.25;
  const rows=c.circ.map(x=>{const ib=x.p/220;const min=x.tipo==="luz"?10:16;const In=protFor(x.p,220,ib,min);const smin=x.tipo==="luz"?1.5:2.5;const s=IZ.secc.find(z=>z>=smin&&izOf("70",c.met,z)>=In);const d=dV(false,x.L,ib,s)/220*100;return Object.assign({},x,{ib,In,curva:x.tipo==="luz"?"B":"C",s,iz:izOf("70",c.met,s),d})});
  const general=rows.filter(r=>r.tipo!=="esp100"),esp=rows.filter(r=>r.tipo==="esp100");
  const Pinst=rows.reduce((a,r)=>a+r.p,0),Pg=general.reduce((a,r)=>a+r.p,0),Pdg=fd(Pg),Pd=Pdg+esp.reduce((a,r)=>a+r.p,0);
  let Imax,fases=null;
  if(c.tipo==="tri"){fases={L1:0,L2:0,L3:0};esp.forEach(r=>fases[r.f]+=r.p);fases.L3+=Pdg;Imax=Math.max(...Object.values(fases))/220}else Imax=Pd/220;
  const IG=IZ.prot.find(x=>x>=Imax&&x>=25);
  const sAl=IZ.secc.find(z=>z>=4&&izOf("70",c.met,z)>=IG);
  const dAl=c.tipo==="tri"?dV(true,c.Lal,Imax,sAl)/380*100:dV(false,c.Lal,Imax,sAl)/220*100;
  const DR=[25,40,63].find(x=>x>=IG);
  return{rows,Pinst,Pg,Pdg,Pd,Imax,IG,sAl,dAl,DR,fases};
}
function uniCaso(c,r){
  const w=Math.max(760,140+r.rows.length*62);const drs=[...new Set(r.rows.map(x=>x.dr))];
  let x0=110,body=`${T(20,26,(c.tipo==="tri"?"Empalme trifásico ":"Empalme ")+r.IG+" A","t-b")}<circle cx="60" cy="60" r="18" class="bx"/>${T(60,64,"kWh","t-b","middle")}<path d="M60 78V100" class="ln"/>${T(72,94,`Alim. ${nf(r.sAl,1)} mm² + PE`,"t-m")}<rect x="46" y="100" width="28" height="30" rx="3" class="brk"/>${T(84,120,`IG ${c.tipo==="tri"?"4P":"2P"} ${r.IG} A`,"t-m")}<path d="M60 130V150H${w-30}" class="ln" stroke-width="2.5"/>`;
  drs.forEach(d=>{const cs=r.rows.filter(z=>z.dr===d);const xa=x0,xb=x0+(cs.length-1)*62,xm=(xa+xb)/2;
   body+=`<path d="M${xm} 150V166" class="ln"/><rect x="${xm-16}" y="166" width="32" height="28" rx="3" class="rcd"/>${T(xm,210,d.replace(" ⚠",""),"t-m","middle")}${T(xm,222,(d.includes("tipo B")?"":r.DR+" A ")+"30 mA","t-m","middle")}<path d="M${xm} 194V232M${xa} 232H${xb}" class="ln"/>`;
   cs.forEach((z,i)=>{const x=xa+i*62;body+=`<path d="M${x} 232V242" class="ln"/><rect x="${x-12}" y="242" width="24" height="28" rx="3" class="brk"/>${T(x,284,z.c,"t-b","middle")}${T(x,298,z.In+"A "+z.curva,"t-m","middle")}${T(x,312,nf(z.s,1)+" mm²","t-m","middle")}`});x0=xb+90});
  return SV(`0 0 ${Math.max(w,x0)} 330`,"Diagrama unilineal — "+c.t,"Unilineal calculado del caso: empalme, alimentador, interruptor general, diferenciales y circuitos con calibre, curva y sección.",body);
}

/* ---------- Vistas ---------- */
const V={};
const uclStat=n=>{let t=0,o=0;PREGUNTAS.forEach(q=>{if(uclOf(q)===n){const a=S.ans[q.id];if(a){t+=a.n;o+=a.ok}}});return t?pct(o,t):null};
V.inicio=()=>{const p=progress(),f=Object.keys(S.fails).length,best=S.sims.reduce((m,s)=>Math.max(m,s.p),0);
 return `<span class="eb">ChileValora · ECERLAB · SEC</span><h1>Certificación Instalador Eléctrico Clase D</h1>
 <p class="lead">Todo lo que necesitas para aprobar las 5 unidades de competencia del perfil <b>${PERFIL.codigo}</b>. Dos pasos: estudia y luego evalúate.</p>
 <div class="bigchoice"><a class="choice study" href="#/estudiar"><span aria-hidden="true">📘</span><b>Estudiar</b><small>5 UCL, fichas RIC, teoría, diagramas, casos</small></a><a class="choice test" href="#/evaluar"><span aria-hidden="true">📝</span><b>Evaluarme</b><small>Prueba de conocimientos, análisis de caso, terreno, repaso</small></a></div>
 <a class="tile big" href="#/plan" style="margin-bottom:14px"><b>🗓 Plan para mañana</b><small>Ruta de ~8 horas en bloques: ${PLAN.filter((_,i)=>S.read["plan:"+i]).length}/${PLAN.length} bloques hechos.</small></a>
 ${(()=>{const w=UCL.filter(u=>{const a=uclStat(u.n);return a!=null&&a<75});return w.length?`<div class="note bad"><b>Bajo 75 %:</b> ${w.map(u=>`<a href="#/ucl/${u.n}">UCL ${u.n}</a>`).join(" · ")}. Repasa esas unidades y sus falladas.</div>`:""})()}
 <section class="card"><h2>Tu avance</h2><div class="row" style="margin-top:0"><span class="bar" role="progressbar" aria-label="Temas estudiados" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></span><b>${p} % estudiado</b></div>
 <div class="ulist">${UCL.map(u=>{const a=uclStat(u.n);return `<a class="urow" href="#/ucl/${u.n}"><span class="un">U${u.n}</span><span class="ut">${esc(u.t.replace(/ en instalaciones.*$/,""))}</span><span class="us">${S.read["ucl"+u.n]?"✓ ":""}${a==null?"—":`<b style="color:${a>=75?"var(--ok)":"var(--bad)"}">${a} %</b>`}</span></a>`}).join("")}</div>
 <p class="small muted">Meta: 75 % o más en cada UCL. Falladas por repasar: <b>${f}</b> · Mejor prueba simulada: <b>${S.sims.length?best+" %":"—"}</b></p></section>
 <section class="card"><h2>Cómo te evalúan (resumen)</h2>${PERFIL.instrumentos.map(([n,w])=>`<div style="margin-top:10px"><div class="row" style="margin:0;justify-content:space-between"><span>${esc(n)}</span><b>${w}</b></div><span class="bar" style="display:block;margin-top:4px" aria-hidden="true"><i style="width:${parseInt(w)}%"></i></span></div>`).join("")}<p class="small" style="margin-top:10px">${esc(PERFIL.aprobacion)} <a href="#/certificacion">Ver detalle</a></p></section>
 <div class="note warn"><b>Aviso:</b> ${esc(MARCO.aviso)} Los datos no confirmados se marcan con ${VF}.</div>`};
V.estudiar=()=>`${crumbs([["Estudiar"]])}<span class="eb">📘 Estudiar</span><h1>Ruta de estudio</h1><p class="lead">Sigue el orden. Cada UCL reúne lo que te evaluarán, con enlaces a las fichas RIC y una práctica al final.</p>
 <a class="tile big" href="#/certificacion" style="margin-bottom:12px"><b>🎯 Paso 0 · Cómo es tu evaluación</b><small>Instrumentos, pesos, 75 %, etapas y consejos.</small>${S.read.certificacion?'<span class="tag ok">✓ leído</span>':""}</a>
 <div class="grid">${UCL.map(u=>{const a=uclStat(u.n);return `<a class="tile big" href="#/ucl/${u.n}"><b>UCL ${u.n} · ${esc(u.t.replace(/ en instalaciones.*$/,""))}</b><small>${u.act.length} actividades clave · RIC ${u.ric.map(x=>+x).join(", ")}</small>${S.read["ucl"+u.n]?'<span class="tag ok">✓ estudiada</span> ':""}${a!=null?`<span class="tag">${a} % acierto</span>`:""}</a>`}).join("")}</div>
 <h2 style="margin-top:18px">Material de apoyo</h2><div class="grid">${STUDY.slice(3).map(([id,t,ic])=>`<a class="tile" href="#/${id}"><b>${ic} ${t}</b>${S.read[id]?'<span class="tag ok">✓</span>':""}</a>`).join("")}</div>`;
V.uclN=n=>{const u=UCL[n-1];if(!u)return V.estudiar();
 return `${crumbs([["Estudiar","#/estudiar"],["UCL "+n]])}<span class="eb">UCL ${n} · ${u.cod}</span><h1>${esc(u.t)}</h1>
 <section class="card exam"><h2>⏱ Resumen de 1 minuto</h2><ul>${RESUMEN[n].map(x=>`<li>${fmt(x)}</li>`).join("")}</ul></section>
 <div class="row no-print" style="margin:0 0 12px"><a class="btn pri sm" href="#/ucl/${n}" data-jump="uclq">📝 Practicar esta UCL</a><a class="btn sm" href="#/tarjetas" data-ucl="${n}">🃏 Tarjetas</a><a class="btn sm" href="#/terreno" data-jump="ter-${n}">✅ Qué te pedirán en terreno</a></div>
 ${u.act.map((a,i)=>`<section class="card"><h2>${i+1}. ${esc(a.t)}</h2><h3>Lo que el evaluador verifica</h3><ul>${a.cri.map(x=>`<li>${fmt(x)}</li>`).join("")}</ul><h3>Lo que debes saber</h3><div class="know">${a.con.map(([t,x])=>`<div><b>${esc(t)}</b><p>${fmt(x)}</p></div>`).join("")}</div></section>`).join("")}
 <section class="card"><h2>Fichas RIC de esta UCL</h2><div class="grid">${u.ric.map(r=>{const f=RIC.find(x=>x.n===r);return `<a class="tile" href="#/ric/${r}"><b>RIC N°${r}</b><small>${esc(f.t)}</small>${S.read["ric"+r]?'<span class="tag ok">✓ leído</span>':""}</a>`}).join("")}${u.teo?`<a class="tile" href="#/teoria"><b>⚡ Teoría eléctrica</b><small>Ohm, Watt, Kirchhoff, potencias</small></a>`:""}</div></section>
 <details class="card"><summary>Diagramas de esta UCL (${u.fig.length})</summary>${u.fig.map(fig).join("")}</details>
 <section class="no-print" id="uclq"><h2>Practica la UCL ${n}</h2><div class="card"><p>Preguntas de esta UCL: <b>${PREGUNTAS.filter(q=>uclOf(q)===n).length}</b>. Meta: 75 %.</p><div class="row"><button class="btn pri" data-uclgo="10">10 preguntas</button><button class="btn" data-uclgo="20">20 preguntas</button></div></div><div id="uclqz"></div></section>
 ${readBtn("ucl"+n)}
 <div class="row no-print">${n>1?`<a class="btn" href="#/ucl/${n-1}">← UCL ${n-1}</a>`:""}${n<5?`<a class="btn pri" href="#/ucl/${n+1}">UCL ${n+1} →</a>`:`<a class="btn pri" href="#/evaluar">Ir a evaluarme →</a>`}</div>`};
V.certificacion=()=>`${crumbs([["Estudiar","#/estudiar"],["Cómo es tu evaluación"]])}<span class="eb">Paso 0</span><h1>Cómo es tu evaluación</h1>
 <section class="card"><h2>Tu perfil</h2><dl class="defs"><dt>Perfil</dt><dd>${esc(PERFIL.nombre)} · ${PERFIL.codigo}</dd><dt>Nivel</dt><dd>${PERFIL.nivel} · vigente hasta ${PERFIL.vigencia}</dd><dt>Modalidad</dt><dd>${esc(PERFIL.modalidad)}</dd><dt>Centro</dt><dd>${esc(PERFIL.centro)}</dd><dt>Propósito</dt><dd>${esc(PERFIL.proposito)}</dd><dt>Riesgos</dt><dd>${esc(PERFIL.riesgos)}</dd></dl></section>
 <section class="card"><h2>Qué instalaciones puede declarar la licencia clase D</h2>${table({cols:["Tipo (DS N°92)","Alcance"],rows:PERFIL.ambito})}</section>
 <section class="card"><h2>Instrumentos de evaluación</h2>${table({cols:["Instrumento","Peso","Qué es"],rows:PERFIL.instrumentos})}<p>${esc(PERFIL.escala)}</p><div class="note ok"><b>Para aprobar:</b> ${esc(PERFIL.aprobacion)}</div></section>
 <section class="card"><h2>Las 5 UCL</h2><ol>${UCL.map(u=>`<li><a href="#/ucl/${u.n}">${esc(u.t)}</a> <span class="small muted">${u.cod}</span></li>`).join("")}</ol></section>
 <section class="card"><h2>Etapas del proceso</h2><ol class="steps">${PERFIL.etapas.map(([a,b])=>`<li><b>${a}.</b> ${esc(b)}</li>`).join("")}</ol></section>
 <section class="card"><h2>Competencias transversales (análisis de caso)</h2><dl class="defs">${PERFIL.transversales.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl><div class="row"><a class="btn pri" href="#/caso">Practicar análisis de caso</a></div></section>
 <section class="card"><h2>Normativa del perfil</h2><ul>${PERFIL.normativa.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>
 <section class="card exam"><h2>Consejos para el día de la evaluación</h2><ul>${PERFIL.consejos.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>${readBtn("certificacion")}`;
V.caso=()=>`${crumbs([["Evaluarme","#/evaluar"],["Análisis de caso"]])}<span class="eb">📝 Evaluarme · 10 %</span><h1>Análisis de caso</h1><p class="lead">Situaciones reales de trabajo. Elige la mejor actuación: así se evalúan tus competencias transversales si trabajas de forma independiente.</p><div id="casoq"></div>`;
V.terreno=()=>{const tot=Object.values(TERRENO).flat().length,done=Object.keys(S.read).filter(k=>k.startsWith("ter:")&&S.read[k]).length;
 return `${crumbs([["Evaluarme","#/evaluar"],["Observación en terreno"]])}<span class="eb">📝 Evaluarme · 60 %</span><h1>Preparar la observación en terreno</h1><p class="lead">Es el instrumento con más peso. Marca cada tarea cuando ya la domines y puedas hacerla frente al evaluador explicando la norma.</p>
 <div class="row" style="margin:0 0 14px"><span class="bar"><i style="width:${pct(done,tot)}%"></i></span><b>${done}/${tot}</b></div>
 ${UCL.map(u=>`<section class="card" id="ter-${u.n}"><h2>UCL ${u.n} · ${esc(u.t.replace(/ en instalaciones.*$/,""))}</h2><ul class="chk">${TERRENO[u.n].map((x,i)=>`<li><label><input type="checkbox" data-ter="${u.n}-${i}" ${S.read["ter:"+u.n+"-"+i]?"checked":""}> <span>${fmt(x)}</span></label></li>`).join("")}</ul></section>`).join("")}
 <section class="card"><h2>EPP que debes usar</h2><p>Zapatos de seguridad aislantes · casco · guantes multiflex · antiparras · geólogo · guantes dieléctricos clase 00 · protección auditiva · linterna frontal · mascarilla (entretecho con lana de vidrio).</p><p class="small muted">Fuente: ficha de perfil ChileValora Clase D.</p></section>`};
V.ric=()=>`${crumbs([["Estudiar","#/estudiar"],["Estudio por RIC"]])}<span class="eb">📘 Estudiar</span><h1>Estudio por pliego RIC</h1><p class="lead">Una ficha por pliego. Pliegos que se evalúan en el perfil Clase D, verificados con el texto oficial de la SEC.</p>
 <div class="grid">${RIC.filter(r=>!r.fuera).map(r=>{const m=S.mini[r.n];return `<a class="tile" href="#/ric/${r.n}"><b>RIC N°${r.n}</b><small>${esc(r.t.replace(" ⚠",""))}</small>${r.prio?'<span class="tag prio">Perfil Clase D</span> ':'<span class="tag">Resumido</span> '}${S.read["ric"+r.n]?'<span class="tag ok">✓ leído</span> ':""}${m!=null?`<span class="tag">Mini-quiz ${m} %</span>`:""}</a>`}).join("")}</div>
 <details class="card" style="margin-top:14px"><summary>Otros pliegos (no se evalúan en el perfil Clase D)</summary><div class="grid" style="margin-bottom:12px">${RIC.filter(r=>r.fuera).map(r=>`<a class="tile" href="#/ric/${r.n}"><b>RIC N°${r.n}</b><small>${esc(r.t.replace(" ⚠",""))}</small></a>`).join("")}</div></details>`;
V.ricN=n=>{const r=RIC.find(x=>x.n===n);if(!r)return V.ric();const i=RIC.indexOf(r),prev=RIC[i-1],next=RIC[i+1];
 return `${crumbs([["Estudiar","#/estudiar"],["Fichas RIC","#/ric"],["RIC N°"+r.n]])}<span class="eb">RIC N°${r.n} · ${r.fuera?"Fuera del perfil":"Perfil Clase D"}</span><h1>${fmt(r.t)}</h1>
 <div class="row no-print" style="margin:0 0 12px"><a class="btn pri sm" href="#/ric/${r.n}" data-jump="miniq">★ Ir al mini-quiz de esta ficha</a><a class="btn sm" href="#/evaluar">Centro de evaluaciones</a></div>
 <section class="card"><h2>Objetivo</h2><p>${fmt(r.obj)}</p></section>
 <section class="card"><h2>Definiciones clave</h2><dl class="defs">${r.defs.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${fmt(b)}</dd>`).join("")}</dl></section>
 <section class="card"><h2>Requisitos</h2>${r.req.map(table).join("")}</section>
 ${r.dg.map(fig).join("")}
 <section class="card"><h2>Errores frecuentes en terreno</h2><ul class="err">${r.err.map(e=>`<li>${fmt(e)}</li>`).join("")}</ul></section>
 <section class="card exam"><h2>Lo que entra en el examen</h2><ul>${r.exam.map(e=>`<li>${fmt(e)}</li>`).join("")}</ul></section>
 <section class="no-print" id="miniq"><h2>Mini-quiz (5 preguntas)</h2><div id="mini"></div></section>
 ${readBtn("ric"+r.n)}
 <div class="row no-print">${prev?`<a class="btn" href="#/ric/${prev.n}">← RIC N°${prev.n}</a>`:""}${next?`<a class="btn" href="#/ric/${next.n}">RIC N°${next.n} →</a>`:""}</div>`};
V.evaluar=()=>{const f=Object.keys(S.fails).length,best=S.sims.reduce((m,x)=>Math.max(m,x.p),0);
 return `${crumbs([["Evaluarme"]])}<span class="eb">📝 Evaluarme</span><h1>Evaluarme</h1><p class="lead">Practica cada parte de la evaluación real. Meta: 75 % en cada UCL.</p>
 <div class="grid ev">
  <a class="tile big" href="#/simulador"><b>⏱ Prueba de conocimientos</b><small>Simulación cronometrada por UCL (vale 20 %).${S.sims.length?` Mejor: ${best} %`:""}</small></a>
  <a class="tile big" href="#/evaluar" data-jump="porucl"><b>🎯 Práctica por UCL</b><small>10 preguntas de la unidad que elijas.</small></a>
  <a class="tile big" href="#/caso"><b>💬 Análisis de caso</b><small>${CASOS_T.length} situaciones de competencias transversales (10 %).</small></a>
  <a class="tile big" href="#/terreno"><b>✅ Observación en terreno</b><small>Checklist de lo que harás frente al evaluador (60 %).</small></a>
  <a class="tile big" href="#/repaso"><b>↻ Repaso de falladas</b><small>${f?f+" preguntas pendientes":"Sin pendientes"}</small></a>
  <a class="tile big" href="#/banco"><b>📋 Banco completo</b><small>${PREGUNTAS.length} preguntas con explicación y cita.</small></a>
 </div>
 <section class="card" id="porucl" style="margin-top:14px"><h2>🎯 Práctica por UCL</h2><div class="form"><label class="f"><span>Unidad</span><select id="ev-u">${UCL.map(u=>`<option value="${u.n}">UCL ${u.n} — ${esc(u.t.replace(/ en instalaciones.*$/,""))}</option>`).join("")}<option value="0">Proceso de certificación</option></select></label><label class="f"><span>Preguntas</span><select id="ev-n"><option>5</option><option selected>10</option><option>20</option></select></label></div><div class="row"><button class="btn pri" id="ev-go">Comenzar</button><button class="btn" id="ev-img">🖼 Solo preguntas con imagen</button></div></section>
 <div id="evq"></div>`};
V.teoria=()=>`${crumbs([["Estudiar","#/estudiar"],["Teoría eléctrica aplicada"]])}<span class="eb">📘 Estudiar</span><h1>Teoría eléctrica aplicada</h1>${TEORIA.map(t=>`<section class="card" id="t-${t.id}"><h2>${t.t}</h2>${fmt(t.html)}</section>${(t.dg||[]).map(fig).join("")}`).join("")}${readBtn("teoria")}`;
V.diagramas=()=>`${crumbs([["Estudiar","#/estudiar"],["Diagramas técnicos"]])}<span class="eb">📘 Estudiar</span><h1>Diagramas e imágenes técnicas</h1><p class="lead">Cada diagrama incluye leyenda, referencia normativa y un botón para ver el error común en terreno.</p>
 <nav class="card no-print" aria-label="Índice de diagramas"><div class="row" style="margin:0">${Object.entries(FIG).map(([k,f])=>`<a class="btn sm" href="#/diagramas" data-jump="fig-${k}">${esc(f.t)}</a>`).join("")}</div></nav>${Object.keys(FIG).map(fig).join("")}${readBtn("diagramas")}`;
V.practica=()=>`${crumbs([["Estudiar","#/estudiar"],["Instalación paso a paso"]])}<span class="eb">📘 Estudiar</span><h1>Instalación práctica paso a paso</h1>
 <section class="card"><h2>Secuencia de obra</h2><ol class="steps">${PRACTICA.secuencia.map(([a,b])=>`<li><b>${a}.</b> ${fmt(b)}</li>`).join("")}</ol></section>
 <div class="grid2"><section class="card"><h2>Herramientas e instrumentos</h2><ul>${PRACTICA.herramientas.map(x=>`<li>${fmt(x)}</li>`).join("")}</ul></section><section class="card"><h2>Elementos de protección personal</h2><ul>${PRACTICA.epp.map(x=>`<li>${fmt(x)}</li>`).join("")}</ul></section></div>
 <section class="card"><h2>Bloqueo y etiquetado (LOTO)</h2><ol class="steps">${PRACTICA.loto.map(x=>`<li>${fmt(x)}</li>`).join("")}</ol><p class="small">${fmt("Referencia: «RIC N°17» ⚠ numeral · buenas prácticas de trabajo sin tensión (5 reglas de oro).")}</p></section>
 <section class="card"><h2>Verificación de ausencia de tensión</h2><ol class="steps">${PRACTICA.ausencia.map(x=>`<li>${fmt(x)}</li>`).join("")}</ol></section>
 ${["uniones","canalizacion","tablero"].map(fig).join("")}${readBtn("practica")}`;
V.proyecto=()=>`${crumbs([["Estudiar","#/estudiar"],["Proceso del proyecto"]])}<span class="eb">📘 Estudiar</span><h1>Proceso del proyecto eléctrico</h1><p class="lead">Selecciona una etapa del flujo para ver responsable, documentos y detalle.</p>
 <div class="flow" role="group" aria-label="Etapas del proyecto">${PROYECTO.map((p,i)=>`<button data-step="${i}" aria-pressed="${i===0}" aria-controls="stepd">${esc(p.t)}<small>${esc(p.r)}</small></button>`).join("")}</div>
 <section class="card" id="stepd" aria-live="polite" style="margin-top:14px"></section>
 <section class="card"><h2>Tabla resumen</h2>${table({cols:["#","Etapa","Responsable","Documentos"],rows:PROYECTO.map((p,i)=>[String(i+1),p.t,p.r,p.d])})}</section>
 ${fig("unilineal")}${fig("simbologia")}${readBtn("proyecto")}`;
V.pruebas=()=>`${crumbs([["Estudiar","#/estudiar"],["Pruebas y mediciones"]])}<span class="eb">📘 Estudiar</span><h1>Pruebas y mediciones</h1>
 ${PRUEBAS.map(p=>`<section class="card"><h2>${esc(p.t)}</h2><dl class="defs"><dt>Instrumento</dt><dd>${fmt(p.inst)}</dd><dt>Método</dt><dd>${fmt(p.met)}</dd><dt>Aceptación</dt><dd><b>${fmt(p.ac)}</b></dd><dt>Cita</dt><dd>${fmt(p.ref)}</dd></dl></section>`).join("")}
 ${fig("telurometro")}
 <section class="card" id="protocolo"><h2>Protocolo de ensayos (imprimible)</h2><p class="small muted">Completa en pantalla o imprime en blanco.</p>
 <div class="form"><label class="f"><span>Dirección</span><input type="text"></label><label class="f"><span>Instalador / licencia</span><input type="text"></label><label class="f"><span>Fecha</span><input type="text"></label></div>
 <div class="tw" style="margin-top:12px"><table><thead><tr><th>Circuito</th><th>Continuidad PE</th><th>Aislación F–N (MΩ)</th><th>F–PE (MΩ)</th><th>N–PE (MΩ)</th><th>DR: I disparo (mA) / t (ms)</th><th>Polaridad</th><th>OK</th></tr></thead><tbody>${["Alimentador","C1","C2","C3","C4","C5","C6"].map(c=>`<tr><td>${c}</td>${"<td><input type='text' aria-label='valor'></td>".repeat(7)}</tr>`).join("")}</tbody></table></div>
 <p>Resistencia de puesta a tierra: ______ Ω (aceptación ${fmt("≤ 20 Ω «RIC N°06, 6.1»")}) · Equipo y n.° de serie: ____________ · Firma: ____________</p><div class="row no-print"><button class="btn pri" data-print>Imprimir protocolo</button></div></section>${readBtn("pruebas")}`;
V.casos=()=>`${crumbs([["Estudiar","#/estudiar"],["Casos prácticos"]])}<span class="eb">📘 Estudiar</span><h1>Casos prácticos resueltos</h1><p class="lead">Cálculos con ρ = 0,018 Ω·mm²/m, cos φ = 1, conductores de 70 °C en método ${CASOS[0].met} (embutido) a 30 °C. Los valores se calculan con el mismo código de las calculadoras.</p>
 ${CASOS.map(c=>{const r=resolverCaso(c);return `<section class="card" id="${c.id}"><h2>${esc(c.t)}</h2><p>${esc(c.desc)}</p>
 <h3>1 · Cuadro de cargas</h3><div class="tw"><table><thead><tr><th>Circ.</th><th>Uso</th>${c.tipo==="tri"?"<th>Fase</th>":""}<th>P (W)</th><th>Ib (A)</th><th>Protección</th><th>Sección</th><th>Iz A1 (A)</th><th>L (m)</th><th>ΔV %</th><th>Diferencial</th></tr></thead><tbody>${r.rows.map(x=>`<tr><td>${x.c}</td><td>${esc(x.u)}</td>${c.tipo==="tri"?`<td>${x.f}</td>`:""}<td>${nf(x.p)}</td><td>${nf(x.ib,2)}</td><td>${x.In} A curva ${x.curva}</td><td>${nf(x.s,1)} mm²</td><td>${x.iz}</td><td>${x.L}</td><td>${nf(x.d,2)}</td><td>${fmt(x.dr)}</td></tr>`).join("")}</tbody></table></div>
 <p class="small">${fmt("Protección: In ≥ 1,1 × Ib y P ≤ 0,9 × 220 × In «RIC N°10, 5.1.4.1 y 5.1.4.4»; mínimo 10 A en alumbrado y 16 A en enchufes/cocina «RIC N°10, 5.2 d)». Sección: Iz ≥ In «RIC N°04, Tabla 4.4» y mínimos «RIC N°04, 5.4».")}</p>
 <h3>2 · Demanda y empalme</h3><div class="formula">P instalada = ${nf(r.Pinst)} W · Uso general ${nf(r.Pg)} W → Tabla 3.1 (solo alumbrado): ${nf(Math.min(r.Pg,3000))} + ${nf(Math.max(0,r.Pg-3000))} × 0,35 = ${nf(r.Pdg)} W${r.Pd>r.Pdg?` · + cargas especiales al 100 %: ${nf(r.Pd-r.Pdg)} W`:""} → Demanda ${nf(r.Pd)} W</div>
 ${r.fases?`<p>Reparto por fase: L1 ${nf(r.fases.L1)} W · L2 ${nf(r.fases.L2)} W · L3 ${nf(r.fases.L3)} W → corriente de la fase más cargada ${nf(r.Imax,1)} A.</p>`:`<p>I = ${nf(r.Pd)} ÷ 220 = ${nf(r.Imax,1)} A.</p>`}
 <p>${fmt(`Interruptor general y empalme: <b>${r.IG} A</b> (≥ I y ≥ 25 A «RIC N°10, 5.2»; ${c.tipo==="tri"?"trifásico":"monofásico"} de ${r.IG} A = ${({25:"5 kW (máx. 5,5 kVA)",32:"6,5 kW (máx. 7 kVA)",40:"8 kW (máx. 8,8 kVA)",50:"10 kW (máx. 11 kVA)",63:"13 kW"})[r.IG]&&c.tipo!=="tri"?({25:"5 kW (máx. 5,5 kVA)",32:"6,5 kW (máx. 7 kVA)",40:"8 kW (máx. 8,8 kVA)",50:"10 kW (máx. 11 kVA)",63:"13 kW"})[r.IG]:({25:"15 kW",32:"19 kW",40:"24 kW",50:"30 kW"})[r.IG]||"—"} «RIC N°01, Anexo 1.3»). Diferenciales: ${r.DR} A, coordinados con el general «RIC N°02, 6.2.6».`)}</p>
 <h3>3 · Alimentador y caída de tensión</h3><p>${fmt(`Alimentador ${c.tipo==="tri"?"4 × ":"2 × "}${nf(r.sAl,1)} mm² + PE (Iz ${izOf("70",c.met,r.sAl)} A ≥ ${r.IG} A; mínimo 4 mm² «RIC N°03, 5.1.2»). Largo ${c.Lal} m → ΔV = ${nf(r.dAl,2)} %. Peor total: ${nf(r.dAl+Math.max(...r.rows.map(x=>x.d)),2)} % ${r.dAl+Math.max(...r.rows.map(x=>x.d))<=5?"≤ 5 % ✓":"> 5 % ✗"} «RIC N°03, 5.1.3».`)}</p>
 ${r.IG===25&&izOf("70",c.met,4)<25?`<div class="note">Observa: con 4 mm² en A1 (24 A) no se alcanza a proteger con 25 A; por eso se sube a ${nf(r.sAl,1)} mm² (o se usa canalización B1, donde 4 mm² soporta 28 A).</div>`:""}
 <h3>4 · Diagrama unilineal</h3><figure class="fig"><div class="sv">${uniCaso(c,r)}</div><figcaption>Unilineal calculado. ${fmt("«RIC N°18»")}</figcaption></figure>
 <h3>Notas normativas</h3><ul>${c.notas.map(x=>`<li>${fmt(x)}</li>`).join("")}</ul></section>`}).join("")}${readBtn("casos")}`;
V.banco=()=>{const rics=["todos",...RIC.map(r=>r.n),"GEN"];return `${crumbs([["Evaluarme","#/evaluar"],["Banco de preguntas"]])}<span class="eb">📝 Evaluarme</span><h1>Banco de preguntas tipo examen</h1><p class="lead">${PREGUNTAS.length} preguntas clasificadas por pliego y dificultad, con explicación y cita normativa. ${PREGUNTAS.filter(q=>q.img).length} incluyen imagen.</p>
 <section class="card no-print"><div class="form"><label class="f"><span>Pliego</span><select id="bf-r">${rics.map(r=>`<option value="${r}">${r==="todos"?"Todos":r==="GEN"?"Teoría y generales":"RIC N°"+r} (${r==="todos"?PREGUNTAS.length:PREGUNTAS.filter(q=>q.ric===r).length})</option>`).join("")}</select></label>
 <label class="f"><span>Dificultad</span><select id="bf-d"><option value="0">Todas</option><option value="1">● Básica</option><option value="2">●● Media</option><option value="3">●●● Alta</option></select></label>
 <label class="f"><span>Tipo</span><select id="bf-i"><option value="0">Todas</option><option value="1">Solo con imagen</option><option value="2">Solo no respondidas</option></select></label>
 <label class="f"><span>Cantidad para practicar</span><select id="bf-n"><option>10</option><option selected>20</option><option>30</option><option value="999">Todas</option></select></label></div>
 <div class="row"><button class="btn pri" id="bf-go">Practicar selección</button><span id="bf-c" class="small muted" role="status"></span></div></section>
 <div id="bq"></div><details id="blist"><summary>Ver listado de la selección (con respuestas, imprimible)</summary><ol id="bl"></ol></details>`};
V.simulador=()=>`${crumbs([["Evaluarme","#/evaluar"],["Prueba de conocimientos"]])}<span class="eb">📝 Evaluarme · 20 %</span><h1>Prueba de conocimientos (simulación)</h1>
 <div class="note">Preguntas repartidas entre las 5 UCL. Para ser «competente» necesitas ≥ 75 % en cada UCL. El formato exacto de la prueba oficial (cantidad de preguntas y tiempo) lo informa ECERLAB ${VF}.</div>
 <section class="card no-print" id="simcfg"><div class="form"><label class="f"><span>Preguntas</span><select id="sm-n"><option>20</option><option selected>40</option><option>60</option></select></label><label class="f"><span>Tiempo (min)</span><select id="sm-t"><option>30</option><option selected>60</option><option>90</option></select></label><label class="f"><span>Aprobación (%)</span><select id="sm-p"><option>60</option><option>70</option><option selected>75</option></select></label><label class="f"><span>Enfoque</span><select id="sm-f"><option value="perfil">Perfil Clase D (equilibrado por UCL)</option><option value="todo">Todo el banco</option></select></label></div><div class="row"><button class="btn pri" id="sm-go">Comenzar simulador</button></div></section>
 <div id="simq"></div>
 ${S.sims.length?`<section class="card"><h2>Historial</h2>${table({cols:["Fecha","Puntaje","Estado","Preguntas"],rows:S.sims.slice(-10).reverse().map(s=>[new Date(s.f).toLocaleString("es-CL"),s.p+" %",s.ok?"Competente":"Aún no competente",String(s.n)])})}</section>`:""}`;
V.repaso=()=>{const ids=Object.keys(S.fails);return `${crumbs([["Evaluarme","#/evaluar"],["Repaso de falladas"]])}<span class="eb">Repaso</span><h1>Repaso de preguntas falladas</h1>
 ${ids.length?`<p class="lead">Tienes ${ids.length} preguntas por repasar. Cada acierto la retira de la lista.</p><div class="row"><button class="btn pri" id="rp-go">Repasar ahora (${Math.min(20,ids.length)})</button><button class="btn" id="rp-clr">Vaciar lista</button></div><div id="rpq" style="margin-top:14px"></div>`:`<div class="note ok">No tienes preguntas falladas pendientes.</div>`}
 <section class="card" style="margin-top:14px"><h2>Acierto por pliego (histórico)</h2>${[...RIC.map(r=>r.n),"GEN"].map(k=>{let n=0,o=0;PREGUNTAS.filter(q=>q.ric===k).forEach(q=>{const a=S.ans[q.id];if(a){n+=a.n;o+=a.ok}});return `<div class="row" style="margin-top:6px"><span style="min-width:150px">${k==="GEN"?"Teoría":`<a href="#/ric/${k}">RIC N°${k}</a>`}</span><span class="bar" aria-hidden="true"><i style="width:${pct(o,n)}%"></i></span><span class="small">${n?pct(o,n)+" %":"—"}</span></div>`}).join("")}
 <div class="row"><button class="btn" id="rp-reset">Borrar todo mi progreso</button></div></section>`};
V.recursos=()=>`${crumbs([["Estudiar","#/estudiar"],["Recursos"]])}<span class="eb">📘 Estudiar</span><h1>Recursos</h1>
 <section class="card"><h2>Glosario normativo</h2><dl class="defs">${GLOSARIO.map(([a,b])=>`<dt id="g-${norm(a).replace(/[^a-z0-9]/g,"")}">${esc(a)}</dt><dd>${fmt(b)}</dd>`).join("")}</dl></section>
 <section class="card"><h2>Fórmulas</h2>${["I = P ÷ (V × cos φ)    [monofásico]","I = P ÷ (√3 × V<sub>L</sub> × cos φ)    [trifásico]","ΔV = 2 × ρ × L × I ÷ S    [mono]    ·    ΔV = √3 × ρ × L × I ÷ S    [tri]","Iz' = Iz × ft × fn    ·    Ib ≤ In ≤ Iz'","Σ P ≤ 0,9 × V × In    ·    In ≥ 1,1 × Ib    (RIC N°10)","Demanda vivienda: 3 kW × 100 % + (P − 3 kW) × 35 % (hasta 120 kW)","R pica ≈ ρ ÷ L    ·    RA × IΔn ≤ UL"].map(f=>`<div class="formula">${f}</div>`).join("")}</section>
 <section class="card"><h2>Tablas resumen</h2>${table({cap:"Valores que más se preguntan",cols:["Tema","Valor","Cita"],rows:[["Caída de tensión","3 % tramo · 5 % total","«RIC N°03, 5.1.3»"],["Secciones mínimas","1,5 ilum. · 2,5 enchufes · 2,5 subalim. · 4 alim. (mm²)","«RIC N°04, 5.4»"],["Colores","L1 azul · L2 negro · L3 rojo · N blanco · PE verde/verde-amarillo","«RIC N°04, 5.32»"],["Llenado de tubo","50 % / 33 % / 60 %","«RIC N°04, Tabla 4.21»"],["Diferencial","≤ 30 mA · máx. 3 circuitos","«RIC N°10, 5.1.3.5 y 5.1.3.7»"],["Tierra de servicio","≤ 20 Ω (80 Ω con 6.2)","«RIC N°06, 6.1 y 6.2»"],["UL","50 V seco · 24 V húmedo","«RIC N°05, 5.8»"],["Tableros IP","41 interior · 44 bajo techo · 54 intemperie · X4 mojado","«RIC N°02, 6.1.21»"],["Altura comandos","0,45 – 2,0 m","«RIC N°02, 6.1.22»"],["Aislación","500 V CC → ≥ 0,5 MΩ","«RIC N°19, Tabla 19.1»"],["Continuidad","4–24 V, ≥ 0,2 A","«RIC N°19, 7.2.1»"]]})}</section>
 <section class="card"><h2>Checklist de inspección</h2>${CHECKLIST.map(([g,...it])=>`<h3>${g}</h3><ul class="chk">${it.map((x,i)=>`<li><label><input type="checkbox" data-chk="${g}-${i}" ${S.read["chk:"+g+"-"+i]?"checked":""}> <span>${fmt(x)}</span></label></li>`).join("")}</ul>`).join("")}</section>
 <section class="card"><h2>Datos marcados para verificar</h2>${table({cols:["Pliego / tema","Qué verificar"],rows:VERIFICAR})}</section>
 <section class="card"><h2>Enlaces oficiales</h2><ul>${ENLACES.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul></section>${readBtn("recursos")}`;


V.plan=()=>{const done=PLAN.filter((_,i)=>S.read["plan:"+i]).length;
 return `${crumbs([["Estudiar","#/estudiar"],["Plan para mañana"]])}<span class="eb">🗓 Plan</span><h1>Plan para mañana</h1><p class="lead">Unas 8 horas en bloques. Marca cada bloque al terminarlo. Meta: 75 % o más en cada UCL.</p>
 <div class="row" style="margin:0 0 14px"><span class="bar" role="progressbar" aria-label="Avance del plan" aria-valuenow="${pct(done,PLAN.length)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct(done,PLAN.length)}%"></i></span><b>${done}/${PLAN.length}</b></div>
 <ol class="plan">${PLAN.map(([t,ti,que,href,meta],i)=>`<li class="card ${S.read["plan:"+i]?"done":""}"><label class="pchk"><input type="checkbox" data-plan="${i}" ${S.read["plan:"+i]?"checked":""}><span class="sr">Marcar bloque ${i+1} como hecho</span></label><div><span class="tag">${t}</span>${meta?` <span class="tag prio">Meta ${meta}</span>`:""}<b>${i+1}. ${esc(ti)}</b><small>${esc(que)}</small></div><a class="btn sm pri" href="${href}">Ir</a></li>`).join("")}</ol>
 <p class="small muted">Consejo: duerme bien. Un repaso de 20 minutos de la hoja de valores clave en la mañana rinde más que estudiar de madrugada.</p>`};
let FC=null;
V.tarjetas=()=>`${crumbs([["Evaluarme","#/evaluar"],["Tarjetas de repaso"]])}<span class="eb">🃏 Tarjetas</span><h1>Tarjetas de repaso</h1><p class="lead">Lee la pregunta, piensa la respuesta y toca para verla. Las falladas aparecen primero.</p>
 <div class="row no-print" role="group" aria-label="Elegir unidad" style="margin:0 0 12px">${UCL.map(u=>`<button class="btn sm" data-fcu="${u.n}">UCL ${u.n}</button>`).join("")}<button class="btn sm" data-fcu="f">Solo falladas (${Object.keys(S.fails).length})</button></div>
 <div id="fc"></div>`;
function fcDraw(){const el=$("#fc");if(!el)return;if(!FC||!FC.qs.length){el.innerHTML=`<div class="note">Elige una unidad para comenzar.</div>`;return}
 if(FC.i>=FC.qs.length){el.innerHTML=`<div class="card"><h2>¡Listo!</h2><p>Sabías <b>${FC.ok}</b> de ${FC.qs.length}. Las que marcaste «Repasar» quedaron en tus falladas.</p><div class="row"><button class="btn pri" data-fcu="${FC.u}">Otra ronda</button><a class="btn" href="#/repaso">Ir a repaso</a></div></div>`;return}
 const q=FC.qs[FC.i];
 el.innerHTML=`<div class="fcard ${FC.show?"show":""}"><div class="row" style="margin:0 0 8px;justify-content:space-between"><span class="tag">${FC.i+1} / ${FC.qs.length}</span><span class="tag prio">UCL ${uclOf(q)}</span></div>
 <p class="fq">${esc(q.q)}</p>${FC.show?`<div class="fa"><b>${esc(q.o[q.a])}</b><p>${esc(q.e)}</p><span class="ref">${fmtRef(q.ref)}</span></div>`:""}</div>
 <div class="fbar">${FC.show?`<button class="btn big fbad" data-fc="0">✗ Repasar</button><button class="btn big pri" data-fc="1">✓ La sabía</button>`:`<button class="btn big pri" data-fc="s" style="grid-column:1/-1">Ver respuesta</button>`}</div>`;
 const fb=el.querySelector(".fbar");if(fb&&fb.scrollIntoView)fb.scrollIntoView({block:"nearest"});el.querySelector("[data-fc]")?.focus({preventScroll:true})}
V.hoja=()=>`${crumbs([["Estudiar","#/estudiar"],["Hoja de valores clave"]])}<span class="eb">📌 Para imprimir</span><h1>Hoja de valores clave</h1><div class="row no-print" style="margin:0 0 12px"><button class="btn pri" data-print>Imprimir / PDF</button></div>
 <div class="hoja">${HOJA.map(([t,rows])=>`<section><h3>${t}</h3><table><tbody>${rows.map(([a,b,c])=>`<tr><th scope="row">${esc(a)}</th><td>${esc(b)}${c?` <span class="ref">${esc(c)}</span>`:""}</td></tr>`).join("")}</tbody></table></section>`).join("")}</div>
 <p class="small muted">Valores verificados con los pliegos RIC publicados por la SEC (sec.cl).</p>`;
const HOJA=[
["Caída de tensión y secciones",[["Caída por tramo","≤ 3 %","RIC 03 5.1.3"],["Caída total","≤ 5 %","RIC 03 5.1.3"],["Iluminación","1,5 mm²","RIC 04 5.4"],["Enchufes / mixtos","2,5 mm²",""],["Subalimentador","2,5 mm²",""],["Alimentador","4 mm²",""]]],
["Capacidad de cables (70 °C, en tubo embutido)",[["1,5 mm²","14 A","RIC 04 T4.4"],["2,5 mm²","18 A",""],["4 mm²","24 A",""],["6 mm²","31 A",""],["10 mm²","42 A",""],["4–6 cables con carga","× 0,8","T4.6"],["40 °C","× 0,87","T4.7"]]],
["Colores",[["Fase 1 / 2 / 3","Azul / negro / rojo","RIC 04 5.32"],["Neutro","Blanco",""],["Protección","Verde o verde/amarillo",""]]],
["Circuitos de vivienda",[["Diferencial","≤ 30 mA, máx. 3 circuitos","RIC 10 5.1.3"],["Capacidad","Potencia + 10 %; usar hasta 90 %","5.1.4"],["Centro / enchufe","100 W / 250 W",""],["Circuitos mínimos","2 (< 30 m²) / 3 (≥ 30 m²)","5.2"],["Cocina y lavadero","Circuito exclusivo ≥ 16 A",""],["Horno","Circuito aparte ≥ 16 A; enchufe ≥ 1.500 W",""],["Centros","1 (≤ 10 m²) / 2 (> 10 m²)",""],["Enchufes","1 cada 8 m; cocina 3; lavadero 1",""],["Interruptores","0,80 a 1,40 m","5.1.2.4"]]],
["Curvas",[["B","3–5 In · iluminación","RIC 10 5.1.4.2"],["C","5–10 In · enchufes",""],["D / K","10–20 In · generales",""],["MA","Guardamotores",""]]],
["Tableros",[["IP interior / bajo techo","IP41 / IP44","RIC 02 6.1.21"],["IP intemperie / mojado","IP54 / IPX4",""],["Altura mandos","0,45 a 2,0 m","6.1.22"],["Reserva","25 %","6.1.16.3"],["Luz piloto","> 3 circuitos; protección ≤ 10 A","6.2.14–15"],["Barras","Azul, negro, rojo","6.2.9"],["No instalar en","Dormitorios, baños, lavaderos, closets","RIC 10 5.1.3.2"]]],
["Canalizaciones",[["Llenado","1 cable 50 % · 2 o más 33 %","RIC 04 T4.21"],["Embutido","0,30 m del cielo · 0,20 m del piso","7.16.1.16"],["Subterráneo","Ducto ≥ 25 mm · 0,45 m / 0,80 m","7.9.7"],["Cruces gas/agua","0,50 m (0,20 m con hormigón)","7.9.9"]]],
["Empalme",[["Vivienda","≥ 25 A, alimentador ≥ 4 mm²","RIC 10 5.2"],["25 / 32 / 40 / 50 A","5 / 6,5 / 8 / 10 kW (monofásico)","RIC 01 An. 1.3"],["Medidor","Fachada, ≤ 15 m de la puerta","7.2"],["Curva de la protección","La más lenta","8.1"]]],
["Puesta a tierra",[["Tierra de servicio","≤ 20 Ω (80 Ω con condiciones)","RIC 06 6.1–6.2"],["Camarilla","Ø ≥ 160 mm o 30 × 30 cm","5.15"],["Conductor de protección","= fase hasta 25 mm²","An. 6.7"],["Pica","R ≈ ρ ÷ L","T6.4"],["Recepción","Caída de potencial (P al 62 %)","An. 6.3"],["Pinza","Solo inspección","An. 6.3"]]],
["Seguridad y baños",[["Tensión de seguridad","50 V seco · 24 V húmedo","RIC 05 5.8"],["Vivienda","TN-S","RIC 10 5.2 f"],["Volumen 1","Hasta 2,25 m · IPX4","RIC 11 6.4"],["Volumen 2","0,60 m más · IPX4",""],["Volumen 3","2,40 m más · enchufes con 30 mA",""]]],
["Ensayos (RIC 19)",[["Orden","Continuidad → aislación → … → polaridad","7.1.3"],["Continuidad","4–24 V, ≥ 0,2 A","7.2.1"],["Aislación ≤ 500 V","500 V CC, 1 min → ≥ 0,5 MΩ","T19.1"],["Diferencial","Abre con menos de IΔn","An. 19.3"],["Declaración","e-declarador, 15 días hábiles antes","9.1"]]],
["Motores y clima (RIC 07)",[["Conductor de motor","≥ 1,25 × In","5.5.2"],["Motor ≥ 3 A","Automático + guardamotor propios","5.4.11"],["Sobrecarga","≤ 1,25 × In","5.6.1.2"],["Clima","Circuito separado, ≥ 2,5 mm²","7.3.4"]]]
];

/* ---------- Buscador ---------- */
let IDX=null;
const strip=s=>String(s).replace(/<[^>]+>/g," ").replace(/[«»]/g,"");
function buildIdx(){IDX=[];
 RIC.forEach(r=>IDX.push({t:`RIC N°${r.n} — ${r.t}`,s:"Ficha",h:"#/ric/"+r.n,x:strip([r.t,r.obj,...r.defs.flat(),...r.req.flatMap(t=>t.rows.flat()),...r.err,...r.exam].join(" "))}));
 TEORIA.forEach(t=>IDX.push({t:t.t,s:"Teoría",h:"#/teoria",x:strip(t.t+" "+t.html)}));
 Object.entries(FIG).forEach(([k,f])=>IDX.push({t:f.t,s:"Diagrama",h:"#/diagramas",j:"fig-"+k,x:strip(f.t+" "+f.cap+" "+f.err+" "+f.ref)}));
 GLOSARIO.forEach(([a,b])=>IDX.push({t:a,s:"Glosario",h:"#/recursos",x:strip(a+" "+b)}));
 PROYECTO.forEach(p=>IDX.push({t:p.t,s:"Proceso del proyecto",h:"#/proyecto",x:strip(Object.values(p).join(" "))}));
 PRUEBAS.forEach(p=>IDX.push({t:p.t,s:"Pruebas",h:"#/pruebas",x:strip(Object.values(p).join(" "))}));
 PREGUNTAS.forEach(q=>IDX.push({t:q.q,s:"Pregunta · "+ricName(q.ric),h:"#/banco",x:strip(q.q+" "+q.o[q.a]+" "+q.e+" "+q.ref)}));
 UCL.forEach(u=>IDX.push({t:`UCL ${u.n} — ${u.t}`,s:"Unidad de competencia",h:"#/ucl/"+u.n,x:strip(u.act.map(a=>[a.t,...a.cri,...a.con.flat()].join(" ")).join(" "))}));
 IDX.push({t:"Cómo es tu evaluación (ChileValora / ECERLAB)",s:"Certificación",h:"#/certificacion",x:strip(JSON.stringify(PERFIL))});
 IDX.forEach(e=>e.n=norm(e.t+" "+e.x));}
V.buscar=q=>{if(!IDX)buildIdx();const ws=norm(q).split(/\s+/).filter(w=>w.length>1);
 const res=ws.length?IDX.map(e=>({e,sc:ws.reduce((a,w)=>a+(e.n.includes(w)?(norm(e.t).includes(w)?3:1):-99),0)})).filter(r=>r.sc>0).sort((a,b)=>b.sc-a.sc).slice(0,60):[];
 const hl=s=>{let h=esc(s);ws.forEach(w=>{h=h.replace(new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","gi"),"<mark>$1</mark>")});return h};
 const snip=e=>{const i=e.n.indexOf(ws[0]);return i<0?"":"…"+e.x.substr(Math.max(0,i-60),160)+"…"};
 return `${crumbs([["Búsqueda"]])}<h1>Resultados para «${esc(q)}»</h1><p class="muted" role="status">${res.length} resultado(s)</p><div class="card sres" style="padding:0">${res.map(({e})=>`<a href="${e.h}" ${e.j?`data-jump="${e.j}"`:""}><b>${hl(e.t)}</b><br><small>${e.s} · ${hl(snip(e))}</small></a>`).join("")||'<p style="padding:14px">Sin resultados. Prueba con otra palabra (p. ej., «diferencial», «IP44», «TE1»).</p>'}</div>`};
let sT;$("#q").addEventListener("input",e=>{clearTimeout(sT);sT=setTimeout(()=>{const v=e.target.value.trim();if(v.length<2)return;CUR="buscar/"+v;try{history.replaceState(null,"","#/buscar/"+encodeURIComponent(v))}catch(e){}route(false)},250)});
$("#q").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("#main").focus()}});

/* ---------- Router ---------- */
let pendingJump=null,stepFn=null,PENDING_FC=null;
function startFC(u){const pool=u==="f"?PREGUNTAS.filter(q=>S.fails[q.id]):PREGUNTAS.filter(q=>uclOf(q)===+u);FC={u,i:0,ok:0,show:false,qs:pickQs(pool,20)};fcDraw()}
const hashPath=()=>{try{return decodeURIComponent(location.hash.replace(/^#\/?/,""))}catch(e){return ""}};
let CUR=hashPath()||"inicio";
let DEPTH=0;
function go(path,focus=true){DEPTH++;CUR=path;try{history.pushState(null,"","#/"+path)}catch(e){}route(focus)}
function route(focus=true){
  PARENT="inicio";
  activeQuiz&&activeQuiz.stop();activeQuiz=null;
  const h=CUR||"inicio";const [a,b]=h.split("/");
  let html,cur=a;
  if(a==="ric"&&b){html=V.ricN(b);cur="ric/"+b}else if(a==="ucl"&&b){html=V.uclN(+b);cur="ucl/"+b}else if(a==="buscar")html=V.buscar(h.slice(7));else html=(V[a]||V.inicio)();
  const m=$("#main");m.dataset.ok="1";m.innerHTML=(a!=="inicio"?`<button class="backlink no-print" type="button" data-back>← Volver</button>`:"")+html+`<footer class="foot"><p>${esc(MARCO.aviso)} Datos con ${VF} deben confirmarse en el pliego vigente.</p></footer>`;
  $("#backBtn").hidden=a==="inicio";
  renderSide(V[a]||a==="ucl"?cur:"inicio");document.querySelectorAll("#bnav [data-b]").forEach(x=>{const k=x.dataset.b;const grp={estudiar:["estudiar","ucl","ric","certificacion","plan","hoja","teoria","diagramas","practica","proyecto","pruebas","casos","recursos"],evaluar:["evaluar","simulador","caso","terreno","banco","tarjetas"]};const on=k===a||(grp[k]||[]).includes(a);if(on)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});setProg();closeMenu();
  document.title=(a==="ric"&&b?`RIC N°${b} · `:a==="ucl"&&b?`UCL ${b} · `:"")+"Curso Instalador Clase D";
  after(a,b);
  if(pendingJump){const el=document.getElementById(pendingJump);pendingJump=null;if(el){el.scrollIntoView();el.querySelector("button,a")?.focus();return}}
  if(focus){window.scrollTo(0,0);m.focus({preventScroll:true})}
}
function after(a,b){
  stepFn=null;
  if(a==="ric"&&b){const qs=shuffle(PREGUNTAS.filter(q=>q.ric===b)).slice(0,5);if(qs.length)startQuiz($("#mini"),qs,{mode:"practice",onDone:r=>{S.mini[b]=pct(r.ok,r.n);save()},again:()=>after(a,b)})}
  if(a==="ucl"&&b){$("#uclq").addEventListener("click",e=>{const g=e.target.closest("[data-uclgo]");if(!g)return;startQuiz($("#uclqz"),shuffle(pickQs(PREGUNTAS.filter(q=>uclOf(q)===+b),+g.dataset.uclgo)),{mode:"practice",pass:75,again:()=>g.click()});$("#uclqz").scrollIntoView()})}
  if(a==="caso")startQuiz($("#casoq"),shuffle(CASOS_T.map((c,i)=>({id:"AC-"+i,ric:"CASO",d:2,q:c.s,o:c.o,a:c.a,e:c.e,ref:"Competencia transversal: "+c.c,img:null,v:false}))),{mode:"practice",again:()=>route()});
  if(a==="plan")document.querySelectorAll("[data-plan]").forEach(c=>c.onchange=()=>{S.read["plan:"+c.dataset.plan]=c.checked;save();route(false)});
  if(a==="tarjetas"){if(PENDING_FC){startFC(PENDING_FC);PENDING_FC=null}else fcDraw()}
  if(a==="terreno")document.querySelectorAll("[data-ter]").forEach(c=>c.onchange=()=>{S.read["ter:"+c.dataset.ter]=c.checked;save()});
  if(a==="evaluar"){const st=qs=>{startQuiz($("#evq"),qs,{mode:"practice",pass:75,again:()=>route()});$("#evq").scrollIntoView()};
   $("#ev-go").onclick=()=>{const u=+$("#ev-u").value;st(shuffle(pickQs(PREGUNTAS.filter(q=>u?uclOf(q)===u:q.ric==="CERT"),+$("#ev-n").value)))};
   $("#ev-img").onclick=()=>st(shuffle(PREGUNTAS.filter(q=>q.img)))}
  if(a==="teoria"){calcCaida($("#calcCaida"));calcSecc($("#calcSecc"))}
  if(a==="proyecto"){const show=i=>{const p=PROYECTO[i];$("#stepd").innerHTML=`<h2>${i+1} · ${esc(p.t)}</h2><dl class="defs"><dt>Responsable</dt><dd>${esc(p.r)}</dd><dt>Documentos</dt><dd>${esc(p.d)}</dd><dt>Detalle</dt><dd>${fmt(p.x)}</dd></dl><div class="row">${i>0?`<button class="btn" data-step="${i-1}">← Anterior</button>`:""}${i<PROYECTO.length-1?`<button class="btn pri" data-step="${i+1}">Siguiente etapa →</button>`:""}</div>`;document.querySelectorAll(".flow button").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.step===i)))};show(0);stepFn=show}
  if(a==="banco"){const sel=()=>{const r=$("#bf-r").value,d=+$("#bf-d").value,t=+$("#bf-i").value;return PREGUNTAS.filter(q=>(r==="todos"||q.ric===r)&&(!d||q.d===d)&&(t!==1||q.img)&&(t!==2||!S.ans[q.id]))};
   const upd=()=>{const s=sel();$("#bf-c").textContent=`${s.length} preguntas en la selección`;$("#bl").innerHTML=s.map(q=>`<li style="margin-bottom:10px"><b>${esc(q.q)}</b> <span class="tag">${ricName(q.ric)} · ${"●".repeat(q.d)}</span><ol type="A">${q.o.map((o,i)=>`<li${i===q.a?' style="font-weight:700"':""}>${esc(o)}${i===q.a?" ✓":""}</li>`).join("")}</ol><span class="small">${esc(q.e)}</span> <span class="ref">${fmtRef(q.ref)}</span></li>`).join("")};
   ["#bf-r","#bf-d","#bf-i"].forEach(s=>$(s).onchange=upd);upd();
   $("#bf-go").onclick=()=>{const s=sel();if(!s.length)return;const n=+$("#bf-n").value;startQuiz($("#bq"),shuffle(s).slice(0,n),{mode:"practice",again:()=>$("#bf-go").click()});$("#bq").scrollIntoView()}}
  if(a==="simulador"){$("#sm-go").onclick=()=>{const n=+$("#sm-n").value,t=+$("#sm-t").value,p=+$("#sm-p").value;let qs;
    if($("#sm-f").value==="perfil"){const k=Math.floor(n/5);qs=[];UCL.forEach(u=>qs.push(...shuffle(PREGUNTAS.filter(q=>uclOf(q)===u.n)).slice(0,k)));const rest=shuffle(PREGUNTAS.filter(q=>!qs.includes(q)&&uclOf(q)));qs=shuffle(qs.concat(rest.slice(0,n-qs.length)))}else qs=shuffle(PREGUNTAS).slice(0,n);
    $("#simcfg").hidden=true;startQuiz($("#simq"),qs,{mode:"exam",minutes:t,pass:p,onDone:r=>{const pp=pct(r.ok,r.n);S.sims.push({f:Date.now(),p:pp,ok:pp>=p,n:r.n});save()},again:()=>route()})}}
  if(a==="repaso"){const go=$("#rp-go");if(go)go.onclick=()=>{const qs=shuffle(PREGUNTAS.filter(q=>S.fails[q.id])).slice(0,20);startQuiz($("#rpq"),qs,{mode:"practice",again:()=>route()})};
   const c=$("#rp-clr");if(c)c.onclick=()=>{S.fails={};save();route()};
   $("#rp-reset").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure="1";b.textContent="¿Seguro? Toca otra vez para borrar todo";return}Object.assign(S,{read:{},ans:{},fails:{},sims:[],mini:{}});save();route()}}
  if(a==="recursos")document.querySelectorAll("[data-chk]").forEach(c=>c.onchange=()=>{S.read["chk:"+c.dataset.chk]=c.checked;save()});
}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-back]")){goBack();return}
  const fu=e.target.closest("[data-fcu]");if(fu){startFC(fu.dataset.fcu);return}
  const fb=e.target.closest("[data-fc]");if(fb&&FC){const v=fb.dataset.fc;if(v==="s")FC.show=true;else{record(FC.qs[FC.i],v==="1");if(v==="1")FC.ok++;FC.i++;FC.show=false}fcDraw();return}
  const du=e.target.closest("[data-ucl]");if(du){PENDING_FC=du.dataset.ucl}
  const st=e.target.closest("[data-step]");if(st&&stepFn){stepFn(+st.dataset.step);return}
  const r=e.target.closest("[data-read]");if(r){const k=r.dataset.read;S.read[k]=!S.read[k];save();r.textContent=S.read[k]?"✓ Marcado como leído":"Marcar como leído";r.classList.toggle("pri",!S.read[k]);r.setAttribute("aria-pressed",String(S.read[k]));renderSide(CUR);setProg();return}
  if(e.target.closest("[data-print]")){document.querySelectorAll("details").forEach(d=>d.open=true);window.print();return}
  const er=e.target.closest("[data-err]");if(er){const k=er.dataset.err,f=document.getElementById("fig-"+k),on=er.getAttribute("aria-pressed")!=="true";f.querySelector(".sv").innerHTML=FIG[k].svg(on?"err":"ok");f.querySelector(".errbox").hidden=!on;er.setAttribute("aria-pressed",String(on));er.textContent=on?"✓ Ver instalación correcta":"⚠ Ver error común";return}
  const j=e.target.closest("[data-jump]");if(j){e.preventDefault();const id=j.dataset.jump,path=(j.getAttribute("href")||"#/"+CUR).replace(/^#\/?/,"");if(path===CUR){const el=document.getElementById(id);if(el){el.scrollIntoView();const f=el.querySelector("button,a");f&&f.focus()}}else{pendingJump=id;go(path)}return}
  const ln=e.target.closest('a[href^="#/"]');if(ln&&!e.ctrlKey&&!e.metaKey){e.preventDefault();go(ln.getAttribute("href").slice(2));return}
  const bm=e.target.closest("[data-menu]");if(bm){mb.click();return}
});
window.addEventListener("popstate",()=>{DEPTH=Math.max(0,DEPTH-1);CUR=hashPath()||"inicio";route()});
const goBack=()=>{if(DEPTH>0){try{history.back();return}catch(e){}}go(PARENT)};
document.getElementById("backBtn").onclick=goBack;
window.addEventListener("hashchange",()=>{const h=hashPath()||"inicio";if(h!==CUR){CUR=h;route()}});
window.addEventListener("beforeprint",()=>document.querySelectorAll("details").forEach(d=>d.open=true));
route(false);
})();
