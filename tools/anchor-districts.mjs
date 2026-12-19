// Coordinates are district blocks. Roads meet at matching positions on every edge.
const site=(id,name,x,y,w,h,style,interior,story,floors=2,sign='')=>
  ({id,name,x,y,w,h,style,interior,story,floors,sign,shop:['shop','restaurant','market'].includes(interior)});
export const districts = [
  {id:'canopy',name:'Canopy Gardens',x:0,y:0,greenery:1.8,density:0.7,places:[
    site('GardenHomes','Garden Homes',3,4,8,6,'concrete','homePort','Homes built beside the native canopy.',3),
    site('SeedHouse','Seed House',30,4,9,6,'sand','shop','A small nursery selling cultivated native plants.',2,'Seed House'),
    site('CanopyCafe','Canopy Café',30,23,10,7,'glass','restaurant','A café looking out over the gardens.',2,'Canopy Café'),
  ]},
  {id:'north',name:'Glass Garden Quarter',x:1,y:0,greenery:1.5,density:0.8,places:[
    site('GlassHomes','Glass Homes',3,4,8,6,'glass','homeMarket','Apartments built around a sheltered garden.',3),
    site('Botanical','Botanical Exchange',30,4,9,6,'concrete','shop','A shop for local growers.',2,'Botanical Exchange'),
    site('GardenDiner','Garden Diner',30,23,10,7,'sand','restaurant','A quiet neighborhood diner.',2,'Garden Diner'),
  ]},
  {id:'northfreight',name:'North Freight',x:2,y:0,greenery:0.7,density:0.9,places:[
    site('FreightHomes','Freight Residences',3,4,8,6,'concrete','homePort','Housing for freight workers.',2),
    site('FreightOffice','Freight Office',54,4,12,7,'glass','industrial','A freight handling depot.',2,'Freight Office'),
    site('NorthStore','North Storage',55,22,12,9,'concrete','industrial','Cargo storage beside the freight lanes.',2,'North Storage'),
  ]},
  {id:'lantern',name:'Lantern Quarter',x:0,y:1,greenery:1.1,density:1.1,places:[
    site('LanternHomes','Lantern Apartments',3,4,8,6,'sand','homeMarket','Apartments above the old market streets.',3),
    site('LanternBakery','Lantern Bakery',30,4,9,6,'sand','shop','Fresh food is sold from a small counter.',2,'Lantern Bakery'),
    site('LanternDining','Lantern Dining Hall',30,23,10,7,'glass','restaurant','A busy place for port workers to eat.',3,'Dining Hall'),
  ]},
  {id:'center',name:'Lower Port',x:1,y:1},
  {id:'foundry',name:'Foundry District',x:2,y:1,greenery:0.7,density:1,places:[
    site('FoundryHomes','Foundry Apartments',3,4,8,6,'concrete','homePort','Homes for foundry workers.',3),
    site('Foundry','Foundry Hall',54,4,12,7,'glass','industrial','A large industrial hall.',2,'Foundry Hall'),
    site('ToolWorks','Tool Works',55,22,12,9,'concrete','workshop','A repair facility with heavy equipment.',2,'Tool Works'),
  ]},
  {id:'oldhab',name:'Old Habitats',x:0,y:2,greenery:1.3,density:1.2,places:[
    site('OldHomes','Old Habitat Homes',3,4,8,6,'brick','home','Older homes built by the first port workers.',3),
    site('OldWorkshop','Habitat Workshop',3,22,10,7,'concrete','workshop','A neighborhood repair shop.',2,'Habitat Workshop'),
    site('HabStore','Habitat Store',30,4,9,6,'sand','shop','A local store for everyday supplies.',2,'Habitat Store'),
  ]},
  {id:'south',name:'South Port',x:1,y:2,greenery:1,density:1,places:[
    site('SouthHomes','South Port Homes',3,4,8,6,'concrete','homePort','Apartments close to the southern port.',3),
    site('SouthCafe','South Café',30,4,9,6,'sand','restaurant','A café serving shift workers.',2,'South Café'),
    site('SouthRepair','South Repair',30,23,10,7,'concrete','workshop','A busy maintenance yard.',2,'South Repair'),
  ]},
  {id:'cargo',name:'Cargo Terminal',x:2,y:2,greenery:0.6,density:1,places:[
    site('CargoOffice','Cargo Office',54,4,12,7,'glass','industrial','An office overlooking the cargo lanes.',3,'Cargo Office'),
    site('CargoDepot','Cargo Depot',55,22,12,9,'concrete','industrial','A depot for incoming cargo.',2,'Cargo Depot'),
    site('CargoHomes','Cargo Residences',3,4,8,6,'concrete','homePort','Housing for terminal staff.',2),
  ]},
];
