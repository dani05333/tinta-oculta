// Láminas hechas con fotos propias. Todo ocurre en este equipo: la foto no se envía a ninguna parte
// y solo se guarda el mapa de colores ya simplificado (unos 768x512 puntos, con la proporción de la foto).
let FW=768, FH=512;
// tamaño del mapa: misma superficie que 768x512, con la proporción de la foto y lados múltiplos de 32
const tamFoto=(w,h)=>{const r=Math.min(3,Math.max(1/3,w/h)),a=Math.max(256,Math.round(Math.sqrt(768*512*r)/32)*32);return [a,Math.max(256,Math.round(a/r/32)*32)]};
const Foto=(()=>{
  const lineal=v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92},f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  const LIN=Float32Array.from({length:256},(_,i)=>lineal(i));
  const lab=(r,g,b)=>{r=LIN[r];g=LIN[g];b=LIN[b];const x=f((r*.4124+g*.3576+b*.1805)/.9505),y=f(r*.2126+g*.7152+b*.0722),z=f((r*.0193+g*.1192+b*.9505)/1.089);return [116*y-16,500*(x-y),200*(y-z)]};
  const CL=CAJA.map(c=>lab(...c.rgb)),dist=(L,a,b,c)=>{const q=CL[c];return (L-q[0])**2+1.3*((a-q[1])**2+(b-q[2])**2)};
  // Busca los trazos: líneas más oscuras que lo que tienen a los dos lados
  function trazos(d,n){
    const l=new Float32Array(n),R=3;for(let i=0;i<n;i++)l[i]=lab(d[i*4],d[i*4+1],d[i*4+2])[0];
    const pasa=(a,dx,dy,mayor)=>{const o=new Float32Array(n);for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){let v=a[y*FW+x];for(let k=-R;k<=R;k++){const X=x+k*dx,Y=y+k*dy;if(X<0||Y<0||X>=FW||Y>=FH)continue;const w=a[Y*FW+X];if(mayor?w>v:w<v)v=w}o[y*FW+x]=v}return o};
    // trazo = línea (hasta unos 7 puntos de ancho) claramente más oscura que lo que tiene a los lados
    const c=pasa(pasa(pasa(pasa(l,1,0,1),0,1,1),1,0,0),0,1,0),m=new Uint8Array(n),pila=[];
    for(let i=0;i<n;i++)if(c[i]-l[i]>17&&l[i]<58){m[i]=1;pila.push(i)}
    while(pila.length){const p=pila.pop(),x=p%FW,y=p/FW|0;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const X=x+k,Y=y+j,q=Y*FW+X;if(X>=0&&Y>=0&&X<FW&&Y<FH&&!m[q]&&c[q]-l[q]>8&&l[q]<62){m[q]=1;pila.push(q)}}}
    // se adelgaza a un hilo de 1 punto (Zhang-Suen) para dibujar todas las líneas con el mismo grosor fino
    const nb=p=>{const x=p%FW;return [p-FW,p-FW+1,p+1,p+FW+1,p+FW,p+FW-1,p-1,p-FW-1].map((q,i)=>{const X=x+[0,1,1,1,0,-1,-1,-1][i];return q>=0&&q<n&&X>=0&&X<FW?m[q]:0})};
    for(let cambio=1,v=0;cambio&&v<20;v++){cambio=0;for(const paso of [0,1]){const fuera=[];
      for(let p=0;p<n;p++){if(!m[p])continue;const P=nb(p),B=P.reduce((a,b)=>a+b,0);if(B<2||B>6)continue;let A=0;for(let i=0;i<8;i++)if(!P[i]&&P[(i+1)%8])A++;if(A!==1)continue;
        if(paso?P[0]*P[2]*P[6]||P[0]*P[4]*P[6]:P[0]*P[2]*P[4]||P[2]*P[4]*P[6])continue;fuera.push(p)}
      for(const p of fuera)m[p]=0;if(fuera.length)cambio=1}}
    // fuera hilos sueltos y cortos (arrugas, texturas)
    const v=new Uint8Array(n);for(let i=0;i<n;i++)if(m[i]&&!v[i]){const g=[i];v[i]=1;for(let a=0;a<g.length;a++){const x=g[a]%FW,y=g[a]/FW|0;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const X=x+k,Y=y+j,q=Y*FW+X;if(X>=0&&Y>=0&&X<FW&&Y<FH&&m[q]&&!v[q]){v[q]=1;g.push(q)}}}if(g.length<14)for(const q of g)m[q]=0}
    const hilo=[];for(let i=0;i<n;i++)if(m[i])hilo.push(i);if(hilo.length<150)return null;
    // color de la tinta: el promedio de los hilos, sin llegar al negro puro
    const t=[0,0,0];for(const p of hilo)for(let j=0;j<3;j++)t[j]+=d[p*4+j];
    // grosor final: 2 puntos, fino pero que se pueda pintar
    const o=m.slice();for(const p of hilo){const x=p%FW;if(x<FW-1)o[p+1]=1;if(p<n-FW)o[p+FW]=1}
    return {m:o,hex:'#'+t.map(v=>Math.round(Math.max(28,v/hilo.length*.9)).toString(16).padStart(2,'0')).join('')}}
  // ¿parece un dibujo (superficies lisas) y no una fotografía?
  function esDibujo(cv){const d=cv.getContext('2d').getImageData(0,0,FW,FH).data;let k=0,t=0;for(let y=4;y<FH-4;y+=3)for(let x=4;x<FW-4;x+=3){const i=(y*FW+x)*4,D=j=>Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]);t++;if(D(i+12)<10&&D(i+12*FW)<10)k++}
    return k/t>.6&&!!trazos(d,FW*FH)}
  // Saca de la propia imagen los colores que mejor la representan
  function extraer(d,n,cuantos,sin,det){
    // los detalles (pupilas, iris, labios) pesan más, para que tengan un color propio aunque ocupen poco
    const cubos=new Map();for(let i=0;i<n;i++){if(sin&&sin[i])continue;const r=d[i*4],g=d[i*4+1],b=d[i*4+2],k=(r>>3)<<10|(g>>3)<<5|b>>3,w=det&&det[i]?3:1;let c=cubos.get(k);if(!c)cubos.set(k,c=[0,0,0,0]);c[0]+=r*w;c[1]+=g*w;c[2]+=b*w;c[3]+=w}
    // la raíz da voz a los detalles pequeños (ojos, adornos) frente a los fondos grandes
    const ps=[...cubos.values()].filter(c=>c[3]>n*2e-5).map(c=>{const rgb=[c[0]/c[3],c[1]/c[3],c[2]/c[3]];return {rgb,l:lab(...rgb.map(Math.round)),w:Math.sqrt(c[3])}});
    const D=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
    let cs=[ps.reduce((x,y)=>x.w>y.w?x:y).l];const lejos=ps.map(p=>D(p.l,cs[0]));
    while(cs.length<Math.min(cuantos,ps.length)){let m=0,v=-1;ps.forEach((p,i)=>{const q=p.w*lejos[i];if(q>v){v=q;m=i}});if(lejos[m]<16)break;cs.push(ps[m].l);ps.forEach((p,i)=>lejos[i]=Math.min(lejos[i],D(p.l,ps[m].l)))}
    let g;for(let v=0;v<12;v++){g=cs.map(()=>[0,0,0,0,0,0,0]);for(const p of ps){let k=0,m=1e9;for(let i=0;i<cs.length;i++){const q=D(p.l,cs[i]);if(q<m){m=q;k=i}}const t=g[k];for(let j=0;j<3;j++){t[j]+=p.l[j]*p.w;t[j+3]+=p.rgb[j]*p.w}t[6]+=p.w}
      cs=cs.map((c,i)=>g[i][6]?[0,1,2].map(j=>g[i][j]/g[i][6]):c)}
    const sale=[];g.map((t,i)=>({t,l:cs[i]})).filter(o=>o.t[6]).sort((x,y)=>y.t[6]-x.t[6]).forEach(o=>{if(sale.every(q=>D(q.l,o.l)>40))sale.push(o)}); // sin tonos casi iguales
    return sale.sort((x,y)=>y.l[0]-x.l[0]).map(o=>'#'+[3,4,5].map(j=>Math.round(o.t[j]/o.t[6]).toString(16).padStart(2,'0')).join(''))}
  // nombres: el color de la caja más parecido, distinguiendo los repetidos
  function nombrar(hexs,tinta=-1){const usados={};return hexs.map((hex,i)=>{const rgb=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)),l=lab(...rgb);let c=0,m=1e9;for(let k=0;k<48;k++){const v=dist(...l,k);if(v<m){m=v;c=k}}
    if(i===tinta)return {k:'f'+i,nombre:'Tinta de bordes',hex,i,rgb};
    const base=CAJA[c].nombre,q=usados[base]=(usados[base]||0)+1;return {k:'f'+i,nombre:q>1?base+' '+q:base,hex,i,rgb}})}
  // Alisa la foto sin borrar sus bordes (transformada de dominio, Gastal y Oliveira 2011): el promedio
  // corre a lo largo de la imagen pero se frena donde el color cambia de golpe. Las sombras suaves
  // quedan como degradados lisos (y al pasarlas a colores salen bandas que siguen la forma, no manchas)
  // y los bordes finos (cejas, boca, ojos) siguen nítidos.
  function alisar(d,ss=16,sr=.28,vueltas=3){const n=FW*FH,I=[0,1,2].map(c=>{const C=new Float64Array(n);for(let i=0;i<n;i++)C[i]=d[i*4+c]/255;return C}),dx=new Float64Array(n),dy=new Float64Array(n),k=ss/sr;
    const [R,G,B]=I;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const i=y*FW+x;dx[i]=1+(x?k*(Math.abs(R[i]-R[i-1])+Math.abs(G[i]-G[i-1])+Math.abs(B[i]-B[i-1])):0);dy[i]=1+(y?k*(Math.abs(R[i]-R[i-FW])+Math.abs(G[i]-G[i-FW])+Math.abs(B[i]-B[i-FW])):0)}
    for(let v=0;v<vueltas;v++){const s=ss*Math.sqrt(3)*2**(vueltas-v-1)/Math.sqrt(4**vueltas-1),A=Math.exp(-Math.SQRT2/s),Vx=new Float64Array(n),Vy=new Float64Array(n),lA=Math.log(A);for(let i=0;i<n;i++){Vx[i]=Math.exp(lA*dx[i]);Vy[i]=Math.exp(lA*dy[i])}
      for(const C of I){
        for(let y=0;y<FH;y++){const o=y*FW;for(let x=1;x<FW;x++)C[o+x]+=Vx[o+x]*(C[o+x-1]-C[o+x]);for(let x=FW-2;x>=0;x--)C[o+x]+=Vx[o+x+1]*(C[o+x+1]-C[o+x])}
        for(let y=1;y<FH;y++){const o=y*FW;for(let x=0;x<FW;x++){const i=o+x;C[i]+=Vy[i]*(C[i-FW]-C[i])}}for(let y=FH-2;y>=0;y--){const o=y*FW;for(let x=0;x<FW;x++){const i=o+x;C[i]+=Vy[i+FW]*(C[i+FW]-C[i])}}}}
    const o=new Uint8ClampedArray(d.length);for(let i=0;i<n;i++){o[i*4]=I[0][i]*255;o[i*4+1]=I[1][i]*255;o[i*4+2]=I[2][i]*255;o[i*4+3]=255}return o}
  // Junta las manchas chicas con la vecina de color más parecido, para que queden zonas que se puedan pintar
  function limpiar(M,K,P,minimo,det){const n=FW*FH,id=new Int32Array(n),pila=new Int32Array(n),orden=new Int32Array(n),cuenta=new Map();
    for(let vuelta=0;vuelta<4;vuelta++){id.fill(-1);let cambios=0;
      for(let s=0;s<n;s++)if(id[s]<0){const c=M[s];let t=0,m=0,dentro=0,fin=0;pila[t++]=s;id[s]=s;
        while(t){const p=pila[--t];orden[m++]=p;const x=p%FW;let iguales=0;
          if(x>0&&M[p-1]===c){iguales++;if(id[p-1]<0){id[p-1]=s;pila[t++]=p-1}}if(x<FW-1&&M[p+1]===c){iguales++;if(id[p+1]<0){id[p+1]=s;pila[t++]=p+1}}
          if(p>=FW&&M[p-FW]===c){iguales++;if(id[p-FW]<0){id[p-FW]=s;pila[t++]=p-FW}}if(p<n-FW&&M[p+FW]===c){iguales++;if(id[p+FW]<0){id[p+FW]=s;pila[t++]=p+FW}}
          if(iguales===4)dentro++;if(det&&det[p])fin++}
        if(m>=4&&fin>=m*.5)continue; // es un detalle de la foto (ojo, pupila, labio): se queda
        // una franja de 1 o 2 puntos de ancho casi sin interior es el borde borroso entre dos colores (el halo), no una forma
        const franja=m<4000&&dentro<m*.2;
        if((m>=minimo&&!franja)||c===K)continue;cuenta.clear();
        for(let j=0;j<m;j++){const p=orden[j],x=p%FW;for(const q of [x>0?p-1:-1,x<FW-1?p+1:-1,p-FW,p+FW])if(q>=0&&q<n&&M[q]!==c&&M[q]!==K)cuenta.set(M[q],(cuenta.get(M[q])||0)+1)}
        let mejor=-1,v=-1,cerca=1e9,masOscura=true;for(const [k,b] of cuenta){const a=P[c],z=P[k],dd=Math.sqrt((a[0]-z[0])**2+(a[1]-z[1])**2+(a[2]-z[2])**2),sc=b/(1+dd/12);if(dd<cerca)cerca=dd;if(a[0]>z[0]-20)masOscura=false;if(sc>v){v=sc;mejor=k}}
        if(m>=minimo&&masOscura)continue; // una línea oscura (marco de lentes, ceja) sí es forma
        if(m<minimo&&cerca>24&&m>=12&&dentro>=2)continue; // un detalle que contrasta (brillo del ojo, botón) se queda aunque sea chico
        if(mejor>=0){for(let j=0;j<m;j++)M[orden[j]]=mejor;cambios++}}
      if(!cambios)break}
    return M}
  // un poco más de color: las fotos suelen salir apagadas y los lápices se verían grises
  const avivar=hex=>{const c=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)),l=.299*c[0]+.587*c[1]+.114*c[2];return '#'+c.map(v=>Math.round(Math.min(255,Math.max(0,l+(v-l)*1.08))).toString(16).padStart(2,'0')).join('')};
  // lienzo de 768x512 ya encuadrado -> {mapa, paleta}
  // Detalles chicos y contrastados (pupilas, iris, brillo del ojo, comisuras, cejas finas): lo que es
  // más oscuro o más claro que su entorno en un radio de 3 puntos. Un borde entre dos zonas grandes no cuenta.
  function detalles(d,n){const l=new Float32Array(n),R=3;for(let i=0;i<n;i++)l[i]=(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2])/2.55;
    const pasa=(a,dx,dy,mayor)=>{const o=new Float32Array(n);for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){let v=a[y*FW+x];for(let k=-R;k<=R;k++){const X=x+k*dx,Y=y+k*dy;if(X<0||Y<0||X>=FW||Y>=FH)continue;const w=a[Y*FW+X];if(mayor?w>v:w<v)v=w}o[y*FW+x]=v}return o};
    const cierre=pasa(pasa(pasa(pasa(l,1,0,1),0,1,1),1,0,0),0,1,0),apertura=pasa(pasa(pasa(pasa(l,1,0,0),0,1,0),1,0,1),0,1,1),m=new Uint8Array(n);
    for(let i=0;i<n;i++)if(cierre[i]-l[i]>14||l[i]-apertura[i]>14)m[i]=1;
    // solo rasgos sueltos y chicos: una textura (tela, pelo, pasto) llena zonas grandes y no cuenta
    const v=new Uint8Array(n);for(let i=0;i<n;i++)if(m[i]&&!v[i]){const g=[i];v[i]=1;for(let a=0;a<g.length;a++){const p=g[a],x=p%FW;for(const q of [x>0?p-1:-1,x<FW-1?p+1:-1,p-FW,p+FW])if(q>=0&&q<n&&m[q]&&!v[q]){v[q]=1;g.push(q)}}if(g.length>260||g.length<3)for(const q of g)m[q]=0}
    const o=m.slice();for(let p=0;p<n;p++)if(m[p]){const x=p%FW;if(x)o[p-1]=1;if(x<FW-1)o[p+1]=1;if(p>=FW)o[p-FW]=1;if(p<n-FW)o[p+FW]=1}return o}
  function simplificar(cv,cuantos,bordes){
    const n=FW*FH,d0=cv.getContext('2d').getImageData(0,0,FW,FH).data,det=detalles(d0,n),d=alisar(d0,18,.3,3),fino=alisar(d0,4,.18,2);
    for(let i=0;i<n;i++)if(det[i])for(let j=0;j<3;j++)d[i*4+j]=fino[i*4+j]; // en los detalles casi no se alisa
    const T=bordes?trazos(d0,n):null,paleta=extraer(d,n,cuantos-(T?1:0),T&&T.m,det).map(avivar),P=nombrar(paleta).map(c=>lab(...c.rgb)),K=P.length,cache=new Int16Array(32768).fill(-1);
    let M=new Uint8Array(n);for(let i=0;i<n;i++){if(T&&T.m[i]){M[i]=K;continue}const r=d[i*4],g=d[i*4+1],b=d[i*4+2],k=(r>>3)<<10|(g>>3)<<5|b>>3;let c=cache[k];
      if(c<0){const l=lab(r,g,b);let m=1e9;for(let j=0;j<K;j++){const q=P[j],v=(l[0]-q[0])**2+(l[1]-q[1])**2+(l[2]-q[2])**2;if(v<m){m=v;c=j}}cache[k]=c}M[i]=c}
    // cada punto adopta el color más común a su alrededor; el centro pesa más para no perder trazos
    for(const R of [1]){const o=new Uint8Array(n),t=new Uint16Array(K+1);
      for(let y=0;y<FH;y++){t.fill(0);const y0=Math.max(0,y-R),y1=Math.min(FH-1,y+R);for(let x=0;x<R;x++)for(let j=y0;j<=y1;j++)t[M[j*FW+x]]++;
        for(let x=0;x<FW;x++){if(x+R<FW)for(let j=y0;j<=y1;j++)t[M[j*FW+x+R]]++;if(x-R>0)for(let j=y0;j<=y1;j++)t[M[j*FW+x-R-1]]--;
          const c0=M[y*FW+x],extra=R;if(c0===K||det[y*FW+x]){o[y*FW+x]=c0;continue}t[c0]+=extra;let b=c0;for(let c=0;c<K;c++)if(t[c]>t[b])b=c;t[c0]-=extra;o[y*FW+x]=b}}M=o}
    M=limpiar(M,K,P,90,det);
    if(T)paleta.push(T.hex);
    return {mapa:M,paleta,tinta:T?K:-1}}
  function ver(cv,{mapa:M,paleta}){const x=cv.getContext('2d'),im=x.createImageData(FW,FH),q=nombrar(paleta);for(let i=0;i<M.length;i++){const c=q[M[i]].rgb;im.data[i*4]=c[0];im.data[i*4+1]=c[1];im.data[i*4+2]=c[2];im.data[i*4+3]=255}x.putImageData(im,0,0)}

  const $f=s=>document.querySelector('#foto '+s),arch=document.querySelector('#archivoFoto'),dl=document.querySelector('#foto');let img=null,zf=1,cx=0,cy=0,mapa=null,reloj=0,alCrear=null;
  const enc=$f('#encuadre'),res=$f('#resultado'),xe=enc.getContext('2d',{willReadFrequently:true});
  function medir(){[FW,FH]=tamFoto(img.width,img.height);for(const c of [enc,res]){c.width=FW;c.height=FH}xe.imageSmoothingQuality='high'}
  function pintar(){const e=Math.max(FW/img.width,FH/img.height)*zf,mx=(img.width*e-FW)/2,my=(img.height*e-FH)/2;cx=Math.min(mx,Math.max(-mx,cx));cy=Math.min(my,Math.max(-my,cy));
    xe.drawImage(img,FW/2-img.width*e/2+cx,FH/2-img.height*e/2+cy,img.width*e,img.height*e);clearTimeout(reloj);mapa=null;reloj=setTimeout(calcular,220)}
  function calcular(){clearTimeout(reloj);mapa=simplificar(enc,+$f('[name=ncol]:checked').value,$f('#bordes').checked);ver(res,mapa)}
  let ag=null;enc.addEventListener('pointerdown',e=>{ag=[e.clientX,e.clientY];try{enc.setPointerCapture(e.pointerId)}catch{}});
  enc.addEventListener('pointermove',e=>{if(!ag)return;const k=FW/enc.getBoundingClientRect().width;cx+=(e.clientX-ag[0])*k;cy+=(e.clientY-ag[1])*k;ag=[e.clientX,e.clientY];pintar()});
  for(const t of ['pointerup','pointercancel'])enc.addEventListener(t,()=>ag=null);
  $f('#zoomFoto').oninput=e=>{const n=1+e.target.value/33;cx*=n/zf;cy*=n/zf;zf=n;pintar()};$f('#ncol').onchange=$f('#bordes').onchange=calcular;
  arch.onchange=async()=>{const a=arch.files[0];arch.value='';if(!a)return;const u=URL.createObjectURL(a);
    try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));img=document.createElement('canvas');img.width=Math.max(1,Math.round(im.naturalWidth*k));img.height=Math.max(1,Math.round(im.naturalHeight*k));
      const x=img.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,img.width,img.height);x.drawImage(im,0,0,img.width,img.height);
      medir();zf=1;cx=cy=0;$f('#zoomFoto').value=0;$f('#nombreFoto').value='';pintar();$f('#bordes').checked=esDibujo(enc);dl.returnValue='no';dl.showModal()}
    catch(e){console.error(e);alert('No pude abrir esa imagen. Prueba con una foto JPG o PNG.')}finally{URL.revokeObjectURL(u)}};
  dl.onclose=async()=>{clearTimeout(reloj);if(dl.returnValue==='crear'){if(!mapa)calcular();const p={id:'p'+Date.now().toString(36),titulo:$f('#nombreFoto').value.trim().slice(0,40)||'Mi foto',tema:'Mis fotos',fecha:Date.now(),fiel:!$f('#misterio').checked,v:2,ancho:FW,alto:FH,...mapa};
      try{await Guardado.guardarPropia(p);await alCrear(p)}catch(e){console.error(e);alert('No se pudo guardar la lámina: '+e.message)}}img=mapa=null};
  return {simplificar,nombrar,esDibujo,elegir:f=>{alCrear=f;arch.click()}}
})();
