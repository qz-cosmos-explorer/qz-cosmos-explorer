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
    const plain=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.trim(),safe=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    const title=d.title?.rendered||d.title||'Imagem astronômica do dia',name=safe(plain(title));
    // `url` é a página da publicação; o arquivo da foto vem em `hdurl` (pedido aqui em versão reduzida).
    const file=d.hdurl||d.image?.url||d.image_url||'';
    const image=/\.(jpe?g|png|gif|webp)(\?|$)/i.test(file)?file.replace(/^(https:\/\/assets\.science\.nasa\.gov)\/content\/dam\/(science\/[^?]+)$/,'$1/dynamicimage/assets/$2?w=1200&fit=clip'):'';
    const credit=safe(plain(d.credit||d.copyright));
    const description=safe(plain(d.excerpt?.rendered||d.description||d.content?.rendered||''));
    const candidate=d.permalink||d.link||'https://science.nasa.gov/solar-system/skywatching/';const link=(u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:'https://science.nasa.gov/solar-system/skywatching/';}catch{return 'https://science.nasa.gov/solar-system/skywatching/';}})(candidate);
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
  const gr=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`);if(!gr.ok)throw new Error('Serviço de localização indisponível.');const g=await gr.json();
  if(!g.results?.length)throw new Error('Cidade não encontrada. Tente incluir o estado.');
  const place=g.results[0];
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m&hourly=temperature_2m,precipitation_probability,cloud_cover,weather_code&daily=sunrise,sunset&forecast_days=2&timezone=auto`;
  const response=await fetch(url);if(!response.ok)throw new Error('Serviço meteorológico indisponível.');const data=await response.json();if(!data.current)throw new Error('A previsão retornou dados incompletos.');const c=data.current;
  const clouds=c.cloud_cover??100,humidity=c.relative_humidity_2m??100,wind=c.wind_speed_10m??0,rain=c.precipitation??0;
  const rainIndex=data.hourly.time.findIndex(t=>new Date(t).getTime()>=new Date(c.time).getTime());const rainProbability=rainIndex>=0?(data.hourly.precipitation_probability[rainIndex]??0):0;
  const score=Math.max(0,Math.min(100,Math.round(100-clouds*.52-Math.max(0,humidity-65)*.28-Math.max(0,wind-15)*.9-rainProbability*.32-rain*5)));
  const grade=score>=90?'Excelente':score>=75?'Muito bom':score>=60?'Bom':score>=40?'Regular':'Ruim';
  $('weatherCity').textContent=`${place.name}${place.admin1?', '+place.admin1:''}`;
  $('weatherDesc').textContent=weatherCode(c.weather_code);$('weatherIcon').textContent=weatherIcon(c.weather_code);
  $('temperature').textContent=Math.round(c.temperature_2m)+'°';$('clouds').textContent=clouds+'%';$('humidity').textContent=humidity+'%';$('wind').textContent=Math.round(wind)+' km/h';$('rain').textContent=rain+' mm';
  $('scoreText').textContent=score+'/100';$('scoreBar').style.width=score+'%';$('scoreGrade').textContent=`${grade} · estimativa meteorológica`; $('rainChance').textContent=Math.round(rainProbability)+'%';
  $('scoreAdvice').textContent=score>=75?'Condições meteorológicas promissoras. Confira o céu e a transparência local.':score>=45?'Condições intermediárias. Vale acompanhar a evolução das nuvens.':'Condições meteorológicas pouco favoráveis neste momento. Considere outro horário.';
  const times=data.hourly.time,now=new Date(c.time).getTime();let indices=times.map((t,i)=>({i,t:new Date(t).getTime()})).filter(x=>x.t>=now).slice(0,8);
  $('hourly').innerHTML=indices.map(x=>{let i=x.i,code=data.hourly.weather_code[i];return `<div class="hour"><small>${new Date(times[i]).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small><span>${weatherIcon(code)}</span><b>${Math.round(data.hourly.temperature_2m[i])}° · ${data.hourly.cloud_cover[i]}%</b></div>`}).join('');
  $('weatherResult').hidden=false;$('weatherStatus').textContent='Previsão meteorológica para as coordenadas da cidade selecionada.';
  if(typeof setSkyLocation==='function')setSkyLocation(place.latitude,place.longitude,`${place.name}${place.admin1?', '+place.admin1:''}`);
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

/* QZ COSMOS EXPLORER — módulos da atualização astronômica */
const SKY_CATALOG = [
  {name:'Órion',type:'constellation',ra:5.6,dec:0,mag:1.0,kind:'Constelação',equipment:'Olho nu',desc:'Reconhecida pelas três estrelas alinhadas do Cinturão; abriga a região de formação estelar M42.',minAlt:20},
  {name:'Cruzeiro do Sul',type:'constellation',ra:12.5,dec:-60,mag:1.0,kind:'Constelação',equipment:'Olho nu',desc:'Pequena constelação austral usada tradicionalmente para orientar a direção sul.',minAlt:15},
  {name:'Escorpião',type:'constellation',ra:16.9,dec:-30,mag:1.0,kind:'Constelação',equipment:'Olho nu',desc:'Constelação zodiacal com Antares, uma supergigante vermelha brilhante.',minAlt:15},
  {name:'Centauro',type:'constellation',ra:13.0,dec:-47,mag:1.0,kind:'Constelação',equipment:'Olho nu',desc:'Constelação austral que contém Alpha Centauri e Omega Centauri.',minAlt:15},
  {name:'Carina',type:'constellation',ra:9.5,dec:-60,mag:1.0,kind:'Constelação',equipment:'Olho nu',desc:'Constelação austral que abriga a grande Nebulosa Carina.',minAlt:15},
  {name:'Lua',type:'moon',body:'Moon',mag:-12.7,kind:'Satélite natural',equipment:'Olho nu / binóculos / telescópio',desc:'A fase e a iluminação mudam continuamente; o relevo fica especialmente destacado perto do terminador.',minAlt:8},
  {name:'Mercúrio',type:'planet',body:'Mercury',mag:0.0,kind:'Planeta rochoso',equipment:'Olho nu / binóculos',desc:'O menor planeta e o mais próximo do Sol.',minAlt:8},
  {name:'Vênus',type:'planet',body:'Venus',mag:-4.4,kind:'Planeta rochoso',equipment:'Olho nu / telescópio',desc:'Brilha intensamente como estrela-d’alva ou estrela-vespertina.',minAlt:8},
  {name:'Marte',type:'planet',body:'Mars',mag:0.7,kind:'Planeta rochoso',equipment:'Olho nu / telescópio',desc:'O planeta vermelho; detalhes superficiais exigem boas condições.',minAlt:12},
  {name:'Júpiter',type:'planet',body:'Jupiter',mag:-2.5,kind:'Gigante gasoso',equipment:'Olho nu / binóculos / telescópio',desc:'Suas quatro maiores luas podem ser observadas com pequenos instrumentos.',minAlt:10},
  {name:'Saturno',type:'planet',body:'Saturn',mag:0.7,kind:'Gigante gasoso',equipment:'Olho nu / telescópio',desc:'Seus anéis são um dos alvos mais marcantes do telescópio.',minAlt:12},
  {name:'Urano',type:'planet',body:'Uranus',mag:5.7,kind:'Gigante de gelo',equipment:'Binóculos / telescópio',desc:'Pode ser um alvo binocular sob céu escuro; aparece como pequeno disco telescópico.',minAlt:20},
  {name:'Netuno',type:'planet',body:'Neptune',mag:7.8,kind:'Gigante de gelo',equipment:'Telescópio',desc:'Muito distante e tênue; requer carta celeste e instrumento.',minAlt:25},
  {name:'Sirius',type:'star',ra:6.7525,dec:-16.7161,mag:-1.46,kind:'Estrela binária',equipment:'Olho nu',desc:'A estrela mais brilhante do céu noturno terrestre.',minAlt:10},
  {name:'Canopus',type:'star',ra:6.3992,dec:-52.6957,mag:-0.74,kind:'Estrela supergigante',equipment:'Olho nu',desc:'Uma das estrelas intrinsecamente mais luminosas da Via Láctea.',minAlt:8},
  {name:'Alpha Centauri',type:'star',ra:14.6601,dec:-60.8339,mag:-0.27,kind:'Sistema estelar múltiplo',equipment:'Olho nu / telescópio',desc:'Sistema estelar vizinho do Sol; suas componentes principais são próximas no céu.',minAlt:10},
  {name:'Arcturus',type:'star',ra:14.2610,dec:19.1824,mag:-0.05,kind:'Gigante vermelha',equipment:'Olho nu',desc:'Gigante alaranjada na constelação do Boieiro.',minAlt:10},
  {name:'Vega',type:'star',ra:18.6156,dec:38.7837,mag:0.03,kind:'Estrela de sequência principal',equipment:'Olho nu',desc:'Uma das estrelas que formam o asterismo do Triângulo de Verão.',minAlt:10},
  {name:'Capella',type:'star',ra:5.2782,dec:45.9980,mag:0.08,kind:'Sistema estelar',equipment:'Olho nu',desc:'Sistema múltiplo brilhante na constelação de Auriga.',minAlt:10},
  {name:'Betelgeuse',type:'star',ra:5.9195,dec:7.4071,mag:0.5,kind:'Supergigante vermelha',equipment:'Olho nu',desc:'Uma supergigante de Órion, com brilho variável.',minAlt:10},
  {name:'Rigel',type:'star',ra:5.2423,dec:-8.2016,mag:0.13,kind:'Supergigante azul',equipment:'Olho nu',desc:'Estrela azul-branca muito luminosa em Órion.',minAlt:10},
  {name:'Antares',type:'star',ra:16.4901,dec:-26.4320,mag:1.06,kind:'Supergigante vermelha',equipment:'Olho nu',desc:'Estrela avermelhada que marca o coração de Escorpião.',minAlt:10},
  {name:'Spica',type:'star',ra:13.4199,dec:-11.1614,mag:0.98,kind:'Sistema binário',equipment:'Olho nu',desc:'Estrela azulada na constelação de Virgem.',minAlt:10},
  {name:'Nebulosa de Órion (M42)',type:'dso',ra:5.5881,dec:-5.3911,mag:4.0,kind:'Nebulosa difusa',equipment:'Binóculos / telescópio',desc:'Região de formação estelar visível como uma mancha difusa sob céu escuro.',minAlt:25},
  {name:'Galáxia de Andrômeda (M31)',type:'dso',ra:0.7120,dec:41.2692,mag:3.44,kind:'Galáxia espiral',equipment:'Olho nu (céu escuro) / binóculos',desc:'Grande galáxia vizinha; sua extensão aparente é muito maior que o núcleo brilhante.',minAlt:30},
  {name:'Plêiades (M45)',type:'dso',ra:3.7833,dec:24.1167,mag:1.6,kind:'Aglomerado aberto',equipment:'Olho nu / binóculos',desc:'Aglomerado jovem conhecido como Sete-Estrelo.',minAlt:20},
  {name:'Nebulosa da Lagoa (M8)',type:'dso',ra:18.0630,dec:-24.3830,mag:6.0,kind:'Nebulosa de emissão',equipment:'Binóculos / telescópio',desc:'Região de formação estelar na constelação de Sagitário.',minAlt:25},
  {name:'Omega Centauri (NGC 5139)',type:'dso',ra:13.4470,dec:-47.4800,mag:3.7,kind:'Aglomerado globular',equipment:'Olho nu (céu escuro) / binóculos',desc:'Um dos maiores e mais brilhantes aglomerados globulares do céu.',minAlt:20},
  {name:'Nebulosa Carina (NGC 3372)',type:'dso',ra:10.7500,dec:-59.8667,mag:1.0,kind:'Nebulosa de emissão',equipment:'Olho nu / binóculos / telescópio',desc:'Vasta região de formação estelar no céu austral.',minAlt:15}
];
let skyObserver=null,skyPlace='';
const pad2=n=>String(n).padStart(2,'0');
function compass(az){return ['N','NE','E','SE','S','SW','W','NW'][Math.round(((az%360)+360)%360/45)%8];}
function localTime(date){return date?new Date(date).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—';}
function riseSet(body,date,direction){try{const x=Astronomy.SearchRiseSet(body,skyObserver,direction,date,2);return x?localTime(x.date):'—';}catch{return '—';}}
function getHorizon(obj,date){try{let body=obj.body;if(!body){Astronomy.DefineStar('Star1',obj.ra,obj.dec,obj.type==='star'?1000:100000);body='Star1';}const eq=Astronomy.Equator(body,date,skyObserver,true,true);const h=Astronomy.Horizon(date,skyObserver,eq.ra,eq.dec,'normal');return {alt:h.altitude,az:h.azimuth,mag:obj.body?Astronomy.Illumination(body,date).mag:obj.mag,distAU:eq.dist};}catch(err){console.warn('Falha no cálculo de',obj.name,err);return null;}}
function equipmentMatch(obj,filter){if(filter==='all')return true;const m=obj.mag; if(filter==='eye')return m<=3.5;if(filter==='binocular')return m<=8.5;return true;}
function moonDetails(date){try{const phase=Astronomy.MoonPhase(date),illum=Astronomy.Illumination('Moon',date),geo=Astronomy.GeoMoon(date);const pct=Math.round(illum.phase_fraction*100),age=(phase/360*29.53059),km=geo.Length()*149597870.7,moonEq=Astronomy.Equator('Moon',date,skyObserver,false,true),constellation=Astronomy.Constellation(moonEq.ra,moonEq.dec).name;const label=phase<22.5||phase>=337.5?'Nova':phase<67.5?'Crescente':phase<112.5?'Quarto crescente':phase<157.5?'Gibosa crescente':phase<202.5?'Cheia':phase<247.5?'Gibosa minguante':phase<292.5?'Quarto minguante':'Minguante';return `<div class="moon-facts"><b>${label}</b><span>${pct}% iluminada</span><span>Idade aproximada: ${age.toFixed(1)} dias</span><span>Distância: ${Math.round(km).toLocaleString('pt-BR')} km</span><span>Constelação: ${constellation}</span></div>`;}catch(e){return '<p class="muted">Dados de fase lunar indisponíveis nesta consulta.</p>';}}
function renderSky(){
 const host=$('skyObjects');if(!host||!skyObserver)return;
 if(!window.Astronomy){host.innerHTML='<p class="muted">Biblioteca astronômica ainda não carregada. Verifique a conexão e recarregue a página.</p>';return;}
 const now=new Date(),type=$('skyFilter').value,equip=$('equipmentFilter').value;$('skyClock').textContent=now.toLocaleString('pt-BR',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'});try{const dusk=Astronomy.SearchAltitude('Sun',skyObserver,-1,now,1,-18);$('skyTwilight').textContent=dusk?localTime(dusk.date):'Não calculado';}catch{$('skyTwilight').textContent='Indisponível';}
 let rows=SKY_CATALOG.filter(o=>(type==='all'||o.type===type)&&equipmentMatch(o,equip)).map(o=>{const h=getHorizon(o,now);if(!h)return null;return {...o,...h,mag:h.mag??o.mag,up:h.alt>0};}).filter(Boolean).filter(o=>o.up).sort((a,b)=>b.alt-a.alt);
 $('skyCount').textContent=rows.length;
 if(!rows.length){host.innerHTML='<div class="info-panel"><p>Nenhum objeto deste filtro está acima do horizonte neste momento. Experimente outra categoria ou equipamento.</p></div>';return;}
 host.innerHTML=rows.map(o=>{const quality=o.alt>=30?'Boa altura':o.alt>=15?'Baixa altitude':'Muito próximo ao horizonte';let rise='—',set='—';let eventBody=o.body;if(!eventBody){try{Astronomy.DefineStar('Star1',o.ra,o.dec,o.type==='star'?1000:100000);eventBody='Star1';}catch(e){}}if(eventBody){rise=riseSet(eventBody,now,1);set=riseSet(eventBody,now,-1);}const visible=o.alt>=o.minAlt;return `<article class="sky-object"><div class="sky-object-top"><span class="object-type">${o.kind}</span><span class="altitude ${visible?'':'caution'}">${o.alt.toFixed(1)}°</span></div><h3>${o.name}</h3><p class="object-sub">${o.type==='planet'?'Planeta':o.type==='star'?'Estrela':o.type==='moon'?'Satélite natural':o.type==='constellation'?'Constelação':'Céu profundo'} · Mag. ${o.mag.toFixed(1)}</p>${o.type==='moon'?moonDetails(now):''}<div class="object-data"><span>Azimute <b>${compass(o.az)} · ${o.az.toFixed(0)}°</b></span><span>Altitude <b>${quality}</b></span><span>Nasce <b>${rise}</b></span><span>Ocaso <b>${set}</b></span>${o.type==='planet'?`<span>Distância <b>${(o.distAU*149597870.7).toLocaleString('pt-BR',{maximumFractionDigits:0})} km</b></span>`:''}</div><p>${o.desc}</p><div class="object-foot"><span>${visible?'Acima da altitude mínima orientativa':'Baixa altitude: observação difícil'} · ${o.type==='constellation'?'Centro aproximado da constelação':'posição calculada'}</span><small>${o.equipment} · prefira maior altitude e céu escuro</small></div></article>`;}).join('');
}
function setSkyLocation(lat,lon,label){skyPlace=label;if(!window.Astronomy){$('skyLocation').textContent=`${label} · ${lat.toFixed(3)}, ${lon.toFixed(3)}. Biblioteca astronômica indisponível; tente novamente com internet.`;return;}skyObserver=new Astronomy.Observer(lat,lon,0);$('skyLocation').textContent=`${label} · ${lat.toFixed(3)}, ${lon.toFixed(3)}`;renderSky();}
async function loadWeatherForCoordinates(lat,lon,label){$('weatherStatus').textContent='Consultando previsão para sua localização…';$('weatherResult').hidden=true;try{const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m&hourly=temperature_2m,precipitation_probability,cloud_cover,weather_code&forecast_days=2&timezone=auto`;const r=await fetch(url);if(!r.ok)throw new Error('Previsão indisponível.');const d=await r.json(),c=d.current;if(!c||!d.hourly)throw new Error('Dados meteorológicos incompletos.');const clouds=c.cloud_cover??100,humidity=c.relative_humidity_2m??100,wind=c.wind_speed_10m??0,rain=c.precipitation??0,ri=d.hourly.time.findIndex(t=>new Date(t).getTime()>=new Date(c.time).getTime()),prob=ri>=0?(d.hourly.precipitation_probability[ri]??0):0,score=Math.max(0,Math.min(100,Math.round(100-clouds*.52-Math.max(0,humidity-65)*.28-Math.max(0,wind-15)*.9-prob*.32-rain*5))),grade=score>=90?'Excelente':score>=75?'Muito bom':score>=60?'Bom':score>=40?'Regular':'Ruim';$('weatherCity').textContent=label;$('weatherDesc').textContent=weatherCode(c.weather_code);$('weatherIcon').textContent=weatherIcon(c.weather_code);$('temperature').textContent=Math.round(c.temperature_2m)+'°';$('clouds').textContent=clouds+'%';$('humidity').textContent=humidity+'%';$('wind').textContent=Math.round(wind)+' km/h';$('rain').textContent=rain+' mm';$('rainChance').textContent=Math.round(prob)+'%';$('scoreText').textContent=score+'/100';$('scoreBar').style.width=score+'%';$('scoreGrade').textContent=`${grade} · estimativa meteorológica`;$('scoreAdvice').textContent='Estimativa meteorológica; transparência, poluição luminosa e brilho lunar podem alterar a observação.';const times=d.hourly.time,now=Date.now(),indices=times.map((t,i)=>({i,t:new Date(t).getTime()})).filter(x=>x.t>=now).slice(0,8);$('hourly').innerHTML=indices.map(x=>{const i=x.i;return `<div class="hour"><small>${new Date(times[i]).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small><span>${weatherIcon(d.hourly.weather_code[i])}</span><b>${Math.round(d.hourly.temperature_2m[i])}° · ${d.hourly.cloud_cover[i]}%</b></div>`}).join('');$('weatherResult').hidden=false;$('weatherStatus').textContent='Previsão meteorológica para as coordenadas do dispositivo.';}catch(e){$('weatherStatus').textContent=e.message||'Não foi possível consultar a previsão.';}}
$('geoLocate')?.addEventListener('click',()=>{if(!navigator.geolocation){$('skyLocation').textContent='Geolocalização não suportada neste navegador.';return;}$('skyLocation').textContent='Obtendo coordenadas do dispositivo…';navigator.geolocation.getCurrentPosition(pos=>{const {latitude,longitude}=pos.coords;setSkyLocation(latitude,longitude,'Minha localização');loadWeatherForCoordinates(latitude,longitude,'Minha localização');},err=>{$('skyLocation').textContent=err.code===1?'Permissão negada. Pesquise uma cidade acima.':'Não foi possível obter a localização. Pesquise uma cidade acima.';},{enableHighAccuracy:true,timeout:12000,maximumAge:300000});});
$('skyFilter')?.addEventListener('change',renderSky);$('equipmentFilter')?.addEventListener('change',renderSky);
setInterval(()=>{if(skyObserver)renderSky();},60000);

// Curiosidade diária determinística por data local; conteúdo editorial com fontes institucionais.
const FACTS=[
 ['Olhamos para o passado','A luz do Sol leva cerca de 8 minutos e 20 segundos para chegar à Terra. A luz de galáxias distantes pode viajar bilhões de anos antes de alcançar nossos telescópios.','NASA — Imagine the Universe','https://imagine.gsfc.nasa.gov/'],
 ['Júpiter tem uma família de luas','As quatro maiores luas de Júpiter — Io, Europa, Ganimedes e Calisto — foram observadas por Galileu em 1610. Cada uma possui características geológicas muito diferentes.','NASA — Jupiter','https://science.nasa.gov/jupiter/'],
 ['O Webb observa em infravermelho','O Telescópio Espacial James Webb foi projetado para observar principalmente no infravermelho, ajudando a estudar galáxias antigas, atmosferas de exoplanetas e regiões de formação estelar.','NASA — James Webb Space Telescope','https://science.nasa.gov/mission/webb/'],
 ['A Via Láctea é uma galáxia barrada','O Sol está localizado no disco da Via Láctea, a dezenas de milhares de anos-luz do centro galáctico. A galáxia contém centenas de bilhões de estrelas.','NASA — Milky Way','https://science.nasa.gov/universe/galaxies/'],
 ['Estrelas de nêutrons são extremas','O núcleo remanescente de algumas estrelas massivas pode ficar tão compacto que a matéria passa a ser dominada por nêutrons.','NASA — Neutron Stars','https://science.nasa.gov/universe/stars/neutron-stars/'],
 ['A Lua se afasta lentamente','A interação de marés faz a Lua se afastar da Terra em média alguns centímetros por ano, medida com refletores deixados por missões Apollo.','NASA — Moon Facts','https://science.nasa.gov/moon/facts/'],
 ['Andrômeda é nossa grande vizinha','A Galáxia de Andrômeda é a grande galáxia espiral mais próxima da Via Láctea e pertence ao mesmo Grupo Local.','NASA — Andromeda Galaxy','https://science.nasa.gov/universe/galaxies/']
];
function loadDailyFact(){const day=Math.floor(Date.now()/86400000),f=FACTS[((day%FACTS.length)+FACTS.length)%FACTS.length];$('factTitle').textContent=f[0];$('factText').textContent=f[1];$('factSource').textContent=`Fonte: ${f[2]}`;const share=`${f[0]}\n\n${f[1]}\n\nFonte: ${f[2]} — ${f[3]}\n\nQZ Cosmos Explorer`; $('shareWhatsApp').onclick=()=>window.open(`https://wa.me/?text=${encodeURIComponent(share)}`,'_blank','noopener');$('shareFact').onclick=async()=>{if(navigator.share){try{await navigator.share({title:f[0],text:share,url:f[3]});}catch(e){}}else if(navigator.clipboard){await navigator.clipboard.writeText(share);$('shareFact').textContent='TEXTO COPIADO';}};}
loadDailyFact();
$('makeFactCard')?.addEventListener('click',async()=>{const button=$('makeFactCard');button.disabled=true;button.textContent='GERANDO…';try{const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');ctx.fillStyle='#08090d';ctx.fillRect(0,0,1080,1350);const img=new Image();img.src='assets/nasa/webb-pilares-da-criacao.webp';await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});const scale=Math.max(1080/img.width,650/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(1080-w)/2,(650-h)/2,w,h);const gradient=ctx.createLinearGradient(0,600,0,1350);gradient.addColorStop(0,'rgba(8,9,13,0.15)');gradient.addColorStop(.22,'rgba(8,9,13,0.96)');gradient.addColorStop(1,'#08090d');ctx.fillStyle=gradient;ctx.fillRect(0,560,1080,790);ctx.fillStyle='#d8b96e';ctx.font='600 30px Arial';ctx.letterSpacing='8px';ctx.fillText('QZ COSMOS  /  CURIOSIDADE DO DIA',70,760);ctx.fillStyle='#f4f1e9';ctx.font='bold 58px Arial';let y=865;const wrap=(text,max)=>{const words=text.split(' '),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>max&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);return lines;};for(const line of wrap($('factTitle').textContent,930)){ctx.fillText(line,70,y);y+=72;}ctx.fillStyle='#c4c0c6';ctx.font='34px Arial';y+=28;for(const line of wrap($('factText').textContent,930)){ctx.fillText(line,70,y);y+=48;}ctx.fillStyle='#d8b96e';ctx.font='24px Arial';ctx.fillText($('factSource').textContent,70,1255);ctx.fillStyle='#8c8790';ctx.font='22px Arial';ctx.fillText('O INFINITO COMEÇA COM UM OLHAR.',70,1305);canvas.toBlob(blob=>{if(!blob)throw new Error('Não foi possível gerar a imagem.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qz-cosmos-curiosidade-4x5.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);},'image/png');button.textContent='CARTÃO GERADO';}catch(e){console.error(e);button.textContent='ERRO AO GERAR';}finally{button.disabled=false;setTimeout(()=>button.textContent='GERAR CARTÃO 4:5',2500);}});
$('universeSearch')?.addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase('pt-BR');document.querySelectorAll('.universe-section').forEach(sec=>{sec.hidden=!!q&&!(`${sec.dataset.topic} ${sec.textContent}`).toLocaleLowerCase('pt-BR').includes(q);});});
