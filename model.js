import {catalogue} from './catalogue.js';
export const poster='https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
const entries=[
 ['lummox','Lummox County',50,19],['port','Port Gellhorn',28.5,34],['kelly','Kelly County',43,40],
 ['leonard','Leonard County',70,36],['vice','Vice-Dale County',72,57],['mariana','Mariana County',41.5,73],['keys','Leonida Keys',50.4,86.9]
];
export const kinds=[['all','All'],['areas','Areas & towns'],['landmarks','Landmarks'],['water','Water']];
export const allPlaces=catalogue.map(([id,name,region,kind,x,y,...aliases])=>({id,name,region,kind,x,y,aliases}));
export const regions=entries.map(([id,name,x,y])=>({id,name,x,y,places:allPlaces.filter(p=>p.region===id)}));
const placeIds=new Set(allPlaces.map(p=>p.id));
const regionById=new Map(regions.map(r=>[r.id,r]));
const currentId=id=>id==='draken-island'?'draper-island':id;
const normalized=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function placesIn(region,kind='all'){
 const places=region?.places||allPlaces;
 return kind==='all'?places:places.filter(p=>p.kind===kind);
}
export function searchPlaces(query){
 const q=normalized(query);
 if(!q)return [];
 const terms=q.split(' ');
 return allPlaces.filter(p=>[p.name,...p.aliases].some(s=>{const n=normalized(s);return terms.every(t=>n.includes(t));}))
  .map(p=>({p,r:regionById.get(p.region)}));
}
export const progressKey='leonida-neighborhoods.v1';
export function readProgress(raw){
 try { const data=JSON.parse(raw); return new Set(Array.isArray(data)?data.map(currentId).filter(id=>placeIds.has(id)):[]); }
 catch { return new Set(); }
}
export function summarize(places,complete){return {done:places.filter(p=>complete.has(p.id)).length,total:places.length};}
