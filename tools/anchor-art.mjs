// Original Industrial Dawn pixel-style art for Anchor districts, interiors, flora, and ships.
export function makeAnchorArt() {
  let shapes = [];
  const box = (x, y, w, h, c, o = 1) =>
    shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`);
  const ell = (cx, cy, rx, ry, c, o = 1) =>
    shapes.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`);
  const poly = (pts, c, o = 1) =>
    shapes.push(`<polygon points="${pts}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`);
  const svg = (w, h) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${shapes.join('')}</svg>`;

  const ink = '#131d27', metal = '#485d68', metalDark = '#2d3c45', light = '#81979e', trim = '#9eb1b5';
  const wood = '#7d563f', woodLight = '#a37556', gold = '#d6aa62', goldBright = '#f7d894', teal = '#59c7bc', tealDark = '#205b65';
  const leafDark = '#21453e', leafMid = '#336154', leafLight = '#568572', leafSun = '#78ab91', plum = '#695772', mint = '#8ef0d0';

  function shadow(x, y, w, h) {
    box(x + 1, y + 2, w, h, '#091119', 0.42);
  }
  function crate(x, y, tint = wood) {
    shadow(x, y, 12, 11);
    box(x, y, 12, 11, ink);
    box(x + 1, y + 1, 10, 9, tint);
    box(x + 1, y + 1, 10, 2, tint === wood ? woodLight : light);
    box(x + 2, y + 4, 8, 1, '#0f1720', 0.35);
    box(x + 2, y + 6, 8, 2, gold);
    box(x + 3, y + 5, 2, 4, ink);
    box(x + 7, y + 5, 2, 4, ink);
    box(x + 4, y + 6, 1, 1, teal);
  }
  function bench(x, y) {
    shadow(x, y, 34, 14);
    box(x, y, 34, 14, ink);
    box(x + 1, y + 1, 32, 10, metalDark);
    box(x + 1, y + 1, 32, 8, metal);
    box(x + 2, y + 2, 30, 2, light);
    box(x + 4, y + 5, 9, 3, gold);
    box(x + 5, y + 5, 7, 1, goldBright);
    box(x + 16, y + 4, 12, 3, tealDark);
    box(x + 17, y + 5, 10, 1, teal);
    box(x + 3, y + 11, 5, 3, wood);
    box(x + 26, y + 11, 5, 3, wood);
    box(x + 12, y + 11, 10, 2, metalDark);
  }
  function bed(x, y) {
    shadow(x, y, 16, 28);
    box(x, y, 16, 28, ink);
    box(x + 1, y + 1, 14, 26, metalDark);
    box(x + 2, y + 2, 12, 24, metal);
    box(x + 3, y + 3, 10, 6, '#cfd1be');
    box(x + 4, y + 4, 8, 2, '#e9ead8');
    box(x + 3, y + 10, 10, 15, '#356b78');
    box(x + 3, y + 10, 10, 3, teal);
    box(x + 4, y + 15, 8, 1, '#5897a1');
    box(x + 4, y + 20, 8, 2, '#244d57');
  }
  function terminal(x, y) {
    shadow(x, y, 12, 12);
    box(x, y, 12, 12, ink);
    box(x + 1, y + 1, 10, 8, metal);
    box(x + 2, y + 2, 8, 5, '#133a44');
    box(x + 3, y + 3, 6, 1, teal);
    box(x + 3, y + 5, 4, 1, mint);
    box(x + 2, y + 9, 8, 2, light);
    box(x + 4, y + 9, 4, 1, gold);
    box(x - 2, y + 7, 16, 8, teal, 0.14);
  }
  function rug(x, y, w, h, main = '#336268', stripe = gold) {
    box(x, y, w, h, ink, 0.6);
    box(x + 1, y + 1, w - 2, h - 2, main);
    box(x + 3, y + 3, w - 6, 1, stripe);
    box(x + 3, y + h - 4, w - 6, 1, stripe);
    box(x + 3, y + 3, 1, h - 6, stripe, 0.55);
    box(x + w - 4, y + 3, 1, h - 6, stripe, 0.55);
  }
  function pottedPlant(x, y) {
    shadow(x, y + 2, 11, 10);
    box(x + 1, y + 7, 9, 6, ink);
    box(x + 2, y + 8, 7, 4, '#8d5d44');
    box(x + 2, y + 8, 7, 1, '#b88260');
    box(x + 3, y + 1, 5, 7, leafDark);
    box(x + 1, y + 3, 9, 4, leafMid);
    box(x + 2, y + 2, 4, 3, leafLight);
    box(x + 6, y + 2, 3, 2, plum);
    box(x + 7, y + 3, 1, 1, mint);
  }
  function ceilingWindow(x, y, w, col = '#7ad4df') {
    box(x, y, w, 7, ink);
    box(x + 1, y + 1, w - 2, 5, metalDark);
    box(x + 2, y + 2, w - 4, 3, col);
    box(x + 3, y + 2, Math.max(2, w - 8), 1, '#e8fbff', 0.65);
    // Soft light shaft on floor
    poly(`${x + 2},${y + 8} ${x + w - 2},${y + 8} ${x + w + 8},${y + 28} ${x - 4},${y + 28}`, col, 0.08);
  }

  function room(kind) {
    shapes = [];
    const warm = kind.startsWith('home') || kind === 'restaurant' || kind === 'market' || kind === 'shop';
    const floorA = kind === 'foundry' || kind === 'industrial' ? '#363d42' : warm ? '#434c4e' : '#35454c';
    const floorB = kind === 'foundry' || kind === 'industrial' ? '#3d444a' : warm ? '#4a5355' : '#3b4d55';

    // Outer shell and wall thickness
    box(0, 0, 240, 160, ink);
    box(3, 3, 234, 154, metalDark);
    box(4, 4, 232, 152, metal);
    box(8, 15, 224, 137, floorA);

    // Tiled floor with subtle specular bevels
    for (let y = 16; y < 150; y += 12) {
      for (let x = 8; x < 232; x += 12) {
        const alt = ((x / 12) + (y / 12)) % 2 === 0;
        box(x, y, 11, 11, alt ? floorA : floorB);
        box(x + 1, y + 1, 9, 1, '#ffffff', 0.04);
      }
    }

    // Back wall wainscoting & overhead industrial beam
    box(8, 5, 224, 10, '#222f38');
    box(8, 13, 224, 2, metalDark);
    box(8, 15, 224, 2, '#0b141c', 0.45);
    for (let x = 16; x < 220; x += 30) {
      box(x, 6, 20, 4, metalDark);
      box(x + 2, 7, 16, 2, warm ? goldBright : teal);
      ell(x + 10, 17, 18, 9, warm ? gold : teal, 0.07);
    }

    // Door threshold with glowing guide strip
    box(104, 151, 32, 9, ink);
    box(107, 151, 26, 4, metalDark);
    box(110, 151, 20, 2, light);
    box(112, 150, 16, 1, warm ? goldBright : teal);

    if (kind.startsWith('home')) {
      ceilingWindow(96, 6, 42, '#ffd89a');
      rug(92, 60, 56, 42, '#2d5c62', gold);
      bed(15, 22);
      bench(40, 24);
      crate(16, 63);
      crate(29, 64, '#5a6e75');
      pottedPlant(84, 18);
      terminal(195, 65);
      // Kitchen/dining table with warm lamp glow
      shadow(151, 22, 42, 24);
      box(151, 22, 42, 24, ink);
      box(153, 24, 38, 19, wood);
      box(153, 24, 38, 3, woodLight);
      box(159, 28, 10, 7, gold);
      box(160, 29, 8, 5, goldBright);
      box(174, 29, 12, 2, light);
      box(153, 48, 9, 7, wood);
      box(181, 48, 9, 7, wood);
      crate(204, 110);
      crate(217, 110, '#5a6e75');
      pottedPlant(18, 124);
      if (kind === 'homePort') {
        box(152, 24, 38, 17, metal);
        box(156, 27, 30, 8, '#306d7a');
        box(158, 29, 26, 2, teal);
        rug(109, 78, 30, 22, '#2e6170', teal);
      }
      if (kind === 'homeMarket') {
        box(98, 65, 39, 25, ink);
        box(100, 67, 35, 21, wood);
        box(100, 67, 35, 3, woodLight);
        for (let x = 103; x < 132; x += 7) box(x, 71, 5, 5, gold);
        box(102, 92, 8, 5, wood);
        box(125, 92, 8, 5, wood);
      }
    } else if (kind === 'workshop') {
      // Hazard floor markings around assembly bay
      for (let x = 56; x < 144; x += 8) {
        box(x, 62, 4, 2, gold, 0.72);
        box(x, 109, 4, 2, gold, 0.72);
      }
      for (let x = 15; x < 125; x += 37) bench(x, 22);
      terminal(151, 23);
      terminal(167, 23);
      crate(208, 23);
      crate(208, 36, '#586d75');
      // Centerpiece Engine Assembly Bench
      shadow(61, 67, 78, 39);
      box(61, 67, 78, 39, ink);
      box(63, 69, 74, 35, '#4c5f63');
      box(64, 70, 72, 2, light);
      box(68, 73, 64, 3, gold);
      box(68, 97, 64, 3, gold);
      // Thruster casing & manifold core
      box(74, 79, 51, 14, metalDark);
      box(76, 80, 47, 12, metal);
      box(83, 76, 28, 20, light);
      box(86, 78, 22, 16, metalDark);
      box(90, 80, 14, 12, '#1d4d59');
      box(93, 82, 8, 8, teal);
      box(95, 84, 4, 4, mint);
      ell(97, 86, 18, 12, teal, 0.14);
      // Crane rail hint along ceiling
      box(58, 10, 84, 3, '#d6aa62', 0.48);
      for (let x = 16; x < 53; x += 13) crate(x, 118);
      bench(175, 116);
      crate(212, 118, '#586d75');
    } else if (kind === 'restaurant') {
      ceilingWindow(72, 6, 36, '#ffd28e');
      ceilingWindow(136, 6, 36, '#ffd28e');
      terminal(17, 22);
      bench(43, 23);
      crate(210, 23);
      pottedPlant(196, 22);
      for (const [x, y] of [[32, 65], [87, 65], [142, 65], [183, 108], [52, 108]]) {
        shadow(x, y, 26, 19);
        box(x, y, 26, 19, ink);
        box(x + 2, y + 2, 22, 14, wood);
        box(x + 2, y + 2, 22, 2, woodLight);
        box(x + 5, y + 5, 5, 5, gold);
        box(x + 6, y + 6, 3, 3, goldBright);
        ell(x + 7, y + 7, 10, 7, gold, 0.14);
        box(x + 15, y + 6, 4, 4, light);
        box(x + 3, y - 5, 8, 4, '#3c6169');
        box(x + 15, y + 18, 8, 4, '#3c6169');
      }
      rug(94, 110, 62, 28, '#5e4338', gold);
    } else if (kind === 'market' || kind === 'shop') {
      ceilingWindow(54, 6, 34, '#ffe0a6');
      ceilingWindow(152, 6, 34, '#ffe0a6');
      for (let x = 15; x < 205; x += 43) {
        shadow(x, 23, 36, 24);
        box(x, 23, 36, 24, ink);
        box(x + 1, yOr(24), 34, 8, wood);
        for (let i = 0; i < 6; i++) box(x + 2 + i * 5.5, 24, 3, 7, i % 2 ? '#e2a657' : '#d6784f');
        for (let i = 0; i < 3; i++) crate(x + 2 + i * 11, 34, i % 2 ? wood : '#5a6f75');
      }
      rug(74, 78, 92, 34, '#355c61', gold);
      pottedPlant(18, 126);
      pottedPlant(212, 126);
      for (let y = 72; y < 126; y += 16) {
        crate(15, y);
        crate(211, y, '#596e75');
      }
    } else {
      // Industrial / Hangar bay
      terminal(17, 22);
      terminal(32, 22);
      bench(54, 22);
      crate(209, 24, '#5a6f75');
      shadow(39, 61, 162, 70);
      box(39, 61, 162, 70, ink);
      box(42, 64, 156, 64, '#3a4950');
      for (let x = 46; x < 195; x += 12) {
        box(x, 66, 6, 2, gold);
        box(x, 124, 6, 2, gold);
      }
      box(57, 78, 123, 32, metalDark);
      box(59, 80, 119, 28, metal);
      box(63, 82, 111, 24, light);
      box(75, 75, 14, 37, ink);
      box(78, 77, 8, 33, wood);
      box(143, 75, 14, 37, ink);
      box(146, 77, 8, 33, wood);
      box(95, 86, 35, 15, tealDark);
      box(98, 89, 29, 9, teal);
      ell(112, 93, 28, 18, teal, 0.14);
    }
    return svg(240, 160);
  }
  function yOr(v) { return v; }

  function ship(kind) {
    shapes = [];
    const hull = kind === 'pilot' ? '#be8654' : kind === 'courier' ? '#5f8ea1' : '#718380';
    const hullLight = kind === 'pilot' ? '#e3b079' : kind === 'courier' ? '#95bfd0' : '#9eb0ab';
    const hullDark = kind === 'pilot' ? '#7a5233' : kind === 'courier' ? '#365666' : '#455452';
    const engineCol = kind === 'pilot' ? teal : kind === 'courier' ? '#8de7ff' : goldBright;

    // Grounded thruster exhaust bloom
    ell(30, 58, 9, 4, engineCol, 0.45);
    ell(90, 58, 9, 4, engineCol, 0.45);

    // Thruster housings
    box(22, 48, 16, 10, ink);
    box(24, 50, 12, 6, metalDark);
    box(25, 53, 10, 4, engineCol);
    box(27, 54, 6, 2, '#eaffff');

    box(82, 48, 16, 10, ink);
    box(84, 50, 12, 6, metalDark);
    box(85, 53, 10, 4, engineCol);
    box(87, 54, 6, 2, '#eaffff');

    // Outrigger wings & panel bevels
    poly('16,44 34,30 86,30 104,44 98,50 22,50', ink);
    poly('19,43 35,32 85,32 101,43 96,48 24,48', hullDark);
    poly('23,41 37,33 83,33 97,41 93,45 27,45', hull);

    // Central fuselage spine
    box(36, 25, 48, 25, ink);
    box(38, 27, 44, 21, hull);
    box(38, 27, 44, 4, hullLight);
    box(43, 17, 34, 19, ink);
    box(45, 19, 30, 15, hull);
    box(45, 19, 30, 3, hullLight);

    // Nose canopy with diagonal glass glint
    box(48, 9, 24, 15, ink);
    box(50, 11, 20, 11, '#265c6c');
    box(52, 13, 16, 4, teal);
    box(53, 13, 6, 2, '#c8fff7');
    box(58, 4, 4, 6, ink);
    box(59, 5, 2, 4, goldBright);

    // Service panels & navigation lights
    box(52, 31, 16, 11, metalDark);
    box(54, 33, 12, 7, metal);
    box(55, 34, 10, 2, gold);
    box(41, 39, 9, 5, gold);
    box(42, 40, 7, 2, goldBright);
    box(70, 39, 9, 5, gold);
    box(71, 40, 7, 2, goldBright);
    box(20, 40, 3, 3, '#ff7d7d');
    box(97, 40, 3, 3, '#64f4df');

    // Landing skids
    box(32, 49, 15, 4, ink);
    box(33, 50, 13, 2, metal);
    box(73, 49, 15, 4, ink);
    box(74, 50, 13, 2, metal);

    if (kind === 'hauler') {
      box(10, 28, 22, 20, ink);
      box(12, 30, 18, 16, wood);
      box(12, 30, 18, 3, woodLight);
      box(14, 36, 14, 2, gold);
      box(88, 28, 22, 20, ink);
      box(90, 30, 18, 16, wood);
      box(90, 30, 18, 3, woodLight);
      box(92, 36, 14, 2, gold);
    }
    return svg(120, 68);
  }

  function plant(kind) {
    shapes = [];
    ell(8, 14, 5.5, 1.8, '#0b1918', 0.48);
    box(7, 9, 2, 5, '#6b5446');
    if (kind === 'canopy') {
      box(2, 5, 12, 6, leafDark);
      box(3, 2, 10, 8, leafMid);
      box(1, 6, 5, 4, leafMid);
      box(10, 4, 5, 5, leafDark);
      box(4, 3, 6, 3, leafSun);
      box(3, 6, 4, 2, leafLight);
      box(10, 5, 3, 2, leafLight);
      box(6, 4, 2, 1, mint, 0.7);
    } else if (kind === 'frond') {
      box(7, 4, 2, 9, leafLight);
      box(3, 4, 5, 3, leafMid);
      box(1, 3, 3, 3, plum);
      box(9, 3, 4, 4, leafMid);
      box(12, 2, 3, 3, plum);
      box(3, 8, 4, 2, leafSun);
      box(9, 8, 5, 2, leafSun);
      box(13, 3, 1, 1, mint);
    } else {
      box(4, 7, 8, 5, leafDark);
      box(5, 4, 6, 7, plum);
      box(6, 2, 4, 4, '#8b7796');
      box(6, 5, 2, 2, mint);
      box(10, 8, 3, 3, plum);
      box(11, 9, 1, 1, mint, 0.8);
    }
    return svg(16, 16);
  }

  function streetLamp() {
    shapes = [];
    ell(8, 22, 5, 1.8, '#091118', 0.45);
    box(5, 20, 7, 3, ink);
    box(6, 20, 5, 2, metal);
    box(7, 5, 3, 16, metalDark);
    box(8, 5, 1, 16, light);
    box(7, 4, 7, 3, ink);
    box(8, 4, 6, 2, metal);
    box(10, 4, 6, 4, ink);
    box(11, 5, 4, 2, goldBright);
    box(9, 6, 8, 5, gold, 0.25);
    return svg(16, 24);
  }

  function matureCanopy() {
    shapes = [];
    ell(24, 42, 16, 5, '#0b1815', 0.44);
    box(20, 26, 8, 17, '#5a463a');
    box(21, 26, 3, 17, '#7d6352');
    box(13, 29, 11, 5, '#6b5547');
    box(25, 26, 10, 5, '#5a463a');
    for (const [x, y, w, h] of [[4, 13, 15, 17], [11, 5, 20, 24], [23, 8, 19, 23], [32, 15, 13, 17], [9, 22, 21, 12], [23, 23, 16, 12]]) {
      box(x, y, w, h, leafDark);
      box(x + 2, y - 2, w - 4, h - 3, leafMid);
      box(x + 3, y - 1, Math.max(4, w - 9), 3, leafLight);
    }
    for (const [x, y] of [[12, 9], [20, 5], [29, 10], [7, 16], [17, 16], [25, 15], [35, 18], [13, 24], [25, 24]]) {
      box(x, y, 5, 3, leafSun);
      box(x + 3, y + 3, 3, 2, leafLight);
    }
    // Exotic plum blossoms & faint bioluminescent pods
    box(14, 18, 3, 3, plum);
    box(15, 18, 1, 1, mint);
    box(30, 28, 4, 3, plum);
    box(31, 29, 2, 1, mint);
    box(22, 12, 2, 2, mint, 0.72);
    return svg(48, 48);
  }

  return Object.fromEntries([
    ...['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial', 'hangar'].map(k => [k, room(k)]),
    ...['pilot', 'courier', 'hauler'].map(k => [k, ship(k)]),
    ...['canopy', 'frond', 'pod'].map(k => [k, plant(k)]),
    ['streetLamp', streetLamp()],
    ['matureCanopy', matureCanopy()],
  ]);
}
