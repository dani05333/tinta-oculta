// Convierte una ilustración en lámina misteriosa: zonas, números y contornos.
let LW=1536, LH=1024;              // rejilla de zonas (las fotos traen su propia proporción)
const DIFICULTAD={facil:{n:'Tranquila',paso:74},media:{n:'Normal',paso:54},dificil:{n:'Paciente',paso:38}};
function azar(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

async function crearPagina(dibujo,dif){
  medidas(dibujo.mapa&&dibujo.ancho?dibujo.ancho*2:1536,dibujo.mapa&&dibujo.alto?dibujo.alto*2:1024);
  const N=LW*LH, S=DIFICULTAD[dif].paso;
  const propio=dibujo.mapa, fiel=!!dibujo.fiel, formas=propio&&fiel&&dibujo.v>=2; let px=null; // las fotos ya vienen convertidas en mapa de colores
  if(!propio){const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgDe(dibujo)); await img.decode();
  const cv=document.createElement('canvas'); cv.width=LW; cv.height=LH;
  const cx=cv.getContext('2d',{willReadFrequently:true}); cx.drawImage(img,0,0);
  px=new Uint32Array(cx.getImageData(0,0,LW,LH).data.buffer);}
  const mapa=new Map(CAJA.map(c=>[(255<<24|c.rgb[2]<<16|c.rgb[1]<<8|c.rgb[0])>>>0,c.i]));
  const cerca=v=>{let b=0,m=1e9;for(const c of CAJA){const d=(c.rgb[0]-(v&255))**2+(c.rgb[1]-(v>>8&255))**2+(c.rgb[2]-(v>>16&255))**2;if(d<m){m=d;b=c.i}}mapa.set(v,b);return b};
  // 1. celdas irregulares que rompen la silueta
  // dibujo escondido: las líneas de otra lámina cortan además las zonas, sin cambiar sus colores
  const sen=propio&&dibujo.senuelo?await formasSenuelo(dibujo.senuelo,S):null, R=sen?sen.n:1;
  const rnd=azar([...dibujo.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)+S);
  const gw=Math.ceil(LW/S)+4, gh=Math.ceil(LH/S)+4, sx=new Float32Array(gw*gh), sy=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){sx[j*gw+i]=(i-2+.5+(rnd()-.5)*.9)*S; sy[j*gw+i]=(j-2+.5+(rnd()-.5)*.9)*S;}
  const clave=new Int32Array(N);
  for(let y=0,p=0;y<LH;y++)for(let x=0;x<LW;x++,p++){
    const wx=x+Math.sin(y/S*2.1+x/S*.7)*S*.17, wy=y+Math.sin(x/S*2.3-y/S*.6)*S*.17;
    const ci=Math.floor(wx/S)+2, cj=Math.floor(wy/S)+2; let b=0,m=1e9;
    for(let j=Math.max(0,cj-1);j<=cj+1&&j<gh;j++)for(let i=Math.max(0,ci-1);i<=ci+1&&i<gw;i++){const k=j*gw+i,dx=wx-sx[k],dy=wy-sy[k],d=dx*dx+dy*dy;if(d<m){m=d;b=k}}
    if(propio){clave[p]=((sen?b*R+sen.f[p]:b))*64+propio[(y>>1)*(LW>>1)+(x>>1)];continue}
    const v=px[p]; clave[p]=b*64+(mapa.has(v)?mapa.get(v):cerca(v));
  }
  // 2. componentes conexas
  const lab=new Int32Array(N).fill(-1), area=[], color=[], pila=new Int32Array(N);
  for(let q=0;q<N;q++) if(lab[q]<0){
    const id=area.length,k=clave[q]; let n=0,a=0; pila[n++]=q; lab[q]=id;
    while(n){const p=pila[--n];a++;const x=p%LW;
      if(x>0&&lab[p-1]<0&&clave[p-1]===k){lab[p-1]=id;pila[n++]=p-1}
      if(x<LW-1&&lab[p+1]<0&&clave[p+1]===k){lab[p+1]=id;pila[n++]=p+1}
      if(p>=LW&&lab[p-LW]<0&&clave[p-LW]===k){lab[p-LW]=id;pila[n++]=p-LW}
      if(p<N-LW&&lab[p+LW]<0&&clave[p+LW]===k){lab[p+LW]=id;pila[n++]=p+LW}}
    area.push(a); color.push(k&63);
  }
  // 3. fundir trocitos y camuflar siluetas: en cada celda, el color minoritario de una
  //    forma grande cede ante el mayoritario, y así su contorno real no se dibuja
  const celda=new Int32Array(area.length); for(let p=0;p<N;p++) celda[lab[p]]=Math.floor((clave[p]>>6)/R);
  const lado=new Int32Array(area.length); if(sen) for(let p=0;p<N;p++) lado[lab[p]]=sen.f[p];
  const vec=area.map(()=>new Map()), une=(a,b)=>{if(a!==b){vec[a].set(b,(vec[a].get(b)||0)+1);vec[b].set(a,(vec[b].get(a)||0)+1)}};
  for(let p=0;p<N;p++){if(p%LW<LW-1)une(lab[p],lab[p+1]);if(p<N-LW)une(lab[p],lab[p+LW]);}
  const padre=area.map((_,i)=>i), raiz=i=>{while(padre[i]!==i)i=padre[i]=padre[padre[i]];return i};
  const funde=(r,d)=>{padre[r]=d; area[d]+=area[r]; vec[d].delete(r);
    for(const [n,b] of vec[r]) if(n!==d){vec[n].delete(r);vec[n].set(d,(vec[n].get(d)||0)+b);vec[d].set(n,(vec[d].get(n)||0)+b);}
    vec[r].clear();};
  const area0=area.slice(), forma=new Float64Array(area.length).fill(-1); // tamaño de la forma completa
  for(let r=0;r<area.length;r++) if(forma[r]<0){const g=[r];forma[r]=0;let t=0;for(let i=0;i<g.length;i++){t+=area0[g[i]];for(const n of vec[g[i]].keys())if(forma[n]<0&&color[n]===color[r]){forma[n]=0;g.push(n)}}for(const i of g)forma[i]=t}
  if(!fiel) for(const r of area.map((_,i)=>i).sort((a,b)=>area0[a]-area0[b])){
    let masa=0,d=-1,m=area0[r]; // ¿la forma continúa en celdas vecinas?
    for(const n of vec[r].keys()){ if(color[n]===color[r]&&celda[n]!==celda[r]) masa+=area0[n]; if(celda[n]===celda[r]&&area[n]>=m){m=area[n];d=n} }
    if(d>=0&&masa>S*S*.8&&forma[r]>S*S*1.75) funde(r,d);
  }
  const fino=r=>{let b=0;for(const v of vec[r].values())b+=v;return area[r]<b*2}; // tiras demasiado delgadas para pintarlas
  for(let v=0;v<3;v++) for(const r of area.map((_,i)=>i).filter(i=>padre[i]===i).sort((a,b)=>area[a]-area[b])){
    if(padre[r]!==r||area[r]>S*S*.45) continue;
    let mejor=-1,m=0,otro=-1,mo=0;
    // con dibujo escondido, un trocito prefiere quedarse del mismo lado de sus líneas
    // con dibujo escondido, un trozo no cruza sus líneas para juntarse con su mismo color, salvo las migas
    for(const [n,b] of vec[r]){ const igual=lado[n]===lado[r]; if(!igual&&area[r]>=S*S*.06) continue; const w=igual?b*4:b; if(color[n]===color[r]){if(w>m){m=w;mejor=n}} else if(w>mo){mo=w;otro=n} }
    // fotos nuevas: un trocito solo se junta con su mismo color, así las celdas nunca deforman la imagen
    const d=mejor>=0?mejor:formas?(area[r]<30?otro:-1):(area[r]<(fiel?S*S*.05:propio?S*S*.14:150)||fiel&&fino(r))?otro:-1; if(d<0) continue;
    funde(r,d);
  }
  const nuevo=new Int32Array(area.length).fill(-1), zonas=[], z=new Uint16Array(N);
  for(let p=0;p<N;p++){const r=raiz(lab[p]);if(nuevo[r]<0){nuevo[r]=zonas.length;zonas.push({color:color[r],area:area[r],x:0,y:0,d:0})}z[p]=nuevo[r];}
  // 4. dónde cabe mejor el número
  const D=new Float32Array(N), bor=(p,x)=>x===0||x===LW-1||p<LW||p>=N-LW||z[p]!==z[p-1]||z[p]!==z[p+1]||z[p]!==z[p-LW]||z[p]!==z[p+LW];
  for(let p=0;p<N;p++){const x=p%LW;D[p]=bor(p,x)?.5:Math.min(D[p-1]+1,D[p-LW]+1,D[p-LW-1]+1.41,D[p-LW+1]+1.41);}
  for(let p=N-1;p>=0;p--){const x=p%LW;if(D[p]>.5)D[p]=Math.min(D[p],D[p+1]+1,D[p+LW]+1,D[p+LW+1]+1.41,D[p+LW-1]+1.41);
    const o=zonas[z[p]];if(D[p]>o.d){o.d=D[p];o.x=x+.5;o.y=(p/LW|0)+.5}}
  // 5. números de la leyenda
  const usados=[...new Set(zonas.map(o=>o.color))].sort((a,b)=>a-b), num=new Uint8Array(64);
  usados.forEach((c,i)=>num[c]=i+1);
  return {dibujo,dif,z,zonas,usados,num,contorno:contornos(z)};
}

// Dibujo escondido: otra lámina del juego dibujada al tamaño de la foto (acostada si la foto es
// vertical). Devuelve en qué forma de ese dibujo cae cada punto; las formas muy chicas se juntan
// con su vecina para no dejar migas.
function svgSenuelo(d){const s=svgDe(d),de=LH>LW*1.1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LW}" height="${LH}" viewBox="0 0 ${de?'1024 1536':'1536 1024'}" preserveAspectRatio="xMidYMid slice"><g${de?' transform="translate(1024 0) rotate(90)"':''}>${s}</g></svg>`}
async function rasterSenuelo(d){
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgSenuelo(d));await img.decode();
  const cv=document.createElement('canvas');cv.width=LW;cv.height=LH;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0,LW,LH);
  return new Uint32Array(cx.getImageData(0,0,LW,LH).data.buffer)}
async function formasSenuelo(id,S){
  const d=DIBUJOS.find(x=>x.id===id);if(!d)return null;
  const px=await rasterSenuelo(d),N=LW*LH,pila=new Int32Array(N),f=new Int32Array(N).fill(-1),area=[];
  for(let q=0;q<N;q++)if(f[q]<0){const k=px[q],id=area.length;let n=0,a=0;pila[n++]=q;f[q]=id;
    while(n){const p=pila[--n];a++;const x=p%LW;for(const r of [x>0?p-1:-1,x<LW-1?p+1:-1,p-LW,p+LW])if(r>=0&&r<N&&f[r]<0&&px[r]===k){f[r]=id;pila[n++]=r}}area.push(a)}
  const destino=area.map((_,i)=>i),raiz=i=>{while(destino[i]!==i)i=destino[i]=destino[destino[i]];return i},borde=new Map();
  for(let p=0;p<N;p++){const a=f[p];for(const q of [p%LW<LW-1?p+1:-1,p+LW<N?p+LW:-1]){if(q<0)continue;const b=f[q];if(a!==b){const k=a<b?a*1e6+b:b*1e6+a;borde.set(k,(borde.get(k)||0)+1)}}}
  const vec=area.map(()=>[]);for(const [k,v] of borde){const a=Math.floor(k/1e6),b=k%1e6;vec[a].push([b,v]);vec[b].push([a,v])}
  for(const i of area.map((_,i)=>i).sort((a,b)=>area[a]-area[b])){if(area[i]>=S*S*.2)break;let m=0,t=-1;for(const [b,v] of vec[i])if(v>m&&raiz(b)!==raiz(i)){m=v;t=b}if(t>=0){const r=raiz(t);destino[raiz(i)]=r;area[r]+=area[i]}}
  const nuevo=new Int32Array(area.length).fill(-1);let n=0;for(let p=0;p<N;p++){const r=raiz(f[p]);if(nuevo[r]<0)nuevo[r]=n++;f[p]=nuevo[r]}
  return {f,n}}

// Contornos vectoriales suavizados (nítidos a cualquier zoom)
function contornos(z){
  const W=LW+1,H=LH+1, der=new Uint8Array(W*H), aba=new Uint8Array(W*H);
  for(let y=1;y<LH;y++)for(let x=0;x<LW;x++) if(z[y*LW+x]!==z[(y-1)*LW+x]) der[y*W+x]=1;
  for(let y=0;y<LH;y++)for(let x=1;x<LW;x++) if(z[y*LW+x]!==z[y*LW+x-1]) aba[y*W+x]=1;
  const grado=v=>der[v]+aba[v]+(v%W?der[v-1]:0)+(v>=W?aba[v-W]:0);
  const nudo=new Uint8Array(W*H); for(let v=0;v<W*H;v++){const g=grado(v); nudo[v]=g&&g!==2?1:0;}
  const sig=v=>{ if(der[v]){der[v]=0;return v+1} if(aba[v]){aba[v]=0;return v+W} if(v%W&&der[v-1]){der[v-1]=0;return v-1} if(v>=W&&aba[v-W]){aba[v-W]=0;return v-W} return -1};
  const path=new Path2D();
  const traza=v0=>{let v=v0,X=[v%W],Y=[v/W|0];
    for(;;){const n=sig(v);if(n<0)break;v=n;X.push(v%W);Y.push(v/W|0);if(nudo[v]||v===v0)break;}
    const n=X.length; if(n<2)return; const cerr=v===v0&&n>3;
    for(let k=0;k<6;k++){const A=X.slice(),B=Y.slice();for(let i=1;i<n-1;i++){X[i]=(A[i-1]+2*A[i]+A[i+1])/4;Y[i]=(B[i-1]+2*B[i]+B[i+1])/4}
      if(cerr){X[0]=X[n-1]=(A[n-2]+2*A[0]+A[1])/4;Y[0]=Y[n-1]=(B[n-2]+2*B[0]+B[1])/4}}
    path.moveTo(X[0],Y[0]); for(let i=3;i<n-1;i+=3)path.lineTo(X[i],Y[i]); path.lineTo(X[n-1],Y[n-1]);};
  for(let v=0;v<W*H;v++) if(nudo[v]) while(grado(v)) traza(v);
  for(let v=0;v<W*H;v++) while(der[v]||aba[v]) traza(v);
  path.rect(0,0,LW,LH);
  return path;
}
