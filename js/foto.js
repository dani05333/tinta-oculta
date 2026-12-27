// Láminas hechas con fotos propias. Todo ocurre en este equipo: la foto no se envía a ninguna parte
// y solo se guarda el mapa de colores ya simplificado (768x512, un color de la caja por punto).
const FW=768, FH=512;
const Foto=(()=>{
  const lineal=v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92},f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  const LIN=Float32Array.from({length:256},(_,i)=>lineal(i));
  const lab=(r,g,b)=>{r=LIN[r];g=LIN[g];b=LIN[b];const x=f((r*.4124+g*.3576+b*.1805)/.9505),y=f(r*.2126+g*.7152+b*.0722),z=f((r*.0193+g*.1192+b*.9505)/1.089);return [116*y-16,500*(x-y),200*(y-z)]};
  const CL=CAJA.map(c=>lab(...c.rgb)),dist=(L,a,b,c)=>{const q=CL[c];return (L-q[0])**2+1.3*((a-q[1])**2+(b-q[2])**2)};
  // Saca de la propia imagen los colores que mejor la representan
  function extraer(d,n,cuantos){
    const cubos=new Map();for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],k=(r>>3)<<10|(g>>3)<<5|b>>3;let c=cubos.get(k);if(!c)cubos.set(k,c=[0,0,0,0]);c[0]+=r;c[1]+=g;c[2]+=b;c[3]++}
    // la raíz da voz a los detalles pequeños (ojos, adornos) frente a los fondos grandes
    const ps=[...cubos.values()].filter(c=>c[3]>n*2e-5).map(c=>{const rgb=[c[0]/c[3],c[1]/c[3],c[2]/c[3]];return {rgb,l:lab(...rgb.map(Math.round)),w:Math.sqrt(c[3])}});
    const D=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
    let cs=[ps.reduce((x,y)=>x.w>y.w?x:y).l];const lejos=ps.map(p=>D(p.l,cs[0]));
    while(cs.length<Math.min(cuantos,ps.length)){let m=0,v=-1;ps.forEach((p,i)=>{const q=p.w*lejos[i];if(q>v){v=q;m=i}});if(lejos[m]<16)break;cs.push(ps[m].l);ps.forEach((p,i)=>lejos[i]=Math.min(lejos[i],D(p.l,ps[m].l)))}
    let g;for(let v=0;v<12;v++){g=cs.map(()=>[0,0,0,0,0,0,0]);for(const p of ps){let k=0,m=1e9;for(let i=0;i<cs.length;i++){const q=D(p.l,cs[i]);if(q<m){m=q;k=i}}const t=g[k];for(let j=0;j<3;j++){t[j]+=p.l[j]*p.w;t[j+3]+=p.rgb[j]*p.w}t[6]+=p.w}
      cs=cs.map((c,i)=>g[i][6]?[0,1,2].map(j=>g[i][j]/g[i][6]):c)}
    const sale=[];g.map((t,i)=>({t,l:cs[i]})).filter(o=>o.t[6]).sort((x,y)=>y.t[6]-x.t[6]).forEach(o=>{if(sale.every(q=>D(q.l,o.l)>30))sale.push(o)}); // sin tonos casi iguales
    return sale.sort((x,y)=>y.l[0]-x.l[0]).map(o=>'#'+[3,4,5].map(j=>Math.round(o.t[j]/o.t[6]).toString(16).padStart(2,'0')).join(''))}
  // nombres: el color de la caja más parecido, distinguiendo los repetidos
  function nombrar(hexs){const usados={};return hexs.map((hex,i)=>{const rgb=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)),l=lab(...rgb);let c=0,m=1e9;for(let k=0;k<48;k++){const v=dist(...l,k);if(v<m){m=v;c=k}}
    const base=CAJA[c].nombre,q=usados[base]=(usados[base]||0)+1;return {k:'f'+i,nombre:q>1?base+' '+q:base,hex,i,rgb}})}
  // lienzo de 768x512 ya encuadrado -> {mapa, paleta}
  function simplificar(cv,cuantos){
    const n=FW*FH,d=cv.getContext('2d').getImageData(0,0,FW,FH).data,paleta=extraer(d,n,cuantos),P=nombrar(paleta).map(c=>lab(...c.rgb)),K=P.length,cache=new Int16Array(32768).fill(-1);
    let M=new Uint8Array(n);for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],k=(r>>3)<<10|(g>>3)<<5|b>>3;let c=cache[k];
      if(c<0){const l=lab(r,g,b);let m=1e9;for(let j=0;j<K;j++){const q=P[j],v=(l[0]-q[0])**2+(l[1]-q[1])**2+(l[2]-q[2])**2;if(v<m){m=v;c=j}}cache[k]=c}M[i]=c}
    // cada punto adopta el color más común a su alrededor; el centro pesa más para no perder trazos
    for(const R of [2,1]){const o=new Uint8Array(n),t=new Uint16Array(K);
      for(let y=0;y<FH;y++){t.fill(0);const y0=Math.max(0,y-R),y1=Math.min(FH-1,y+R);for(let x=0;x<R;x++)for(let j=y0;j<=y1;j++)t[M[j*FW+x]]++;
        for(let x=0;x<FW;x++){if(x+R<FW)for(let j=y0;j<=y1;j++)t[M[j*FW+x+R]]++;if(x-R>0)for(let j=y0;j<=y1;j++)t[M[j*FW+x-R-1]]--;
          const c0=M[y*FW+x],extra=R;t[c0]+=extra;let b=c0;for(let c=0;c<K;c++)if(t[c]>t[b])b=c;t[c0]-=extra;o[y*FW+x]=b}}M=o}
    return {mapa:M,paleta}}
  function ver(cv,{mapa:M,paleta}){const x=cv.getContext('2d'),im=x.createImageData(FW,FH),q=nombrar(paleta);for(let i=0;i<M.length;i++){const c=q[M[i]].rgb;im.data[i*4]=c[0];im.data[i*4+1]=c[1];im.data[i*4+2]=c[2];im.data[i*4+3]=255}x.putImageData(im,0,0)}

  const $f=s=>document.querySelector('#foto '+s),arch=document.querySelector('#archivoFoto'),dl=document.querySelector('#foto');let img=null,zf=1,cx=0,cy=0,mapa=null,reloj=0,alCrear=null;
  const enc=$f('#encuadre'),res=$f('#resultado');for(const c of [enc,res]){c.width=FW;c.height=FH}const xe=enc.getContext('2d',{willReadFrequently:true});xe.imageSmoothingQuality='high';
  function pintar(){const e=Math.max(FW/img.width,FH/img.height)*zf,mx=(img.width*e-FW)/2,my=(img.height*e-FH)/2;cx=Math.min(mx,Math.max(-mx,cx));cy=Math.min(my,Math.max(-my,cy));
    xe.drawImage(img,FW/2-img.width*e/2+cx,FH/2-img.height*e/2+cy,img.width*e,img.height*e);clearTimeout(reloj);mapa=null;reloj=setTimeout(calcular,220)}
  function calcular(){clearTimeout(reloj);mapa=simplificar(enc,+$f('[name=ncol]:checked').value);ver(res,mapa)}
  let ag=null;enc.addEventListener('pointerdown',e=>{ag=[e.clientX,e.clientY];try{enc.setPointerCapture(e.pointerId)}catch{}});
  enc.addEventListener('pointermove',e=>{if(!ag)return;const k=FW/enc.getBoundingClientRect().width;cx+=(e.clientX-ag[0])*k;cy+=(e.clientY-ag[1])*k;ag=[e.clientX,e.clientY];pintar()});
  for(const t of ['pointerup','pointercancel'])enc.addEventListener(t,()=>ag=null);
  $f('#zoomFoto').oninput=e=>{const n=1+e.target.value/33;cx*=n/zf;cy*=n/zf;zf=n;pintar()};$f('#ncol').onchange=calcular;
  arch.onchange=async()=>{const a=arch.files[0];arch.value='';if(!a)return;const u=URL.createObjectURL(a);
    try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));img=document.createElement('canvas');img.width=Math.max(1,Math.round(im.naturalWidth*k));img.height=Math.max(1,Math.round(im.naturalHeight*k));
      const x=img.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,img.width,img.height);x.drawImage(im,0,0,img.width,img.height);
      zf=1;cx=cy=0;$f('#zoomFoto').value=0;$f('#nombreFoto').value='';pintar();dl.returnValue='no';dl.showModal()}
    catch(e){console.error(e);alert('No pude abrir esa imagen. Prueba con una foto JPG o PNG.')}finally{URL.revokeObjectURL(u)}};
  dl.onclose=async()=>{clearTimeout(reloj);if(dl.returnValue==='crear'){if(!mapa)calcular();const p={id:'p'+Date.now().toString(36),titulo:$f('#nombreFoto').value.trim().slice(0,40)||'Mi foto',tema:'Mis fotos',fecha:Date.now(),fiel:!$f('#misterio').checked,...mapa};
      try{await Guardado.guardarPropia(p);await alCrear(p)}catch(e){console.error(e);alert('No se pudo guardar la lámina: '+e.message)}}img=mapa=null};
  return {simplificar,nombrar,elegir:f=>{alCrear=f;arch.click()}}
})();
