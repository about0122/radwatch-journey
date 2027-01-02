'use strict';
const $=id=>document.getElementById(id);
const icons={
 book:'<path d="M3 4h7a3 3 0 0 1 2 2v15a3 3 0 0 0-2-2H3zM21 4h-7a3 3 0 0 0-2 2v15a3 3 0 0 1 2-2h7z"/>',
 plant:'<path d="M2 20h20M3 20v-8a4 4 0 0 1 8 0v8m1-5v-4a4 4 0 0 1 8 0v9M2 16h19M6 16v4m11-4v4M3 6V3m18 3V3"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="M7 10.5h7M10.5 7v7M16 16l5 5"/>',
 wave:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 compass:'<circle cx="12" cy="12" r="9.4"/><path d="m16 8-2.6 5.4L8 16l2.6-5.4L16 8Z"/><path d="m10.6 10.6 2.8 2.8"/>',
 bars:'<path d="M3 4v16h18M7.5 15.7V12m5.5 3.7V5.5m5.5 10.2V9"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v5.7l3.7 2.2"/>',
 history:'<path d="M3 10.5a9 9 0 1 1 2.6 8M3 4v6.5h6M12 6.6v5.5l3.4 2"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.4v.2"/>',
 expand:'<path d="M8.5 4H4v4.5M15.5 4H20v4.5M8.5 20H4v-4.5m11.5 4.5H20v-4.5"/>',
 shrink:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 pin:'<path d="M20 10c0 5.6-8 12-8 12S4 15.6 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 storage:'<ellipse cx="12" cy="5" rx="7.5" ry="2.9"/><path d="M4.5 5v13.5c0 3.9 15 3.9 15 0V5m-15 6.7c0 3.8 15 3.8 15 0M8 8v4m0 3v4m8-11v4m0 3v4"/>',
 play:'<path fill="currentColor" d="M6.6 4.6a1 1 0 0 1 1.5-.86l12 7.4a1 1 0 0 1 0 1.72l-12 7.4a1 1 0 0 1-1.5-.86Z"/>',
 pause:'<path stroke-width="4.4" d="M8.4 5.2v13.6m7.2-13.6v13.6"/>',
 next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',down:'<path d="m6.5 9.5 5.5 5.4 5.5-5.4"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
 sort:'<path d="M4 5h16M4 12h11M4 19h6"/>',
 refresh:'<path d="M3 10a9 9 0 0 1 15-4l2.5 3M21 4v5h-5M21 14a9 9 0 0 1-15 4l-2.5-3M3 20v-5h5"/>',
 card:'<rect x="2.5" y="3" width="19" height="18" rx="3"/><circle cx="8.2" cy="8.2" r="1.55"/><path d="m9 21 8-9 4.5 4.5M3 18l5-5 5 4"/>'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const icon=k=>'<i data-icon="'+k+'">'+svg(k)+'</i>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=svg(e.dataset.icon));

const regions=['全部','北部','中部','南部','東部','離島'];
const key=r=>r.network+'|'+r.station;
const dry='核一廠乾貯',national='核安會全國監測網';
const tw=t=>String(t??'').replace(/\u81fa/g,'台');
const pretty=r=>tw(r.station);
const valid=v=>Number.isFinite(v)&&v>=0;
const fixed=v=>Number.isFinite(v)?v.toFixed(3):'—';
const RATE_UNIT='μSv/h';
const doseText=v=>valid(v)?fixed(v)+' '+RATE_UNIT:'—';
const withUnit=n=>n?n+' <em class="u">'+RATE_UNIT+'</em>':'';
const doseHTML=v=>valid(v)?withUnit(fixed(v)):'—';
// Only these four stations use the HA fetch clock. Keep Taipower's raw time separately.
const isDryStation=r=>(r.network===dry||r.network===dry2)&&['乾貯北站','乾貯南站'].includes(r.station);
const readingTime=r=>r.retrieved;
const clockLabel=r=>'擷取時間';
const short=t=>t?t.slice(5).replace('-','/'):'—';
const difference=(r,b)=>valid(r.value)&&valid(b.value)?Math.round(1000*r.value)-Math.round(1000*b.value):null;
function delta(r,b){
 const d=difference(r,b);
 return d===null?{word:'缺資料',n:'',text:'缺資料'}:{word:d>0?'高':d<0?'低':'相同',n:d===0?'':fixed(Math.abs(d)/1000),text:d===0?'相同':(d>0?'高 ':'低 ')+fixed(Math.abs(d)/1000)};
}
let stations,refs,dateMark,active=ROUTE.findIndex(t=>t.station==='台北'),selected=national+'|台北',comparePlant=1,mode='tour',area='全部',playing=true,timer=null,tipTimer=null,batch=null,sourceData=INITIAL,fetchFailed=false,fetchBusy=false;
const routeByName=new Map(ROUTE.map((stop,i)=>[stop.station,i]));
const firstInCounty=new Map(ROUTE.flatMap((stop,i)=>stop.countyStart?[[stop.county,i]]:[]));
let byKey;
const routeStation=i=>byKey.get(ROUTE[i].network+'|'+ROUTE[i].station);
const selectedStation=()=>byKey.get(selected)||routeStation(active);
function indexFor(r){
 const i=routeByName.get(r?.station),t=ROUTE[i];
 return t&&(t.network===r.network||t.alternateNetwork===r.network)?i:-1;
}
const thumb=t=>'art/mini/'+t.art.split('/').pop()+'.webp';
const scene=t=>'art/'+t.art+'.webp';
const sceneAt=i=>$('backdrops').children[i];
const sourceAt=i=>sceneAt(i).dataset.src;
function openStationList(){
 area='全部';
 $('search').value='';
 for(const b of $('areas').children)b.setAttribute('aria-pressed',String(b.dataset.id==='0'));
 openMode('list');
 $('search').focus({preventScroll:true});
}
const timeMs=t=>Date.parse(String(t||'').replace(' ','T')+'+08:00');
function fresh(r){
 if(!r||!valid(r.value)||fetchFailed)return false;
 const now=Date.now(),limit=Math.max(2400,r.maxAge||0)*1000;
 const inWindow=t=>{const age=now-timeMs(t);return age>=-180000&&age<=limit};
 if(!inWindow(r.retrieved))return false;
 // HA may flag clock_error only because the instrument clock leads the crawler.
 if(isDryStation(r))return true;
 return inWindow(r.time)&&['fresh','clock_skew'].includes(r.quality);
}
function readingStatus(r){if(!valid(r.value))return ['未取得監測資料','warn'];if(!fresh(r))return [r.value<=.2?'最近背景輻射值正常 · 資料待更新':'最近讀值需留意 · 資料待更新','warn'];return r.value<=.2?['背景輻射值正常','good']:['背景輻射值需留意','warn']}

const ordered=(n)=>String(n).padStart(2,'0');
function setData(list,published){
 sourceData=list;
 byKey=new Map(list.map(r=>[key(r),r]));
 stations=list.filter(r=>r.network!==dry && !(r.network===dry2&&['乾貯北站','乾貯南站'].includes(r.station)));
 refs=['乾貯北站','乾貯南站'].map(s=>list.find(r=>r.network===dry&&r.station===s));
 batch=published||INITIAL_BATCH;
 dateMark=batch.slice(0,10);
 $('snapshot').textContent=short(batch).slice(0,11);
 $('about').querySelector('span').textContent=Date.now()-timeMs(batch)>2400000||fetchFailed?'最近快照':'實測快照';
 $('snapshot').dateTime=batch.replace(' ','T')+'+08:00';
 $('stamp').textContent='公開實測快照　'+batch+'（台灣時間）';
 $('restore').hidden=true;
 $('sources').innerHTML=[...new Set(list.map(r=>r.network))].map(n=>'<a href="'+list.find(r=>r.network===n).source+'" target="_blank" rel="noopener noreferrer">'+([dry,dry2].includes(n)?'台電'+n.slice(0,3)+'乾式貯存監測':n)+'</a>').join('');
}
function displayTime(r){
 const t=readingTime(r);
 if(isDryStation(r)&&valid(r.value)&&!fresh(r))return '待更新';
 if(!t)return '缺資料';
 return t.slice(0,10)!==dateMark?short(t):t.slice(11);
}
function shortReadingTime(r){return short(readingTime(r))}
function taggedTime(r){
 if(!isDryStation(r))return shortReadingTime(r);
 return readingTime(r)?'擷取 '+shortReadingTime(r):valid(r.value)?'時間未提供':'—';
}
function toast(t){clearTimeout(tipTimer);$('toast').textContent=t;$('toast').classList.add('show');tipTimer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
function initArt(){
 $('reelLength').textContent=ordered(ROUTE.length);
 ROUTE.forEach((t,i)=>{
   const img=new Image();
   img.style.setProperty('--x',t.focus+'%');
   img.style.setProperty('--mobile',t.mobile+'%');
   img.className='photo';img.alt='';img.decoding='async';img.dataset.src=scene(t);
   $('backdrops').append(img);
   const b=document.createElement('button');
   b.className='stop';b.type='button';
   if(t.station.length>=5)b.classList.add('long-name');
   b.title=t.county+' · '+t.landmark;
   b.innerHTML='<img alt="" loading="lazy" decoding="async" width="416" height="234" src="'+thumb(t)+'"><span>'+t.station+'</span><span class="eq" aria-hidden="true"><em></em><em></em><em></em></span>';
   b.onclick=()=>jump(i);
   $('reel').appendChild(b);
 });
 $('areas').innerHTML=regions.map((a,i)=>'<button data-id="'+i+'" aria-pressed="'+(i===0)+'">'+a+'</button>').join('');
}
// Limit decoded full-size images on phones. A selected image always loads even on a metered connection.
let shownScene=-1,trimTimer;
function requestScene(i,priority){
 const img=sceneAt(i);
 img.fetchPriority=priority;
 if(!img.hasAttribute('src')||img.complete&&!img.naturalWidth)img.src=img.dataset.src;
 return img;
}
function trimScenes(){
 const next=(active+1)%ROUTE.length;
 const prime=mode==='tour'&&playing&&!document.hidden&&!navigator.connection?.saveData&&shownScene===active;
 if(prime)requestScene(next,'low');
 Array.from($('backdrops').children).forEach((img,i)=>{
   if(i!==shownScene&&(!prime||i!==next)&&img.hasAttribute('src'))img.removeAttribute('src');
 });
}
function backdrop(i){
 if(i===shownScene)return;
 const img=requestScene(i,'high');
 shownScene=i;
 const reveal=()=>{
   if(i!==shownScene)return;
   for(const old of $('backdrops').querySelectorAll('.visible'))if(old!==img)old.classList.remove('visible');
   img.classList.add('visible');
   clearTimeout(trimTimer);
   trimTimer=setTimeout(trimScenes,900);
 };
 img.onerror=()=>{
   if(shownScene!==i||!ROUTE[i]||img.getAttribute('src')===thumb(ROUTE[i]))return;
   img.src=thumb(ROUTE[i]);
 };
 if(img.complete&&img.naturalWidth)reveal();
 else img.onload=reveal;
}
// Use distinct inset positions for outlying islands. Nearby mainland pins are fanned out
// by a few pixels in this schematic, never in the observation data.
const insetPins={'東引':[52,64],'馬祖':[33,77],'彭佳嶼':[224,10],'金門氣象站':[18,122],'榮湖淨水廠':[35,110],'澎湖':[68,151],'七美':[60,174],'小琉球':[106,210],'綠島':[176,180],'蘭嶼氣象站':[181,218],'椰油':[171,213],'貯存場大門口':[173,226]};
let mapPoints;
function makePoints(){
 const points=[];
 ROUTE.forEach((t,i)=>{
   const r=routeStation(i);
   const [x,y]=insetPins[t.station]||[102+Math.round((r.lon-120.1)*55),12+Math.round((25.47-r.lat)*62)];
   let a=x,b=y;
   for(let n=1;n<250&&points.some(([u,v])=>Math.hypot(a-u,b-v)<5.8);n++){
     a=x+Math.round(1.8*Math.sqrt(n)*Math.cos(n*2.4));
     b=y+Math.round(1.8*Math.sqrt(n)*Math.sin(n*2.4));
   }
   points.push([a,b]);
 });
 return points;
}
function renderMap(){
 const pts=mapPoints??=makePoints();
 const [cx,cy]=pts[active];
 const path=ISLAND.outline;
 const map=$('routeMap');
 map.innerHTML='<g transform="translate(82 12)"><path d="'+path+'" fill="#18333bb0" stroke="#f2f9f7dd" stroke-width="1.65" stroke-linejoin="round"/></g>'
 +'<g fill="#d8e9e6" font-size="9"><text x="9" y="48">離島</text><path d="M8 52H63" stroke="#d8e9e6" opacity=".5"/></g>'
 +'<path d="M181 23L160 6H119" fill="none" stroke="#9de3dc" stroke-width="1.25"/><text x="110" y="11" text-anchor="end" class="label">核一廠</text>'
 +'<text x="117" y="250" text-anchor="middle" class="current">'+ROUTE[active].station+'</text>'
 +pts.map(([a,b],i)=>'<g class="node" transform="translate('+a+' '+b+')" tabindex="'+(i===active?0:-1)+'" role="button" data-i="'+i+'" aria-label="前往'+ROUTE[i].station+'"><title>'+ROUTE[i].station+' · '+ROUTE[i].landmark+'</title><circle r="4" fill="transparent"/><circle class="pin" r="2.5" fill="#f8f6ed" stroke="#18323a" stroke-width="1"/></g>').join('')
 +'<g pointer-events="none" transform="translate('+cx+' '+cy+')"><circle r="10" stroke="#ffda83" fill="#ffda8340"/><circle r="5" fill="#ffda83" stroke="#18323a" stroke-width="1.3"/></g>';
 map.onclick=e=>{const node=e.target.closest('[data-i]');if(node)jump(+node.dataset.i)};
 map.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();jump(active)}};
}
function renderTour(animate=true,center=true){
 const {county,en,landmark}=ROUTE[active];
 const station=indexFor(byKey.get(selected))===active?byKey.get(selected):routeStation(active);
 const label=pretty(station);
 const stat=readingStatus(station);$('stationStatus').textContent=stat[0];$('stationStatus').className='reading-status '+stat[1];
 $('scenicCaption').textContent='景圖：'+landmark+'（縣市代表景點）';
 backdrop(active);
 $('stationTitle').textContent=label;
 $('stationTitle').classList.toggle('long-name',label.length>=5);
 $('miniRows').classList.toggle('long-name',label.length>=5);
 $('county').textContent=county;
 $('english').textContent=en;
 $('value').textContent=fixed(station.value);
 $('stationMeta').innerHTML=icon('clock')+'<time>'+displayTime(station)+'</time><span class="divider"></span>'+station.network;
 $('miniRows').innerHTML=refs.map(b=>{
   const {word,n}=delta(b,station);
   return '<span class="mini-row"><span>'+b.station+'</span><time title="擷取時間">'+displayTime(b)+'</time><b>'+doseHTML(b.value)+'</b><span class="diff">'+(n?'比'+label:'')+word+'<b>'+withUnit(n)+'</b></span></span>'
 }).join('');
 $('position').textContent=ordered(active+1);
 [...$('reel').children].forEach((t,i)=>{
   if(i===active)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');
   t.setAttribute('aria-label',ROUTE[i].station+' · '+ROUTE[i].landmark+' '+doseText((i===active?station:routeStation(i)).value));
 });
 const current=$('reel').children[active];
 if(center&&$('reel').scrollWidth>$('reel').clientWidth+2){
   $('reel').scrollTo({left:current.offsetLeft-$('reel').offsetLeft-($('reel').clientWidth-current.offsetWidth)/2,behavior:!animate||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 renderMap();
 const f=document.querySelector('.focus');f.classList.remove('enter');
 if(animate){void f.offsetWidth;f.classList.add('enter')}
}
function advance(direction){if(mode==='plants')movePlant(plantIndex+direction);else jump(active+direction)}
let initialLocationPending=true;
function jump(n){initialLocationPending=false;active=(n+ROUTE.length)%ROUTE.length;selected=key(routeStation(active));renderTour();resetTimer()}
function togglePlaying(on){
 playing=on;
 $('play').setAttribute('aria-pressed',String(on));
 $('play').innerHTML='<span>'+icon(on?'pause':'play')+'</span><b>'+(on?'暫停巡航':'自動巡航')+'</b>';
 $('reel').classList.toggle('running',on&&mode==='tour');
 $('plantReel').classList.toggle('running',on&&mode==='plants');
 resetTimer();
}
function resetTimer(){
 clearTimeout(timer);
 const bar=$('progress');bar.style.transition='none';bar.style.transform='scaleX(0)';
 if(initialLocationPending||!playing||!['tour','plants'].includes(mode)||document.hidden||$('info').open||$('storageDetail').open)return;
 const seconds=Number($('speed').value);
 void bar.offsetWidth;
 bar.style.transition='transform '+seconds+'s linear';
 bar.style.transform='scaleX(1)';
 timer=setTimeout(()=>advance(1),seconds*1000);
}
function openMode(name){
 initialLocationPending=false;mode=name;document.body.dataset.view=name;
 ['tour','plants','compare','knowledge','list'].forEach(id=>$(id).hidden=id!==name);
 document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.open===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const which=name==='plants'?'plantDeck':'tourDeck';
 if($('transport').parentElement.id!==which)$(which).prepend($('transport'));
 $('reelLength').textContent=ordered(name==='plants'?PLANTS.length:ROUTE.length);
 $('chooseStop').disabled=name==='plants';
 if(name==='plants')renderPlant();
 else if(/^#plant-[123]$/.test(location.hash))syncPlantUrl('');
 if(name==='list')renderList();
 if(name==='knowledge')renderKnowledge();
 if(name==='compare')renderChart();
 if(name==='tour'){
  const idx=indexFor(byKey.get(selected));
  if(idx!==-1)active=idx;else selected=key(routeStation(active));
  renderTour(false);
 }
 togglePlaying(playing);
 window.scrollTo(0,0);
}
const OIL_URL='https://www.nusc.gov.tw/share/file/law/3PNCJ~vzeADoRA5uphDSBw__.pdf#page=81';
const OIL_LABEL='核災緊急疏散標準';
const OIL_VALUE='500.000 μSv/h';
function chartData(){
 const pair=selected===dry2;
 const plant=pair?1:comparePlant,network=plant===2?dry2:dry,plantName=plant===2?'核二廠':'核一廠';
 const reference=['乾貯北站','乾貯南站'].map(station=>sourceData.find(r=>r.network===network&&r.station===station)||{network,station,value:null,time:'',quality:'missing'});
 const selectedRows=pair?reference.map(b=>sourceData.find(r=>r.network===dry2&&r.station===b.station)||{network:dry2,station:b.station,value:null,time:'',quality:'missing'}):[selectedStation()];
 const group=[...selectedRows,...reference];
 const lines=reference.map((ref,i)=>delta(selectedRows[pair?i:0],ref));
 const name=pair?'核二廠':pretty(selectedRows[0]);
 const captions=lines.map((d,i)=>(pair?'核二廠乾貯'+(i?'南站':'北站'):name)+(d.n?'比':'與')+readingLabel(reference[i]));
 return {pair,group,lines,name,s:selectedRows[0],plant,plantName,network,captions};
}
function readingLabel(r){return (r.network===dry2?'核二廠':r.network===dry?'核一廠':'')+pretty(r)}
function renderChart(){
 const {pair,group,lines,name,s,plant,plantName,captions}=chartData();
 const ri=indexFor(s);
 backdrop(pair||s.network===dry2?ROUTE.length+1:ri<0?active:ri);
 $('chartTitle').textContent=pair?'核二與核一廠室外乾貯設施比較':plantName+'室外乾貯設施比較';
 $('comparePlant').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(!pair&&Number(b.dataset.plant)===plant)));
 $('compareTitle').textContent=(pair?'北站對北站，南站對南站':name+'　·　'+s.network)+(group.every(fresh)?'':'　·　最近讀值（資料待更新）');
 const high=Math.max(...sourceData.filter(t=>valid(t.value)).map(t=>t.value),.001);
 const step=Math.max(.005,Math.ceil(high*1000/4/5)*.005);
 const axis=step*4;
 $('bars').classList.toggle('two-plants',pair);
 $('bars').setAttribute('aria-label',group.map(r=>readingLabel(r)+' '+doseText(r.value)+'，'+clockLabel(r)+' '+(readingTime(r)||'時間未提供')).join('。'));
 $('bars').innerHTML=group.map(r=>'<div class="bar-row'+([dry,dry2].includes(r.network)?' dry-reading':'')+'"><div class="bar-name"><strong>'+readingLabel(r)+'</strong><time>'+taggedTime(r)+'</time></div><div class="track"><span class="fill" style="width:'+(valid(r.value)?100*r.value/axis:0)+'%"></span></div><div class="bar-score">'+doseHTML(r.value)+'</div></div>').join('');
 $('interpret').innerHTML=lines.map((d,i)=>'<div>'+captions[i]+'<strong>'+(d.n?d.word+' '+withUnit(d.n):d.word)+'</strong></div>').join('')+
 '<a class="oil-threshold" href="'+OIL_URL+'" target="_blank" rel="noopener noreferrer" title="核安會疏散操作干預基準 OIL1：放射性物質外釋後，離地面一公尺的環境輻射劑量率；應變依主管機關指示。">'+OIL_LABEL+'：<strong>'+OIL_VALUE+'</strong></a>';

$('quick').innerHTML=ROUTE.map((r,i)=>'<button data-idx="'+i+'" title="'+r.landmark+'" '+(!pair&&i===ri?'aria-current="true"':'')+'>'+r.station+'</button>').join('')+
 '<button data-idx="'+ROUTE.length+'" '+(pair?'aria-current="true"':'')+'>核二乾貯站</button>';
}
function searchText(r){
 const t=ROUTE[indexFor(r)];
 return tw([r.station,r.network,t?.county,t?.district,t?.landmark].join(' ')).toLowerCase();
}
function tourLink(r){
 const t=ROUTE[indexFor(r)];
 if(!t)return '';
 const label='巡航'+r.station+' · '+t.landmark;
 return '<button class="jump-scene" type="button" data-tour="'+stations.indexOf(r)+'" aria-label="'+label+'" title="'+label+'"><img width="416" height="234" loading="lazy" decoding="async" src="'+thumb(t)+'" alt="">'+icon('play')+'</button>';
}
function renderList(){
 $('refPair').innerHTML=refs.map(b=>'<div>核一'+b.station+'<strong>'+doseHTML(b.value)+'</strong><time>'+(valid(b.value)&&!fresh(b)?'待更新':taggedTime(b))+'</time></div>').join('');
 const q=tw($('search').value.trim()).toLowerCase();
 const list=stations.filter(r=>(area==='全部'||r.area===area)&&searchText(r).includes(q));
 const sort=$('sort').value;
 if(sort==='default')list.sort((a,b)=>regions.indexOf(a.area)-regions.indexOf(b.area));
 else list.sort((a,b)=>valid(a.value)&&valid(b.value)?(a.value-b.value)*(sort==='asc'?1:-1):Number(valid(b.value))-Number(valid(a.value)));
 $('match').textContent=list.length+' / '+stations.length+' 筆';
 $('rows').innerHTML=list.map(r=>'<div class="station-line">'+tourLink(r)+'<button class="tr" data-row="'+stations.indexOf(r)+'"><span><strong>'+pretty(r)+'</strong><small>'+r.network+'</small></span><span>'+shortReadingTime(r)+(fresh(r)?'':'<small>待更新</small>')+'</span><span class="num">'+doseHTML(r.value)+'<time>'+shortReadingTime(r)+'</time></span>'+refs.map((b,i)=>{
    const d=delta(r,b);
    return '<span class="list-diff"><i>'+(i?'比南站':'比北站')+'</i>'+d.word+(d.n?'<b>'+withUnit(d.n)+'</b>':'')+'</span>'}).join('')+'</button></div>').join('')||'<p class="empty">找不到符合的測站，請改用其他站名或地區。</p>';
}
function renderActive(){if(mode==='plants')renderPlant(false);else if(mode==='list')renderList();else if(mode==='tour')renderTour(false,false);else if(mode==='knowledge')renderKnowledgeData();else renderChart()}
function formatTime(value){
 const m=String(value??'').match(/^(\d{4}[-/]\d{2}[-/]\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)/);
 return m?m[1].replaceAll('/','-')+' '+m[2]:'';
}
function parseFeed(raw){
 if(!Array.isArray(raw?.latest))throw Error('無法辨識快照格式');
 const publish=formatTime(raw.generated_at);
 if(!publish||publish<batch)throw Error('目前沒有較新的完整快照');
 const index=new Map(raw.latest.filter(Array.isArray).map(r=>[tw(r[0])+'|'+tw(r[1]),r]));
 const qs=new Map((raw.monitoringQuality||[]).map(r=>[tw(r.network)+'|'+tw(r.station),r.quality||{}]));
 for(const r of raw.supplementaryLatest||[]){const k=tw(r.network)+'|'+tw(r.station);index.set(k,[r.network,r.station,r.value,r.unit,r.official_time,r.fetched_at,r.source_url,'成功']);if(r.quality)qs.set(k,r.quality)}
 const list=INITIAL.map(meta=>{
   const k=key(meta),r=index.get(k),q=qs.get(k)||{},isDry=isDryStation(meta);
   const time=formatTime(r?.[4]),retrieved=formatTime(r?.[5]),rawValue=r?.[2];
   const v=typeof rawValue==='number'||(typeof rawValue==='string'&&/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(rawValue.trim()))?Number(rawValue):NaN;
   const accepted=!!r&&!!retrieved;
   const ok=accepted&&r[3]===RATE_UNIT&&valid(v)&&!!retrieved;
   return {...meta,value:ok?v:null,time,retrieved,quality:q.status||'missing',maxAge:q.max_age_seconds||(isDry?300:900)};
 });
 return {list,publish,casks:raw.casks,caskMonitoring:raw.caskMonitoring};
}
async function refresh(){
 if(fetchBusy)return;fetchBusy=true;
 $('refresh').disabled=true;$('loadMessage').textContent='正在讀取公開快照…';
 const ctrl=new AbortController();const stop=setTimeout(()=>ctrl.abort(),45000);
 try{
  const base='https://raw.githubusercontent.com/about0122/radwatch-taiwan/main/';
  const options={cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal};
  let feed;
  try {
   let endpoint=base+'latest.json?t='+Date.now();
   try{
    const head=await fetch('https://api.github.com/repos/about0122/radwatch-taiwan/git/ref/heads/main?t='+Date.now(),options);
    if(head.ok){
     const sha=(await head.json())?.object?.sha;
     if(/^[a-f0-9]{40}$/.test(sha))endpoint=base.replace('/main/','/'+sha+'/')+'latest.json';
    }
   }catch{}
   const res=await fetch(endpoint,options);
   if(!res.ok)throw Error('即時資料尚未提供');
   feed=parseFeed(await res.json());
   if(Date.now()-timeMs(feed.publish)>2400000)throw Error('即時資料逾時');
  }catch{
   const res=await fetch(base+'snapshot.json?t='+Date.now(),options);
   if(!res.ok)throw Error('目前無法連線');
   feed=parseFeed(await res.json());
  }
  const {list,publish,casks,caskMonitoring}=feed;
  fetchFailed=false;refreshCasks(casks,publish);refreshMonitoring(caskMonitoring,publish);
  setData(list,publish);renderActive();$('loadMessage').textContent='已檢查公開快照。各站顯示擷取時間。';
 }catch(e){fetchFailed=true;$('about').querySelector('span').textContent='最近快照';renderActive();$('loadMessage').textContent='目前無法取得更新資料，已保留最近實測快照。'}
 finally{clearTimeout(stop);$('refresh').disabled=false;fetchBusy=false}
}
function renderKnowledge(){if(!$('knowledgeBody').children.length){$('knowledgeBody').innerHTML=KNOWLEDGE_HTML;const wp=$('wastePlay');if(wp)wp.onclick=()=>{const v=$('wasteVideo');if(v){v.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/jBp1FNceTTA" title="乾貯護箱撞擊試驗" loading="lazy" allowfullscreen></iframe>';wp.hidden=true}}}renderKnowledgeData()}
function renderKnowledgeData(){
 const c=$('wasteCasks');if(c)c.innerHTML=PLANTS.slice(0,2).map(p=>{const i=monitoredInventory(p);return '<p><strong>'+p.title+'：'+(i.monitor?i.count+' / '+i.monitor.total+' 箱（共 '+num(i.count*p.perCask)+' 束）':'台電監測資料待更新')+'</strong>'+(i.monitor?'<br>'+monitoringLine(i)+' · 每箱 '+p.perCask+' 束換算':'')+'</p>'}).join('');
 const b=$('wasteCompare');if(b){const all=sourceData.filter(r=>[dry,dry2].includes(r.network)&&refs.some(x=>x.station===r.station));b.innerHTML=all.map(r=>'<p>'+readingLabel(r)+'　<strong>'+doseText(r.value)+'</strong>　'+taggedTime(r)+(fresh(r)?'':'（待更新）')+'</p>').join('')+'<p>台北市測站</p>'+stations.filter(r=>r.network==='台北市監測網').map(r=>'<p>'+r.station+'　<strong>'+doseText(r.value)+'</strong>　'+shortReadingTime(r)+(fresh(r)?'':'（待更新）')+'</p>').join('')}
}
function syncLabels(){
 const small=matchMedia('(max-width:419px)').matches;
 for(const item of $('speed').options)item.textContent=(small?'':'每站 ')+item.value+' 秒';
 $('search').placeholder=small?'站名或景點':'搜尋測站、縣市或景點';
}
function wire(){
 syncLabels();
 matchMedia('(max-width:419px)').addEventListener('change',syncLabels);
 document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)openMode(b.dataset.open)};
 $('home').onclick=()=>{selected=national+'|台北';openMode('tour')};
 $('play').onclick=()=>togglePlaying(!playing);
 $('speed').onchange=resetTimer;
 $('prev').onclick=()=>advance(-1);
 $('next').onclick=()=>advance(1);
 $('miniCompare').onclick=()=>{comparePlant=1;openMode('compare')};
 $('comparePlant').onclick=e=>{const b=e.target.closest('[data-plant]');if(!b)return;comparePlant=Number(b.dataset.plant);if(selected===dry2)selected=key(routeStation(active));renderChart()};
 $('changeStation').onclick=openStationList;
 $('chooseStop').onclick=openStationList;
 $('quick').onclick=e=>{const b=e.target.closest('[data-idx]');if(b){const i=Number(b.dataset.idx);selected=i===ROUTE.length?dry2:key(routeStation(i));renderChart();$('quick').children[i].focus({preventScroll:true});if($('chartTitle').getBoundingClientRect().top<0)window.scrollTo(0,0)}};
 $('rows').onclick=e=>{
   const b=e.target.closest('[data-row],[data-tour]');if(!b)return;
   selected=key(stations[Number(b.dataset.tour??b.dataset.row)]);
   openMode(b.hasAttribute('data-tour')?'tour':'compare');
 };
 $('areas').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;area=regions[+b.dataset.id];[...$('areas').children].forEach(el=>el.setAttribute('aria-pressed',String(b===el)));renderList()};
 $('search').oninput=renderList;$('sort').onchange=renderList;
 $('about').onclick=()=>{$('info').showModal();resetTimer()};
 $('close').onclick=()=>$('info').close();$('info').onclose=resetTimer;
 $('info').onclick=e=>{if(e.target===$('info')){const r=$('info').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('info').close()}};
 $('refresh').onclick=refresh;
 $('download').onclick=exportCard;
 $('full').hidden=!document.fullscreenEnabled;
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('瀏覽器未開放全螢幕，電腦可按 F11。')}};
 document.addEventListener('fullscreenchange',()=>{let fs=!!document.fullscreenElement;$('full').innerHTML=icon(fs?'shrink':'expand');$('full').title=fs?'離開全螢幕':'全螢幕';$('full').setAttribute('aria-label',$('full').title)});
 document.addEventListener('visibilitychange',resetTimer);
 document.addEventListener('keydown',e=>{
   if($('info').open||$('storageDetail').open||e.altKey||e.metaKey||e.ctrlKey||/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))return;
   if(e.key==='Escape'&&mode!=='tour'){openMode('tour');return}
   if(mode!=='tour'&&mode!=='plants')return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}
   if(e.code==='Space'&&e.target===document.body){e.preventDefault();togglePlaying(!playing)}
 });
 let x=0,y=0;
 for(const main of document.querySelectorAll('.tour-main,.plant-main')){
 main.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 main.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*2)advance(dx<0?1:-1)},{passive:true});
 }
}
setData(INITIAL,INITIAL_BATCH);initArt();wire();initPlants();if(!plantFromHash()){
 renderTour(false);togglePlaying(playing);
 initialCounty().then(county=>{
  if(!initialLocationPending)return;
  initialLocationPending=false;
  const index=firstInCounty.get(county)??firstInCounty.get('台北市');
  if(mode==='tour')jump(index);
  else resetTimer();
 });
}else{initialLocationPending=false;resetTimer()}
refresh();setInterval(refresh,1800000);


async function exportCard(){
 const {pair,group:rows,lines,name:title,s,plantName,captions}=chartData(),i=pair||s.network===dry2?ROUTE.length+1:indexFor(s);
 if(rows.some(r=>!valid(r.value))){toast('這一批缺少比較所需的有效讀值。');return}
 $('download').disabled=true;
 try{
   await document.fonts.ready;
   const cv=document.createElement('canvas');cv.width=1080;cv.height=1080;
   const ctx=cv.getContext('2d'),gold='#ffdb8c',ice='#9de3dc',cream='#fffbf2',sub='#cddfe4',ink='#081c28';
   const red='#ff6b6b';
   const font='"DM","PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
   function write(content,x,y,sz,col,style=700,end=false){
    ctx.textAlign=end?'right':'left';ctx.fillStyle=col;ctx.font=style+' '+sz+'px '+font;ctx.fillText(content,x,y);
   }
   function fit(content,x,y,maxWidth,preferred,col,weight=700,end=false){
    let sz=preferred;ctx.font=weight+' '+sz+'px '+font;
    while(ctx.measureText(content).width>maxWidth&&sz>12){sz--;ctx.font=weight+' '+sz+'px '+font}
    write(content,x,y,sz,col,weight,end);
   }
   ctx.fillStyle=ink;ctx.fillRect(0,0,1080,1080);
   if(i>=0){
     const img=new Image();img.src=sourceAt(i);await img.decode();
     const h=1080*img.naturalHeight/img.naturalWidth;
     ctx.drawImage(img,0,-h*.19,1080,h);
     let sky=ctx.createLinearGradient(0,0,0,398);
     sky.addColorStop(0,'#00111b91');sky.addColorStop(.43,'#04172341');sky.addColorStop(1,ink);
     ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1080);
     const shade=ctx.createLinearGradient(0,0,980,0);
     shade.addColorStop(0,'#03151fbe');shade.addColorStop(1,'#061b2600');
     ctx.fillStyle=shade;ctx.fillRect(0,0,1080,398);
   }else{
     const g=ctx.createLinearGradient(0,0,840,440);
     g.addColorStop(0,'#143849');g.addColorStop(1,ink);ctx.fillStyle=g;ctx.fillRect(0,0,1080,395);
     ctx.save();ctx.translate(810,31);ctx.scale(1.55,1.55);ctx.strokeStyle='#95dfd981';ctx.fillStyle='#95dfd913';ctx.lineWidth=1.2;const path=new Path2D(ISLAND.outline);ctx.fill(path);ctx.stroke(path);ctx.restore();
   }
   write('RADWATCH   /   TAIWAN',60,73,30,gold);
   write((rows.every(fresh)?'實測快照':'最近實測快照')+'   '+dateMark.replaceAll('-','/'),1020,73,29,cream,700,true);
   fit(pair?'核二與核一廠室外乾貯設施比較':title+'與'+plantName+'室外乾貯設施比較',58,198,964,76,cream);
   write('環境輻射劑量率',62,268,36,gold);
   const max=Math.max(...sourceData.filter(t=>valid(t.value)).map(t=>t.value),.001);
   const ceiling=Math.max(.02,Math.ceil(max/.02)*.02);
   rows.forEach((r,j)=>{
    const y=pair?367+j*116:390+j*159,isDry=[dry,dry2].includes(r.network),shade=isDry?ice:gold,numberColor=isDry?red:gold;
    const label=readingLabel(r);
    write(label,60,y,Math.min(42,Math.floor(334/label.length)),cream);
    fit(taggedTime(r),408,y-3,288,27,sub,400);
    write(fixed(r.value),892,y+6,62,numberColor,700,true);
    write(RATE_UNIT,1020,y+3,33,numberColor,700,true);
    ctx.fillStyle='#203b47';ctx.fillRect(60,y+31,960,26);
    ctx.fillStyle=shade;ctx.fillRect(60,y+31,valid(r.value)?960*r.value/ceiling:0,26);
   });
   ctx.fillStyle='#16303f';ctx.fillRect(60,823,960,2);
   lines.forEach((d,j)=>{
     const desc=d.text+(d.n?' '+RATE_UNIT:'');
     const x=j?390:60;
     fit(captions[j],x,895,310,26,sub,500);
     fit(desc,x,947,310,38,gold);
   });
   fit(OIL_LABEL,720,895,300,27,red);
   fit(OIL_VALUE,720,947,300,38,red);
   const source=pair?'資料來源：台電核二廠與核一廠乾貯監測':'資料來源：'+s.network+'、台電'+plantName+'乾貯監測';
   fit(source+'、核安會 OIL1（外釋後疏散參考）',60,1010,960,23,cream);
   fit('核能棒全台監測輻射網自動生成',1020,1044,960,24,cream,700,true);
   const png=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));
   if(!png)throw Error('export');
   const a=document.createElement('a');a.href=URL.createObjectURL(png);a.download='RADWATCH-'+title+'-'+(pair?'核二對核一':plantName)+'乾貯-'+dateMark+'.png';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   toast('已產生 1080 × 1080 比較圖卡');
 }catch(e){toast('瀏覽器未能產生圖卡，請稍後重試。')}
 finally{$('download').disabled=false}
}
