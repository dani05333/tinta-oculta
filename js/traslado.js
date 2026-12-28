// Llevar el avance de un equipo a otro con un archivo .tinta
// Formato: "TINTA2\n" (o TINTA1, sin fotos) + una línea JSON + los cuadros seguidos, todo comprimido con gzip.
const CUADRO=128*128;
async function entregar(blob,nombre){
  const f=new File([blob],nombre,{type:blob.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}
async function empaquetar(){
  const obras=await Guardado.obras(),lista=[],datos=[];
  for(const {mapa,...p} of await Guardado.propias()){lista.push({propia:p});datos.push(mapa)}
  for(const [k,obra] of obras){const cu=await Guardado.cuadros(k);lista.push({k,obra,c:cu.map(x=>x[0])});for(const [,v] of cu)datos.push(v.p,v.d)}
  if(!lista.length)return null;
  const crudo=new Blob(['TINTA2\n',JSON.stringify(lista)+'\n',...datos]);
  return new Response(crudo.stream().pipeThrough(new CompressionStream('gzip'))).blob()}
async function desempaquetar(archivo){
  const malo=()=>new Error('Ese archivo no es un avance de Tinta Oculta.');let b;
  try{b=new Uint8Array(await new Response(archivo.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}catch{throw malo()}
  const t=new TextDecoder(),n1=b.indexOf(10),n2=b.indexOf(10,n1+1);if(n2<0||!/^TINTA[12]$/.test(t.decode(b.subarray(0,n1))))throw malo();
  const validas=new Set(DIBUJOS.flatMap(d=>Object.keys(DIFICULTAD).map(f=>d.id+'-'+f))),sale=[],propias=[];let o=n2+1;
  for(const {k,obra,c,propia:p} of JSON.parse(t.decode(b.subarray(n1+1,n2)))){
    if(p){const an=p.ancho??768,al=p.alto??512;if(!(Number.isInteger(an)&&Number.isInteger(al)&&an%32===0&&al%32===0&&an>=256&&al>=256&&an*al<=1<<20))throw malo();const mapa=b.slice(o,o+=an*al);if(!/^p[a-z0-9]{6,14}$/.test(p.id)||typeof p.titulo!=='string'||mapa.length!==an*al||(p.paleta&&!(Array.isArray(p.paleta)&&p.paleta.length<=48&&p.paleta.every(h=>/^#[0-9a-f]{6}$/.test(h))))||mapa.some(v=>v>=(p.paleta||CAJA).length))throw malo();
      propias.push({id:p.id,titulo:p.titulo.slice(0,40),tema:'Mis fotos',fecha:+p.fecha||Date.now(),mapa,fiel:!!p.fiel,v:+p.v||1,...(DIBUJOS.some(d=>d.id===p.senuelo)&&{senuelo:p.senuelo}),...(p.ancho&&{ancho:an,alto:al}),tinta:Number.isInteger(p.tinta)?p.tinta:-1,...(p.paleta&&{paleta:p.paleta})});for(const f of Object.keys(DIFICULTAD))validas.add(p.id+'-'+f);continue}
    if(!Array.isArray(c)||!obra||!/^data:image\/jpeg;base64,/.test(obra.mini)||o+c.length*CUADRO*5>b.length||c.some(i=>!(Number.isInteger(i)&&i>=0&&i<1024)))throw malo();
    const cu=c.map(i=>{const p=b.slice(o,o+CUADRO*4),d=b.slice(o+CUADRO*4,o+CUADRO*5);o+=CUADRO*5;return [i,{p,d}]});if(validas.has(k))sale.push([k,cu,obra])}
  return {sale,propias}}
{const di=t=>document.querySelector('#aviso').textContent=t,arch=document.querySelector('#archivo');
 document.querySelector('#llevar').onclick=async()=>{try{di('Preparando el archivo…');const b=await empaquetar();if(!b)return di('Todavía no hay nada pintado en este equipo.');await entregar(b,'mi-avance.tinta');di('Archivo listo. Ábrelo en el otro equipo con «Traer avance».')}catch(e){console.error(e);di('No se pudo preparar: '+e.message)}};
 document.querySelector('#traer').onclick=()=>arch.click();
 arch.onchange=async()=>{const f=arch.files[0];arch.value='';if(!f)return;try{di('Leyendo…');const {sale:l,propias}=await desempaquetar(f),ya=await Guardado.obras();let n=0;for(const p of propias)await Guardado.guardarPropia(p);
   for(const [k,c,o] of l){const v=ya.get(k),d=DIBUJOS.findIndex(d=>k.startsWith(d.id+'-'));
     if(v&&!confirm(`Aquí ya tienes «${d<0?propias.find(p=>k.startsWith(p.id+'-')).titulo:'Misterio '+(d+1)}» (${DIFICULTAD[o.dif]?.n||''}) al ${Math.floor(v.avance*100)}%. ¿Reemplazarlo por el del archivo, que va al ${Math.floor(o.avance*100)}%?`))continue;
     await Guardado.reemplazar(k,c,o);n++}
   const m=propias.length;await galeria();if(m&&!n)return di(m===1?'Listo: 1 lámina de foto traída.':`Listo: ${m} láminas de fotos traídas.`);di(n===1?'Listo: 1 lámina traída.':`Listo: ${n} láminas traídas.`)}catch(e){console.error(e);di(e.message)}}}
