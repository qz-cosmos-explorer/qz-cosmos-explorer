const $=id=>document.getElementById(id);
const routes=[...document.querySelectorAll('[data-route]')];
function route(){let id=location.hash.slice(1)||'home';if(!document.getElementById(id)?.classList.contains('page'))id='home';document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));routes.forEach(a=>a.classList.toggle('active',a.dataset.route===id));window.scrollTo({top:0,behavior:'smooth'});}
window.addEventListener('hashchange',route);route();

let deferredPrompt;
const installButton=$('installBtn');
const appIsInstalled=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
if(installButton&&!appIsInstalled())installButton.hidden=false;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(installButton)installButton.hidden=false;});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;if(installButton)installButton.hidden=true;});
installButton?.addEventListener('click',async()=>{
 if(deferredPrompt){
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt=null;
  if(appIsInstalled())installButton.hidden=true;
  return;
 }
 const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
 alert(isIOS?'Para instalar: toque em Compartilhar e depois em “Adicionar à Tela de Início”.':'Para instalar: abra o menu ⋮ do Chrome e escolha “Instalar app” ou “Adicionar à tela inicial”. Se a opção não aparecer, atualize a página e tente novamente.');
});
if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});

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

// Curiosidade diária determinística por data local; texto, imagem e cartão usam o mesmo tema.
const FACTS=[
 ['Olhamos para o passado','A luz do Sol leva cerca de 8 minutos e 20 segundos para chegar à Terra. A luz de galáxias distantes pode viajar bilhões de anos antes de alcançar nossos telescópios.','NASA — Imagine the Universe','https://imagine.gsfc.nasa.gov/','deep field galaxies NASA Hubble'],
 ['Júpiter tem uma família de luas','As quatro maiores luas de Júpiter — Io, Europa, Ganimedes e Calisto — foram observadas por Galileu em 1610. Cada uma possui características geológicas muito diferentes.','NASA — Jupiter','https://science.nasa.gov/jupiter/','Jupiter four Galilean moons Io Europa Ganymede Callisto NASA'],
 ['O Webb observa em infravermelho','O Telescópio Espacial James Webb foi projetado para observar principalmente no infravermelho, ajudando a estudar galáxias antigas, atmosferas de exoplanetas e regiões de formação estelar.','NASA — James Webb Space Telescope','https://science.nasa.gov/mission/webb/','James Webb Space Telescope infrared nebula NASA'],
 ['A Via Láctea é uma galáxia barrada','O Sol está localizado no disco da Via Láctea, a dezenas de milhares de anos-luz do centro galáctico. A galáxia contém centenas de bilhões de estrelas.','NASA — Milky Way','https://science.nasa.gov/universe/galaxies/','Milky Way barred spiral galaxy NASA'],
 ['Estrelas de nêutrons são extremas','O núcleo remanescente de algumas estrelas massivas pode ficar tão compacto que a matéria passa a ser dominada por nêutrons.','NASA — Neutron Stars','https://science.nasa.gov/universe/stars/neutron-stars/','neutron star pulsar NASA'],
 ['A Lua se afasta lentamente','A interação de marés faz a Lua se afastar da Terra em média alguns centímetros por ano, medida com refletores deixados por missões Apollo.','NASA — Moon Facts','https://science.nasa.gov/moon/facts/','NASA Moon full disk Apollo lunar surface'],
 ['Andrômeda é nossa grande vizinha','A Galáxia de Andrômeda é a grande galáxia espiral mais próxima da Via Láctea e pertence ao mesmo Grupo Local.','NASA — Andromeda Galaxy','https://science.nasa.gov/universe/galaxies/','Andromeda galaxy M31 NASA Hubble']
];
let dailyFactImageRequest=0;
async function loadDailyFactImage(f){
 const image=$('factImage');if(!image)return;
 const request=++dailyFactImageRequest;
 image.alt='Imagem relacionada: '+f[0];
 image.dataset.ready='false';
 try{
  const response=await fetch('https://images-api.nasa.gov/search?q='+encodeURIComponent(f[4])+'&media_type=image&page_size=30');
  if(!response.ok)throw new Error('NASA Image Library indisponível');
  const data=await response.json();
  if(request!==dailyFactImageRequest)return;
  const terms=f[4].toLowerCase().split(/\\s+/).filter(t=>t.length>3);
  const ranked=(data.collection?.items||[]).map(item=>{
   const title=(item.data?.[0]?.title||'').toLowerCase();
   const description=(item.data?.[0]?.description||'').toLowerCase();
   const score=terms.reduce((n,t)=>n+(title.includes(t)?3:description.includes(t)?1:0),0);
   return {url:item.links?.find(link=>link.rel==='preview'&&link.href)?.href,score,title};
  }).filter(item=>item.url).sort((x,y)=>y.score-x.score);
  if(!ranked.length)throw new Error('Nenhuma imagem relacionada encontrada');
  const candidate=ranked[0];
  await new Promise((resolve,reject)=>{
   image.onload=()=>{image.dataset.ready='true';resolve();};
   image.onerror=()=>reject(new Error('Falha ao carregar imagem'));
   image.src=candidate.url;
  });
  if(request===dailyFactImageRequest)image.alt=candidate.title||('Imagem relacionada: '+f[0]);
 }catch(error){
  if(request===dailyFactImageRequest){
   image.dataset.ready='false';image.alt='Imagem temática indisponível para: '+f[0];image.hidden=true;
  }
 }
}
function loadDailyFact(){
 const day=Math.floor(Date.now()/86400000),f=FACTS[((day%FACTS.length)+FACTS.length)%FACTS.length];
 const image=$('factImage');if(image)image.hidden=false;
 $('factTitle').textContent=f[0];$('factText').textContent=f[1];$('factSource').textContent=`Fonte: ${f[2]}`;
 loadDailyFactImage(f);
 const share=`${f[0]}\\n\\n${f[1]}\\n\\nFonte: ${f[2]} — ${f[3]}\\n\\nQZ Cosmos Explorer`;
 $('shareWhatsApp').onclick=()=>window.open(`https://wa.me/?text=${encodeURIComponent(share)}`,'_blank','noopener');
 $('shareFact').onclick=async()=>{if(navigator.share){try{await navigator.share({title:f[0],text:share,url:f[3]});}catch(e){}}else if(navigator.clipboard){await navigator.clipboard.writeText(share);$('shareFact').textContent='TEXTO COPIADO';}};
}
loadDailyFact();
$('makeFactCard')?.addEventListener('click',async()=>{const button=$('makeFactCard');button.disabled=true;button.textContent='GERANDO…';try{const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');ctx.fillStyle='#08090d';ctx.fillRect(0,0,1080,1350);const dailyImage=$('factImage');if(!dailyImage||dailyImage.hidden||dailyImage.dataset.ready!=='true')throw new Error('A imagem correspondente à curiosidade ainda não está disponível. Aguarde o carregamento e tente novamente.');const img=new Image();img.crossOrigin='anonymous';img.src=dailyImage.currentSrc||dailyImage.src;await new Promise((resolve,reject)=>{if(img.complete&&img.naturalWidth){resolve();return;}img.onload=resolve;img.onerror=reject;});const scale=Math.max(1080/img.width,650/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(1080-w)/2,(650-h)/2,w,h);const gradient=ctx.createLinearGradient(0,600,0,1350);gradient.addColorStop(0,'rgba(8,9,13,0.15)');gradient.addColorStop(.22,'rgba(8,9,13,0.96)');gradient.addColorStop(1,'#08090d');ctx.fillStyle=gradient;ctx.fillRect(0,560,1080,790);ctx.fillStyle='#d8b96e';ctx.font='600 30px Arial';ctx.letterSpacing='8px';ctx.fillText('QZ COSMOS  /  CURIOSIDADE DO DIA',70,760);ctx.fillStyle='#f4f1e9';ctx.font='bold 58px Arial';let y=865;const wrap=(text,max)=>{const words=text.split(' '),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>max&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);return lines;};for(const line of wrap($('factTitle').textContent,930)){ctx.fillText(line,70,y);y+=72;}ctx.fillStyle='#c4c0c6';ctx.font='34px Arial';y+=28;for(const line of wrap($('factText').textContent,930)){ctx.fillText(line,70,y);y+=48;}ctx.fillStyle='#d8b96e';ctx.font='24px Arial';ctx.fillText($('factSource').textContent,70,1255);ctx.fillStyle='#8c8790';ctx.font='22px Arial';ctx.fillText('O INFINITO COMEÇA COM UM OLHAR.',70,1305);canvas.toBlob(blob=>{if(!blob)throw new Error('Não foi possível gerar a imagem.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qz-cosmos-curiosidade-4x5.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);},'image/png');button.textContent='CARTÃO GERADO';}catch(e){console.error(e);button.textContent='ERRO AO GERAR';}finally{button.disabled=false;setTimeout(()=>button.textContent='GERAR CARTÃO 4:5',2500);}});

// Enciclopédia expandida QZ Cosmos — capítulos editoriais com imagens da NASA.
const UNIVERSE_LIBRARY=[
{category:'01 / SISTEMA SOLAR',name:'Sistema Solar',topics:[
{id:'sun',title:'O Sol',icon:'☼',search:'Sun NASA solar observatory',lead:'O Sol é a estrela que organiza gravitacionalmente nossa vizinhança cósmica e fornece quase toda a energia que sustenta os processos naturais da Terra.',sections:[['Uma estrela em atividade','O Sol é uma esfera de plasma, composta principalmente por hidrogênio e hélio. No núcleo, temperaturas e pressões extremas permitem a fusão nuclear: núcleos de hidrogênio se combinam para formar hélio, liberando energia. Essa energia atravessa lentamente o interior solar e, depois, alcança o espaço como luz e outras formas de radiação.'],['Camadas e atmosfera','Da região central para fora, distinguimos núcleo, zona radiativa, zona convectiva, fotosfera, cromosfera e coroa. A fotosfera é a camada que vemos como superfície brilhante. A coroa, muito mais quente, se estende pelo espaço e participa da formação do vento solar.'],['Ciclos e atividade','Manchas solares, erupções e ejeções de massa coronal revelam o campo magnético em constante transformação. A atividade varia em um ciclo médio de aproximadamente 11 anos e pode afetar satélites, comunicações e redes elétricas.']],facts:['Idade aproximada: 4,6 bilhões de anos','Diâmetro: cerca de 1,39 milhão de km','A luz leva aproximadamente 8 min e 20 s para chegar à Terra']},
{id:'rocky',title:'Planetas rochosos',icon:'◉',search:'Mercury Venus Earth Mars NASA planets',lead:'Mercúrio, Vênus, Terra e Marte são mundos terrestres: possuem superfícies sólidas, materiais rochosos e interiores diferenciados em camadas.',sections:[['Uma família de mundos sólidos','Os quatro planetas internos têm densidades relativamente altas e superfícies onde crateras, vulcões, montanhas, vales e planícies registram bilhões de anos de evolução. Todos possuem núcleo metálico, embora tamanho, composição e estado físico variem.'],['Quatro histórias diferentes','Mercúrio é pequeno e muito craterado; Vênus tem atmosfera extremamente densa e efeito estufa intenso; a Terra mantém água líquida estável na superfície e vida conhecida; Marte preserva sinais geológicos de um passado com água abundante.'],['Por que compará-los?','Estudar esses planetas ajuda a entender como distância da estrela, massa, atmosfera, campo magnético e atividade geológica moldam a evolução de um mundo. A comparação também orienta a busca por ambientes habitáveis fora da Terra.']],facts:['Mercúrio, Vênus, Terra e Marte','Todos orbitam relativamente perto do Sol','A Terra é o único mundo com vida confirmada']},
{id:'gas-giants',title:'Gigantes gasosos',icon:'♃',search:'Jupiter Saturn NASA gas giant planets',lead:'Júpiter e Saturno são gigantes dominados por hidrogênio e hélio. Não possuem uma superfície sólida definida como a da Terra.',sections:[['Atmosferas profundas','As camadas externas são compostas por gases sob pressões crescentes. Em profundidade, o hidrogênio pode assumir estados exóticos, incluindo hidrogênio metálico líquido, especialmente no interior de Júpiter.'],['Clima colossal','Júpiter apresenta faixas de nuvens, tempestades e a Grande Mancha Vermelha, um sistema de tempestade persistente. Saturno também possui ventos intensos e estruturas atmosféricas complexas, além de um sistema de anéis espetacular.'],['Sistemas de luas','Os dois planetas têm numerosas luas. Europa, em Júpiter, e Encélado, em Saturno, são alvos importantes na investigação de oceanos subterrâneos e ambientes potencialmente habitáveis.']],facts:['Júpiter é o maior planeta do Sistema Solar','Saturno tem anéis brilhantes compostos principalmente por partículas de gelo','Ambos possuem famílias numerosas de luas']},
{id:'ice-giants',title:'Gigantes de gelo',icon:'♆',search:'Uranus Neptune NASA ice giants',lead:'Urano e Netuno são mundos gigantes cuja composição interna inclui proporções importantes de água, amônia e metano em condições extremas.',sections:[['Por que “de gelo”?','O termo descreve os materiais voláteis que compõem grande parte do interior, não uma superfície congelada comum. Sob enormes pressões e temperaturas, esses compostos podem assumir estados físicos muito diferentes dos encontrados na Terra.'],['Urano: um mundo inclinado','Urano gira praticamente de lado em relação ao plano orbital. Essa inclinação extrema produz estações incomuns, cada uma durando muitos anos terrestres. Sua atmosfera contém metano, que contribui para a tonalidade azul-esverdeada.'],['Netuno: ventos extremos','Netuno é escuro, frio e muito distante do Sol. Apesar da baixa energia solar recebida, apresenta sistemas meteorológicos dinâmicos e ventos extremamente rápidos. Tritão, sua maior lua, possui atividade geológica e provável origem no Cinturão de Kuiper.']],facts:['Urano e Netuno','Netuno foi identificado matematicamente antes de sua observação','Tritão orbita Netuno em sentido retrógrado']},
{id:'dwarf-planets',title:'Planetas anões',icon:'◌',search:'Pluto Ceres dwarf planets NASA',lead:'Planetas anões orbitam o Sol e possuem gravidade suficiente para adquirir forma aproximadamente arredondada, mas não dominaram gravitacionalmente a região de sua órbita.',sections:[['Uma categoria própria','A classificação reconhecida pela União Astronômica Internacional inclui cinco planetas anões: Ceres, Plutão, Haumea, Makemake e Éris. A categoria não diminui a importância desses mundos; ela descreve suas características orbitais.'],['Plutão e o Cinturão de Kuiper','Plutão possui montanhas de gelo, planícies de nitrogênio congelado e uma atmosfera tênue. Sua grande lua Caronte forma, com ele, um sistema incomum no Cinturão de Kuiper.'],['Ceres e o Sistema Solar interno','Ceres fica no cinturão de asteroides entre Marte e Júpiter. A missão Dawn revelou um mundo complexo, com depósitos brilhantes de sais e evidências de atividade geológica.']],facts:['Cinco planetas anões oficialmente reconhecidos','Ceres está no cinturão de asteroides','Plutão foi visitado pela missão New Horizons em 2015']},
{id:'moons',title:'Luas e mundos oceânicos',icon:'☾',search:'Europa Enceladus Titan Moon NASA',lead:'As luas do Sistema Solar são mundos diversos: algumas têm vulcões, outras atmosferas densas, oceanos subterrâneos ou paisagens esculpidas por gelo.',sections:[['Mais do que satélites','A Lua terrestre é apenas um exemplo. Io tem vulcanismo intenso; Europa pode abrigar um oceano sob sua crosta; Titã possui lagos e rios de hidrocarbonetos; Encélado lança plumas de água e gelo ao espaço.'],['Oceanos escondidos','Em algumas luas, o aquecimento por forças de maré pode manter água líquida sob camadas de gelo. Esses ambientes são investigados porque água, química e fontes de energia são ingredientes relevantes para a habitabilidade.'],['Próximas explorações','Missões como Europa Clipper e Dragonfly foram concebidas para aprofundar o estudo de ambientes que desafiam a ideia de que mundos habitáveis precisam ser parecidos com a Terra.']],facts:['Titã possui lagos de metano e etano','Europa e Encélado são alvos prioritários de astrobiologia','Io é o corpo mais vulcanicamente ativo conhecido']}]},
{category:'02 / ESTRELAS E EVOLUÇÃO',name:'Estrelas',topics:[
{id:'star-birth',title:'Nascimento das estrelas',icon:'✧',search:'star formation nebula NASA Hubble',lead:'Estrelas nascem em nuvens frias de gás e poeira. A gravidade reúne material, forma núcleos densos e inicia uma longa transformação até o nascimento de uma estrela.',sections:[['Nuvens moleculares','Regiões frias e densas do meio interestelar podem colapsar quando a gravidade supera a pressão interna. Turbulência, campos magnéticos e ondas de choque influenciam onde e como esse colapso acontece.'],['Protoestrela e disco','O material forma uma protoestrela cercada por um disco de gás e poeira. Parte do material cai sobre a estrela; outra parte pode alimentar jatos e ventos. Nos discos, planetas podem começar a se formar.'],['O início da fusão','Quando o núcleo alcança condições suficientes, a fusão do hidrogênio começa e a estrela entra na sequência principal. A pressão gerada pela energia nuclear passa a equilibrar a gravidade.']],facts:['Estrelas podem nascer em grupos e aglomerados','A Nebulosa de Órion é uma região de formação estelar próxima','Discos protoplanetários são berçários de sistemas planetários']},
{id:'stellar-life',title:'Vida e morte das estrelas',icon:'✹',search:'stellar evolution stars NASA red giant white dwarf',lead:'A massa inicial é o principal fator que determina como uma estrela evolui e qual remanescente deixa para trás.',sections:[['Equilíbrio estelar','Durante a maior parte da vida, a estrela mantém um equilíbrio entre gravidade, que comprime, e pressão interna, sustentada pela energia produzida no núcleo. A duração dessa fase depende fortemente da massa.'],['Estrelas como o Sol','Quando o hidrogênio central se esgota, estrelas de massa baixa ou intermediária se expandem e tornam-se gigantes vermelhas. Depois ejetam camadas externas e deixam um núcleo quente: uma anã branca.'],['Estrelas massivas','Estrelas muito mais massivas consomem combustível rapidamente, fundem elementos em etapas e podem terminar em colapso do núcleo, supernova e formação de estrela de nêutrons ou buraco negro.']],facts:['Estrelas mais massivas vivem menos tempo','O Sol deverá terminar como uma anã branca','Elementos pesados são produzidos por diferentes processos estelares e explosivos']},
{id:'supernova',title:'Supernovas',icon:'💥',search:'supernova remnant NASA Chandra',lead:'Uma supernova é uma explosão estelar extremamente energética. Ela pode marcar o fim de uma estrela massiva ou a destruição de uma anã branca em um sistema binário.',sections:[['Colapso do núcleo','Em estrelas massivas, a fusão deixa de sustentar o núcleo contra a gravidade. O núcleo colapsa rapidamente, enquanto as camadas externas podem ser lançadas ao espaço.'],['Supernovas termonucleares','Em certos sistemas binários, uma anã branca pode acumular matéria ou participar de uma fusão. A ignição descontrolada da fusão do carbono pode destruir a estrela. Esses eventos são importantes para medir distâncias cósmicas.'],['O legado da explosão','O material ejetado enriquece o meio interestelar com elementos químicos e pode comprimir nuvens próximas, influenciando futuras gerações de estrelas e planetas. O remanescente pode conter uma estrela de nêutrons ou um buraco negro.']],facts:['Uma supernova pode brilhar tanto quanto uma galáxia por um período','Remanescentes expandem-se por milhares de anos','Supernovas ajudam a dispersar elementos químicos pelo cosmos']},
{id:'neutron-stars',title:'Estrelas de nêutrons e pulsares',icon:'◉',search:'neutron star pulsar NASA',lead:'Quando o núcleo de uma estrela massiva colapsa, pode restar um objeto extraordinariamente compacto, composto em grande parte por matéria rica em nêutrons.',sections:[['Densidade extrema','Uma estrela de nêutrons concentra massa comparável à do Sol em uma esfera com apenas dezenas de quilômetros de diâmetro. A matéria está em condições que não podem ser reproduzidas em laboratórios terrestres.'],['Pulsares','Se a estrela gira rapidamente e emite feixes de radiação alinhados de modo adequado, esses feixes podem varrer nossa linha de visão como um farol. Detectamos pulsos regulares de rádio, raios X ou outras radiações.'],['Estrelas em colisão','A fusão de duas estrelas de nêutrons pode produzir ondas gravitacionais e uma explosão chamada quilonova, criando e espalhando elementos pesados, como parte do ouro e da platina do Universo.']],facts:['Diâmetro típico: cerca de 20 km','Uma colher de chá de matéria teria massa colossal','Pulsares podem girar centenas de vezes por segundo']}]},
{category:'03 / GALÁXIAS E ESTRUTURAS',name:'Galáxias',topics:[
{id:'milky-way',title:'Via Láctea',icon:'🌌',search:'Milky Way galaxy NASA illustration',lead:'A Via Láctea é a galáxia que abriga o Sol. Vista de dentro, aparece no céu como uma faixa luminosa formada por incontáveis estrelas, gás e poeira.',sections:[['Uma espiral barrada','A Via Láctea possui um disco com braços espirais, uma barra central, bojo e halo. O Sol está em uma região do disco chamada Braço Local, a dezenas de milhares de anos-luz do centro.'],['O centro galáctico','No núcleo existe Sagittarius A*, um buraco negro supermassivo com milhões de massas solares. Estrelas próximas orbitam essa região, permitindo estudar a gravidade em condições extremas.'],['Uma galáxia em movimento','A Via Láctea faz parte do Grupo Local e interage gravitacionalmente com Andrômeda e outras galáxias. Em escalas de bilhões de anos, essas interações podem alterar profundamente sua estrutura.']],facts:['Diâmetro do disco: aproximadamente 100 mil anos-luz','O Sol leva cerca de 230 milhões de anos para orbitar o centro galáctico','Contém centenas de bilhões de estrelas']},
{id:'galaxy-types',title:'Tipos de galáxias',icon:'✺',search:'spiral elliptical irregular galaxies NASA Hubble',lead:'Galáxias apresentam diferentes formas e histórias. Sua aparência registra processos de formação, colisões, formação estelar e evolução gravitacional.',sections:[['Espirais e espirais barradas','Possuem discos, braços e regiões de formação estelar. A barra central é uma estrutura alongada de estrelas que pode influenciar o transporte de gás em direção às regiões internas.'],['Elípticas','Variam de quase esféricas a muito alongadas. Em geral, apresentam pouco gás frio e menor formação estelar recente, embora suas histórias possam envolver grandes fusões.'],['Irregulares e interações','Não exibem uma estrutura simétrica simples. Interações gravitacionais podem deformar galáxias, produzir caudas de maré e desencadear surtos de formação estelar.']],facts:['A forma não revela sozinha toda a história de uma galáxia','Colisões galácticas são comuns em escalas cósmicas','A classificação morfológica é uma ferramenta, não uma explicação completa']},
{id:'andromeda',title:'Galáxia de Andrômeda',icon:'◎',search:'Andromeda galaxy M31 NASA',lead:'Andrômeda, também conhecida como M31, é uma grande galáxia espiral vizinha da Via Láctea e um dos objetos extragalácticos mais distantes visíveis a olho nu em céus escuros.',sections:[['Uma vizinha colossal','Andrômeda está a cerca de 2,5 milhões de anos-luz. Sua luz começou a viagem até nós muito antes da existência da humanidade moderna.'],['O Grupo Local','Junto com a Via Láctea, a Galáxia do Triângulo e muitas galáxias menores, Andrômeda integra o Grupo Local, uma associação gravitacional de galáxias.'],['Interação futura','A Via Láctea e Andrômeda aproximam-se devido à gravidade. O encontro e a evolução posterior ocorrerão ao longo de bilhões de anos; estrelas individuais provavelmente não colidirão diretamente, devido às enormes distâncias entre elas.']],facts:['Distância: aproximadamente 2,5 milhões de anos-luz','Também chamada M31','Possui galáxias satélites, incluindo M32 e M110']}]},
{category:'04 / NEBULOSAS E MEIO INTERESTELAR',name:'Nebulosas',topics:[
{id:'emission-nebula',title:'Nebulosas de emissão',icon:'✧',search:'Orion Nebula NASA Hubble emission nebula',lead:'Nebulosas de emissão são nuvens de gás cujo brilho é produzido quando átomos ionizados recebem energia de estrelas quentes e depois emitem luz em comprimentos de onda característicos.',sections:[['Como brilham','A radiação ultravioleta de estrelas jovens remove elétrons dos átomos. Quando elétrons se recombinam ou mudam de nível de energia, o gás emite luz. O hidrogênio produz, entre outras linhas, a conhecida emissão avermelhada H-alfa.'],['Berçários estelares','Muitas nebulosas de emissão estão associadas a regiões onde estrelas se formaram recentemente. Radiação e ventos dessas estrelas esculpem cavidades, pilares e frentes de ionização.'],['Exemplos famosos','A Nebulosa de Órion é uma região de formação estelar próxima e muito estudada. A Nebulosa da Carina abriga estruturas gigantescas moldadas por estrelas massivas.']],facts:['A cor depende da composição, ionização e filtros usados','Órion é visível a olho nu em boas condições','Gás e poeira podem coexistir na mesma região']},
{id:'reflection-nebula',title:'Nebulosas de reflexão',icon:'◌',search:'reflection nebula Pleiades NASA',lead:'Nebulosas de reflexão não brilham principalmente por emissão própria: elas espalham a luz de estrelas próximas, iluminando nuvens de poeira.',sections:[['Espalhamento da luz','Grãos de poeira desviam a luz estelar. Comprimentos de onda azuis costumam ser espalhados com maior eficiência, o que ajuda a explicar a tonalidade azulada de muitas nebulosas de reflexão.'],['Poeira como protagonista','A poeira interestelar é formada por partículas minúsculas de silicatos, carbono e outros materiais. Ela absorve, espalha e reemite radiação, influenciando a aparência das regiões de formação estelar.'],['Um exemplo conhecido','As Plêiades são cercadas por nebulosidade de reflexão, visível em fotografias de longa exposição. A nuvem não é necessariamente o material original do aglomerado: as estrelas podem estar atravessando uma região de poeira.']],facts:['Muitas aparecem azuladas em imagens','Não exigem que o gás esteja fortemente ionizado','A poeira também bloqueia e avermelha a luz']},
{id:'planetary-nebula',title:'Nebulosas planetárias',icon:'◎',search:'planetary nebula Ring Nebula NASA Webb',lead:'Apesar do nome, nebulosas planetárias não têm relação direta com planetas. São estruturas de gás ejetadas por estrelas de massa baixa ou intermediária em fases avançadas da evolução.',sections:[['O fim de uma estrela como o Sol','Ao evoluir para gigante vermelha, a estrela perde suas camadas externas. O núcleo quente remanescente ilumina esse gás, formando uma estrutura brilhante e frequentemente complexa.'],['Formas e estruturas','Anéis, bolhas, jatos e lóbulos podem surgir por ventos estelares, campos magnéticos e interação com estrelas companheiras. A forma observada depende também da perspectiva.'],['O destino final','O gás se dispersa pelo espaço e a estrela central esfria lentamente como anã branca. O material ejetado pode enriquecer futuras nuvens interestelares.']],facts:['Fase relativamente breve em termos astronômicos','A Nebulosa do Anel é um exemplo famoso','O nome surgiu por sua aparência em telescópios antigos']},
{id:'supernova-remnants',title:'Remanescentes de supernova',icon:'✹',search:'Crab Nebula supernova remnant NASA Chandra',lead:'Depois de uma supernova, o material ejetado continua expandindo-se e interagindo com o ambiente. O resultado é uma estrutura chamada remanescente de supernova.',sections:[['Uma onda em expansão','A matéria lançada pela explosão atravessa o meio interestelar, formando ondas de choque que aquecem gás e aceleram partículas. O remanescente pode emitir luz visível, rádio, raios X e raios gama.'],['Laboratórios naturais','Essas estruturas permitem estudar física de plasmas, campos magnéticos, aceleração de partículas e enriquecimento químico do meio interestelar.'],['A Nebulosa do Caranguejo','O Caranguejo é o remanescente de uma supernova observada em 1054. Em seu centro existe um pulsar que injeta energia na nebulosa.']],facts:['O remanescente pode durar milhares de anos','A emissão depende da interação com o ambiente','O Caranguejo contém um pulsar central']}]},
{category:'05 / FENÔMENOS E FRONTEIRAS DA FÍSICA',name:'Fenômenos extremos',topics:[
{id:'black-holes',title:'Buracos negros',icon:'◉',search:'black hole Event Horizon Telescope NASA',lead:'Um buraco negro é uma região do espaço-tempo cuja gravidade é tão intensa que, dentro do horizonte de eventos, nada pode escapar para o exterior — nem mesmo a luz.',sections:[['Horizonte de eventos','O horizonte marca uma fronteira causal, não uma superfície sólida. Para um observador distante, a região interna não pode enviar sinais que retornem ao exterior. O tamanho do horizonte depende da massa e de outras propriedades do buraco negro.'],['Como os detectamos','Buracos negros podem ser identificados pelos efeitos sobre estrelas e gás ao redor. Discos de acreção aquecidos emitem radiação intensa; jatos podem ser lançados em algumas condições. Ondas gravitacionais revelam fusões de objetos compactos.'],['Tipos e escalas','Buracos negros de massa estelar surgem do colapso de estrelas massivas. Buracos negros supermassivos, com milhões ou bilhões de massas solares, habitam centros de muitas galáxias. A origem dos buracos negros intermediários continua em investigação.'],['O que não são','Eles não são aspiradores cósmicos que sugam tudo à distância. Se o Sol fosse substituído por um buraco negro com a mesma massa, a órbita da Terra permaneceria praticamente a mesma; o problema seria a perda da luz e do calor solares.']],facts:['O horizonte de eventos não é uma superfície material','Sagittarius A* é o buraco negro supermassivo no centro da Via Láctea','A primeira imagem de uma sombra de buraco negro foi divulgada em 2019']},
{id:'gravitational-waves',title:'Ondas gravitacionais',icon:'〰',search:'gravitational waves LIGO NASA illustration',lead:'Ondas gravitacionais são ondulações no espaço-tempo produzidas por movimentos acelerados de massas, especialmente sistemas compactos como pares de buracos negros e estrelas de nêutrons.',sections:[['Uma previsão de Einstein','A relatividade geral descreve a gravidade como curvatura do espaço-tempo. Em determinadas situações, mudanças nessa curvatura propagam-se para longe como ondas à velocidade da luz.'],['Como são medidas','Detectores como LIGO e Virgo usam interferometria a laser para medir variações minúsculas nas distâncias entre espelhos. O sinal é extremamente fraco quando chega à Terra.'],['Uma nova astronomia','A detecção de ondas gravitacionais permite observar eventos que podem ser difíceis de estudar apenas com luz. A fusão de estrelas de nêutrons também foi observada por telescópios em diferentes faixas do espectro.']],facts:['Primeira detecção direta anunciada em 2016','Ondas gravitacionais viajam à velocidade da luz','Abrem uma janela complementar à astronomia tradicional']},
{id:'dark-matter',title:'Matéria escura',icon:'✦',search:'dark matter galaxy cluster NASA Chandra',lead:'Matéria escura é o nome dado a uma componente que não emite nem absorve luz de forma detectável, mas cuja gravidade influencia o movimento e a estrutura do Universo.',sections:[['As evidências','Curvas de rotação de galáxias, lentes gravitacionais, dinâmica de aglomerados e padrões da radiação cósmica de fundo indicam que a matéria visível sozinha não explica a gravidade observada.'],['O que sabemos e o que falta','A matéria escura parece interagir gravitacionalmente e participar da formação de estruturas cósmicas. Sua natureza microscópica permanece desconhecida: diversas partículas hipotéticas são investigadas.'],['Não confundir com energia escura','Matéria escura favorece a atração gravitacional e o crescimento de estruturas. Energia escura é o nome dado ao componente associado à expansão acelerada do Universo. São problemas científicos distintos.']],facts:['Não foi observada diretamente em laboratório','Mapas de lentes gravitacionais ajudam a inferir sua distribuição','A natureza física continua sendo um dos grandes enigmas da cosmologia']},
{id:'exoplanets',title:'Exoplanetas',icon:'⊕',search:'exoplanet artist concept NASA',lead:'Exoplanetas são planetas que orbitam outras estrelas. Já conhecemos milhares, com grande diversidade de tamanhos, órbitas, temperaturas e composições.',sections:[['Como encontrar planetas distantes','O método de trânsito mede pequenas quedas no brilho de uma estrela quando um planeta passa à sua frente. A velocidade radial detecta o movimento da estrela causado pela gravidade do planeta. Imagens diretas e microlentes também contribuem.'],['Mundos muito diferentes','Há gigantes gasosos muito próximos de suas estrelas, planetas rochosos, mundos cobertos por oceanos hipotéticos e sistemas compactos com vários planetas. A diversidade desafia modelos simples de formação planetária.'],['Habitabilidade','A zona habitável indica regiões onde água líquida poderia existir na superfície sob condições adequadas, mas não garante vida. Atmosfera, atividade estelar, composição e história geológica são fundamentais.']],facts:['O primeiro exoplaneta confirmado em torno de uma estrela semelhante ao Sol foi anunciado em 1995','Trânsito e velocidade radial são métodos fundamentais','Encontrar sinais de vida exige evidências robustas e múltiplas linhas de investigação']}]},
{category:'06 / EXPLORAÇÃO E OBSERVATÓRIOS',name:'Exploração espacial',topics:[
{id:'james-webb',title:'Telescópio James Webb',icon:'✧',search:'James Webb Space Telescope NASA deep field',lead:'O James Webb Space Telescope observa principalmente no infravermelho. Seu espelho segmentado e instrumentos sensíveis permitem estudar galáxias distantes, formação estelar e atmosferas de exoplanetas.',sections:[['Por que infravermelho?','A expansão do Universo desloca a luz de galáxias muito distantes para comprimentos de onda maiores. O infravermelho também atravessa parte da poeira que obscurece regiões de formação estelar.'],['Espelho e instrumentos','O espelho primário possui 6,5 metros de diâmetro e é formado por 18 segmentos. Os instrumentos realizam imagens e espectroscopia, permitindo analisar composição, temperatura e movimento.'],['Um observatório no espaço','O Webb opera próximo ao ponto de Lagrange Sol-Terra L2, a cerca de 1,5 milhão de quilômetros da Terra, protegido por um grande escudo solar que mantém os instrumentos frios.']],facts:['Lançamento: dezembro de 2021','Espelho primário: 6,5 metros','Observa principalmente no infravermelho']},
{id:'hubble',title:'Telescópio Hubble',icon:'◎',search:'Hubble Space Telescope NASA galaxies nebula',lead:'O Hubble é um observatório espacial que transformou a astronomia moderna com imagens de alta resolução e medições precisas em luz ultravioleta, visível e parte do infravermelho próximo.',sections:[['Uma janela acima da atmosfera','Fora da atmosfera terrestre, o Hubble evita grande parte da turbulência e da absorção atmosférica, permitindo observações nítidas e estáveis.'],['Descobertas e legado','O observatório ajudou a medir a expansão do Universo, estudar galáxias em diferentes épocas, investigar atmosferas planetárias e revelar regiões de nascimento e morte estelar.'],['Uma missão longeva','Lançado em 1990, recebeu missões de manutenção realizadas por astronautas do ônibus espacial. Continua sendo um dos observatórios mais produtivos da história.']],facts:['Lançamento: abril de 1990','Espelho primário: 2,4 metros','Observa desde o ultravioleta até o infravermelho próximo']},
{id:'voyager',title:'Voyager 1 e 2',icon:'⌁',search:'Voyager spacecraft NASA Jupiter Saturn interstellar',lead:'As sondas Voyager foram lançadas em 1977 para explorar os planetas gigantes. Hoje, Voyager 1 e Voyager 2 viajam pelo espaço interestelar, além da heliosfera.',sections:[['Uma oportunidade rara','Uma configuração orbital favorável permitiu que as sondas visitassem vários planetas gigantes. Voyager 1 estudou Júpiter e Saturno; Voyager 2 também visitou Urano e Netuno.'],['Além da influência solar','As sondas atravessaram a heliopausa, fronteira onde o vento solar encontra o meio interestelar. Elas continuam enviando dados limitados sobre o ambiente distante, apesar da enorme distância e da energia cada vez menor.'],['Uma mensagem da humanidade','Cada sonda leva um Disco de Ouro com sons, imagens e mensagens selecionadas para representar aspectos da Terra e da humanidade.']],facts:['Lançamento: 1977','Voyager 1 foi a primeira sonda a entrar no espaço interestelar','Os sinais de rádio levam muitas horas para chegar à Terra']}]}
];
const universeTopics=$('universeTopics'),universeDialog=$('universeDialog');
let universeFlat=[];
function renderUniverseLibrary(query=''){
 const q=query.trim().toLocaleLowerCase('pt-BR');universeFlat=UNIVERSE_LIBRARY.flatMap(group=>group.topics);
 universeTopics.innerHTML='';
 UNIVERSE_LIBRARY.forEach(group=>{
  const matches=group.topics.filter(t=>!q||[group.name,group.category,t.title,t.lead,t.search,...t.sections.flat()].join(' ').toLocaleLowerCase('pt-BR').includes(q));
  if(!matches.length)return;
  const section=document.createElement('section');section.className='universe-topic-group';
  const heading=document.createElement('div');heading.className='universe-topic-heading';heading.innerHTML='<span></span><h2></h2><small></small>';heading.querySelector('span').textContent=group.category;heading.querySelector('h2').textContent=group.name;heading.querySelector('small').textContent=matches.length+' capítulos';section.appendChild(heading);
  const grid=document.createElement('div');grid.className='universe-topic-grid';
  matches.forEach(topic=>{const button=document.createElement('button');button.type='button';button.className='universe-topic-card';button.dataset.topicId=topic.id;button.innerHTML='<span class="universe-topic-icon"></span><span class="universe-topic-copy"><b></b><small></small></span><span class="universe-topic-arrow">↗</span>';button.querySelector('.universe-topic-icon').textContent=topic.icon;button.querySelector('b').textContent=topic.title;button.querySelector('small').textContent=topic.lead;grid.appendChild(button);});
  section.appendChild(grid);universeTopics.appendChild(section);
 });
}
let universeImageRequest=0;
function openUniverseArticle(id){
 const topic=universeFlat.find(t=>t.id===id);if(!topic)return;
 const requestId=++universeImageRequest;
 $('universeArticleCategory').textContent=UNIVERSE_LIBRARY.find(g=>g.topics.some(t=>t.id===id))?.category||'ENCICLOPÉDIA QZ COSMOS';
 $('universeArticleTitle').textContent=topic.title;$('universeArticleLead').textContent=topic.lead;
 const body=$('universeArticleBody');body.innerHTML='';
 topic.sections.forEach(([heading,paragraph])=>{const section=document.createElement('section');const h=document.createElement('h3');h.textContent=heading;const p=document.createElement('p');p.textContent=paragraph;section.append(h,p);body.appendChild(section);});
 const facts=$('universeArticleFacts');facts.innerHTML='';topic.facts.forEach(f=>{const item=document.createElement('div');item.className='universe-fact';item.textContent=f;facts.appendChild(item);});
 const image=$('universeDialogImage'),fallback=$('universeImageFallback'),pair=$('universePlanetPair');
 image.hidden=true;image.removeAttribute('src');image.onload=null;image.onerror=null;
 fallback.hidden=false;fallback.style.display='';pair.hidden=true;pair.style.display='';pair.innerHTML='';pair.className='universe-planet-pair';
 $('universeImageCredit').textContent='PREPARANDO IMAGEM…';
 $('universePrev').disabled=universeFlat.indexOf(topic)===0;$('universeNext').disabled=universeFlat.indexOf(topic)===universeFlat.length-1;
 if(!universeDialog.open){
   try{universeDialog.showModal();}
   catch{universeDialog.setAttribute('open','');}
  }
 const galleries={
  'gas-giants':[
   {name:'Júpiter',kind:'jupiter',query:'Jupiter planet NASA Juno full disk'},
   {name:'Saturno',kind:'saturn',query:'Saturn planet NASA Cassini full disk'}
  ],
  'ice-giants':[
   {name:'Urano',kind:'uranus',query:'Uranus planet NASA Voyager 2 image'},
   {name:'Netuno',kind:'neptune',query:'Neptune planet NASA Voyager 2 image'}
  ],
  'dwarf-planets':[
   {name:'Ceres',kind:'ceres',query:'Ceres dwarf planet NASA Dawn spacecraft'},
   {name:'Plutão',kind:'pluto',query:'Pluto dwarf planet NASA New Horizons'},
   {name:'Haumea',kind:'haumea',query:'Haumea dwarf planet NASA artist illustration'},
   {name:'Makemake',kind:'makemake',query:'Makemake dwarf planet NASA artist illustration'},
   {name:'Éris',kind:'eris',query:'Eris dwarf planet NASA artist illustration'}
  ]
 };
 const gallery=galleries[topic.id];
 if(gallery){
  fallback.hidden=true;fallback.style.display='none';pair.hidden=false;pair.style.display='grid';pair.style.visibility='visible';
  pair.classList.toggle('universe-dwarf-gallery',topic.id==='dwarf-planets');
  const usedImageUrls=new Set();
  gallery.forEach(planet=>{
   const figure=document.createElement('figure');figure.className='universe-planet-figure';
   const image=document.createElement('img');image.className='universe-planet-photo';image.alt='Imagem de '+planet.name+' no espaço';image.loading='eager';image.decoding='async';image.hidden=true;
   const orb=document.createElement('div');orb.className='universe-planet-orb '+planet.kind;orb.hidden=false;orb.style.display='block';orb.setAttribute('role','img');orb.setAttribute('aria-label','Representação ilustrativa de '+planet.name);
   const caption=document.createElement('figcaption');caption.textContent=planet.name;
   figure.append(image,orb,caption);pair.append(figure);
   let imageCandidates=[];let imageCandidateIndex=0;
   const tryNextPlanetImage=()=>{
    if(requestId!==universeImageRequest)return;
    if(imageCandidateIndex>=imageCandidates.length){image.hidden=true;orb.hidden=false;return;}
    const url=imageCandidates[imageCandidateIndex++];
    usedImageUrls.add(url);image.hidden=true;image.src=url;
   };
   image.addEventListener('load',()=>{if(requestId!==universeImageRequest)return;image.hidden=false;orb.hidden=true;});
   image.addEventListener('error',tryNextPlanetImage);
   fetch('https://images-api.nasa.gov/search?q='+encodeURIComponent(planet.query)+'&media_type=image&page_size=50')
    .then(response=>{if(!response.ok)throw new Error('NASA image search unavailable');return response.json();})
    .then(async data=>{
     if(requestId!==universeImageRequest)return;
     const items=data.collection?.items||[];
     const imageItems=items.filter(item=>item.data?.[0]?.media_type==='image').slice(0,18);
     const resolved=await Promise.all(imageItems.map(async item=>{
      const previews=(item.links||[]).filter(link=>link.href&&link.rel==='preview').map(link=>link.href);
      if(previews.length)return previews;
      if(!item.href)return [];
      try{
       const assetResponse=await fetch(item.href);
       if(!assetResponse.ok)return [];
       const files=await assetResponse.json();
       return (Array.isArray(files)?files:[]).filter(url=>typeof url==='string'&&/\.(jpg|jpeg|png|webp)(\?|$)/i.test(url));
      }catch{return [];}
     }));
     imageCandidates=resolved.flat().filter((url,index,all)=>!usedImageUrls.has(url)&&all.indexOf(url)===index);
     tryNextPlanetImage();
    })
    .catch(()=>{if(requestId===universeImageRequest){image.hidden=true;orb.hidden=false;}});
  });

  $('universeImageCredit').textContent='ACERVO DE IMAGENS NASA · QZ COSMOS';
  return;
 }
 fetch('https://images-api.nasa.gov/search?q='+encodeURIComponent(topic.search)+'&media_type=image&page_size=12')
  .then(r=>{if(!r.ok)throw new Error('NASA image search unavailable');return r.json();})
  .then(data=>{
   if(requestId!==universeImageRequest)return;
   const items=data.collection?.items||[];
   const item=items.find(x=>x.links?.some(l=>l.rel==='preview'&&l.href)&&x.data?.[0]?.media_type==='image');
   const url=item?.links?.find(l=>l.rel==='preview'&&l.href)?.href;
   if(!url)throw new Error('No NASA image');
   image.onload=()=>{if(requestId!==universeImageRequest)return;image.hidden=false;fallback.hidden=true;};
   image.onerror=()=>{if(requestId!==universeImageRequest)return;image.hidden=true;fallback.hidden=false;$('universeImageCredit').textContent='IMAGEM INDISPONÍVEL';};
   image.src=url;$('universeImageCredit').textContent='ACERVO NASA · '+(item.data?.[0]?.title||'IMAGEM ASTRONÔMICA');
  })
  .catch(()=>{if(requestId!==universeImageRequest)return;$('universeImageCredit').textContent='IMAGEM DO ACERVO INDISPONÍVEL';});
}
$('universeClose')?.addEventListener('click',()=>universeDialog.close());
universeDialog?.addEventListener('click',e=>{if(e.target===universeDialog)universeDialog.close();});
$('universePrev')?.addEventListener('click',()=>{const title=$('universeArticleTitle').textContent;const i=universeFlat.findIndex(t=>t.title===title);if(i>0)openUniverseArticle(universeFlat[i-1].id);});
$('universeNext')?.addEventListener('click',()=>{const title=$('universeArticleTitle').textContent;const i=universeFlat.findIndex(t=>t.title===title);if(i>=0&&i<universeFlat.length-1)openUniverseArticle(universeFlat[i+1].id);});
$('universeSearch')?.addEventListener('input',e=>renderUniverseLibrary(e.target.value));
renderUniverseLibrary();
 // Delegação de eventos: mantém a abertura dos artigos após filtros e novas renderizações.
 universeTopics?.addEventListener('click',event=>{
  const card=event.target.closest('.universe-topic-card[data-topic-id]');
  if(card)openUniverseArticle(card.dataset.topicId);
 });


/* QZ COSMOS — Simulador interativo de ambientes extraterrestres */
(()=>{
 const root=document.getElementById('survivalDestinations');if(!root)return;
 const worlds=[
 {id:'moon',name:'Lua',kind:'moon',type:'Satélite natural',group:'moon',temp:'−20 °C*',gravity:'1,62 m/s²',air:'Vácuo',surface:'Rochosa',pressure:'Praticamente zero',hazards:['Sem oxigênio respirável','Vácuo e variações térmicas','Radiação e micrometeoritos'],intro:'Um mundo sem atmosfera significativa, com poeira fina, crateras e extremos térmicos.',scene:'Superfície lunar',note:'*A temperatura varia enormemente conforme iluminação e local. O valor é apenas uma referência ambiental.'},
 {id:'mars',name:'Marte',kind:'mars',type:'Planeta rochoso',group:'planet',temp:'−65 °C',gravity:'3,71 m/s²',air:'CO₂ (95%)',surface:'Rochosa',pressure:'~0,6% da terrestre',hazards:['Atmosfera irrespirável e muito rarefeita','Frio intenso e poeira','Radiação na superfície'],intro:'Um deserto frio, com atmosfera muito fina de dióxido de carbono e paisagens avermelhadas.',scene:'Planícies de Marte',note:'A temperatura média é aproximada; valores locais e sazonais variam bastante.'},
 {id:'venus',name:'Vênus',kind:'venus',type:'Planeta rochoso',group:'planet',temp:'~465 °C',gravity:'8,87 m/s²',air:'CO₂ + nuvens de ácido sulfúrico',surface:'Rochosa',pressure:'~92 vezes a terrestre',hazards:['Calor capaz de destruir equipamentos comuns','Pressão esmagadora','Atmosfera corrosiva e sem oxigênio'],intro:'Um planeta de superfície extremamente quente, pressão esmagadora e atmosfera dominada por dióxido de carbono.',scene:'Planícies vulcânicas de Vênus',note:'A superfície de Vênus é hostil até para sondas robóticas; um traje espacial convencional não seria suficiente.'},
 {id:'mercury',name:'Mercúrio',kind:'mercury',type:'Planeta rochoso',group:'planet',temp:'−180 a 430 °C',gravity:'3,70 m/s²',air:'Exosfera extremamente tênue',surface:'Rochosa',pressure:'Quase vácuo',hazards:['Vácuo e ausência de ar respirável','Variação térmica extrema','Radiação solar intensa'],intro:'Um mundo craterado muito próximo do Sol, com dias escaldantes e noites extremamente frias.',scene:'Terreno craterado de Mercúrio',note:'Temperaturas variam com latitude, horário local e condições de iluminação.'},
 {id:'jupiter',name:'Júpiter',kind:'jupiter',type:'Gigante gasoso',group:'planet',temp:'~−110 °C**',gravity:'~24,8 m/s²***',air:'H₂ e He',surface:'Sem superfície sólida',pressure:'Aumenta profundamente',hazards:['Não há solo para pousar','Pressão e temperatura crescem com a profundidade','Radiação intensa e tempestades'],intro:'O maior planeta do Sistema Solar é um gigante gasoso: não existe uma superfície sólida definida onde caminhar.',scene:'Topo das nuvens de Júpiter',note:'**Temperatura aproximada no topo das nuvens. ***Gravidade de referência próxima ao nível de pressão de 1 bar. Traje não permite exploração humana direta.'},
 {id:'saturn',name:'Saturno',kind:'saturn',type:'Gigante gasoso',group:'planet',temp:'~−140 °C**',gravity:'~10,4 m/s²***',air:'H₂ e He',surface:'Sem superfície sólida',pressure:'Aumenta profundamente',hazards:['Não há superfície sólida para pouso','Pressão e calor crescentes no interior','Ventos extremos e ambiente hostil'],intro:'Um gigante gasoso com anéis espetaculares, mas sem chão sólido para uma pessoa pisar.',scene:'Atmosfera de Saturno',note:'**Temperatura aproximada no topo das nuvens. ***Gravidade de referência próxima ao nível de pressão de 1 bar.'},
 {id:'uranus',name:'Urano',kind:'uranus',type:'Gigante de gelo',group:'planet',temp:'~−195 °C',gravity:'~8,7 m/s²',air:'H₂, He e metano',surface:'Sem superfície sólida acessível',pressure:'Aumenta com a profundidade',hazards:['Frio extremo','Sem superfície sólida para caminhar','Pressão crescente no interior'],intro:'Um gigante de gelo de coloração azul-esverdeada, com atmosfera gelada e interior de alta pressão.',scene:'Atmosfera de Urano',note:'Não há uma superfície sólida convencional acessível. Os valores atmosféricos são aproximados.'},
 {id:'neptune',name:'Netuno',kind:'neptune',type:'Gigante de gelo',group:'planet',temp:'~−200 °C',gravity:'~11,2 m/s²',air:'H₂, He e metano',surface:'Sem superfície sólida acessível',pressure:'Aumenta com a profundidade',hazards:['Frio extremo','Ventos supersônicos','Sem superfície sólida para caminhar'],intro:'Um mundo azul distante, marcado por ventos extremamente rápidos e camadas profundas de atmosfera.',scene:'Atmosfera de Netuno',note:'Temperatura aproximada das camadas superiores; não existe solo sólido convencional para pouso.'},
 {id:'pluto',name:'Plutão',kind:'pluto',type:'Planeta anão',group:'dwarf',temp:'~−230 °C',gravity:'0,62 m/s²',air:'N₂, CH₄ e CO em traços',surface:'Gelo e rocha',pressure:'Atmosfera extremamente tênue',hazards:['Frio extremo','Atmosfera muito rarefeita','Baixa gravidade e radiação'],intro:'Um pequeno mundo gelado no Cinturão de Kuiper, com montanhas de gelo e uma atmosfera tênue que muda com as estações.',scene:'Planícies geladas de Plutão',note:'A atmosfera de Plutão é muito tênue e pode congelar e colapsar parcialmente à superfície conforme as estações.'},
 {id:'ceres',name:'Ceres',kind:'ceres',type:'Planeta anão',group:'dwarf',temp:'~−105 °C*',gravity:'0,27 m/s²',air:'Sem atmosfera densa',surface:'Rocha e gelo',pressure:'Quase vácuo',hazards:['Vácuo e falta de oxigênio','Frio intenso','Radiação e baixa gravidade'],intro:'O maior objeto do cinturão de asteroides, com evidências de gelo e materiais salinos em sua superfície.',scene:'Terreno de Ceres',note:'*Temperatura superficial aproximada; varia conforme a iluminação e a localização.'},
 {id:'europa',name:'Europa',kind:'europa',type:'Lua de Júpiter',group:'moon',temp:'~−160 °C*',gravity:'1,31 m/s²',air:'Oxigênio muito tênue',surface:'Gelo de água',pressure:'Quase vácuo',hazards:['Superfície congelada e sem ar respirável','Radiação intensa de Júpiter','Frio extremo'],intro:'Uma lua coberta por gelo, que provavelmente esconde um oceano global sob sua crosta.',scene:'Crosta congelada de Europa',note:'*Temperatura superficial aproximada. O oceano subterrâneo não é um ambiente acessível sem tecnologia especializada.'},
 {id:'titan',name:'Titã',kind:'titan',type:'Lua de Saturno',group:'moon',temp:'~−179 °C',gravity:'1,35 m/s²',air:'Nitrogênio + metano',surface:'Gelo de água e lagos de hidrocarbonetos',pressure:'~1,5 vez a terrestre',hazards:['Frio criogênico','Atmosfera sem oxigênio respirável','Lagos de metano e etano'],intro:'Uma lua com atmosfera espessa, rios e lagos de metano e etano líquidos — um dos ambientes mais curiosos do Sistema Solar.',scene:'Paisagem de Titã',note:'A pressão é maior que a da Terra, mas a atmosfera não é respirável e a temperatura é extremamente baixa.'}
 ];
 let selected=null,protection='none',filter='all',imageToken=0;
 const $=id=>document.getElementById(id);
 function render(){
  root.innerHTML='';
  worlds.filter(w=>filter==='all'||w.group===filter).forEach(w=>{
   const card=document.createElement('button');card.type='button';card.className='survival-destination'+(selected?.id===w.id?' active':'');card.dataset.world=w.id;
   card.innerHTML='<span class="survival-dest-arrow">↗</span><span class="survival-dest-art"><span class="survival-dest-orb '+w.kind+'"></span></span><span class="survival-dest-info"><small>'+w.type+'</small><b>'+w.name+'</b><span>'+w.intro+'</span></span>';
   card.addEventListener('click',()=>choose(w.id));root.appendChild(card);
  });
 }
 function choose(id){
  selected=worlds.find(w=>w.id===id);protection='none';
  $('survivalMission').hidden=false;$('survivalSelectedName').textContent=selected.name;$('survivalSelectedIntro').textContent=selected.intro;
  $('survivalSceneType').textContent=selected.type.toUpperCase();$('survivalSceneCaption').textContent=selected.scene;
  $('survivalSceneImage').hidden=true;$('survivalSceneImage').removeAttribute('src');$('survivalSceneOrb').hidden=false;$('survivalSceneOrb').className='survival-scene-orb '+selected.kind;
  const metrics=[['TEMPERATURA',selected.temp],['GRAVIDADE',selected.gravity],['ATMOSFERA',selected.air],['SUPERFÍCIE',selected.surface],['PRESSÃO',selected.pressure]];
  $('survivalMetrics').innerHTML=metrics.map(([a,b])=>'<div class="survival-metric"><small>'+a+'</small><b>'+b+'</b></div>').join('');
  document.querySelectorAll('.survival-protection button').forEach(b=>b.classList.toggle('active',b.dataset.protection==='none'));
  $('survivalReport').hidden=true;render();
  $('survivalMission').scrollIntoView({behavior:'smooth',block:'start'});
  loadScene(selected);
 }
 function loadScene(world){
  const token=++imageToken;const img=$('survivalSceneImage');const q=encodeURIComponent(world.name+' planet moon NASA spacecraft surface full disk');
  fetch('https://images-api.nasa.gov/search?q='+q+'&media_type=image&page_size=20')
   .then(r=>{if(!r.ok)throw Error('image');return r.json()})
   .then(data=>{
    if(token!==imageToken)return;
    const items=data.collection?.items||[];
    const match=items.find(x=>x.links?.some(l=>l.rel==='preview'&&l.href)&&!/(diagram|poster|model|illustration|artwork)/i.test(x.data?.[0]?.title||''))||items.find(x=>x.links?.some(l=>l.rel==='preview'&&l.href));
    const url=match?.links?.find(l=>l.rel==='preview'&&l.href)?.href;
    if(!url)return;
    img.onload=()=>{if(token===imageToken){img.hidden=false;$('survivalSceneOrb').hidden=true;}};
    img.onerror=()=>{if(token===imageToken){img.hidden=true;$('survivalSceneOrb').hidden=false;}};
    img.src=url;
   }).catch(()=>{if(token===imageToken){img.hidden=true;$('survivalSceneOrb').hidden=false;}});
 }
 function evaluate(){
  if(!selected)return;
  const gas=['jupiter','saturn','uranus','neptune'].includes(selected.id);
  let title='',body='',note=selected.note;
  if(gas){
   title='Missão inviável';body='Este destino não possui uma superfície sólida convencional para pouso. À medida que se desce pela atmosfera, a pressão e a temperatura aumentam até ultrapassarem os limites de qualquer traje espacial humano atual. A missão exigiria sondas robóticas ou conceitos muito além da tecnologia humana operacional.';
  }else if(protection==='none'){
   title='Sem proteção: risco fatal';body='O ambiente não oferece condições para um ser humano permanecer exposto. A combinação de ausência de oxigênio respirável, pressão inadequada, temperatura extrema e outros perigos torna a exposição direta incompatível com a sobrevivência humana.';
  }else if(protection==='suit'){
   const suitOK=['moon','mars','mercury','pluto','ceres','europa'].includes(selected.id);
   if(suitOK){title='Possível por tempo limitado';body='Um traje espacial apropriado poderia fornecer pressão, oxigênio e controle térmico dentro de limites operacionais. Ainda assim, a missão dependeria de suporte de vida, proteção contra radiação, comunicação, energia e abrigo seguro. Não seria possível simplesmente caminhar sem planejamento.';}
   else{title='Traje convencional insuficiente';body='As condições deste mundo ultrapassam o que um traje espacial convencional foi projetado para suportar. Seria necessário um sistema especializado, proteção adicional e uma infraestrutura de missão que ainda não está disponível para exploração humana neste ambiente.';}
  }else{
   const habitatOK=['moon','mars','pluto','ceres','europa','titan'].includes(selected.id);
   if(habitatOK){title='Sobrevivência possível com infraestrutura';body='Um habitat pressurizado, isolado e com suporte de vida poderia criar um ambiente interno controlado. A sobrevivência dependeria de energia confiável, oxigênio, água, controle térmico, proteção contra radiação e logística de reabastecimento.';}
   else{title='Habitat altamente especializado';body='Um habitat precisaria resistir a condições ambientais extremas e manter suporte de vida independente. Mesmo com uma estrutura protegida, este destino exigiria engenharia muito além de uma instalação habitável convencional.';}
  }
  const oldMascot=$('survivalMascot');if(oldMascot)oldMascot.remove();
  const easySuit=['moon','mars','mercury','pluto','ceres','europa'].includes(selected.id);
  const habitatOK=['moon','mars','pluto','ceres','europa','titan'].includes(selected.id);
  const mascotMood = gas || protection==='none' ? 'dead' :
   protection==='suit' ? (easySuit ? 'awkward' : 'worried') :
   (habitatOK ? 'happy' : 'awkward');
  const jokes = {
   moon:{dead:'A Lua é pertinho… pena que meu plano de voltar era só pular bem alto. 🌑',suit:'Um pulinho pequeno para mim… uma caminhada enorme de volta à nave. 😅',habitat:'Gravidade baixinha, vista gigante! Só não me deixem perder a chave do módulo. 🌕'},
   mars:{dead:'Marte tem água congelada, eu tenho dois segundos de arrependimento. 🔴',suit:'O traje segura a onda, mas essa poeira marciana vai entrar até na minha marmita.',habitat:'Primeiro imóvel em Marte! Aceito pagamento em batatas e uma boa estufa. 🥔'},
   venus:{dead:'A vista é infernal. Literalmente. Acho que virei jantar antes do café. 🔥',suit:'Meu traje acabou de pedir transferência para um planeta menos… forno.',habitat:'Aqui o ar é um inimigo e o calor é outro. Quero um habitat que seja praticamente uma nave!'},
   mercury:{dead:'Tão perto do Sol que esqueci o protetor… e todo o resto. ☀️',suit:'Dia de derreter, noite de congelar. Meu traje precisa trabalhar em dois turnos!',habitat:'Uma base subterrânea seria chique. Na superfície, esse termostato enlouquece.'},
   jupiter:{dead:'Júpiter não tem chão! Estou procurando o botão de parar de cair! 😵',suit:'Sem solo, sem passeio. Meu traje não veio com modo balão atmosférico!',habitat:'Morar aqui? Só numa estação voadora. E alguém avisa que a previsão é tempestade gigante.'},
   saturn:{dead:'Os anéis são maravilhosos… mas não servem de pista de pouso! 💍',suit:'Eu trouxe traje espacial, não equipamento de mergulho nas nuvens. Cadê a saída?',habitat:'Uma estação flutuante com vista para os anéis? Aí sim, mas quero janela reforçada!'},
   uranus:{dead:'Urano é gelado, inclinado e não tem chão. Minha dignidade também está girando. 🥶',suit:'Meu traje está tremendo mais que vara verde. Bora voltar antes que vire picolé!',habitat:'Base superisolada, aquecimento em dobro e chá quente sem fim. Fechado?'},
   neptune:{dead:'Ventos supersônicos e nenhum chão. Até meu cabelo imaginário saiu voando! 💨',suit:'Esse vento não é brisa, é o planeta tentando me despachar!',habitat:'Só fico numa fortaleza pressurizada. E com previsão do tempo atualizada a cada segundo.'},
   pluto:{dead:'Plutão é pequeno, mas meu problema aqui é tamanho família: cadê o oxigênio? 🧊',suit:'O traje aguenta a visita, mas trouxe casaco? Não? Então visita expressa!',habitat:'Uma casinha aquecida no fim do Sistema Solar. Só preciso de um cobertor do tamanho da órbita.'},
   ceres:{dead:'Ceres parece tranquilo… até lembrar que o ar ficou lá na Terra. 😬',suit:'Gravidade fraquinha: um salto e vou parar no próximo compromisso orbital!',habitat:'Base compacta, água bem aproveitada e saltinhos em câmera lenta. Gostei daqui!'},
   europa:{dead:'Eu queria conhecer o oceano de Europa, não virar picolé na tampa! 🧊',suit:'Radiação de Júpiter no currículo? Melhor uma caminhada curtinha e protegida.',habitat:'Um habitat blindado sobre um oceano alienígena. Só não me chamem para um mergulho sem submarino!'},
   titan:{dead:'Titã tem lagos, mas são de metano. Trouxe toalha e esqueci o pulmão! 😵',suit:'A atmosfera é densa, mas não dá para respirar. Meu traje continua sendo VIP.',habitat:'Chuva de metano pela janela? Exótico! Só mantenham o aquecimento ligado e o combustível longe da cozinha.'}
  };
  const joke = gas ? jokes[selected.id].dead :
   protection==='none' ? jokes[selected.id].dead :
   protection==='suit' ? jokes[selected.id].suit : jokes[selected.id].habitat;
  const mascot=document.createElement('div');mascot.id='survivalMascot';
  mascot.className='survival-mascot mood-'+mascotMood;
  mascot.innerHTML='<div class="survival-mascot-figure" aria-hidden="true"><div class="survival-mascot-helmet"><span class="survival-mascot-face"><i></i><i></i><b></b></span><span class="survival-mascot-glint"></span></div><div class="survival-mascot-body"><b>QZ</b></div><div class="survival-mascot-boot left"></div><div class="survival-mascot-boot right"></div></div><div class="survival-mascot-caption"><strong>Tripulante 01 · QZ</strong><span></span></div>';
  mascot.querySelector('.survival-mascot-caption span').textContent=joke;
  $('survivalVerdict').parentElement.parentElement.insertAdjacentElement('afterend',mascot);
  $('survivalVerdict').textContent=title;$('survivalReportText').textContent=body;$('survivalNote').textContent=note;
  $('survivalHazards').innerHTML=selected.hazards.map(h=>'<div class="survival-hazard">⚠ '+h+'</div>').join('');
  $('survivalVerdictIcon').textContent=gas||protection==='none'?'⚠':'✦';$('survivalReport').hidden=false;$('survivalReport').scrollIntoView({behavior:'smooth',block:'nearest'});
 }
 document.querySelectorAll('[data-survival-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.survivalFilter;document.querySelectorAll('[data-survival-filter]').forEach(x=>x.classList.toggle('active',x===b));render();}));
 document.querySelectorAll('.survival-protection button').forEach(b=>b.addEventListener('click',()=>{protection=b.dataset.protection;document.querySelectorAll('.survival-protection button').forEach(x=>x.classList.toggle('active',x===b));$('survivalReport').hidden=true;}));
 $('survivalEvaluate').addEventListener('click',evaluate);
 $('survivalChange').addEventListener('click',()=>{root.scrollIntoView({behavior:'smooth',block:'start'});});
 $('survivalAnother').addEventListener('click',()=>{selected=null;$('survivalMission').hidden=true;$('survivalReport').hidden=true;render();root.scrollIntoView({behavior:'smooth',block:'start'});});
 render();
})();
