const $=s=>document.querySelector(s), vista=$('#vista'), cP=$('#cPintura'), cL=$('#cLineas'), xP=cP.getContext('2d'), xL=cL.getContext('2d');
let lienzo,pag=null,clave='',material='lapiz',color=-1,buscar=-1,sinLineas=false,esc=1,ox=0,oy=0,ancho=0,alto=0,dpr=1,terminada=false,pideP=false,pideL=false;
const tam=Object.fromEntries(Object.entries(MATERIALES).map(([k,m])=>[k,m.t]));

// ---------- galería ----------
async function galeria(){
  $('#mesa').hidden=true;$('#galeria').hidden=false;pag=null;
  let obras=new Map(),propias=[];try{[obras,propias]=await Promise.all([Guardado.obras(),Guardado.propias()])}catch(e){console.error(e)}
  $('#laminas').replaceChildren(...[...DIBUJOS,...propias].map((d,i)=>{
    const mias=Object.keys(DIFICULTAD).map(f=>obras.get(d.id+'-'+f)).filter(Boolean).sort((a,b)=>b.fecha-a.fecha),o=mias[0],b=document.createElement('button');b.className='lam';
    if(o){const im=new Image();im.src=o.mini;im.alt='';b.append(im)}else b.append(muestra(i));
    const t=document.createElement('b'),s=document.createElement('small');t.textContent=nombre(d,i,o?.fin);
    s.textContent=d.tema+(o?` · ${Math.floor(o.avance*100)}% · ${DIFICULTAD[o.dif].n}`:' · sin empezar');b.append(t,s);b.onclick=()=>preparar(d,i,obras,o);return b}),botonFoto());
}
const nombre=(d,i,fin)=>d.mapa||fin?d.titulo:`Misterio ${i+1}`;
function botonFoto(){const b=document.createElement('button');b.className='lam nueva';b.innerHTML='<span aria-hidden="true">+</span><b>Crear con mi foto</b><small>La foto no sale de este equipo</small>';
  b.onclick=()=>Foto.elegir(async p=>{await galeria();preparar(p,0,new Map())});return b}
function muestra(i){ // papel con celdas al azar: no revela nada
  const c=document.createElement('canvas');c.width=360;c.height=240;const x=c.getContext('2d'),r=azar(i*77+5),g=[];x.fillStyle='#fdfbf5';x.fillRect(0,0,360,240);x.strokeStyle='#8b9294';x.fillStyle='#6b7476';x.font='10px "Segoe UI",sans-serif';
  for(let a=0;a<=10;a++)for(let b=0;b<=7;b++)g.push([(a-.5+(r()-.5)*.6)*40,(b-.5+(r()-.5)*.6)*40]);
  x.beginPath();for(let a=0;a<=10;a++)for(let b=0;b<=7;b++){const p=g[a*8+b];for(const q of [a<10&&g[a*8+8+b],b<7&&g[a*8+b+1]])if(q){x.moveTo(...p);x.lineTo(...q)}x.fillText(1+(r()*24|0),p[0]+15,p[1]+24)}x.stroke();return c}
function preparar(d,i,obras,o){
  const dl=$('#preparar');dl.querySelector('h2').textContent=nombre(d,i,o?.fin);$('#eliminar').hidden=!d.mapa;
  const radio=(n,v,t,s,on)=>`<label><input type="radio" name="${n}" value="${v}" ${on?'checked':''}>${t}<small>${s}</small></label>`,sug=o?.dif||'media',av={facil:'Unas 350 zonas',media:'Unas 600 zonas',dificil:'Más de 1000 zonas'};
  $('#difs').innerHTML=Object.entries(DIFICULTAD).map(([k,f])=>{const g=obras.get(d.id+'-'+k);return radio('dif',k,f.n,g?`Llevas ${Math.floor(g.avance*100)}%`:av[k],k===sug)}).join('');
  $('#mats').innerHTML=Object.entries(MATERIALES).filter(([k])=>k!=='goma').map(([k,m])=>radio('mat',k,m.n,m.d,k===(o?.material||'lapiz'))).join('');
  const el=()=>dl.querySelector('[name=dif]:checked').value,act=()=>$('#borrar').hidden=!obras.has(d.id+'-'+el());$('#difs').onchange=act;act();
  dl.returnValue='no';dl.onclose=async()=>{const f=el(),m=dl.querySelector('[name=mat]:checked').value;
    if(dl.returnValue==='borrar'){if(!confirm('¿Borrar lo pintado en esta lámina y empezar de cero? No se puede deshacer.'))return;await Guardado.borrar(d.id+'-'+f);abrir(d,i,f,m)}
    if(dl.returnValue==='eliminar'){if(confirm(`¿Eliminar la lámina «${d.titulo}» y todo lo que pintaste en ella? No se puede deshacer.`)){await Guardado.borrarPropia(d.id);galeria()}return}
    if(dl.returnValue==='si')abrir(d,i,f,m)};dl.showModal();
}
async function abrir(d,i,dif,mat){
  $('#cargando').hidden=false;await new Promise(r=>setTimeout(r,40));
  try{
    lienzo??=new Lienzo();clave=d.id+'-'+dif;const [p,cu]=await Promise.all([crearPagina(d,dif),Guardado.cuadros(clave)]);
    lienzo.abrir(p,cu);pag=p;PAL=d.paleta?Foto.nombrar(d.paleta,d.tinta):CAJA;llenarCaja();buscar=-1;sombra();color=-1;terminada=lienzo.progreso()>=.985;$('#tema').textContent=terminada?d.titulo:`${nombre(d,i)} · ${d.tema}`;
    $('#galeria').hidden=true;$('#mesa').hidden=false;$('#estado').textContent='';
    ponColor(-1);ponMaterial(mat);verLineas(false);medir();ajustar();avance();
  }catch(e){console.error(e);alert('No se pudo abrir la lámina: '+e.message);galeria()}
  $('#cargando').hidden=true;
}

// ---------- dibujo en pantalla ----------
function medir(){const r=vista.getBoundingClientRect();dpr=devicePixelRatio||1;ancho=r.width;alto=r.height;for(const c of [cP,cL]){c.width=Math.round(ancho*dpr);c.height=Math.round(alto*dpr)}pinta(true)}
function ajustar(){esc=Math.min(ancho/PW,alto/PH);ox=(ancho-PW*esc)/2;oy=(alto-PH*esc)/2;pinta(true)}
function pinta(lineas){if(lineas)pideL=true;if(!pideP){pideP=true;requestAnimationFrame(cuadro)}}
function cuadro(){pideP=false;if(!pag)return;if(lienzo.trazo)lienzo.volcar();
  xP.setTransform(1,0,0,1,0,0);xP.clearRect(0,0,cP.width,cP.height);xP.setTransform(esc*dpr,0,0,esc*dpr,ox*dpr,oy*dpr);xP.imageSmoothingEnabled=true;xP.drawImage(lienzo.cv,0,0);
  if(pideL){pideL=false;lineas()}}
const cMask=document.createElement('canvas');cMask.width=LW;cMask.height=LH;const xMask=cMask.getContext('2d');
function mascara(){if(buscar<0)return;if(cMask.width!==LW||cMask.height!==LH){cMask.width=LW;cMask.height=LH}const im=xMask.createImageData(LW,LH),u=new Uint32Array(im.data.buffer),vx=(ancho/2-ox)/esc/2,vy=(alto/2-oy)/esc/2,ok=new Uint8Array(pag.zonas.length);
  // solo las 8 más cercanas al centro de la vista: señalarlas todas delataría el dibujo
  pag.zonas.map((o,i)=>[Math.hypot(o.x-vx,o.y-vy),i]).filter(([,i])=>pag.zonas[i].color===buscar&&!lienzo.hecha(i)).sort((a,b)=>a[0]-b[0]).slice(0,8).forEach(([,i])=>ok[i]=1);for(let p=0;p<u.length;p++)if(ok[pag.z[p]])u[p]=0xa03fb6f4;xMask.putImageData(im,0,0)}
// los bordes por pintar se insinúan en gris para guiarte
const cSombra=document.createElement('canvas');let haySombra=false;
function sombra(){const k=pag.dibujo.tinta;haySombra=k>=0;if(!haySombra)return;cSombra.width=LW;cSombra.height=LH;const x=cSombra.getContext('2d'),im=x.createImageData(LW,LH),u=new Uint32Array(im.data.buffer),ok=pag.zonas.map((o,i)=>o.color===k&&!lienzo.hecha(i));for(let p=0;p<u.length;p++)if(ok[pag.z[p]])u[p]=0x48605850;x.putImageData(im,0,0)}
function lineas(){const e=esc*2;xL.setTransform(1,0,0,1,0,0);xL.clearRect(0,0,cL.width,cL.height);xL.setTransform(e*dpr,0,0,e*dpr,ox*dpr,oy*dpr);
  if(haySombra)xL.drawImage(cSombra,0,0);
  if(buscar>=0)xL.drawImage(cMask,0,0);
  xL.strokeStyle='#4a5054';xL.lineWidth=Math.max(.8/e,.9);xL.stroke(pag.contorno);
  xL.textAlign='center';xL.textBaseline='middle';let ult=0;
  const zs=pag.zonas;for(let i=0;i<zs.length;i++){const o=zs[i],sx=o.x*e+ox,sy=o.y*e+oy;if(sx<-20||sy<-20||sx>ancho+20||sy>alto+20||lienzo.hecha(i))continue;
    const n=pag.num[o.color],t=Math.min(17,o.d*(n>9?1.05:1.4),Math.max(9,17/e*1.1)),tp=Math.max(1,Math.round(t*2)/2);if(tp*e<5)continue;
    if(tp!==ult){xL.font=`600 ${tp}px "Segoe UI",sans-serif`;ult=tp}
    const c=PAL[o.color];xL.lineWidth=tp*.22;xL.strokeStyle='#fdfbf5cc';xL.strokeText(n,o.x,o.y);xL.fillStyle='#2b3236';xL.fillText(n,o.x,o.y)}}

// ---------- materiales, colores y avance ----------
$('#materiales').innerHTML=Object.entries(MATERIALES).map(([k,m])=>`<button data-m="${k}" title="${m.d}">${m.n}</button>`).join('');
// la caja trae un lápiz por cada color de la lámina, con su número a la vista
const llenarCaja=()=>$('#colores').innerHTML=pag.usados.map(c=>`<button data-c="${c}" style="--c:${PAL[c].hex}" aria-label="${pag.num[c]}, ${PAL[c].nombre}" aria-pressed="false"><b>${pag.num[c]}</b></button>`).join('');
function ponMaterial(m){material=m;for(const b of $('#materiales').children)b.setAttribute('aria-pressed',b.dataset.m===m);if(m!=='goma')$('#caja').className='m-'+m;
  const M=MATERIALES[m];$('#grosor').value=(tam[m]-M.min)/(M.max-M.min)*100;puntero()}
function ponColor(c){if(c!==color&&buscar>=0)senalar(buscar);color=c;for(const b of $('#colores').children)b.setAttribute('aria-pressed',+b.dataset.c===c);if(c>=0&&material==='goma')ponMaterial($('#caja').className.slice(2)||'lapiz');rotulo();puntero()}
const rotulo=c=>$('#nombreColor').textContent=c!=null?`${pag.num[c]} · ${PAL[c].nombre}`:color<0?'Elige un lápiz de la caja':buscar===color?`Te señalo dónde falta el ${pag.num[color]}`:`En la mano: ${pag.num[color]} · ${PAL[color].nombre} (tócalo otra vez para ver dónde falta)`;
$('#materiales').onclick=e=>{const b=e.target.closest('button');if(b)ponMaterial(b.dataset.m)};
$('#colores').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=+b.dataset.c;if(c===color&&material!=='goma')senalar(c);else ponColor(c)};
$('#colores').onpointerover=e=>{const b=e.target.closest('button');if(b)rotulo(+b.dataset.c)};$('#colores').onpointerleave=()=>rotulo();
$('#grosor').oninput=e=>{const M=MATERIALES[material];tam[material]=M.min+(M.max-M.min)*e.target.value/100;puntero()};
// tocar otra vez el lápiz que tienes en la mano señala algunas zonas que le faltan
function senalar(c){buscar=buscar===c?-1:c;for(const b of $('#colores').children)b.classList.toggle('busca',+b.dataset.c===buscar);mascara();pinta(true);rotulo()}
function avance(){const p=lienzo.progreso(),t=terminada?100:Math.min(99,Math.floor(p*100+.0001));$('#avance').style.width=t+'%';$('#pct').textContent=t+'%';
  const falta=new Set();pag.zonas.forEach((o,i)=>{if(!lienzo.hecha(i))falta.add(o.color)});for(const b of $('#colores').children)b.classList.toggle('lista',!falta.has(+b.dataset.c));
  $('#deshacer').disabled=!lienzo.atras.length;$('#rehacer').disabled=!lienzo.delante.length;return p}
function tras(){const p=avance();mascara();sombra();pinta(true);programar();
  if(p>=.985&&!terminada){terminada=true;avance();verLineas(true);$('#tema').textContent=pag.dibujo.titulo;const f=$('#final');f.querySelector('h2').textContent=pag.dibujo.titulo;f.querySelector('img').src=mini(900);f.returnValue='';f.onclose=()=>{if(f.returnValue==='galeria')salir()};setTimeout(()=>f.showModal(),900)}}
function verLineas(sin){sinLineas=sin;cL.style.opacity=sin?0:1;const t=sin?'Ver líneas':'Ver sin líneas',v=$('#ver');v.setAttribute('aria-pressed',sin);v.setAttribute('aria-label',t);v.querySelector('.txt').textContent=t}

// ---------- guardado ----------
let reloj=0,cola=Promise.resolve();
function mini(w){const c=document.createElement('canvas');c.width=w;c.height=Math.round(w*PH/PW);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(lienzo.cv,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
function programar(){clearTimeout(reloj);$('#estado').textContent='Guardando…';reloj=setTimeout(guardar,500)}
function guardar(){clearTimeout(reloj);if(!pag||!lienzo.sucios.size)return cola;
  const ks=[...lienzo.sucios],k=clave,cu=ks.map(i=>[i,lienzo.copiar(i)]),o={avance:terminada?1:Math.min(.99,lienzo.progreso()),fin:terminada,dif:pag.dif,material:material==='goma'?'lapiz':material,fecha:Date.now(),mini:mini(480)};lienzo.sucios.clear();
  cola=cola.then(()=>Guardado.guardar(k,cu,o)).then(()=>{$('#estado').textContent='Guardado'},e=>{console.error(e);if(clave===k)ks.forEach(i=>lienzo.sucios.add(i));$('#estado').textContent='No se pudo guardar'});return cola}
async function salir(){acaba();await guardar();if(nuevaVersion)return location.reload();galeria()}
addEventListener('pagehide',()=>{acaba();guardar()});document.addEventListener('visibilitychange',()=>{if(document.hidden)guardar()});

// ---------- ratón, lápiz óptico y teclado ----------
let espacio=false,arr=null,ux=0,uy=0;
const pos=e=>{const r=vista.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
function puntero(){if(!pidePunta){pidePunta=true;requestAnimationFrame(verPunta)}}
let pidePunta=false,cursor=new Punta(),cursorDe='';
function verPunta(){pidePunta=false;if(!pag)return;if(cursorDe!==material){cursorDe=material;cursor=new Punta()}
  const r=tam[material]/2,x=(ux-ox)/esc,y=(uy-oy)/esc,z=lienzo.trazo?lienzo.trazo.zona:-1,g=cursor.giro;cursor.calcular(pag,x,y,r,material,z,$('#adaptar').checked);
  const p=$('#punta');p.style.transform=`translate(${ux}px,${uy}px)`;p.innerHTML=dibujaHerramienta(material,material==='goma'?'#f9cfd8':color>=0?PAL[color].hex:'#d5d8dc',cursor.contorno().map(([a,b])=>[a*esc,b*esc]),r*esc);
  if(g===null||Math.abs(g-cursor.giro)>.01)puntero()}
function acaba(){Sonido.parar();if(lienzo?.trazo){lienzo.volcar();lienzo.terminar();tras()}}
const captura=e=>{try{vista.setPointerCapture(e.pointerId)}catch{}};
// Con Apple Pencil: el lápiz pinta y los dedos mueven. Sin lápiz (o con «Un dedo: pinta»): un dedo pinta y dos mueven.
const dedos=new Map();let hayLapiz=false,quien=null,inicio=0;try{hayLapiz=localStorage.getItem('lapiz')==='1'}catch{}
// Botón «Un dedo»: si el lápiz se descarga, el dedo puede pintar; dos dedos siempre mueven y hacen zoom.
const bDedo=$('#dedo');
function verDedo(){bDedo.hidden=!(hayLapiz||matchMedia('(pointer:coarse)').matches);bDedo.textContent=hayLapiz?'Un dedo: mueve':'Un dedo: pinta';bDedo.setAttribute('aria-pressed',!hayLapiz);
  $('.tactil').innerHTML=hayLapiz?'Lápiz: pintar<br>Dedo: mover · Dos dedos: zoom':'Un dedo: pintar<br>Dos dedos: mover y zoom'}
function usarLapiz(si){if(si===hayLapiz)return;hayLapiz=si;try{localStorage.setItem('lapiz',si?'1':'0')}catch{}verDedo()}
bDedo.onclick=()=>{acaba();dedos.clear();usarLapiz(!hayLapiz)};verDedo();
const presion=e=>e.pointerType==='pen'?Math.min(1,.25+e.pressure*1.1):1;
function comenzar(e,x,y){
  if(material!=='goma'&&color<0){$('#nombreColor').textContent='Primero elige un lápiz de la caja';return}
  if(sinLineas)verLineas(false);
  const px=(x-ox)/esc,py=(y-oy)/esc;if(px<-40||py<-40||px>PW+40||py>PH+40)return;
  const lx=Math.min(LW-1,Math.max(0,px>>1)),ly=Math.min(LH-1,Math.max(0,py>>1));quien=e.pointerId;inicio=performance.now();
  lienzo.empezar(px,py,{material,color,radio:tam[material]/2,adaptar:$('#adaptar').checked,zona:$('#ayuda').checked?pag.z[ly*LW+lx]:-1},presion(e));Sonido.empezar(material);Sonido.mover(x,y,e.timeStamp,presion(e));vista.classList.add('pintando');pinta()}
function anular(){Sonido.parar();if(!lienzo.trazo)return;lienzo.volcar();lienzo.terminar();if(lienzo.deshacer())lienzo.delante.pop();quien=null;vista.classList.remove('pintando');avance();pinta(true);programar()}
vista.addEventListener('pointerdown',e=>{if(e.target.closest('.zoom')||!pag)return;const [x,y]=pos(e);ux=x;uy=y;vista.classList.toggle('sinraton',e.pointerType!=='mouse');
  if(e.pointerType==='touch'){
    if(lienzo.trazo&&quien!==null&&!dedos.has(quien))return; // la palma mientras pinta el lápiz
    captura(e);dedos.set(e.pointerId,[x,y]);
    if(dedos.size>1){if(performance.now()-inicio<350)anular();else acaba()}
    else if(!hayLapiz){puntero();comenzar(e,x,y)}
    return}
  if(lienzo.trazo||arr)return;captura(e);
  if(e.pointerType==='pen'){dedos.clear();usarLapiz(true)}
  if(e.button===1||e.button===2||espacio){arr=[x,y];quien=e.pointerId;vista.classList.add('mover');e.preventDefault();return}
  if(e.button===0){puntero();comenzar(e,x,y)}});
vista.addEventListener('pointermove',e=>{if(!pag)return;const [x,y]=pos(e);
  if(e.pointerType==='touch'&&!(lienzo.trazo&&quien===e.pointerId)){const v=dedos.get(e.pointerId);if(!v||lienzo.trazo)return;
    const o=[...dedos].find(([i])=>i!==e.pointerId)?.[1];dedos.set(e.pointerId,[x,y]);
    if(!o){if(hayLapiz){ox+=x-v[0];oy+=y-v[1];pinta(true)}return}
    if(dedos.size>2)return;
    const mx=(x+o[0])/2,my=(y+o[1])/2;ox+=(x-v[0])/2;oy+=(y-v[1])/2;zoom(Math.hypot(x-o[0],y-o[1])/Math.max(20,Math.hypot(v[0]-o[0],v[1]-o[1])),mx,my);return}
  if((lienzo.trazo||arr)&&quien!==e.pointerId)return;
  ux=x;uy=y;puntero();
  if(arr){ox+=ux-arr[0];oy+=uy-arr[1];arr=[ux,uy];pinta(true);return}
  if(!lienzo.trazo)return;Sonido.mover(x,y,e.timeStamp,presion(e));const ev=e.getCoalescedEvents?.();for(const v of ev?.length?ev:[e]){const [a,b]=pos(v);lienzo.mover((a-ox)/esc,(b-oy)/esc,presion(v))}pinta()});
const suelta=e=>{dedos.delete(e.pointerId);if(quien!==e.pointerId)return;quien=null;vista.classList.remove('pintando');if(arr){arr=null;vista.classList.toggle('mover',espacio)}acaba()};
vista.addEventListener('pointerup',suelta);vista.addEventListener('pointercancel',suelta);vista.addEventListener('contextmenu',e=>e.preventDefault());
for(const t of ['touchstart','touchmove'])vista.addEventListener(t,e=>{if(!e.target.closest('.zoom'))e.preventDefault()},{passive:false}); // Safari: sin lupa ni desplazamiento
document.addEventListener('gesturestart',e=>e.preventDefault());
function zoom(f,x=ancho/2,y=alto/2){const min=Math.min(ancho/PW,alto/PH)*.8,n=Math.min(5,Math.max(min,esc*f));ox=x-(x-ox)*n/esc;oy=y-(y-oy)*n/esc;esc=n;puntero();pinta(true)}
vista.addEventListener('wheel',e=>{e.preventDefault();if(!lienzo.trazo)zoom(Math.exp(-e.deltaY*.0014),...pos(e))},{passive:false});
$('#mas').onclick=()=>zoom(1.35);$('#menos').onclick=()=>zoom(1/1.35);$('#ajustar').onclick=()=>{ajustar();puntero()};
const des=()=>{if(!lienzo.trazo&&lienzo.deshacer())tras()},reh=()=>{if(!lienzo.trazo&&lienzo.rehacer())tras()};
$('#deshacer').onclick=des;$('#opciones').onclick=e=>{const u=$('#utiles'),a=u.classList.toggle('abierto');e.currentTarget.setAttribute('aria-expanded',a)};$('#rehacer').onclick=reh;$('#ver').onclick=()=>verLineas(!sinLineas);$('#volver').onclick=salir;
$('#exportar').onclick=()=>lienzo.cv.toBlob(b=>entregar(b,`tinta-oculta-${clave}.png`));
addEventListener('keydown',e=>{if(!pag||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();
  if(e.ctrlKey&&k==='z'){e.preventDefault();e.shiftKey?reh():des()}else if(e.ctrlKey&&k==='y'){e.preventDefault();reh()}
  else if(e.code==='Space'){e.preventDefault();espacio=true;vista.classList.add('mover')}
  else if(!e.ctrlKey&&k==='v')verLineas(!sinLineas);else if(!e.ctrlKey&&k==='e')ponMaterial('goma');else if(!e.ctrlKey&&k==='0'){ajustar();puntero()}else if(!e.ctrlKey&&k==='s')bSon.click()});
addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();espacio=false;if(!arr)vista.classList.remove('mover')}});
addEventListener('blur',()=>{espacio=false;if(!arr)vista.classList.remove('mover')});
new ResizeObserver(()=>{if(pag&&!$('#mesa').hidden){const cx=(ancho/2-ox)/esc,cy=(alto/2-oy)/esc;medir();ox=ancho/2-cx*esc;oy=alto/2-cy*esc;pinta(true)}}).observe(vista);
navigator.storage?.persist?.().catch(()=>{});
// Versión nueva: al volver a la app se busca una actualización. Si llega, se recarga sola
// en la galería, o al volver a ella si estás pintando, así no se pierde nada.
let nuevaVersion=false;
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){const sw=navigator.serviceWorker;let habia=!!sw.controller;
  sw.register('sw.js').then(r=>{const mira=()=>{if(!document.hidden)r.update().catch(()=>{})};document.addEventListener('visibilitychange',mira);addEventListener('pageshow',mira);addEventListener('focus',mira)}).catch(console.error);
  sw.addEventListener('controllerchange',()=>{if(!habia){habia=true;return}nuevaVersion=true;if(!pag)location.reload()})}
galeria();
// botón de sonido: se recuerda en este equipo
const bSon=$('#sonido');function verSonido(){const on=!Sonido.callado;bSon.setAttribute('aria-pressed',on);bSon.querySelector('.txt').textContent=on?'Sonido':'Sin sonido';bSon.setAttribute('aria-label',on?'Sonido al pintar: activado':'Sonido al pintar: apagado')}
bSon.onclick=()=>{Sonido.silenciar(!Sonido.callado);verSonido()};verSonido();
