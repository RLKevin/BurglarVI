export const poster='https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
// Place pins against the 2805 × 3840 Rockstar poster, not a separate fan map.
const crop=(left,top,scale=1)=>(id,name,x,y)=>[id,name,100*(left+x*scale)/2805,100*(top+y*scale)/3840];
const north=crop(0,200,2805/1450), mid=crop(0,1120,2805/1450);
const vice=crop(1550,1570), south=crop(550,2350,1850/1450), west=crop(300,1920), keys=crop(620,3080), westKeys=crop(350,2920);
const entries=[
 ['lummox','Lummox County',50,19,3.8,[
  north('bonanza','Bonanza',700,178), north('grayson','Grayson',550,329), north('millport','Millport',956,351),
  north('moreau','Moreau',751,227), north('mount-kalaga','Mount Kalaga National Park',717,346),
  north('hyde-island','Hyde Island',837,124), north('saint-attanay-islands','Saint Attanay Islands',768,156),
  north('featherstone-islands','Featherstone Islands',551,208), north('frampton-islands','Frampton Islands',937,186)
 ]],
 ['port','Port Gellhorn',28.5,34,4,[
  mid('port-gellhorn','Port Gellhorn',434,130), ['draken-island','Draken Island',24.3,30],
  north('draper-island','Draper Island',352,491), north('zephyr-islands','Zephyr Islands',368,403),
  mid('wild-hog-point','Wild Hog Point',354,195), mid('sandbars','Sandbars',208,226), mid('crude-islands','Crude Islands',270,292)
 ]],
 ['kelly','Kelly County',43,40,4,[
  west('capri','Capri',506,105), west('belpoint','Belpoint',190,189), north('manifest-canyon','Manifest Canyon',567,482),
  mid('frogswater','Frogswater',645,104), mid('emerald-springs','Emerald Springs',667,257),
  mid('buckskin-swamp','Buckskin Swamp',702,359), mid('gellhorn','Gellhorn',511,309)
 ]],
 ['leonard','Leonard County',70,36,4,[
  mid('ambrosia','Ambrosia',816,131), mid('belville','Belville',954,207), mid('waning-sands','Waning Sands',1066,62),
  mid('vinewood-beach','Vinewood Beach',1145,86), north('little-hardin-island','Little Hardin Island',1121,392),
  north('richard-barebone','Richard Barebone State Park',1034,423)
 ]],
 ['vice','Vice-Dale County',72,57,4.4,[
  vice('leaf-links','Leaf Links',624,34), vice('decor-district','Decor District',487,96),
  vice('stockyard','Stockyard',478,158), vice('la-perle','La Perle',358,215), vice('bayside','Bayside',470,244),
  vice('balsero','Balsero',89,350), vice('rockridge','Rockridge',280,342), vice('crosstown','Crosstown',406,337),
  vice('little-cuba','Little Cuba',304,477), vice('downtown','Downtown',425,484), vice('salton','Salton',196,507),
  vice('vespucci-island','Vespucci Island',626,299), vice('salton-memorial-island','Salton Memorial Island',638,349), vice('starfish-island','Starfish Island',657,404),
  vice('washington-island','Washington Island',778,95), vice('washington-beach','Washington Beach',874,137),
  vice('penmarch-isle','Penmarch Isle',684,130), vice('oldby-island','Oldby Island',798,190),
  vice('rialto-islands','Rialto Islands',598,223), vice('casanova-island','Casanova Island',686,248),
  vice('catalan-island','Catalan Island',548,276), vice('ocean-beach','Ocean Beach',868,438), vice('waxman-island','Waxman Island',613,477),
  vice('port-vice-city','Port Vice City',708,566), vice('tequesta','Tequesta',337,715), vice('tequesta-retreat','Tequesta Retreat',497,705),
  vice('dalton-island','Dalton Island',883,717), vice('gloriana-key','Gloriana Key',688,833), vice('catalan-key','Catalan Key',496,898),
  south('peacock-bay','Peacock Bay',1028,85), south('southside','Southside',943,116), west('bluegrass','Bluegrass',1270,510)
 ]],
 ['mariana','Mariana County',41.5,73,4,[
  south('grassrivers','Grassrivers',562,154), south('hamlet','Hamlet',804,222), south('watson-bay','Watson Bay',521,273),
  south('big-pine','Big Pine',434,34), south('bobcat-key','Bobcat Key',289,93), south('pelican-valley','Pelican Valley',720,363)
 ]],
 ['keys','Leonida Keys',50.4,86.9,3.6,[
  keys('key-lento','Key Lento',970,119), keys('southwind','Southwind',297,201), keys('goose-key','Goose Key',159,171),
  keys('permit-keys','Permit Keys',408,159), keys('maroon-key','Maroon Key',645,225), keys('abismo-key','Abismo Key',641,316),
  westKeys('riquezas-keys','Riquezas Keys',264,268), south('shoeless-keys','Shoeless Keys',898,440), south('corsair-key','Corsair Key',1056,380)
 ]]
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
