const $=id=>document.getElementById(id);
const routes=[...document.querySelectorAll('[data-route]')];
function route(){let id=location.hash.slice(1)||'home';if(!document.getElementById(id)?.classList.contains('page'))id='home';document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));routes.forEach(a=>a.classList.toggle('active',a.dataset.route===id));window.scrollTo({top:0,behavior:'smooth'});}
window.addEventListener('hashchange',route);route();

let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').hidden=false;});
$('installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').hidden=true;});
if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});

async function loadApod(){
  try{
    // Endpoint APOD atual da NASA (migração do serviço anunciada para 2026).
    const r=await fetch('https://science.nasa.gov/wp-json/wp/v2/apod-basic');
    if(!r.ok)throw new Error('NASA indisponível');
    const raw=await r.json();const d=Array.isArray(raw)?raw[0]:raw;
    const plain=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.trim(),safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
    const title=d.title?.rendered||d.title||'Imagem astronômica do dia',name=safe(plain(title));
    // `url` é a página da publicação; o arquivo da foto vem em `hdurl` (pedido aqui em versão reduzida).
    const file=d.hdurl||d.image?.url||d.image_url||'';
    const image=/\.(jpe?g|png|gif|webp)(\?|$)/i.test(file)?file.replace(/^(https:\/\/assets\.science\.nasa\.gov)\/content\/dam\/(science\/[^?]+)$/,'$1/dynamicimage/assets/$2?w=1200&fit=clip'):'';
    const credit=safe(plain(d.credit||d.copyright));
    const description=(d.excerpt?.rendered||d.description||d.content?.rendered||'').replace(/<[^>]*>/g,' ').trim();
    const link=d.permalink||d.link||'https://science.nasa.gov/solar-system/skywatching/';
    const html=`${image?`<img src="${safe(image)}" alt="${name}">`:''}<h3>${name}</h3><p>${description||'Descubra a imagem e a explicação astronômica publicadas pela NASA.'}</p>${credit?`<p>Crédito: ${credit}</p>`:''}<a href="${link}" target="_blank" rel="noopener">VER PUBLICAÇÃO ORIGINAL ↗</a>`;
    $('apodHome').innerHTML=html;$('apodGallery').innerHTML=html;
  }catch(e){
    const msg='<p>Não foi possível carregar a imagem agora. Tente novamente mais tarde ou visite o arquivo oficial da NASA.</p><a href="https://apod.nasa.gov/apod/astropix.html" target="_blank" rel="noopener">ABRIR NASA APOD ↗</a>';
    $('apodHome').innerHTML=msg;$('apodGallery').innerHTML=msg;
  }
}
loadApod();

document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===btn));
 const nasa=btn.dataset.tab==='nasa';$('nasaGallery').hidden=!nasa;$('qzGallery').hidden=nasa;
}));

const weatherCode=c=>c===0?'Céu limpo':[1,2,3].includes(c)?'Parcialmente nublado':[45,48].includes(c)?'Neblina':[51,53,55,56,57].includes(c)?'Garoa':[61,63,65,66,67,80,81,82].includes(c)?'Chuva':[71,73,75,77,85,86].includes(c)?'Neve':[95,96,99].includes(c)?'Trovoadas':'Condição variável';
const weatherIcon=c=>c===0?'☀':[1,2,3].includes(c)?'⛅':[45,48].includes(c)?'🌫':[51,53,55,56,57].includes(c)?'🌦':[61,63,65,66,67,80,81,82,95,96,99].includes(c)?'🌧':'☁';
async function searchCity(){
 const city=$('cityInput').value.trim();if(!city){$('weatherStatus').textContent='Digite o nome de uma cidade.';return;}
 $('weatherStatus').textContent='Localizando cidade e consultando previsão…';$('weatherResult').hidden=true;
 try{
  const g=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`).then(r=>r.json());
  if(!g.results?.length)throw new Error('Cidade não encontrada. Tente incluir o estado.');
  const place=g.results[0];
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m&hourly=temperature_2m,precipitation_probability,cloud_cover,weather_code&daily=sunrise,sunset&forecast_days=2&timezone=auto`;
  const data=await fetch(url).then(r=>r.json());const c=data.current;
  const clouds=c.cloud_cover??100,humidity=c.relative_humidity_2m??100,wind=c.wind_speed_10m??0,rain=c.precipitation??0;
  const score=Math.max(0,Math.min(100,Math.round(100-clouds*.65-Math.max(0,humidity-65)*.35-Math.max(0,wind-15)*1.1-rain*9)));
  $('weatherCity').textContent=`${place.name}${place.admin1?', '+place.admin1:''}`;
  $('weatherDesc').textContent=weatherCode(c.weather_code);$('weatherIcon').textContent=weatherIcon(c.weather_code);
  $('temperature').textContent=Math.round(c.temperature_2m)+'°';$('clouds').textContent=clouds+'%';$('humidity').textContent=humidity+'%';$('wind').textContent=Math.round(wind)+' km/h';$('rain').textContent=rain+' mm';
  $('scoreText').textContent=score+'/100';$('scoreBar').style.width=score+'%';
  $('scoreAdvice').textContent=score>=75?'Condições meteorológicas promissoras. Confira o céu e a transparência local.':score>=45?'Condições intermediárias. Vale acompanhar a evolução das nuvens.':'Condições pouco favoráveis neste momento. Considere outro horário.';
  const times=data.hourly.time,now=new Date(c.time).getTime();let indices=times.map((t,i)=>({i,t:new Date(t).getTime()})).filter(x=>x.t>=now).slice(0,8);
  $('hourly').innerHTML=indices.map(x=>{let i=x.i,code=data.hourly.weather_code[i];return `<div class="hour"><small>${new Date(times[i]).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small><span>${weatherIcon(code)}</span><b>${Math.round(data.hourly.temperature_2m[i])}° · ${data.hourly.cloud_cover[i]}%</b></div>`}).join('');
  $('weatherResult').hidden=false;$('weatherStatus').textContent='Previsão meteorológica para as coordenadas da cidade selecionada.';
 }catch(e){$('weatherStatus').textContent=e.message||'Não foi possível consultar a previsão. Verifique sua conexão e tente novamente.';}
}
$('citySearch').addEventListener('click',searchCity);$('cityInput').addEventListener('keydown',e=>{if(e.key==='Enter')searchCity();});

// Galerias QZ Cosmos e NASA: abre as fotos ampliadas, com botões, teclado e gesto de deslizar.
// A navegação fica dentro da grade da foto tocada (QZ Cosmos ou o telescópio escolhido).
const lightbox=$('lightbox');let photos=[],photoIndex=0;
function showPhoto(i){
 photoIndex=(i+photos.length)%photos.length;const p=photos[photoIndex],date=p.querySelector('small')?.textContent;
 $('lbImage').src=p.href;$('lbImage').alt=p.querySelector('img').alt;
 $('lbTitle').textContent=p.querySelector('b').textContent;
 $('lbMeta').textContent=`${date?date+' · ':''}${photoIndex+1} de ${photos.length}`;
 const {credit,source}=p.dataset;$('lbCredit').hidden=!credit;$('lbCredit').textContent=credit?`Crédito: ${credit}`:'';
 $('lbSource').hidden=!source;if(source)$('lbSource').href=source;else $('lbSource').removeAttribute('href');
}
document.querySelectorAll('.photo-grid').forEach(grid=>{const group=[...grid.querySelectorAll('.photo')];group.forEach((p,i)=>p.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||!lightbox.showModal)return;e.preventDefault();photos=group;showPhoto(i);lightbox.showModal();}));});
lightbox.querySelector('.lb-close').addEventListener('click',()=>lightbox.close());
lightbox.querySelector('.lb-prev').addEventListener('click',()=>showPhoto(photoIndex-1));
lightbox.querySelector('.lb-next').addEventListener('click',()=>showPhoto(photoIndex+1));
lightbox.addEventListener('click',e=>{if(e.target===lightbox||e.target.tagName==='FIGURE')lightbox.close();});
lightbox.addEventListener('close',()=>{$('lbImage').removeAttribute('src');photos[photoIndex].focus({preventScroll:true});photos[photoIndex].scrollIntoView({block:'nearest'});});
lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showPhoto(photoIndex-1);if(e.key==='ArrowRight')showPhoto(photoIndex+1);});
let touchStart=null;
lightbox.addEventListener('touchstart',e=>{touchStart=e.touches.length===1&&(window.visualViewport?.scale||1)<1.05?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
lightbox.addEventListener('touchend',e=>{if(!touchStart||e.touches.length)return;const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)showPhoto(photoIndex+(dx<0?1:-1));});
