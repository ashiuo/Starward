// Original pixel-style concept art for the Anchor district.
export function makeAnchorArt() {
  let shapes = [];
  const box = (x,y,w,h,c) => shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const svg = (w,h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${shapes.join('')}</svg>`;
  const ink='#19242d', metal='#526773', light='#82969a', wood='#835a42', gold='#d6aa62', teal='#59c7bc';
  function crate(x,y) {
    box(x,y,12,11,ink);box(x+1,y+1,10,9,wood);box(x+2,y+2,8,2,gold);
    box(x+3,y+5,2,4,ink);box(x+8,y+5,2,4,ink);
  }
  function bench(x,y) {
    box(x,y,34,14,ink);box(x+1,y+1,32,9,metal);box(x+2,y+2,30,2,light);
    box(x+4,y+5,8,3,gold);box(x+17,y+5,10,2,teal);box(x+3,y+11,4,3,wood);
    box(x+27,y+11,4,3,wood);
  }
  function bed(x,y) {
    box(x,y,16,28,ink);box(x+2,y+2,12,24,metal);box(x+3,y+3,10,5,'#b5b9a6');
    box(x+3,y+9,10,15,'#427983');box(x+3,y+10,10,2,teal);
  }
  function terminal(x,y) {
    box(x,y,12,12,ink);box(x+1,y+1,10,8,metal);box(x+2,y+2,8,5,'#205b65');
    box(x+3,y+3,5,1,teal);box(x+3,y+5,3,1,teal);box(x+3,y+9,6,2,light);
  }
  function room(kind) {
    shapes=[];
    box(0,0,240,160,ink);box(4,4,232,152,metal);box(8,15,224,137,'#38464b');
    for(let y=16;y<150;y+=12) for(let x=8;x<232;x+=12) {
      box(x,y,11,11,((x+y)%3===0)?'#435054':'#3e4b50');
      box(x+1,y+1,2,1,metal);
    }
    box(8,5,224,9,'#26343c');
    for(let x=15;x<222;x+=25) {box(x,6,17,4,metal);box(x+2,7,13,2,kind==='home'?gold:teal);}
    box(107,151,26,9,ink);box(110,151,20,3,light);
    if(kind.startsWith('home')) {
      bed(15,22);bench(40,24);crate(16,63);crate(29,64);
      terminal(195,65);
      box(151,22,42,24,ink);box(153,24,38,19,wood);box(159,28,10,7,gold);
      box(174,29,12,2,light);box(153,48,9,7,wood);box(181,48,9,7,wood);
      crate(204,110);crate(217,110);
      if(kind==='homePort') {
        box(152,24,38,17,metal);box(156,27,30,8,'#397582');
        box(109,78,30,22,ink);box(111,80,26,18,'#427983');
      }
      if(kind==='homeMarket') {
        box(98,65,39,25,ink);box(100,67,35,21,wood);
        for(let x=103;x<132;x+=7)box(x,70,5,5,gold);
        box(102,92,8,5,wood);box(125,92,8,5,wood);
      }
    } else if(kind==='workshop') {
      for(let x=15;x<125;x+=37) bench(x,22);
      terminal(151,23);terminal(167,23);crate(208,23);crate(208,36);
      box(61,67,78,39,ink);box(63,69,74,35,'#58696a');
      box(68,73,64,3,gold);box(68,97,64,3,gold);
      box(76,79,47,13,metal);box(83,76,25,19,light);box(90,79,12,13,'#35444b');
      for(let x=16;x<53;x+=13) crate(x,118);
      bench(175,116);crate(212,118);
    } else if(kind==='restaurant') {
      terminal(17,22);bench(43,23);crate(210,23);
      for(const [x,y] of [[32,65],[87,65],[142,65],[183,108],[52,108]]) {
        box(x,y,26,19,ink);box(x+2,y+2,22,14,wood);
        box(x+5,y+4,5,5,gold);box(x+15,y+5,4,4,light);
        box(x+3,y-5,7,4,metal);box(x+15,y+18,7,4,metal);
      }
    } else if(kind==='market'||kind==='shop') {
      for(let x=15;x<205;x+=43) {
        box(x,23,36,24,ink);box(x+1,24,34,7,wood);
        for(let i=0;i<5;i++) box(x+2+i*6,24,3,6,gold);
        for(let i=0;i<3;i++) crate(x+2+i*11,34);
      }
      for(let y=72;y<132;y+=16) {crate(15,y);crate(211,y);}
    } else {
      terminal(17,22);terminal(32,22);bench(54,22);crate(209,24);
      box(39,61,162,70,ink);box(42,64,156,64,'#47555a');
      for(let x=46;x<195;x+=12) {box(x,66,6,2,gold);box(x,124,6,2,gold);}
      box(57,78,123,32,metal);box(63,82,111,24,light);
      box(75,75,14,37,ink);box(78,77,8,33,wood);box(143,75,14,37,ink);
      box(146,77,8,33,wood);box(95,86,35,15,'#286370');
    }
    return svg(240,160);
  }
  function ship(kind) {
    shapes=[];
    const hull=kind==='pilot'?'#bd8654':kind==='courier'?'#648fa1':'#748480';
    box(24,51,12,9,ink);box(24,52,8,6,teal);
    box(84,51,12,9,ink);box(88,52,8,6,teal);
    box(30,38,60,15,ink);box(33,39,54,12,hull);
    box(21,35,18,12,ink);box(23,36,14,9,metal);
    box(81,35,18,12,ink);box(83,36,14,9,metal);
    box(36,27,48,24,ink);box(39,28,42,20,hull);
    box(43,19,34,18,ink);box(45,20,30,16,hull);
    box(49,12,22,14,ink);box(51,13,18,12,'#397582');
    box(54,15,12,3,teal);box(53,31,14,11,metal);
    box(54,33,12,2,gold);box(42,40,8,5,gold);box(70,40,8,5,gold);
    box(34,49,14,4,ink);box(72,49,14,4,ink);
    if(kind==='hauler') {box(14,31,19,18,ink);box(16,33,15,14,wood);box(87,31,19,18,ink);box(89,33,15,14,wood);}
    return svg(120,68);
  }
  function plant(kind) {
    shapes=[];
    box(5,13,7,2,'#34434c');box(7,9,3,5,'#705d50');
    if(kind==='canopy') {
      box(2,5,12,6,'#254a43');box(4,2,8,9,'#356457');
      box(1,6,5,4,'#356457');box(10,4,5,5,'#254a43');
      box(5,3,5,3,'#659481');box(3,6,4,2,'#527e6c');box(10,5,3,2,'#527e6c');
    } else if(kind==='frond') {
      box(7,5,2,8,'#659481');box(3,4,5,3,'#527e6c');box(1,3,3,3,'#65576d');
      box(9,3,4,4,'#527e6c');box(12,2,3,3,'#65576d');
      box(3,8,4,2,'#659481');box(9,8,5,2,'#659481');
    } else {
      box(4,7,8,5,'#254a43');box(5,5,6,6,'#65576d');box(6,3,4,3,'#827387');
      box(6,6,2,2,'#79b9a6');box(10,8,3,3,'#65576d');
    }
    return svg(16,16);
  }
  function streetLamp() {
    shapes=[];
    box(5,21,7,3,ink);box(7,5,3,17,metal);box(8,4,6,3,metal);
    box(10,3,6,4,ink);box(11,4,4,2,gold);
    return svg(16,24);
  }
  function matureCanopy() {
    shapes=[];
    box(17,37,17,8,'#34483f');box(21,27,7,16,'#705d50');
    box(13,29,11,5,'#705d50');box(25,26,10,5,'#705d50');
    for(const [x,y,w,h] of [[4,13,15,17],[11,6,20,23],[23,8,19,23],[32,15,13,17],[9,23,21,12],[23,24,16,12]]){
      box(x,y,w,h,'#254a43');box(x+2,y-2,w-4,h-3,'#356457');
      box(x+3,y-1,Math.max(3,w-9),3,'#527e6c');
    }
    for(const [x,y] of [[12,10],[20,6],[29,11],[7,17],[17,17],[25,16],[35,19],[13,25],[25,25]]){
      box(x,y,5,3,'#659481');box(x+3,y+3,3,2,'#527e6c');
    }
    box(30,29,3,3,'#65576d');box(31,29,1,1,'#79b9a6');
    return svg(48,48);
  }
  return Object.fromEntries([
    ...['home','homePort','homeMarket','workshop','market','shop','restaurant','industrial','hangar'].map(k=>[k,room(k)]),
    ...['pilot','courier','hauler'].map(k=>[k,ship(k)]),
    ...['canopy','frond','pod'].map(k=>[k,plant(k)]),
    ['streetLamp',streetLamp()],
    ['matureCanopy',matureCanopy()],
  ]);
}
