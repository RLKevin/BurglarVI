export const poster = 'https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
export const regions = [
  {id:'lummox', name:'Lummox County', x:49.9,y:20.1, areas:['Mount Kalaga','Grayson','Bonanza','Millport']},
  {id:'port', name:'Port Gellhorn', x:28.2,y:33.7, areas:['Port Gellhorn']},
  {id:'kelly', name:'Kelly County', x:42.6,y:40.8, areas:['Capri']},
  {id:'leonard', name:'Leonard County', x:69.9,y:35.7, areas:['Ambrosia','Belville','Waning Sands']},
  {id:'vice', name:'Vice-Dale County', x:71,y:57.5, areas:['Vice City','Vice Beach','Little Cuba','La Perle','Starfish Island','Vespucci Island']},
  {id:'mariana', name:'Mariana County', x:41.4,y:73, areas:['Grassrivers','Hamlet','Watson Bay']},
  {id:'keys', name:'Leonida Keys', x:50.4,y:86.9, areas:['Key Lento','Southwind']}
];
const playbook = 'https://gtaplaybook.com/gta6/map/#pin-';
const activities = 'https://www.gta6activities.com/map#place=';
const entries = [
  ['key-lento-gun','keys','Key Lento','Yellow stilt house','Near the Rusty Anchor.',playbook+'weapon-gun-nut-sms-01-2'],
  ['key-lento-green','keys','Key Lento','Bayfront stilt house','Look for the green outdoor stairs.',playbook+'weapon-unpacked-comshot-12'],
  ['key-lento-party','keys','Key Lento','Dolphin Drive party house','Listen for the music on Dolphin Drive.',playbook+'watch-novak-laurent-alcazar-key-lento'],
  ['farmacia-house','vice','Little Cuba','Flat above Farmacia Tu Salud','Above the pharmacy.',activities+'little-cuba-flat-above-farmacia-tu-salud'],
  ['la-perle-house','vice','La Perle','NW 10th Ave house','Residential location on NW 10th Ave.',playbook+'safe-la-perle-house'],
  ['vespucci-mansion','vice','Vespucci Island','Modern waterfront mansion','On the northwest coast of the island.',playbook+'watch-crowex-ambassador-variant-vespucci-island'],
  ['ambrosia-maple','leonard','Ambrosia','Maple Lane house','White house on a corner.',playbook+'weapon-gun-nut-sms-01-4'],
  ['belville-collector','leonard','Belville',"Card collector’s house",'',activities+'belville-card-collectors-house'],
  ['capri-villa','kelly','Capri','Clovis Way villa','Residential location on Clovis Way.',playbook+'watch-novak-laurent-argonaut-capri'],
  ['port-prairie','port','Port Gellhorn','Prairie Court trailer','In the Prairie Court trailer park.',playbook+'safe-prairie-court-trailer']
];
const seeds = entries.map(([id,region,area,name,note])=>({id,region,area,name,note}));
const refs = new Map(entries.map(entry=>[entry[0],entry[5]]));
export const referenceMap = h => refs.get(h.id);
const ids = new Set(regions.map(r => r.id));
const seedIds = new Set(seeds.map(h => h.id));
const idOK = x => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const textOK = (x, length, required = false) => typeof x === 'string' && x.length <= length && (!required || x.trim().length > 0);
const posOK = n => typeof n === 'number' && n >= 0 && n <= 1;
const bad = () => { throw new Error('This is not a valid Leonida House Log backup.'); };
export const isLead = h => seedIds.has(h.id);

export function readLog(raw) {
  if (raw === undefined || raw === null) return {version:1, map:null, houses:seeds.map(h => ({...h, done:false,pin:null}))};
  const data = JSON.parse(raw);
  if (!data || data.version !== 1 || !Array.isArray(data.houses) || data.houses.length > 2000) bad();
  const map = data.map;
  if (map !== null && (!map || !idOK(map.id) || map.id === 'atlas' || typeof map.image !== 'string' || map.image.length > 2800000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(map.image) || !Number.isInteger(map.width) || !Number.isInteger(map.height) || map.width < 1 || map.height < 1 || map.width > 3200 || map.height > 3200)) bad();
  const seen = new Set();
  const houses = data.houses.map(h => {
    if (!h || !idOK(h.id) || seen.has(h.id) || !ids.has(h.region) || !textOK(h.area,60,true) || !textOK(h.name,100,true) || !textOK(h.note,500) || typeof h.done !== 'boolean') bad();
    const pin = h.pin;
    if (pin !== null && (!pin || !posOK(pin.x) || !posOK(pin.y) || !(pin.map === 'atlas' || (map && pin.map === map.id)))) bad();
    seen.add(h.id);
    return {id:h.id, region:h.region, area:h.area, name:h.name, note:h.note, done:h.done, pin:pin && {x:pin.x,y:pin.y,map:pin.map}};
  });
  return {version:1, map:map && {id:map.id,image:map.image,width:map.width,height:map.height}, houses};
}

export function select(state, region, area, status, query) {
  const q = query.trim().toLocaleLowerCase();
  return state.houses.filter(h => (!region || h.region === region) && (!area || h.area === area) && (status === 'all' || h.done === (status === 'done')) && `${h.name} ${h.area} ${h.note}`.toLocaleLowerCase().includes(q));
}

export function pinAt(x,y,rect,map) {
  if (!rect.width || !rect.height) return null;
  const px = (x-rect.left)/rect.width, py=(y-rect.top)/rect.height;
  return posOK(px) && posOK(py) ? {x:px,y:py,map} : null;
}
