// Láminas hechas con fotos propias. Todo ocurre en este equipo: la foto no se envía a ninguna parte
// y solo se guarda el mapa de colores ya simplificado (768x512, un color de la caja por punto).
const FW=768, FH=512;
const Foto=(()=>{
  const lineal=v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92},f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  const LIN=Float32Array.from({length:256},(_,i)=>lineal(i));
  const lab=(r,g,b)=>{r=LIN[r];g=LIN[g];b=LIN[b];const x=f((r*.4124+g*.3576+b*.1805)/.9505),y=f(r*.2126+g*.7152+b*.0722),z=f((r*.0193+g*.1192+b*.9505)/1.089);return [116*y-16,500*(x-y),200*(y-z)]};
  const CL=CAJA.map(c=>lab(...c.rgb)),dist=(L,a,b,c)=>{const q=CL[c];return (L-q[0])**2+1.3*((a-q[1])**2+(b-q[2])**2)};
  // lienzo de 768x512 ya encuadrado -> mapa de colores
  function simplificar(cv,cuantos){
    const d=cv.getContext('2d').getImageData(0,0,FW,FH).data,n=FW*FH,h=new Uint32Array(256);
    for(let i=0;i<n;i++)h[(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10|0]++;
    let lo=0,hi=255,s=0;while((s+=h[lo])<n*.01&&lo<100)lo++;s=0;while((s+=h[hi])<n*.01&&hi>155)hi--; // reparte mejor luces y sombras
    const k=1+(255/(hi-lo)-1)*.7,b0=lo*.7,pal=new Float32Array(n*3),lim=v=>v<0?0:v>255?255:v|0;
    for(let i=0;i<n;i++){let r=(d[i*4]-b0)*k,g=(d[i*4+1]-b0)*k,b=(d[i*4+2]-b0)*k;const m=(r*3+g*6+b)/10;pal.set(lab(lim(m+(r-m)*1.15),lim(m+(g-m)*1.15),lim(m+(b-m)*1.15)),i*3)}
    // quita de uno en uno el color cuya ausencia menos se nota
    const mu=[];for(let i=7;i<n;i+=23){const L=pal[i*3],a=pal[i*3+1],b=pal[i*3+2];mu.push(Float32Array.from(CL,(_,c)=>dist(L,a,b,c)))}
    let act=CAJA.map(c=>c.i);
    while(act.length>cuantos){const costo=new Float64Array(48);for(const m of mu){let c1=-1,d1=1e9,d2=1e9;for(const c of act){const v=m[c];if(v<d1){d2=d1;d1=v;c1=c}else if(v<d2)d2=v}costo[c1]+=d2-d1}
      let p=act[0];for(const c of act)if(costo[c]<costo[p])p=c;act=act.filter(c=>c!==p)}
    let M=new Uint8Array(n);for(let i=0;i<n;i++){let c1=0,d1=1e9;for(const c of act){const v=dist(pal[i*3],pal[i*3+1],pal[i*3+2],c);if(v<d1){d1=v;c1=c}}M[i]=c1}
    // cada punto adopta el color más común a su alrededor: elimina el ruido
    for(let v=0;v<2;v++){const R=3,o=new Uint8Array(n),t=new Uint16Array(48);
      for(let y=0;y<FH;y++){t.fill(0);const y0=Math.max(0,y-R),y1=Math.min(FH-1,y+R);for(let x=0;x<R;x++)for(let j=y0;j<=y1;j++)t[M[j*FW+x]]++;
        for(let x=0;x<FW;x++){if(x+R<FW)for(let j=y0;j<=y1;j++)t[M[j*FW+x+R]]++;if(x-R>0)for(let j=y0;j<=y1;j++)t[M[j*FW+x-R-1]]--;
          let b=M[y*FW+x];for(const c of act)if(t[c]>t[b])b=c;o[y*FW+x]=b}}M=o}
    return M}
  function ver(cv,M){const x=cv.getContext('2d'),im=x.createImageData(FW,FH);for(let i=0;i<M.length;i++){const c=CAJA[M[i]].rgb;im.data[i*4]=c[0];im.data[i*4+1]=c[1];im.data[i*4+2]=c[2];im.data[i*4+3]=255}x.putImageData(im,0,0)}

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
  dl.onclose=async()=>{clearTimeout(reloj);if(dl.returnValue==='crear'){if(!mapa)calcular();const p={id:'p'+Date.now().toString(36),titulo:$f('#nombreFoto').value.trim().slice(0,40)||'Mi foto',tema:'Mis fotos',fecha:Date.now(),mapa};
      try{await Guardado.guardarPropia(p);await alCrear(p)}catch(e){console.error(e);alert('No se pudo guardar la lámina: '+e.message)}}img=mapa=null};
  return {simplificar,elegir:f=>{alCrear=f;arch.click()}}
})();
