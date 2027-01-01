/* QZ COSMOS — Simulador de fases da Lua.
   Textura global LROC/NASA LRO, projetada em uma esfera 3D por canvas.
   A fase é calculada pelas efemérides do Astronomy Engine para o instante escolhido. */
(()=>{
 const canvas=document.getElementById('qzMoonCanvas');
 if(!canvas)return;
 const ctx=canvas.getContext('2d');
 const ageInput=document.getElementById('qzMoonAge');
 const dateInput=document.getElementById('qzMoonDate');
 const ageValue=document.getElementById('qzMoonAgeValue');
 const illuminationValue=document.getElementById('qzMoonIllumination');
 const phaseValue=document.getElementById('qzMoonPhase');
 const ageLabel=document.getElementById('qzMoonAgeLabel');
 const status=document.getElementById('qzMoonStatus');
 const period=29.530588853;
 const knownNewMoon=Date.UTC(2000,0,6,18,14);
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const localDateString=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const localDateTimeString=d=>d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 // Astronomy Engine retorna o ângulo de fase (0° = nova; 180° = cheia)
 // calculado a partir das posições astronômicas, não de um ciclo médio.
 function lunarAgeAt(date){
  if(window.Astronomy&&typeof Astronomy.MoonPhase==='function'){
   let angle=Astronomy.MoonPhase(date);
   angle=((angle%360)+360)%360;
   return angle/360*period;
  }
  let estimate=((date.getTime()-knownNewMoon)/86400000)%period;
  if(estimate<0)estimate+=period;
  return estimate;
 }
 let referenceDate=new Date();
 let liveMode=true;
 let ephemerisMode=true;
 let age=lunarAgeAt(referenceDate);
 let animation=null;
 const texture=new Image();
 let textureReady=false;
 const textureCanvas=document.createElement('canvas');
 const textureCtx=textureCanvas.getContext('2d',{willReadFrequently:true});
 let texturePixels=null,textureWidth=0,textureHeight=0;
 texture.crossOrigin='anonymous';
 texture.onload=()=>{
  textureCanvas.width=texture.naturalWidth;
  textureCanvas.height=texture.naturalHeight;
  textureCtx.drawImage(texture,0,0);
  texturePixels=textureCtx.getImageData(0,0,textureCanvas.width,textureCanvas.height).data;
  textureWidth=textureCanvas.width;textureHeight=textureCanvas.height;
  textureReady=true;render();
 };
 texture.onerror=()=>{status.textContent='Mapa lunar indisponível · usando relevo lunar ilustrativo';render();};
 texture.src='https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg';
 const phaseName=a=>{
  const p=a/period;
  if(p<.035||p>.965)return 'Lua nova';
  if(p<.215)return 'Lua crescente';
  if(p<.285)return 'Quarto crescente';
  if(p<.465)return 'Lua gibosa crescente';
  if(p<.535)return 'Lua cheia';
  if(p<.715)return 'Lua gibosa minguante';
  if(p<.785)return 'Quarto minguante';
  return 'Lua minguante';
 };
 function drawMoon(a){
  const size=canvas.width,center=size/2,radius=size*.455;
  const output=ctx.createImageData(size,size),data=output.data;
  const angle=2*Math.PI*a/period;
  const sx=Math.sin(angle),sz=-Math.cos(angle);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const nx=(x-center)/radius,ny=(y-center)/radius,rr=nx*nx+ny*ny;
   if(rr>1)continue;
   const nz=Math.sqrt(1-rr);
   const dot=nx*sx+nz*sz;
   const edge=clamp((dot+.018)/.036,0,1);
   const limb=Math.sqrt(Math.max(0,1-rr));
   const i=(y*size+x)*4;
   let red,green,blue;
   if(textureReady&&textureWidth>0&&textureHeight>0){
    const longitude=Math.atan2(nx,nz);
    const latitude=Math.asin(clamp(-ny,-1,1));
    const u=((longitude/(2*Math.PI)+.5)*textureWidth)|0;
    const v=clamp(((.5-latitude/Math.PI)*textureHeight)|0,0,textureHeight-1);
    const tx=clamp(u,0,textureWidth-1);
    const ti=(v*textureWidth+tx)*4;
    const factor=dot>0?(.10+.90*clamp(dot*.82+.22,0,1))*(.76+.24*limb):.075;
    red=texturePixels[ti]*factor;
    green=texturePixels[ti+1]*factor;
    blue=texturePixels[ti+2]*factor;
   }else{
    const maria=Math.sin(nx*17+ny*4)*Math.sin(ny*13-nx*3)+Math.cos(nx*29+ny*21)*.35;
    const crater=Math.sin(x*.071+y*.037)*Math.sin(y*.053-x*.019);
    const base=dot>0?188:25,detail=maria*10+crater*4;
    const factor=dot>0?(.62+.38*limb):.12;
    red=(base+detail)*factor;green=(base+detail+3)*factor;blue=(base+detail+7)*factor;
   }
   if(dot>0&&edge<1){
    red=red*edge+5*(1-edge);green=green*edge+6*(1-edge);blue=blue*edge+9*(1-edge);
   }
   data[i]=Math.round(red);data[i+1]=Math.round(green);data[i+2]=Math.round(blue);data[i+3]=255;
  }
  ctx.clearRect(0,0,size,size);
  ctx.putImageData(output,0,0);
  ctx.save();ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);
  ctx.strokeStyle='rgba(232,220,190,.38)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 function updateOrbit(a){
  const orbit=document.querySelector('.moon-lab-orbit');
  const marker=document.querySelector('.moon-orbit-moon');
  if(!orbit||!marker)return;
  const box=orbit.getBoundingClientRect();
  const cx=box.width/2,cy=box.height/2;
  // Lua nova fica na direção do Sol; a cheia fica no lado oposto.
  // O marcador percorre a órbita usando exatamente a idade lunar do simulador.
  const radius=Math.min(77.5,box.width/2-24,box.height/2-25);
  const angle=(2*Math.PI*a/period);
  marker.style.left=(cx+Math.cos(angle)*radius)+'px';
  marker.style.top=(cy-Math.sin(angle)*radius)+'px';
  marker.setAttribute('aria-label','Lua na posição orbital correspondente à fase selecionada');
 }
 function render(){
  age=clamp(Number(ageInput.value)||0,0,period);
  let fraction=(1-Math.cos(2*Math.PI*age/period))/2;
  if(ephemerisMode&&window.Astronomy&&typeof Astronomy.Illumination==='function'&&Astronomy.Body){
   try{fraction=Astronomy.Illumination(Astronomy.Body.Moon,referenceDate).phase_fraction;}catch(_){/* mantém a estimativa geométrica */}
  }
  const illumination=Math.round(clamp(fraction,0,1)*100),phase=phaseName(age);
  ageValue.textContent=age.toFixed(2).replace('.',',')+' dias';
  ageLabel.textContent=age.toFixed(2).replace('.',',')+' dias desde a Lua nova';
  illuminationValue.textContent=illumination+'%';
  phaseValue.textContent=phase;
  status.textContent=phase+' · '+illumination+'% iluminada'+(liveMode?' · Agora: '+localDateTimeString(referenceDate):'');
  drawMoon(age);\n  updateOrbit(age);
  ageInput.setAttribute('aria-valuetext',ageValue.textContent);
 }
 function stopAnimation(){
  if(animation!==null){cancelAnimationFrame(animation);animation=null;}
  const button=document.getElementById('qzMoonPlay');
  if(button){button.textContent='▶ Animar ciclo';button.setAttribute('aria-pressed','false');}
 }
 ageInput.addEventListener('input',()=>{
  liveMode=false;ephemerisMode=false;stopAnimation();render();
 });
 dateInput.addEventListener('change',()=>{
  if(!dateInput.value)return;
  stopAnimation();liveMode=false;ephemerisMode=true;
  const [year,month,day]=dateInput.value.split('-').map(Number);
  referenceDate=new Date(year,month-1,day,12,0,0,0);
  age=lunarAgeAt(referenceDate);
  ageInput.value=age.toFixed(6);render();
 });
 document.querySelectorAll('[data-qz-moon-phase]').forEach(button=>button.addEventListener('click',()=>{
  liveMode=false;ephemerisMode=false;stopAnimation();ageInput.value=Number(button.dataset.qzMoonPhase);render();
 }));
 document.getElementById('qzMoonReset')?.addEventListener('click',()=>{
  stopAnimation();
  // Lê o relógio do dispositivo no momento do clique, incluindo hora, minuto,
  // segundo e fuso local. Não reutiliza a data/hora do carregamento da página.
  referenceDate=new Date();
  liveMode=true;ephemerisMode=true;
  age=lunarAgeAt(referenceDate);
  ageInput.value=age.toFixed(6);
  dateInput.value=localDateString(referenceDate);
  render();
 });
 document.getElementById('qzMoonPlay')?.addEventListener('click',()=>{
  if(animation!==null){stopAnimation();return;}
  liveMode=false;ephemerisMode=false;
  const button=document.getElementById('qzMoonPlay');button.textContent='Ⅱ Pausar ciclo';button.setAttribute('aria-pressed','true');
  let last=0;
  const step=timestamp=>{
   if(animation===null)return;
   if(!last)last=timestamp;
   const elapsed=timestamp-last;last=timestamp;
   age=(Number(ageInput.value)+elapsed*.0025)%period;
   ageInput.value=age.toFixed(2);render();
   animation=requestAnimationFrame(step);
  };
  animation=requestAnimationFrame(step);
 });
 ageInput.value=age.toFixed(6);
 dateInput.value=localDateString(referenceDate);
 render();
})();