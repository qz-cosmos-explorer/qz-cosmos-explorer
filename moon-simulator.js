/* QZ COSMOS — Simulador de fases da Lua. Experiência independente, sem vínculo com a NASA. */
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
  const size=canvas.width,center=size/2,radius=size*.405;
  const image=ctx.createImageData(size,size);
  const data=image.data;
  const angle=2*Math.PI*a/period;
  const sx=Math.sin(angle),sz=-Math.cos(angle);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const nx=(x-center)/radius,ny=(y-center)/radius,rr=nx*nx+ny*ny;
   if(rr>1)continue;
   const nz=Math.sqrt(1-rr);
   const dot=nx*sx+nz*sz;
   const edge=Math.max(0,Math.min(1,(dot+.025)/.05));
   const limb=Math.sqrt(Math.max(0,1-rr));
   const shade=dot>0?1:0.105;
   const maria=(Math.sin(nx*17+ny*4)*Math.sin(ny*13-nx*3)+Math.cos(nx*29+ny*21)*.35);
   const crater=Math.sin(x*.071+y*.037)*Math.sin(y*.053-x*.019);
   const base=dot>0?218:42;
   const texture=maria*8+crater*3;
   const light=(.64+.36*limb);
   const i=(y*size+x)*4;
   const mix=dot>0?edge:0;
   const v=dot>0?(base+texture)*light: (base+texture)*(.75+.25*limb);
   data[i]=dot>0?Math.round(190*light+texture):Math.round(v*.55);
   data[i+1]=dot>0?Math.round(195*light+texture):Math.round(v*.57);
   data[i+2]=dot>0?Math.round(202*light+texture):Math.round(v*.62);
   if(dot>0&&edge<1){data[i]=Math.round(35+(data[i]-35)*edge);data[i+1]=Math.round(38+(data[i+1]-38)*edge);data[i+2]=Math.round(45+(data[i+2]-45)*edge);}
   data[i+3]=255;
  }
  ctx.clearRect(0,0,size,size);
  ctx.putImageData(image,0,0);
  ctx.save();ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);ctx.strokeStyle='rgba(232,220,190,.3)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 function render(){
  age=clamp(Number(ageInput.value)||0,0,period);
  const fraction=(1-Math.cos(2*Math.PI*age/period))/2;
  const illumination=Math.round(fraction*100);
  const phase=phaseName(age);
  ageValue.textContent=age.toFixed(2).replace('.',',')+' dias';
  ageLabel.textContent=age.toFixed(2).replace('.',',')+' dias desde a Lua nova';
  illuminationValue.textContent=illumination+'%';
  phaseValue.textContent=phase;
  status.textContent=phase+' · '+illumination+'% iluminada';
  drawMoon(age);
  const days=Math.round(age);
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