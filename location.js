'use strict';
// County outline data from the existing RADWATCH 3D map (twgeojson).
function countyContains(ring,x,y){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function countyAt(regions,lat,lon){
 for(const [name,polygons] of Object.entries(regions))
  if(polygons.some(p=>countyContains(p[0],lon,lat)&&!p.slice(1).some(h=>countyContains(h,lon,lat))))return name;
 return '台北市';
}
async function initialCounty(){
 if(!navigator.geolocation)return '台北市';
 try{
  const pos=await new Promise((resolve,reject)=>{const limit=setTimeout(()=>reject(Error('timeout')),10000);navigator.geolocation.getCurrentPosition(p=>{clearTimeout(limit);resolve(p)},e=>{clearTimeout(limit);reject(e)},{enableHighAccuracy:false,timeout:8000,maximumAge:300000})});
  const response=await fetch('./county-boundaries.json');
  if(!response.ok)throw Error('county map unavailable');
  return countyAt(await response.json(),pos.coords.latitude,pos.coords.longitude);
 }catch{return '台北市'}
}
