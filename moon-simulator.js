/* QZ COSMOS — Simulador de fases da Lua.
   Textura global LROC/NASA LRO, projetada em uma esfera 3D por canvas. */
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
 const today=new Date();
 const utcToday=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate(),12);
 let age=((utcToday-knownNewMoon)/86400000)%period;
 if(age<0)age+=period;
 const todayAge=age;
 let animation=null;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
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
 const formatDate=d=>d.toISOString().slice(0,10);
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
    // Projeção equiretangular: cada ponto da esfera consulta sua longitude e latitude.
    const longitude=Math.atan2(nx,nz);
    const latitude=Math.asin(clamp(-ny,-1,1));
    const u=((longitude/(2*Math.PI)+.5)*textureWidth)|0;
    const v=clamp(((.5-latitude/Math.PI)*textureHeight)|0,0,textureHeight-1);
    const tx=clamp(u,0,textureWidth-1);
    const ti=(v*textureWidth+tx)*4;
    // A fotografia fornece crateras, raios e mares; a iluminação segue a fase.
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
 function render(){
  age=clamp(Number(ageInput.value)||0,0,period);
  const fraction=(1-Math.cos(2*Math.PI*age/period))/2;
  const illumination=Math.round(fraction*100),phase=phaseName(age);
  ageValue.textContent=age.toFixed(2).replace('.',',')+' dias';
  ageLabel.textContent=age.toFixed(2).replace('.',',')+' dias desde a Lua nova';
  illuminationValue.textContent=illumination+'%';
  phaseValue.textContent=phase;
  status.textContent=phase+' · '+illumination+'% iluminada';
  drawMoon(age);
  ageInput.setAttribute('aria-valuetext',ageValue.textContent);
  if(dateInput.dataset.manual!=='true'){
   const date=new Date(knownNewMoon+age*86400000);
   dateInput.value=formatDate(date);
  }
 }
 function stopAnimation(){
  if(animation!==null){cancelAnimationFrame(animation);animation=null;}
  const button=document.getElementById('qzMoonPlay');
  if(button){button.textContent='▶ Animar ciclo';button.setAttribute('aria-pressed','false');}
 }
 ageInput.addEventListener('input',()=>{dateInput.dataset.manual='false';stopAnimation();render();});
 dateInput.addEventListener('change',()=>{
  if(!dateInput.value)return;
  dateInput.dataset.manual='true';
  const d=new Date(dateInput.value+'T12:00:00Z');
  let next=((d.getTime()-knownNewMoon)/86400000)%period;
  if(next<0)next+=period;
  ageInput.value=next.toFixed(2);render();
 });
 document.querySelectorAll('[data-qz-moon-phase]').forEach(button=>button.addEventListener('click',()=>{
  stopAnimation();dateInput.dataset.manual='false';ageInput.value=Number(button.dataset.qzMoonPhase);render();
 }));
 document.getElementById('qzMoonReset')?.addEventListener('click',()=>{
  stopAnimation();dateInput.dataset.manual='false';ageInput.value=todayAge.toFixed(2);render();
 });
 document.getElementById('qzMoonPlay')?.addEventListener('click',()=>{
  if(animation!==null){stopAnimation();return;}
  const button=document.getElementById('qzMoonPlay');button.textContent='Ⅱ Pausar ciclo';button.setAttribute('aria-pressed','true');
  let last=0;
  const step=timestamp=>{
   if(animation===null)return;
   if(!last)last=timestamp;
   const elapsed=timestamp-last;last=timestamp;
   age=(Number(ageInput.value)+elapsed*.0025)%period;
   ageInput.value=age.toFixed(2);dateInput.dataset.manual='false';render();
   animation=requestAnimationFrame(step);
  };
  animation=requestAnimationFrame(step);
 });
 render();
})();