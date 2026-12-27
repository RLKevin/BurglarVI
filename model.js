export const poster='https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
const entries=[
 ['lummox','Lummox County',50,19,3.8,[['bonanza','Bonanza',48,14.2],['grayson','Grayson',37.8,21.8],['millport','Millport',66.3,23]]],
 ['port','Port Gellhorn',28.5,34,4,[['port-gellhorn','Port Gellhorn',30.2,35.8],['draken-island','Draken Island',24.3,30]]],
 ['kelly','Kelly County',43,40,4,[['capri','Capri',28.5,52.8]]],
 ['leonard','Leonard County',70,36,4,[['ambrosia','Ambrosia',55.5,35.7],['belville','Belville',65.5,39.6],['waning-sands','Waning Sands',74,32.2]]],
 ['vice','Vice-Dale County',72,57,4.4,[['la-perle','La Perle',66.7,46.5],['balsero','Balsero',58.4,50],['rockridge','Rockridge',65,49.8],['crosstown','Crosstown',69.7,49.6],['little-cuba','Little Cuba',66,53.35],['downtown','Downtown',71,53.5],['vespucci-island','Vespucci Island',77.6,48.5],['starfish-island','Starfish Island',78.5,51.35],['washington-beach','Washington Beach',86.7,44.4],['ocean-beach','Ocean Beach',86.2,52.3],['tequesta','Tequesta',67.1,59.6],['catalan-key','Catalan Key',73,63.9]]],
 ['mariana','Mariana County',41.5,73,4,[['grassrivers','Grassrivers',45,66.2],['hamlet','Hamlet',56.2,68.6],['watson-bay','Watson Bay',43,70.3]]],
 ['keys','Leonida Keys',50.4,86.9,3.6,[['key-lento','Key Lento',56.9,83.3],['southwind','Southwind',31.4,85.5]]]
];
export const regions=entries.map(([id,name,x,y,zoom,places])=>({id,name,x,y,zoom,places:places.map(([id,name,x,y])=>({id,name,x,y}))}));
export const allPlaces=regions.flatMap(r=>r.places);
const placeIds=new Set(allPlaces.map(p=>p.id));
export const progressKey='leonida-neighborhoods.v1';
export function readProgress(raw){
 try { const data=JSON.parse(raw); return new Set(Array.isArray(data)?data.filter(id=>placeIds.has(id)):[]); }
 catch { return new Set(); }
}
export function summarize(places,complete){return {done:places.filter(p=>complete.has(p.id)).length,total:places.length};}
