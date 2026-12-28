// Sonido al pintar: cada herramienta raspa, desliza o frota el papel mientras se mueve.
// Todo sale de ruido generado con Web Audio (sin archivos de sonido); suena más fuerte cuanto
// más rápido y más apretado es el trazo, y se apaga al levantar.
const Sonido=(()=>{
  let ctx=null,salida=null,ruidos=null,voz=null,callado=false,reloj=0,ult=null;
  try{callado=localStorage.getItem('sonido')==='0'}catch{}
  // cómo suena cada herramienta: tipo de ruido, filtro, volumen y un chirrido leve para el plumón
  const TIMBRE={
    lapiz:   {r:'fino',  f:3800,q:.9, alto:1500,vol:.30,mueve:.35},
    crayon:  {r:'grano', f:1500,q:.7, alto:350, vol:.62,mueve:.25},
    rotulador:{r:'suave',f:2300,q:2.2,alto:900, vol:.60,mueve:.3,chirrido:.018},
    acrilico:{r:'suave', f:650, q:.6, alto:120, vol:.40,mueve:.2},
    acuarela:{r:'suave', f:520, q:.5, alto:90,  vol:.32,mueve:.2},
    goma:    {r:'grano', f:850, q:1.3,alto:200, vol:.80,mueve:.3}
  };
  function crearRuidos(){
    const n=ctx.sampleRate*2,b=k=>ctx.createBuffer(1,n,ctx.sampleRate),fino=b(),grano=b(),suave=b();
    const a=fino.getChannelData(0),g=grano.getChannelData(0),s=suave.getChannelData(0);
    let marrón=0,env=0,cuenta=0;
    for(let i=0;i<n;i++){const w=Math.random()*2-1;a[i]=w;
      // grano: ruido cortado en golpecitos de distinta fuerza, como el papel bajo la cera
      if(--cuenta<=0){cuenta=ctx.sampleRate*(.004+Math.random()*.012)|0;env=.25+Math.random()**2*1.1}
      g[i]=w*env;
      marrón=(marrón+w*.06)*.985;s[i]=marrón*3.2}
    // que el fin del bucle empalme con el comienzo sin chasquido
    for(const d of [a,g,s])for(let i=0;i<256;i++){const u=i/256;d[n-256+i]=d[n-256+i]*(1-u)+d[i]*u}
    return {fino,grano,suave}}
  function despertar(){
    if(callado)return;
    try{if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
        try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{} // respeta el modo silencio y no corta tu música
        ctx=new AC();salida=ctx.createGain();salida.gain.value=.9;salida.connect(ctx.destination);ruidos=crearRuidos()}
      if(ctx.state!=='running'){ctx.resume();const s=ctx.createBufferSource();s.buffer=ctx.createBuffer(1,1,22050);s.connect(ctx.destination);s.start()}}catch{}}
  // Safari solo deja sonar después de un toque: se intenta con cada uno hasta que funcione
  for(const t of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(t,despertar,{capture:true,passive:true});
  function empezar(material){
    parar();if(callado||!ctx||ctx.state!=='running')return;const T=TIMBRE[material];if(!T)return;
    const fuente=ctx.createBufferSource();fuente.buffer=ruidos[T.r];fuente.loop=true;fuente.loopStart=Math.random();
    const banda=ctx.createBiquadFilter();banda.type='bandpass';banda.frequency.value=T.f;banda.Q.value=T.q;
    const alto=ctx.createBiquadFilter();alto.type='highpass';alto.frequency.value=T.alto;
    const vol=ctx.createGain();vol.gain.value=0;
    fuente.connect(banda).connect(alto).connect(vol).connect(salida);fuente.start(0,Math.random()*1.5);
    let osc=null,ov=null;
    if(T.chirrido){osc=ctx.createOscillator();osc.type='sine';osc.frequency.value=1700;ov=ctx.createGain();ov.gain.value=0;osc.connect(ov).connect(salida);osc.start()}
    voz={T,fuente,banda,vol,osc,ov};ult=null}
  function mover(x,y,t,pres=1){
    if(!voz)return;
    if(!ult){ult={x,y,t,v:0};return}
    const dt=Math.max(1,t-ult.t),d=Math.hypot(x-ult.x,y-ult.y),v=ult.v*.6+Math.min(3,d/dt)*.4;ult={x,y,t,v};
    const {T,banda,vol,osc,ov}=voz,ahora=ctx.currentTime,fuerza=Math.min(1,v/1.1)**.7*(.45+.55*pres);
    vol.gain.setTargetAtTime(T.vol*fuerza,ahora,.025);
    banda.frequency.setTargetAtTime(T.f*(1-T.mueve/2+T.mueve*Math.min(1,v/2)),ahora,.04);
    if(osc){ov.gain.setTargetAtTime(T.chirrido*fuerza*(v>.4?1:.2),ahora,.03);osc.frequency.setTargetAtTime(1500+v*500,ahora,.05)}
    // si el lápiz queda quieto sobre el papel, el sonido baja solo
    clearTimeout(reloj);reloj=setTimeout(()=>{if(voz){vol.gain.setTargetAtTime(0,ctx.currentTime,.04);if(ov)ov.gain.setTargetAtTime(0,ctx.currentTime,.03);if(ult)ult.v=0}},70)}
  function parar(){
    clearTimeout(reloj);if(!voz)return;const {fuente,vol,osc,ov}=voz,ahora=ctx.currentTime;voz=null;
    vol.gain.cancelScheduledValues(ahora);vol.gain.setTargetAtTime(0,ahora,.03);if(ov){ov.gain.cancelScheduledValues(ahora);ov.gain.setTargetAtTime(0,ahora,.02)}
    fuente.stop(ahora+.25);if(osc)osc.stop(ahora+.25)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)parar()});
  function silenciar(si){callado=si;try{localStorage.setItem('sonido',si?'0':'1')}catch{}if(si){parar();if(ctx)ctx.suspend()}else despertar()}
  return {empezar,mover,parar,silenciar,get callado(){return callado}}})();
