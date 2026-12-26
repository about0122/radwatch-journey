'use strict';
// Official inventory and HA temperature-monitoring estimates are independent.
const dry2='核二廠乾貯';
const FUEL_DATE='2026-12-10';
const REPORT_URL='https://ppg.ly.gov.tw/ppg/SittingAttachment/download/2026120289/40104250891060222006.pdf#page=89';
const NUSC_URL='https://www.nusc.gov.tw/%E7%89%A9%E6%96%99%E7%AE%A1%E5%88%B6/%E4%B9%BE%E5%BC%8F%E8%B2%AF%E5%AD%98%E7%AE%A1%E5%88%B6/%E6%A0%B8%E9%9B%BB%E5%BB%A0%E7%94%A8%E9%81%8E%E6%A0%B8%E5%AD%90%E7%87%83%E6%96%99%E8%B2%AF%E5%AD%98%E8%A1%A8--6_5206_5221.html';
const PLANTS=[
 {title:'核一廠',place:'新北市石門區',name:'CHINSHAN',image:'chinshan',station:'石門',network:'核一廠乾貯',kind:'室外乾貯護箱',casks:17,perCask:56,total:952,description:'核一廠的室外乾貯設施已取得運轉執照。核安會記載，台電已將 952 束用過核燃料移入 17 組貯存護箱。'},
 {title:'核二廠',place:'新北市萬里區',name:'KUOSHENG',image:'kuosheng',station:'萬里',network:'核二廠乾貯',kind:'乾貯護箱（熱測試）',casks:2,perCask:87,total:174,description:'這兩箱是在室外乾貯設施試運轉的熱測試階段完成裝填與運貯。依核安會 2026 年 12 月書面報告，台電已提出運轉執照申請，當時仍在審查中。'},
 {title:'核三廠',place:'屏東縣恆春鎮',name:'MAANSHAN',image:'maanshan',station:'後壁湖',kind:'用過燃料池',casks:null,pools:[1879,1906],total:3785,description:'核安會將核三廠的乾貯場貯存量列為 NA。這 3,785 束用過核燃料都列在兩座燃料池內。台電規劃的室內乾貯容量和實際入貯數量是不同的統計項目。'}
];
const num=n=>n.toLocaleString('en-US');
let plantIndex=0;
let inventoryByPlant={};
function resetCasks(){
 inventoryByPlant=Object.fromEntries(PLANTS.map(p=>[p.title,{count:p.casks,date:FUEL_DATE,url:NUSC_URL,baseline:true}]));
}
resetCasks();
function refreshCasks(casks,publish){
 // Use the confirmed column only, never a site's temperature sensor/slot count.
 if(!Array.isArray(casks))return;
 for(const plant of PLANTS){
   const r=casks.find(row=>Array.isArray(row)&&row[0]===plant.title);
   if(!r)continue;
   const count=Number(r[1]),date=String(r[2]||'').slice(0,10);
   if(!/^\d+$/.test(String(r[1]))||count<1||count>100||!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
   const t=Date.parse(date+'T00:00:00Z');
   if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||date>publish.slice(0,10)||date<=inventoryByPlant[plant.title].date)continue;
   if(plant.casks===null||/未取得|未確認|保留前次|估算|推估|待確認/.test(String(r[4])))continue;
   let link;
   try{link=new URL(String(r[3]))}catch{continue}
   if(link.protocol!=='https:'||!/(^|\.)(nusc\.gov\.tw|taipower\.com\.tw|ly\.gov\.tw)$/.test(link.hostname)||link.username||link.password)continue;
   inventoryByPlant[plant.title]={count,date,url:link.href,baseline:false};
 }
}
// HA publishes live and previously observed positions separately from official loaded inventory.
const monitoringByPlant={};
const monitorMissing=new Set();
const monitorKeys=['npp1','npp2'];
const tempSources=['https://service.taipower.com.tw/wapp4/DSTMS/DSTMP.aspx','https://service.taipower.com.tw/ksds1/'];
const cacheKey='radwatch-cask-monitor-v1';
const monitorTime=v=>{
 const m=String(v??'').match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
 return m?m[1]+' '+m[2]:'';
};
function refreshMonitoring(feed,publish,save=true){
 for(let index=0;index<2;index++){
  const p=PLANTS[index],key=monitorKeys[index],m=feed?.[key];
  if(save)monitorMissing.add(p.title);
  if(!m||m.schema_version!==1||m.plant!==p.title||m.source_url!==tempSources[index]||m.assemblies_per_cask!==p.perCask)continue;
  const active=m.active_casks,observed=m.previously_observed_casks,offline=m.offline_casks;
  const cap=index===0?30:27;
  if(![active,observed,offline].every(Number.isInteger)||active<0||observed<1||observed>cap||active>observed||offline!==observed-active)continue;
  const date=monitorTime(m.official_time),fetched=monitorTime(m.fetched_at),published=monitorTime(publish);
  if(!date||!fetched||!published)continue;
  const ms=t=>Date.parse(t.replace(' ','T')+'+08:00');
  if(![date,fetched,published].every(t=>Number.isFinite(ms(t)))||ms(fetched)>ms(published)+180000||ms(date)>ms(fetched)+180000)continue;
  const prior=monitoringByPlant[p.title];
  if(prior&&(fetched<prior.fetched||observed<prior.count))continue;
  if(save)monitorMissing.delete(p.title);
  monitoringByPlant[p.title]={count:observed,active,offline,date,fetched,url:tempSources[index],raw:m,publish:published};
 }
 if(save)try{localStorage.setItem(cacheKey,JSON.stringify(monitoringByPlant))}catch{}
}
try{
 const saved=JSON.parse(localStorage.getItem(cacheKey)||'{}');
 for(let i=0;i<2;i++){const m=saved[PLANTS[i].title];if(m)refreshMonitoring({[monitorKeys[i]]:m.raw},m.publish,false)}
}catch{}
function monitoredInventory(p){
 const official=inventoryByPlant[p.title],monitor=monitoringByPlant[p.title];
 if(!monitor)return {...official,official,monitor:null};
 const stale=fetchFailed||monitorMissing.has(p.title)||Date.now()-timeMs(monitor.fetched)>900000||Date.now()-timeMs(monitor.date)>900000;
 return {...official,count:monitor.count,official,monitor,stale};
}
function officialLine(p,status){
 const o=status.official;
 return '核安會官方統計：'+o.count+' 箱、'+num(o.baseline?p.total:o.count*p.perCask)+' 束（'+o.date.replaceAll('-','/')+'）';
}
function monitoringLine(status){
 const m=status.monitor;
 return '台電溫度監測 '+m.date.replaceAll('-','/')+(status.stale?'（保留最近資料）':'')+(m.offline?' · '+m.offline+' 箱曾有訊號、目前離線':'');
}
function plantFromHash(){
 const m=location.hash.match(/^#plant-([123])$/);
 if(!m)return false;
 plantIndex=Number(m[1])-1;openMode('plants');return true;
}
function syncPlantUrl(hash){
 if(location.hash===hash)return;
 try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function initPlants(){
 PLANTS.forEach((p,i)=>{
   const image=new Image();
   image.alt='';image.className='photo plant-photo';image.src='art/'+p.image+'.webp';image.decoding='async';image.fetchPriority='low';$('backdrops').append(image);
   const b=document.createElement('button');b.className='stop plant-stop';b.type='button';
   b.innerHTML='<img alt="" src="art/'+p.image+'.webp"><span class="plant-identity"><strong>'+p.title+'</strong><small>'+p.place+'</small></span><span class="plant-count"></span>';
   b.onclick=()=>movePlant(i);$('plantReel').append(b);
 });
 window.addEventListener('hashchange',()=>{if(!plantFromHash()&&mode==='plants')openMode('tour')});
 $('storageModel').onclick=showStorage;$('inventorySource').onclick=showStorage;
 $('closeDetail').onclick=()=>$('storageDetail').close();
 $('storageDetail').onclose=resetTimer;
 $('storageDetail').onclick=e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close()}};
 $('checkArea').onclick=()=>{
   selected=plantIndex===1?dry2:national+'|'+PLANTS[plantIndex].station;openMode('compare');
 };
}
function movePlant(n){
 plantIndex=(n+PLANTS.length)%PLANTS.length;renderPlant();resetTimer();
}
function renderPlant(animate=true){
 const p=PLANTS[plantIndex],status=monitoredInventory(p),pool=p.casks===null;
 const page=$('plants');page.dataset.plant=plantIndex+1;
 document.body.dataset.scenic=String(plantIndex+1);
 backdrop(ROUTE.length+plantIndex);
 syncPlantUrl('#plant-'+(plantIndex+1));
 $('place').textContent=p.place;$('plantEn').textContent=p.name;$('plantName').textContent=p.title;
 const metric=(label,n,unit)=>'<div class="metric"><span>'+label+'</span><div><b>'+n+'</b><span>'+unit+'</span></div></div>';
 $('inventory').innerHTML=pool?
 metric('用過燃料池合計',num(p.total),'束')+'<div class="metric planning"><span>室內乾貯</span><div>規劃中</div></div>':
 metric(status.monitor?'室外乾貯護箱（推估）':p.kind,status.count,'箱')+
 metric(status.monitor?'用過核燃料（推估）':status.baseline?'用過核燃料':'滿載估算',num(status.monitor?status.count*p.perCask:status.baseline?p.total:status.count*p.perCask),'束');
 $('statStamp').textContent=status.monitor?monitoringLine(status)+'\n'+officialLine(p,status):(status.baseline?'核安會統計':'護箱統計')+'　'+status.date.replaceAll('-','/')+(pool?'':'（尚無監測推估）')+'　·　查看依據';
 $('readingTitle').textContent=pool?'鄰近環境測站':'乾貯站輻射劑量率';
 const monitored=pool?['後壁湖','墾丁'].map(name=>stations.find(r=>r.station===name&&r.network===national)):
 ['乾貯北站','乾貯南站'].map(name=>sourceData.find(r=>r.network===p.network&&r.station===name));
 $('plantLines').innerHTML=monitored.map(r=>'<div class="plant-line"><span>'+pretty(r)+'</span><time>'+displayTime(r)+'</time><b>'+doseHTML(r.value)+'</b></div>').join('');
 $('localCompare').textContent=plantIndex===1?'比較核二與核一乾貯南北站':'比較'+p.station+'站與核一乾貯南北站';
 $('drawing').innerHTML=pool?drawPools('s'):drawCasks(status.count,plantIndex,'s');
 $('modelLabel').textContent=(pool?'兩座燃料池示意':'護箱數量示意')+'　·　放大查看';
 $('storageModel').setAttribute('aria-label','放大查看'+p.title+(pool?'兩座用過燃料池':status.count+' 箱乾貯護箱')+'示意圖');
 $('position').textContent=ordered(plantIndex+1);
 [...$('plantReel').children].forEach((el,i)=>{
  const q=PLANTS[i],count=monitoredInventory(q).count;
  const tag=count===null?'燃料池':count+' 箱'+(monitoringByPlant[q.title]?'（推估）':'');
  el.querySelector('.plant-count').textContent=tag;
  el.setAttribute('aria-label',q.title+' '+tag);
  if(i===plantIndex)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');
 });
 const target=page.querySelector('.plant-main');target.classList.remove('enter');
 if(animate){void target.offsetWidth;target.classList.add('enter')}
 if($('storageDetail').open)showStorage();
}
function showStorage(){
 const p=PLANTS[plantIndex],row=monitoredInventory(p),pool=p.casks===null;
 $('detailTitle').textContent=p.title+'　'+(pool?'用過燃料池':'乾式貯存護箱');
 $('detailFigure').innerHTML=pool?drawPools('z'):drawCasks(row.count,plantIndex,'z',matchMedia('(max-width:530px)').matches);
 const line=pool?'1,879 束 ＋ 1,906 束 ＝ 3,785 束':row.count+' 箱 × '+p.perCask+' 束／箱 ＝ '+num(row.monitor?row.count*p.perCask:row.baseline?p.total:row.count*p.perCask)+' 束';
 $('calculation').textContent=(row.monitor||!row.baseline?'滿載推估　':'')+line;
 $('detailCopy').textContent=row.monitor?officialLine(p,row)+'。台電監測有訊號的箱位為 '+row.monitor.active+' 箱，曾觀測到 '+row.monitor.count+' 箱。燃料束數依每箱滿載容量推估，並非官方確認入貯數量。':row.baseline?p.description:'護箱數採最新公開紀錄。燃料束數依每箱滿載容量估算，實際貯存量請以核安會統計為準。';
 $('detailFoot').textContent=(row.monitor?monitoringLine(row):'統計至 '+row.date.replaceAll('-','/'))+'。'+(pool?'兩池圖示只標示貯存量，水面與尺寸為示意。':'每個圖示代表一箱。排列和比例僅供示意。');
 if(plantIndex===1)$('detailFoot').textContent+='護箱外觀參考核一廠照片。';
 const sources=$('detailSources');sources.replaceChildren();
 function addLink(title,url){const a=document.createElement('a');a.textContent=title;a.href=url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a)}
 if(row.monitor)addLink('台電即時溫度監測',row.monitor.url);
 if(!row.baseline)addLink('護箱數量來源',row.url);
 addLink('核安會燃料貯存表',NUSC_URL);
 addLink('核安會書面報告',REPORT_URL);
 if(pool)addLink('台電核三乾貯計畫','https://service.taipower.com.tw/nbmi/dry-cask-storage/8/');
 if(!$('storageDetail').open){$('storageDetail').showModal();resetTimer();}
}


function drawCasks(count,plant,prefix,compact=false){
 if(!Number.isInteger(count)||count<1||count>100)return '';
 const key='pad-'+prefix;
 const rows=compact?Math.ceil(count/5):count<=6?1:count<=18?2:Math.ceil(count/10);
 const cols=Math.ceil(count/rows);
 const pitch=cols===2?121:102;
 const rise=109;
 const w=cols*pitch+34,h=139+(rows-1)*rise;
 const mid=w/2;
 // Repeat one cut-out of the pictured shield for each reported cask. Rows adapt to the available space.
 let s='<svg class="cask-art" role="img" aria-label="共 '+count+' 箱，依數量排列的示意圖" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">';
 s+='<defs><linearGradient id="'+key+'" x1=".3" y1="0" x2=".4" y2="1"><stop stop-color="#e8dece"/><stop offset="1" stop-color="#8e9fa8"/></linearGradient>';
 s+='<radialGradient id="'+key+'-shadow"><stop stop-color="#101b27" stop-opacity=".93"/><stop offset="1" stop-color="#152433" stop-opacity="0"/></radialGradient></defs>';
 const left=cols===2?25:34,foot=h-12;
 s+='<path d="M4 '+foot+'h'+(w-8)+'v6H4Z" fill="#53646f"/><path d="M4 '+foot+'L'+left+' 82H'+(w-left)+'L'+(w-4)+' '+foot+'Z" fill="url(#'+key+')" stroke="#c9d4d5" stroke-width="1.3"/>';
 for(let row=0;row<rows;row++){
   const n=Math.floor(count/rows)+(row>=rows-count%rows?1:0);
   const scale=1-.045*(rows-1-row)/Math.max(1,rows-1);
   const y=row*rise+2;
   for(let i=0;i<n;i++){
     const x=mid+(i-(n-1)*.5)*pitch*scale;
     s+='<g transform="translate('+x+' '+y+') scale('+scale+')">';
     s+='<ellipse cx="1" cy="115" rx="62" ry="10" fill="url(#'+key+'-shadow)"/>';
     s+='<image class="one-cask" href="art/cask.webp" x="-49" y="0" width="98" height="117.6" preserveAspectRatio="xMidYMid meet"/></g>';
   }
 }
 return s+'</svg>';
}
function drawPools(prefix){
 const id='w'+prefix;
 let s='<svg viewBox="0 0 640 210" class="pool-art" role="img" aria-label="核三廠一號機燃料池 1,879 束，二號機燃料池 1,906 束" xmlns="http://www.w3.org/2000/svg"><defs>';
 s+='<linearGradient id="'+id+'rim" x2=".9" y2=".7"><stop stop-color="#f1e8cd"/><stop offset=".5" stop-color="#bfd0d6"/><stop offset="1" stop-color="#778d98"/></linearGradient>';
 s+='<linearGradient id="'+id+'deep" x1="0" x2="0" y2="1"><stop stop-color="#1e465d"/><stop offset=".5" stop-color="#27617c"/><stop offset="1" stop-color="#142f49"/></linearGradient>';
 s+='<linearGradient id="'+id+'sea" x1=".2" x2=".47" y2=".9"><stop stop-color="#36d3dc"/><stop offset=".68" stop-color="#1288af"/><stop offset="1" stop-color="#55d1dc"/></linearGradient>';
 s+='<pattern id="'+id+'tile" width="14" height="9" patternUnits="userSpaceOnUse"><rect width="12" height="7" rx=".85" fill="#084362" stroke="#76e1e0" stroke-width=".75"/></pattern>';
 s+='<g id="'+id+'vat"><path d="M15 82v53l34 16h240v-61z" fill="url(#'+id+'deep)" stroke="#7298a9"/><path d="M15 82l34 16v53l-34-16z" fill="#375967"/><path d="M49 98v53h240V98Z" fill="url(#'+id+'deep)"/>';
 s+='<path d="M15 82 39 14H255L289 98H49Z" fill="url(#'+id+'rim)" stroke="#e9f6f5" stroke-width="1.5"/><path d="M32 77l16-53h197l28 63H58Z" fill="#153746"/>';
 s+='<path d="M34 77l15-47h194l25 57H58Z" fill="url(#'+id+'sea)"/><path d="M43 72l13-34h178l19 43H68Z" fill="url(#'+id+'tile)" opacity=".62"/>';
 s+='<path d="M41 61q28-13 78-1t94-3l31-22-6-5H50zM52 77l103-8-71 12zM183 83l63-12-31 11Z" fill="#effffe" opacity=".26"/>';
 s+='<path d="M86 100v49m159-49v49M49 103h240M49 146h240" fill="none" stroke="#5b8190" stroke-width="1"/><path d="M43 72l15-40h187M29 89l15 9h245" fill="none" stroke="#a5fcff" stroke-width="1.6"/>';
 s+='<path d="M16 69 37 3h220l24 64M18 74 39 9h218l27 65M37 3v12M257 3v12M112 3v11M188 3v11M19 66v12M280 65v15" fill="none" stroke="#f4d896" stroke-width="2" stroke-linejoin="round"/></g></defs>';
 return s+[0,1].map(i=>'<g transform="translate('+(i*315+8)+' 4)"><use class="one-pool" href="#'+id+'vat"/><text text-anchor="middle" font-family="DM, Microsoft JhengHei, sans-serif" font-weight="700" x="155" y="191" fill="#ffffff" font-size="24">'+(i?'二':'一')+'號機　<tspan fill="#ffdb88">'+(i?'1,906':'1,879')+' 束</tspan></text></g>').join('')+'</svg>';
}
