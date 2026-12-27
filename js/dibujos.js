// Ilustraciones originales, en SVG de 1536x1024. Solo usan colores de la caja.
// Para añadir otra lámina: agrega un objeto {id, tema, titulo, svg} a DIBUJOS.
const P=(f,d,x='')=>`<path fill="${C[f]}" d="${d}" ${x}/>`;
const O=(f,x,y,rx,ry=rx,g=0)=>`<ellipse fill="${C[f]}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${g} ${x} ${y})"/>`;
const R=(f,x,y,w,h,g=0)=>`<rect fill="${C[f]}" x="${x}" y="${y}" width="${w}" height="${h}" transform="rotate(${g} ${x} ${y})"/>`;
const T=(f,d,w)=>`<path fill="none" stroke="${C[f]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const G=(t,s)=>`<g transform="${t}">${s}</g>`;
const espejo=(cx,s)=>s+G(`translate(${2*cx} 0) scale(-1 1)`,s);
const serie=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
// franjas onduladas para cielos y mares
const franjas=(cols,y0,y1,amp=26,fase=0)=>cols.map((c,i)=>{
  const y=y0+(y1-y0)*i/cols.length;
  if(!i) return R(c,0,y0,1536,1024-y0);
  let d=`M0 1024 L0 ${y}`; for(let x=0;x<=1536;x+=32) d+=` L${x} ${(y+Math.sin(x/190+i*1.9+fase)*amp+Math.sin(x/83+i)*amp*.35).toFixed(1)}`;
  return P(c,d+' L1536 1024Z');}).join('');
const nube=(f,x,y,s)=>G(`translate(${x} ${y}) scale(${s})`,O(f,0,0,70,44)+O(f,-70,18,60,32)+O(f,72,16,66,34)+O(f,20,-28,48,38)+R(f,-110,16,230,34)+O(f,-110,33,17,17)+O(f,120,33,17,17));
const pino=(x,y,s,a='pino',b='hierba')=>G(`translate(${x} ${y}) scale(${s})`,R('cafe',-12,-20,24,60)+P(a,'M0 -300 L70 -180 L38 -185 L92 -90 L52 -96 L112 0 L-112 0 L-52 -96 L-92 -90 L-38 -185 L-70 -180Z')+P(b,'M0 -300 L70 -180 L38 -185 L92 -90 L52 -96 L112 0 L30 0 L10 -90 L22 -100 L0 -190Z'));
const estrella=(f,x,y,r)=>P(f,Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;return (i?'L':'M')+(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1)}).join('')+'Z');

const zorro=()=>franjas(['noche','uva','violeta','lila'],0,640)+
 O('vainilla',1090,300,215)+O('crema',1070,285,185)+O('vainilla',1000,220,38)+O('vainilla',1130,340,50,42)+O('vainilla',1140,190,24)+
 [[120,130,22],[300,70,16],[400,210,14],[820,90,20],[760,200,13],[1400,120,22],[1440,330,15],[200,330,18],[90,470,13]].map(a=>estrella('limon',...a)).join('')+
 P('marino','M0 640 L180 440 L300 560 L470 400 L660 620 L860 470 L1010 600 L1200 430 L1370 590 L1536 470 L1536 1024 L0 1024Z')+
 P('azul','M470 400 L560 505 L490 520 L440 470Z M1200 430 L1290 515 L1220 540 L1160 490Z M180 440 L240 500 L180 530 L130 495Z')+
 P('petroleo','M0 720 C300 610 620 700 860 670 C1130 640 1300 720 1536 660 L1536 1024 L0 1024Z')+
 pino(110,800,1.25)+pino(270,770,.8)+pino(1390,810,1.3)+pino(1230,770,.85)+
 P('hierba','M0 850 C260 770 500 830 800 815 C1100 800 1300 850 1536 800 L1536 1024 L0 1024Z')+P('manzana','M0 940 C300 880 560 930 850 905 C1130 890 1330 950 1536 900 L1536 1024 L0 1024Z')+
 P('zorro','M740 930 C980 960 1130 830 1075 640 C1050 560 965 545 945 610 C985 720 890 800 720 800Z')+P('crema','M1075 640 C1050 560 965 545 945 610 C955 640 955 665 948 690 C1000 660 1040 670 1084 700 C1084 680 1081 660 1075 640Z')+
 P('ladrillo','M740 930 C980 960 1110 850 1086 720 C1060 850 900 890 730 870Z')+
 P('zorro','M445 935 C400 730 480 560 620 540 C760 560 840 730 795 935Z')+P('ladrillo','M795 935 C840 730 790 610 700 560 C760 700 750 830 720 935Z')+
 P('crema','M620 560 C530 580 520 720 620 830 C720 720 710 580 620 560Z')+
 P('chocolate','M520 935 C510 850 530 800 560 780 C600 830 612 880 610 935Z M720 935 C730 850 710 800 680 780 C640 830 628 880 630 935Z')+
 espejo(620,P('zorro','M430 330 L425 95 L590 260Z')+P('chocolate','M428 190 L425 95 L500 172Z')+P('rosa','M462 285 L458 185 L545 268Z'))+
 P('zorro','M405 350 C400 250 500 225 620 230 C740 225 840 250 835 350 C830 460 740 520 620 585 C500 520 410 460 405 350Z')+
 P('mandarina','M620 232 C570 300 585 380 620 440 C655 380 670 300 620 232Z')+
 espejo(620,P('crema','M405 360 C470 370 570 420 620 583 C500 520 410 460 405 360Z')+O('chocolate',525,372,28,32)+O('blanco',534,362,10))+
 O('negro',620,555,40,28)+
 [[90,960],[330,975],[880,965],[1180,950],[1420,975],[1040,990]].map(([x,y],i)=>serie(5,k=>O(['coral','rosa','lavanda'][i%3],x+22*Math.cos(k*1.257),y+22*Math.sin(k*1.257),14))+O('sol',x,y,12)).join('');

const ballena=()=>franjas(['violeta','fucsia','coral','mandarina','vainilla'],0,900,34)+
 O('sol',1210,640,190)+O('limon',1210,640,145)+
 nube('lavanda',200,170,1.5)+nube('rosaclaro',1330,130,1.3)+nube('lavanda',720,90,1)+
 // pueblo en el lomo
 P('hierba','M330 390 C400 270 560 250 700 260 C860 262 960 310 1000 380Z')+
 R('blanco',500,60,70,230)+R('rojo',500,100,70,42)+R('rojo',500,190,70,42)+R('carbon',488,48,94,16)+R('limon',508,8,54,42)+P('rojo','M496 12 L535 -40 L574 12Z')+
 R('arena',610,190,100,100)+P('ladrillo','M595 195 L660 125 L725 195Z')+R('cafe',650,235,28,55)+R('cielo',622,212,22,22)+
 R('crema',760,200,110,100)+P('vino','M745 205 L815 130 L885 205Z')+R('cafe',800,248,30,55)+R('cielo',838,220,22,22)+R('ladrillo',845,140,18,50)+
 O('pino',420,265,42,54)+R('cafe',413,300,14,40)+O('manzana',925,275,36,46)+R('cafe',919,305,12,40)+
 P('marino','M130 560 C140 380 420 310 720 325 C980 345 1100 470 1230 440 C1262 350 1230 265 1150 225 C1280 215 1350 270 1375 340 C1415 270 1480 245 1536 262 C1520 380 1430 455 1345 480 C1250 700 990 850 660 842 C340 835 125 760 130 560Z')+
 P('azul','M130 560 C140 380 420 310 720 325 C900 338 1000 400 1090 430 C900 430 560 400 330 460 C230 490 160 530 132 590Z')+
 P('hielo','M134 610 C300 690 640 650 820 700 C900 722 980 740 1020 742 C920 810 790 845 660 842 C360 835 150 770 134 610Z')+
 serie(6,i=>T('cielo',`M${200+i*90} ${672+i*2+(i>3?8:0)} C${260+i*100} ${740+i*6} ${330+i*108} ${770+i*8} ${420+i*92} ${790+i*3}`,11))+
 O('blanco',330,560,36,34)+O('noche',338,564,24)+O('blanco',330,554,8)+T('noche','M134 612 C200 645 300 655 400 648',12)+
 P('noche','M560 680 C540 800 620 920 760 960 C770 860 740 740 680 680Z')+P('marino','M590 690 C590 790 650 880 740 930 C735 840 710 750 660 690Z')+
 serie(9,i=>O('cielo',470+i*66,470+(i%3)*38-i*4,12+(i%2)*6))+
 nube('blanco',210,930,1.7)+nube('rosaclaro',620,1000,1.7)+nube('blanco',1060,940,1.8)+nube('rosaclaro',1430,900,1.6)+
 [[1050,170],[1110,130],[60,360],[1440,520]].map(([x,y])=>T('uva',`M${x-34} ${y-14} Q${x-14} ${y-24} ${x} ${y} Q${x+14} ${y-24} ${x+34} ${y-14}`,9)).join('');

const buho=()=>franjas(['petroleo','turquesa','aqua','menta'],0,1000,40,2)+O('vainilla',768,410,400)+O('crema',768,410,345)+
 serie(14,i=>{const x=(i*331)%1536,y=(i*197)%900;return (x>360&&x<1180)?'':G(`translate(${x} ${y}) rotate(${i*47})`,P(i%2?'pino':'hierba','M0 -95 C70 -40 60 50 0 95 C-60 50 -70 -40 0 -95Z')+T('lima','M0 -70 L0 80 M0 -20 L28 -42 M0 -20 L-28 -42 M0 25 L30 0 M0 25 L-30 0',7))})+
 espejo(768,P('cafe','M520 500 C400 560 390 780 540 900 L640 900Z')+P('madera','M530 540 C450 610 450 760 550 860 L620 850Z'))+
 P('canela','M768 215 C560 215 490 380 510 600 C520 800 640 915 768 915 C896 915 1016 800 1026 600 C1046 380 976 215 768 215Z')+
 P('arena','M768 470 C640 470 580 590 600 700 C620 820 690 890 768 890 C846 890 916 820 936 700 C956 590 896 470 768 470Z')+
 serie(5,f=>serie(6-(f>2?f-2:0),k=>{const n=6-(f>2?f-2:0),x=768+(k-(n-1)/2)*56,y=560+f*62;return P(f%2?'ladrillo':'mostaza',`M${x-23} ${y} Q${x} ${y+62} ${x+23} ${y}Z`)}))+
 espejo(768,P('cafe','M768 330 C700 200 600 180 500 130 C500 230 520 290 570 330Z')+P('madera','M720 290 C660 230 600 200 535 175 C545 230 560 270 590 300Z')+
 O('crema',655,390,128)+serie(12,i=>O('durazno',655+104*Math.cos(i*.5236),390+104*Math.sin(i*.5236),15))+O('sol',655,390,78)+O('mandarina',655,390,58)+O('negro',655,390,40)+O('blanco',638,372,14))+
 P('zorro','M768 400 L812 450 L768 525 L724 450Z')+P('sol','M768 400 L812 450 L768 462 L724 450Z')+
 P('cafe','M0 900 C300 850 600 930 900 900 C1200 870 1350 930 1536 890 L1536 985 C1300 1010 1100 960 850 985 C560 1010 260 950 0 990Z')+
 P('madera','M0 900 C300 850 600 930 900 900 C1200 870 1350 930 1536 890 L1536 922 C1300 955 1150 905 880 932 C560 960 280 885 0 932Z')+
 espejo(768,serie(3,i=>O('mostaza',640+i*36,905,17,38)))+
 [[180,880,-20],[330,1000,160],[1240,880,20],[1400,985,170],[1090,1000,190]].map(([x,y,g])=>G(`translate(${x} ${y}) rotate(${g})`,P('manzana','M0 0 C60 -30 60 -110 0 -140 C-60 -110 -60 -30 0 0Z')+T('pino','M0 0 L0 -110',7))).join('')+
 [[250,890],[1320,885],[470,930]].map(([x,y])=>O('rojo',x,y,24)+O('rojo',x+38,y+14,22)+O('coral',x-6,y-8,8)).join('');

const torre=(x,y,w,h,m,s,t)=>R(m,x,y,w,h)+R(s,x+w*.62,y,w*.38,h)+R(m,x-12,y-22,w+24,30)+P(t,`M${x-24} ${y-20} L${x+w/2} ${y-w*1.75-20} L${x+w+24} ${y-20}Z`)+P('ciruela',`M${x+w*.6} ${y-20} L${x+w/2} ${y-w*1.75-20} L${x+w+24} ${y-20}Z`)+R('noche',x+w/2-13,y+45,26,46)+O('noche',x+w/2,y+45,13)+T('cafe',`M${x+w/2} ${y-w*1.75-20} l0 -46`,7)+P('sol',`M${x+w/2+3} ${y-w*1.75-66} l52 16 l-52 18Z`);
const globo=(x,y,s,a,b,c)=>G(`translate(${x} ${y}) scale(${s})`,P(a,'M0 -150 C-150 -150 -165 20 -40 130 L40 130 C165 20 150 -150 0 -150Z')+P(b,'M0 -150 C-105 -140 -115 20 -26 130 L26 130 C115 20 105 -140 0 -150Z')+P(c,'M0 -150 C-45 -140 -50 20 -10 130 L10 130 C50 20 45 -140 0 -150Z')+T('cafe','M-34 134 L-26 185 M34 134 L26 185',7)+R('canela',-34,182,68,50)+R('madera',-38,178,76,14));
const castillo=()=>franjas(['cielo','hielo','rosaclaro','durazno','vainilla'],0,640,24)+O('limon',300,360,95)+
 nube('blanco',210,170,1.2)+nube('blanco',1000,110,1)+nube('lavanda',1420,330,1.1)+
 P('lila','M0 600 L150 420 L290 560 L420 440 L620 640 L1050 640 L1210 430 L1340 540 L1450 450 L1536 540 L1536 1024 L0 1024Z')+P('lavanda','M150 420 L220 490 L160 510 L95 485Z M1210 430 L1290 500 L1220 520 L1150 505Z')+
 P('salvia','M0 670 C300 570 600 640 768 600 C980 570 1250 640 1536 610 L1536 1024 L0 1024Z')+
 torre(560,420,90,260,'rosa','fucsia','violeta')+torre(890,420,90,260,'rosa','fucsia','violeta')+torre(715,300,120,360,'rosaclaro','rosa','violeta')+
 R('rosaclaro',600,520,340,190)+serie(7,i=>R('rosaclaro',600+i*51,492,32,32))+R('rosa',600,560,340,18)+
 torre(490,540,104,190,'rosaclaro','rosa','violeta')+torre(946,540,104,190,'rosaclaro','rosa','violeta')+
 P('cafe','M710 715 L710 640 C710 570 830 570 830 640 L830 715Z')+T('mostaza','M740 600 L740 712 M770 590 L770 712 M800 600 L800 712 M712 655 L828 655',7)+
 R('hielo',640,600,30,44)+R('hielo',870,600,30,44)+
 P('manzana','M0 760 C260 660 520 720 768 700 C1020 680 1280 740 1536 690 L1536 1024 L0 1024Z')+
 P('arena','M715 712 C700 790 900 810 820 880 C760 930 560 940 520 1024 L800 1024 C840 950 1010 920 980 840 C950 780 830 780 830 712Z')+
 P('azul','M0 850 C200 810 330 880 470 900 C540 910 560 960 480 1024 L0 1024Z')+P('cielo','M0 905 C140 880 250 930 380 940 C300 965 140 950 0 960Z')+
 P('hierba','M980 1024 C1080 880 1300 850 1536 850 L1536 1024Z')+pino(1130,800,.7)+pino(1270,820,.95)+pino(1430,850,1.15)+pino(100,800,.85)+pino(260,790,.65)+
 globo(1230,250,1.05,'rojo','sol','rojo')+globo(395,300,.62,'turquesa','crema','turquesa')+
 [[1040,960],[1160,940],[1290,965],[1420,930],[620,820],[330,840],[900,985]].map(([x,y],i)=>serie(5,k=>O(['rojo','blanco','fucsia'][i%3],x+20*Math.cos(k*1.257),y+20*Math.sin(k*1.257),13))+O('sol',x,y,11)).join('');

const pez=(x,y,s,a,b,g=0)=>G(`translate(${x} ${y}) rotate(${g}) scale(${s} ${Math.abs(s)})`,P(b,'M50 0 L115 -48 L100 0 L115 48Z')+O(a,0,0,72,44)+P(b,'M-10 -44 C10 -80 40 -70 38 -36Z')+R(b,-20,-41,20,82)+O('blanco',-44,-8,13)+O('negro',-46,-8,7));
const coral=(x,y,s,f)=>G(`translate(${x} ${y}) scale(${s})`,T(f,'M0 0 L0 -130 M0 -40 C-60 -60 -70 -110 -64 -160 M0 -70 C60 -90 66 -140 62 -190 M0 -120 C-20 -160 -14 -200 -20 -225 M-62 -110 C-100 -130 -104 -150 -106 -172 M60 -130 C96 -140 104 -170 104 -190',30));
const tortuga=()=>franjas(['menta','aqua','turquesa','azul','marino'],0,980,34,1)+
 P('hielo','M200 0 L330 0 L240 560 L60 620Z M620 0 L700 0 L720 330 L560 380Z M1120 0 L1260 0 L1500 520 L1330 560Z')+
 P('hierba','M930 400 C1000 210 1180 120 1330 120 C1310 270 1200 420 1050 520Z')+P('hierba','M620 700 C560 850 430 930 330 940 C340 820 420 700 520 620Z')+
 P('manzana','M960 400 C1030 260 1170 170 1290 155 C1270 270 1170 390 1050 470Z')+P('manzana','M600 710 C550 810 450 890 365 905 C380 810 440 720 530 650Z')+
 P('hierba','M930 700 C1050 760 1110 850 1100 930 C980 920 880 850 830 760Z')+P('hierba','M430 420 C340 340 250 330 190 360 C230 450 330 520 440 520Z')+
 P('hierba','M1030 470 C1120 400 1290 410 1330 510 C1350 610 1240 680 1120 660 C1070 650 1030 620 1010 590Z')+
 P('lima','M1080 480 C1150 430 1260 430 1295 500 C1230 520 1150 520 1080 480Z')+O('blanco',1235,545,26,28)+O('negro',1242,548,17)+O('blanco',1237,541,6)+T('pino','M1320 585 C1290 615 1250 622 1220 612',10)+
 O('cafe',730,565,350,232,-6)+O('mostaza',730,555,322,206,-6)+
 G('rotate(-6 730 555)',[[730,555],[560,555],[900,555],[645,432],[815,432],[645,678],[815,678]].map(([x,y],i)=>{const h=(r,f)=>P(f,Array.from({length:6},(_,k)=>(k?'L':'M')+(x+Math.cos(k*Math.PI/3)*r).toFixed(1)+' '+(y+Math.sin(k*Math.PI/3)*r*.76).toFixed(1)).join('')+'Z');return h(86,'madera')+h(62,i%2?'zorro':'ladrillo')+h(30,'sol')}).join(''))+
 [[1000,300],[1130,230],[1220,190],[480,790],[420,860],[300,400],[360,440],[990,820],[1050,870]].map(([x,y])=>O('lima',x,y,20,15,-35)).join('')+
 P('arena','M0 930 C250 870 500 960 800 940 C1100 920 1300 960 1536 910 L1536 1024 L0 1024Z')+
 coral(140,960,1.35,'coral')+coral(1400,960,1.5,'fucsia')+coral(690,1000,.6,'mandarina')+coral(290,1000,.75,'lila')+coral(1210,1000,.8,'rojo')+
 pez(230,200,1,'sol','mandarina')+pez(440,140,.7,'rosa','violeta',10)+pez(860,140,-.85,'coral','crema')+pez(1430,680,.8,'sol','mandarina',-8)+pez(140,560,-.7,'rosa','violeta')+
 [[1390,460,20],[1420,400,14],[1385,350,24],[620,230,16],[650,180,11],[60,330,18],[90,280,12],[840,890,15]].map(([x,y,r])=>O('blanco',x,y,r+5)+O('hielo',x,y,r-3)).join('');

const DIBUJOS=[
 {id:'zorro',tema:'Bosque de noche',titulo:'El zorro y la luna',svg:zorro},
 {id:'ballena',tema:'Sueños del cielo',titulo:'La ballena que llevaba un pueblo',svg:ballena},
 {id:'buho',tema:'Entre las hojas',titulo:'El guardián de la rama',svg:buho},
 {id:'castillo',tema:'Cuento lejano',titulo:'El castillo de los globos',svg:castillo},
 {id:'tortuga',tema:'Bajo el agua',titulo:'La tortuga del arrecife',svg:tortuga}
];
const svgDe=d=>`<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024" shape-rendering="crispEdges">${d.svg()}</svg>`;
