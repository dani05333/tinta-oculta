// Motor de pintura: cada píxel del papel se pinta de verdad, con textura según el material.
const TQ=128, HECHO=.82;let PW=LW*2, PH=LH*2, TX=PW/TQ, TY=PH/TQ;
// cada lámina puede tener su tamaño: las de fotos respetan la proporción de la foto
function medidas(w,h){LW=w;LH=h;PW=LW*2;PH=LH*2;TX=PW/TQ;TY=PH/TQ}
const MATERIALES={
  lapiz:{n:'Lápiz de color',d:'Suave. Oscurece con cada pasada.',min:8,max:44,t:20},
  crayon:{n:'Crayón',d:'Ceroso, deja ver el grano del papel.',min:14,max:70,t:34},
  rotulador:{n:'Plumón',d:'Plano y parejo. Encima de otro color, se mezcla.',min:8,max:56,t:24},
  acrilico:{n:'Acrílico',d:'Pincel opaco: tapa lo que haya debajo.',min:10,max:80,t:36},
  acuarela:{n:'Acuarela',d:'Transparente, con manchas de agua.',min:20,max:110,t:54},
  goma:{n:'Goma',d:'Devuelve el papel.',min:12,max:110,t:44}
};
// texturas repetibles de 512x512
const GRANO=new Float32Array(512*512), AGUA=new Float32Array(512*512), CERDA=new Float32Array(256);
{const r=azar(91), suave=paso=>{const n=512/paso,g=Float32Array.from({length:n*n},r),o=new Float32Array(512*512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){const a=x/paso|0,b=y/paso|0,u=x/paso-a,v=y/paso-b,U=u*u*(3-2*u),V=v*v*(3-2*v),c=(a+1)%n,d=(b+1)%n;
    o[y*512+x]=(g[b*n+a]*(1-U)+g[b*n+c]*U)*(1-V)+(g[d*n+a]*(1-U)+g[d*n+c]*U)*V}return o};
 const a=suave(4),b=suave(2),c=suave(128),d=suave(32);
 for(let i=0;i<GRANO.length;i++){GRANO[i]=Math.min(1,Math.max(0,(a[i]*.5+b[i]*.3+r()*.2-.5)*1.7+.5));AGUA[i]=c[i]*.6+d[i]*.4}
 for(let i=0;i<256;i++)CERDA[i]=r();}

class Lienzo{
  constructor(){this.crear()}
  crear(){
    this.cv=document.createElement('canvas');this.cv.width=PW;this.cv.height=PH;this.cx=this.cv.getContext('2d',{alpha:false});
    this.img=this.cx.createImageData(PW,PH);this.pix=this.img.data;this.ids=new Uint8Array(PW*PH);
  }
  papel(x,y){return 1-GRANO[(y&511)<<9|x&511]*.035}
  abrir(pag,cuadros){
    if(this.cv.width!==PW||this.cv.height!==PH)this.crear();
    this.pag=pag;const P=this.pix;this.ids.fill(255);
    for(let y=0,i=0;y<PH;y++)for(let x=0;x<PW;x++,i+=4){const k=this.papel(x,y);P[i]=253*k;P[i+1]=251*k;P[i+2]=245*k;P[i+3]=255}
    for(const [t,v] of cuadros)this.poner(t,v);
    this.cx.putImageData(this.img,0,0);
    this.cuenta=new Int32Array(pag.zonas.length);
    for(let i=0;i<this.ids.length;i++){const c=this.ids[i];if(c<255){const z=pag.z[((i/PW|0)>>1)*LW+((i%PW)>>1)];if(pag.zonas[z].color===c)this.cuenta[z]++}}
    this.atras=[];this.delante=[];this.sucios=new Set();this.trazo=null;
  }
  copiar(t){const x0=t%TX*TQ,y0=(t/TX|0)*TQ,p=new Uint8Array(TQ*TQ*4),d=new Uint8Array(TQ*TQ);
    for(let y=0;y<TQ;y++){const o=(y0+y)*PW+x0;p.set(this.pix.subarray(o*4,(o+TQ)*4),y*TQ*4);d.set(this.ids.subarray(o,o+TQ),y*TQ)}return {p,d}}
  poner(t,{p,d}){const x0=t%TX*TQ,y0=(t/TX|0)*TQ;
    for(let y=0;y<TQ;y++){const o=(y0+y)*PW+x0;this.pix.set(p.subarray(y*TQ*4,(y+1)*TQ*4),o*4);this.ids.set(d.subarray(y*TQ,(y+1)*TQ),o)}}
  hecha(z){return this.cuenta[z]>=this.pag.zonas[z].area*4*HECHO}
  progreso(){let a=0,h=0;const zs=this.pag.zonas;for(let i=0;i<zs.length;i++){const m=zs[i].area*4*HECHO;a+=Math.min(this.cuenta[i],m);h+=m}return a/h}

  empezar(x,y,op,pres=1){ // op: material, color(indice), radio, zona(-1 = libre)
    this.trazo={...op,rgb:op.material==='goma'?[0,0,0]:PAL[op.color].rgb,mapa:new Map(),punta:new Punta(),x,y,px:x,py:y,resto:0,dx:1,dy:0};
    this.limpiaCaja();this.toque(x,y,pres);this.volcar();
  }
  limpiaCaja(){this.x0=PW;this.y0=PH;this.x1=0;this.y1=0}
  mover(x,y,pres=1){ // curva suave por los puntos medios
    const t=this.trazo,mx=(t.px+x)/2,my=(t.py+y)/2,ax=t.x,ay=t.y,L=Math.hypot(t.px-ax,t.py-ay)+Math.hypot(mx-t.px,my-t.py);
    if(L<.5){t.px=x;t.py=y;return}
    const paso=Math.max(1.2,t.radio*(t.material==='lapiz'||t.material==='crayon'?.2:t.material==='acuarela'||t.material==='goma'?.18:.13)),n=Math.ceil(L/2);let lx=ax,ly=ay;
    for(let i=1;i<=n;i++){const u=i/n,v=1-u,qx=v*v*ax+2*u*v*t.px+u*u*mx,qy=v*v*ay+2*u*v*t.py+u*u*my,d=Math.hypot(qx-lx,qy-ly);
      t.resto+=d;if(d>0){t.dx=t.dx*.85+(qx-lx)/d*.15;t.dy=t.dy*.85+(qy-ly)/d*.15}
      if(t.resto>=paso){t.resto=0;this.toque(qx,qy,pres)}lx=qx;ly=qy}
    t.x=mx;t.y=my;t.px=x;t.py=y;
  }
  volcar(){if(this.x1>this.x0&&this.y1>this.y0)this.cx.putImageData(this.img,0,0,this.x0,this.y0,this.x1-this.x0,this.y1-this.y0);this.limpiaCaja()}
  toque(cx,cy,pres){
    const t=this.trazo,m=t.material,r=t.radio*(.6+.4*pres),pt=t.punta,rm=pt.calcular(this.pag,cx,cy,r,m,t.zona,t.adaptar),X0=Math.max(0,Math.floor(cx-rm)),Y0=Math.max(0,Math.floor(cy-rm)),X1=Math.min(PW,Math.ceil(cx+rm)+1),Y1=Math.min(PH,Math.ceil(cy+rm)+1);
    if(X0>=X1||Y0>=Y1)return;
    this.x0=Math.min(this.x0,X0);this.y0=Math.min(this.y0,Y0);this.x1=Math.max(this.x1,X1);this.y1=Math.max(this.y1,Y1);
    const P=this.pix,I=this.ids,Z=this.pag.z,zs=this.pag.zonas,[cr,cg,cb]=t.rgb,col=m==='goma'?255:t.color,solo=pt.adapta?pt.zona:t.zona,libre=solo<0,RR=pt.radio,VV=pt.libre,rm2=rm*rm,dl=Math.hypot(t.dx,t.dy)||1,nx=-t.dy/dl,ny=t.dx/dl,borde=1/Math.max(1,r*.12);
    for(let ty=Y0>>7;ty<=(Y1-1)>>7;ty++)for(let tx=X0>>7;tx<=(X1-1)>>7;tx++){
      const id=ty*TX+tx;let c=t.mapa.get(id);if(!c){c=this.copiar(id);c.s=new Float32Array(TQ*TQ);t.mapa.set(id,c)}
      const B=c.p,S=c.s,ax=tx*TQ,ay=ty*TQ;
      for(let y=Math.max(Y0,ay),ye=Math.min(Y1,ay+TQ);y<ye;y++)for(let x=Math.max(X0,ax),xe=Math.min(X1,ax+TQ);x<xe;x++){
        const dx=x-cx,dy=y-cy;const h2=dx*dx+dy*dy;if(h2>=rm2)continue;
        const h=Math.sqrt(h2),an=ANG[(dy+128.5|0)<<8|(dx+128.5|0)],i0=an|0,i1=i0===RAYOS-1?0:i0+1,fr=an-i0,d=h/(RR[i0]+(RR[i1]-RR[i0])*fr);if(d>=1||h>Math.max(VV[i0],VV[i1])+3)continue;
        const z=Z[(y>>1)*LW+(x>>1)];if(!libre&&z!==solo)continue;
        const q=(y-ay)*TQ+x-ax,g=GRANO[(y&511)<<9|x&511],s0=S[q];let s,luz=1,mult=0,vale=.2;
        if(m==='lapiz'){s=Math.min(.42+.5*g,s0+(1-d*d)*(.05+.3*g)*pres)}
        else if(m==='crayon'){if(d+(g-.5)*.4>.95)continue;s=Math.min(g<.3?.2:.72+.25*g,s0+(.15+.5*g)*pres);vale=.12}
        else if(m==='rotulador'){s=Math.max(s0,Math.min(1,(1-d)/borde*.5)*.94);mult=.55}
        else if(m==='acrilico'){const u=dx*nx+dy*ny,w=CERDA[(u*.55+128)&255];if(d>.8+w*.2)continue;s=Math.max(s0,.93+.06*w);luz=.9+.2*w}
        else if(m==='acuarela'){const w=AGUA[(y&511)<<9|x&511];if(d+(w-.5)*.25>.97)continue;s=Math.max(s0,Math.min(1,(1-d)*5)*(.4+.5*w));mult=.5}
        else {s=Math.max(s0,Math.min(1,(1-d)*4));vale=.5}
        if(s<=s0&&m!=='acrilico')continue;
        S[q]=s;const b=q*4,o=y*PW+x,k=o*4;
        if(m==='goma'){const w=this.papel(x,y);P[k]=B[b]+(253*w-B[b])*s;P[k+1]=B[b+1]+(251*w-B[b+1])*s;P[k+2]=B[b+2]+(245*w-B[b+2])*s}
        else{const f=j=>luz*(1-mult+mult*B[b+j]/250);
          P[k]=B[b]+(cr*f(0)-B[b])*s;P[k+1]=B[b+1]+(cg*f(1)-B[b+1])*s;P[k+2]=B[b+2]+(cb*f(2)-B[b+2])*s}
        if(s>vale){const v=I[o];if(v!==col){const meta=zs[z].color;if(v===meta)this.cuenta[z]--;else if(col===meta)this.cuenta[z]++;I[o]=col}}
      }
    }
  }
  terminar(){const t=this.trazo;if(!t)return;this.trazo=null;for(const [i,c] of t.mapa){delete c.s;this.sucios.add(i)}
    if(t.mapa.size){this.atras.push(t.mapa);if(this.atras.length>40)this.atras.shift();this.delante=[]}}
  cambiar(de,a){const m=de.pop();if(!m)return false;const n=new Map();
    for(const [i,c] of m){n.set(i,this.copiar(i));this.contar(i,-1);this.poner(i,c);this.contar(i,1);this.sucios.add(i);
      this.cx.putImageData(this.img,0,0,i%TX*TQ,(i/TX|0)*TQ,TQ,TQ)}
    a.push(n);return true}
  contar(t,s){const x0=t%TX*TQ,y0=(t/TX|0)*TQ,{z,zonas}=this.pag;for(let y=y0;y<y0+TQ;y++)for(let x=x0;x<x0+TQ;x++){const c=this.ids[y*PW+x];if(c<255){const k=z[(y>>1)*LW+(x>>1)];if(zonas[k].color===c)this.cuenta[k]+=s}}}
  deshacer(){return this.cambiar(this.atras,this.delante)}
  rehacer(){return this.cambiar(this.delante,this.atras)}
}
