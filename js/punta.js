// Forma de la punta: cada material tiene la suya y se amolda a los bordes de la zona.
// Junto a una línea se apoya plana; en una esquina se afila como una flecha.
const FORMAS={ // b: grosor relativo, p: lo cuadrada que es, a: inclinación natural
  lapiz:{b:.6,p:2,a:-.8},crayon:{b:.62,p:3,a:-.6},rotulador:{b:.45,p:5,a:-.8},
  acrilico:{b:.5,p:4,a:-.5},acuarela:{b:.78,p:2,a:-.8},goma:{b:.62,p:6,a:-.4}};
const RAYOS=96, COS=Float32Array.from({length:RAYOS},(_,i)=>Math.cos(i*2*Math.PI/RAYOS)), SEN=Float32Array.from({length:RAYOS},(_,i)=>Math.sin(i*2*Math.PI/RAYOS));
// ángulo (en rayos) de cada desplazamiento, precalculado para pintar rápido
const ANG=new Float32Array(256*256);for(let y=0;y<256;y++)for(let x=0;x<256;x++)ANG[y<<8|x]=(Math.atan2(y-128,x-128)*RAYOS/(2*Math.PI)+RAYOS)%RAYOS;
class Punta{
  constructor(){this.radio=new Float32Array(RAYOS);this.libre=new Float32Array(RAYOS);this.giro=null}
  // x,y,r en píxeles del papel. zona: la única permitida, o -1. Devuelve el alcance máximo.
  calcular(pag,x,y,r,material,zona,adaptar){
    const F=FORMAS[material],{radio:R,libre:V}=this,lx=Math.floor(x/2),ly=Math.floor(y/2);
    if(this.giro===null)this.giro=F.a;
    this.zona=lx>=0&&ly>=0&&lx<LW&&ly<LH?pag.z[ly*LW+lx]:-1;
    this.adapta=adaptar&&this.zona>=0&&(zona<0||zona===this.zona);
    let meta=F.a,b=F.b*r;
    if(this.adapta){
      const tope=r*2;let cerca=1e9,k=0;
      for(let i=0;i<RAYOS;i++){let d=0;for(;d<tope;d+=1.5){const u=Math.floor((x+COS[i]*d)/2),v=Math.floor((y+SEN[i]*d)/2);if(u<0||v<0||u>=LW||v>=LH||pag.z[v*LW+u]!==this.zona)break}V[i]=d;if(d<cerca){cerca=d;k=i}}
      if(cerca<r*1.15){meta=k*2*Math.PI/RAYOS+Math.PI/2;b=Math.max(b,Math.min(r,cerca*1.15))}
    }
    let dif=(meta-this.giro)%Math.PI;if(dif>Math.PI/2)dif-=Math.PI;if(dif<-Math.PI/2)dif+=Math.PI;this.giro+=dif*.3;
    const c=Math.cos(this.giro),s=Math.sin(this.giro);let max=0;
    for(let i=0;i<RAYOS;i++){
      const u=Math.abs(COS[i]*c+SEN[i]*s)/r,v=Math.abs(SEN[i]*c-COS[i]*s)/b;let d=Math.pow(Math.pow(u,F.p)+Math.pow(v,F.p),-1/F.p);
      if(this.adapta){let m1=1e9,m2=1e9;for(let j=5;j<=21;j++){m1=Math.min(m1,V[(i+j)%RAYOS]);m2=Math.min(m2,V[(i-j+RAYOS)%RAYOS])}
        const e=Math.min(1,Math.max(0,(1.4-Math.max(m1,m2)/r)/.55));if(e>0)d=Math.max(d,d+(r*1.9-d)*e)}
      else V[i]=1e9;
      R[i]=d;if(d>max)max=d}
    return max;
  }
  contorno(){ // suaviza los escalones de la rejilla, pero respeta las puntas de las esquinas
    let q=Array.from(this.radio,(d,i)=>Math.min(d,this.libre[i]));const n=RAYOS,pico=q.map((d,i)=>{let m=true;for(let j=1;j<=6;j++)if(q[(i+j)%n]>d||q[(i-j+n)%n]>d)m=false;return m&&d>(q[(i+6)%n]+q[(i-6+n)%n])/2*1.12});
    for(let k=0;k<4;k++)q=q.map((d,i)=>pico[i]?d:(q[(i-1+n)%n]+2*d+q[(i+1)%n])/4);
    return q.map((d,i)=>[COS[i]*d,SEN[i]*d])}
}

// La herramienta que se ve en pantalla. La punta une el mango con la huella real.
const envolvente=ps=>{ps=[...ps].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const m=q=>{const o=[];for(const p of q){while(o.length>1){const [a,b]=[o[o.length-2],o[o.length-1]];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=0)o.pop();else break}o.push(p)}o.pop();return o};return m(ps).concat(m(ps.reverse()))};
const trazoSVG=ps=>'M'+ps.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
function dibujaHerramienta(m,color,huella,r){
  const w=m==='goma'?Math.min(24,Math.max(13,r)):Math.min(17,Math.max(m==='lapiz'?7:8,r*.7)),largo=Math.min(46,Math.max(18,r*1.1+12)),A=-50*Math.PI/180,ux=Math.cos(A),uy=Math.sin(A);
  const en=(a,l)=>[ux*a-uy*l,uy*a+ux*l],P=(f,...q)=>`<path d="${trazoSVG(q.map(p=>en(...p)))}" fill="${f}" stroke="#1f2a30" stroke-width="1" stroke-linejoin="round"/>`;
  const caja=(f,a,b,l,l2=l)=>P(f,[a,-l],[b,-l2],[b,l2],[a,l]),brillo=(a,b)=>`<path d="${trazoSVG([[a,-w*.55],[b,-w*.55],[b,-w*.2],[a,-w*.2]].map(p=>en(...p)))}" fill="#fff" opacity=".35"/>`;
  const L=largo,pelo=(f,q=1)=>`<path d="${trazoSVG(envolvente([...huella.map(p=>[p[0]*q,p[1]*q]),en(L,-w),en(L,w)]))}" fill="${f}" stroke="#1f2a30" stroke-width="1" stroke-linejoin="round" opacity=".8"/>`;
  const H=`<path d="${trazoSVG(huella)}" fill="${color}" fill-opacity=".75" stroke="#fff" stroke-width="3"/><path d="${trazoSVG(huella)}" fill="${color}" stroke="#14151a" stroke-width="1.2"/>`;
  if(m==='lapiz')return pelo('#e8c491')+H+caja(color,L,L+88,w)+brillo(L,L+88)+caja('#c9ced1',L+88,L+97,w)+caja('#f18cae',L+97,L+107,w,w*.8);
  if(m==='crayon')return pelo(color)+H+caja(color,L,L+8,w,w*1.15)+caja('#fbeecb',L+8,L+72,w*1.15)+caja(color,L+15,L+65,w*1.15)+brillo(L+8,L+72)+caja(color,L+72,L+80,w*1.1);
  if(m==='rotulador')return pelo(color)+H+caja('#3a4042',L,L+16,w*.9,w*1.25)+caja('#f4f4f1',L+16,L+84,w*1.25)+caja(color,L+28,L+42,w*1.25)+brillo(L+16,L+84)+caja(color,L+84,L+98,w*1.25,w*1.1);
  if(m==='acrilico'||m==='acuarela')return pelo(color)+H+caja('#c9ced1',L,L+24,w,w*.75)+caja('#8f989c',L+8,L+12,w*.95)+caja(m==='acrilico'?'#a8432a':'#24407f',L+24,L+118,w*.75,w*.3)+brillo(L,L+24);
  return pelo('#f9cfd8')+H+caja('#f9cfd8',L,L+14,w)+caja('#2f6bc6',L+14,L+56,w*1.08)+brillo(L,L+56);
}
