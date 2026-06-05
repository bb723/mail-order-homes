// The Kennebec — shared procedural 3D model
// Units are FEET. Plan space: x 0-24 (west->east), z 0-32 (rear->front), y up.
// Geometry mirrors assets/floorplan.svg exactly (svg px / 20 = feet).

import * as THREE from 'three';

const WALL_H = 8;          // wall / ceiling height
const EXT_T = 0.5;         // exterior wall thickness (2x6)
const INT_T = 0.3;         // interior wall thickness (2x4)

const M = {
  wall:     new THREE.MeshLambertMaterial({ color: 0xf2efe9 }),
  roof:     new THREE.MeshLambertMaterial({ color: 0x3d4248 }),
  glass:    new THREE.MeshLambertMaterial({ color: 0xa8cbdd, transparent: true, opacity: 0.45 }),
  floor:    new THREE.MeshLambertMaterial({ color: 0xc9a87c }),
  tile:     new THREE.MeshLambertMaterial({ color: 0xd8d8d4 }),
  ceiling:  new THREE.MeshLambertMaterial({ color: 0xefeeea }),
  grass:    new THREE.MeshLambertMaterial({ color: 0x86a96f }),
  concrete: new THREE.MeshLambertMaterial({ color: 0xb8b8b0 }),
  cabinet:  new THREE.MeshLambertMaterial({ color: 0x39434b }),
  counter:  new THREE.MeshLambertMaterial({ color: 0xe9e5dc }),
  wood:     new THREE.MeshLambertMaterial({ color: 0x8a6844 }),
  woodDark: new THREE.MeshLambertMaterial({ color: 0x5e4632 }),
  sofa:     new THREE.MeshLambertMaterial({ color: 0x5f7187 }),
  mattress: new THREE.MeshLambertMaterial({ color: 0xececec }),
  blanket:  new THREE.MeshLambertMaterial({ color: 0x7d9c82 }),
  blanket2: new THREE.MeshLambertMaterial({ color: 0x96828f }),
  white:    new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }),
  rug:      new THREE.MeshLambertMaterial({ color: 0xa9b6ad }),
  rug2:     new THREE.MeshLambertMaterial({ color: 0xc4b49a }),
  tv:       new THREE.MeshLambertMaterial({ color: 0x16181a }),
  steel:    new THREE.MeshLambertMaterial({ color: 0xcfd2d4 }),
};

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Build one axis-aligned wall run with door/window openings.
// dir 'x': runs along x at z=at.  dir 'z': runs along z at x=at.
// openings: { from, to, sill, head } in run coords. sill=0 => door (gap reaches floor).
function wall(parent, colliders, { dir, at, from, to, t, openings = [], h = WALL_H, mat = M.wall, glass = true }) {
  const segs = [];
  const ops = [...openings].sort((a, b) => a.from - b.from);
  let cur = from;
  for (const o of ops) {
    if (o.from > cur) segs.push({ a: cur, b: o.from, y0: 0, y1: h, solid: true });
    if (o.sill > 0) segs.push({ a: o.from, b: o.to, y0: 0, y1: o.sill, solid: true });    // under-window
    if (o.head < h) segs.push({ a: o.from, b: o.to, y0: o.head, y1: h, solid: false });    // header
    if (glass && o.sill > 0) segs.push({ a: o.from, b: o.to, y0: o.sill, y1: o.head, pane: true });
    cur = o.to;
  }
  if (cur < to) segs.push({ a: cur, b: to, y0: 0, y1: h, solid: true });

  for (const s of segs) {
    const len = s.b - s.a, hgt = s.y1 - s.y0, mid = (s.a + s.b) / 2, ymid = (s.y0 + s.y1) / 2;
    const thick = s.pane ? 0.08 : t;
    const material = s.pane ? M.glass : mat;
    let m;
    if (dir === 'x') m = box(len, hgt, thick, material, mid, ymid, at, parent);
    else m = box(thick, hgt, len, material, at, ymid, mid, parent);
    if (s.pane) { m.castShadow = false; }
    // colliders: anything solid that starts at the floor blocks walking
    if (!s.pane && s.y0 === 0) {
      const r = 0.05; // tiny pad
      if (dir === 'x') colliders.push({ x0: s.a - r, x1: s.b + r, z0: at - t / 2 - r, z1: at + t / 2 + r });
      else colliders.push({ x0: at - t / 2 - r, x1: at + t / 2 + r, z0: s.a - r, z1: s.b + r });
    }
  }
}

export function buildHome() {
  const group = new THREE.Group();
  const colliders = [];

  // ---------- site ----------
  const grass = box(220, 0.2, 220, M.grass, 12, -0.21, 16, group);
  grass.castShadow = false;
  const walk = box(4, 0.16, 10, M.concrete, 5, -0.13, 37.2, group); // walkway to entry
  walk.castShadow = false;
  box(5, 0.3, 3.2, M.concrete, 5, -0.05, 33.4, group);              // entry stoop

  // ---------- floors ----------
  const floorMain = box(24, 0.2, 32, M.floor, 12, -0.1, 16, group); // wood everywhere
  floorMain.castShadow = false;
  const bathFloor = box(8.7, 0.06, 5.7, M.tile, 4.5, 0.02, 15, group);   // bath tile overlay
  const lauFloor  = box(8.7, 0.06, 5.7, M.tile, 19.5, 0.02, 15, group);  // laundry tile overlay
  bathFloor.castShadow = lauFloor.castShadow = false;

  // ---------- exterior walls ----------
  // rear (z=0): BR windows
  wall(group, colliders, { dir: 'x', at: 0, from: -0.25, to: 24.25, t: EXT_T, openings: [
    { from: 4, to: 7, sill: 3, head: 7 }, { from: 17, to: 20, sill: 3, head: 7 }] });
  // front (z=32): entry door + living windows
  wall(group, colliders, { dir: 'x', at: 32, from: -0.25, to: 24.25, t: EXT_T, openings: [
    { from: 3.5, to: 6.5, sill: 0, head: 7 },
    { from: 10, to: 13, sill: 2.5, head: 7 }, { from: 16, to: 19, sill: 2.5, head: 7 }] });
  // west (x=0): BR1, bath, living x2
  wall(group, colliders, { dir: 'z', at: 0, from: -0.25, to: 32.25, t: EXT_T, openings: [
    { from: 4, to: 7, sill: 3, head: 7 }, { from: 13.5, to: 16.5, sill: 4.2, head: 7 },
    { from: 21, to: 24, sill: 2.5, head: 7 }, { from: 26, to: 29, sill: 2.5, head: 7 }] });
  // east (x=24): BR2, kitchen, dining
  wall(group, colliders, { dir: 'z', at: 24, from: -0.25, to: 32.25, t: EXT_T, openings: [
    { from: 4, to: 7, sill: 3, head: 7 }, { from: 20, to: 23, sill: 3.5, head: 7 },
    { from: 26, to: 29, sill: 2.5, head: 7 }] });

  // ---------- interior walls ----------
  // bedrooms | band (z=12), two bedroom doors
  wall(group, colliders, { dir: 'x', at: 12, from: 0.25, to: 23.75, t: INT_T, openings: [
    { from: 9.25, to: 11.75, sill: 0, head: 7 }, { from: 12.25, to: 14.75, sill: 0, head: 7 }] });
  // band | living (z=18), cased opening to hall
  wall(group, colliders, { dir: 'x', at: 18, from: 0.25, to: 23.75, t: INT_T, openings: [
    { from: 9.5, to: 14.5, sill: 0, head: 7 }] });
  // bath | hall (x=9)
  wall(group, colliders, { dir: 'z', at: 9, from: 12.15, to: 17.85, t: INT_T, openings: [
    { from: 13.5, to: 16.5, sill: 0, head: 7 }] });
  // hall | laundry (x=15)
  wall(group, colliders, { dir: 'z', at: 15, from: 12.15, to: 17.85, t: INT_T, openings: [
    { from: 13.5, to: 16.5, sill: 0, head: 7 }] });
  // BR1 | BR2 (x=12)
  wall(group, colliders, { dir: 'z', at: 12, from: 0.25, to: 11.85, t: INT_T });
  // closets (z=10) with openings + returns
  wall(group, colliders, { dir: 'x', at: 10, from: 0.25, to: 6, t: INT_T, openings: [{ from: 1, to: 5, sill: 0, head: 7 }] });
  wall(group, colliders, { dir: 'z', at: 6, from: 10.15, to: 11.85, t: INT_T });
  wall(group, colliders, { dir: 'x', at: 10, from: 18, to: 23.75, t: INT_T, openings: [{ from: 19, to: 23, sill: 0, head: 7 }] });
  wall(group, colliders, { dir: 'z', at: 18, from: 10.15, to: 11.85, t: INT_T });

  // ---------- ceiling (separate so dollhouse can lift it with the roof) ----------
  const ceiling = new THREE.Group();
  const c = box(24.2, 0.2, 32.2, M.ceiling, 12, WALL_H + 0.1, 16, ceiling);
  c.castShadow = false;
  group.add(ceiling);

  // ---------- roofs: two looks ----------
  const roofGable = buildGableRoof();
  const roofMono = buildMonoRoof();
  group.add(roofGable); group.add(roofMono);

  // ---------- fixtures (always present, like a real unfurnished home) ----------
  buildFixtures(group, colliders);

  // ---------- furniture (toggleable) ----------
  const furniture = new THREE.Group();
  buildFurniture(furniture, colliders);
  group.add(furniture);

  return { group, colliders, ceiling, roofGable, roofMono, furniture };
}

function buildGableRoof() {
  const g = new THREE.Group();
  // ridge along z at x=12, 6/12 pitch, 1' overhang. eave y=7.5 at x=-1, ridge y=14.
  const slopeLen = Math.hypot(13, 6.5);
  const ang = Math.atan2(6.5, 13);
  const west = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.3, 34), M.roof);
  west.position.set(5.5, 10.78, 16); west.rotation.z = ang;
  const east = west.clone(); east.position.x = 18.5; east.rotation.z = -ang;
  west.castShadow = west.receiveShadow = east.castShadow = east.receiveShadow = true;
  g.add(west, east);
  // ridge cap covers the panel intersection seam
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 34), M.roof);
  cap.position.set(12, 14.05, 16);
  cap.castShadow = cap.receiveShadow = true;
  g.add(cap);
  // gable end triangles (rear z=0, front z=32)
  const tri = new THREE.Shape();
  tri.moveTo(0, WALL_H); tri.lineTo(24, WALL_H); tri.lineTo(12, 14); tri.closePath();
  const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: false });
  for (const z of [-0.25, 31.75]) {
    const end = new THREE.Mesh(geo, M.wall);
    end.position.set(0, 0, z);
    end.castShadow = end.receiveShadow = true;
    g.add(end);
  }
  return g;
}

function buildMonoRoof() {
  const g = new THREE.Group();
  // high west (y 12.5 at x=0) -> low east (y 8.5 at x=24), 1' overhangs
  const drop = 4 / 24;
  const x0 = -1, x1 = 25;
  const y0 = 12.5 + drop, y1 = 8.5 - drop;
  const len = Math.hypot(x1 - x0, y0 - y1);
  const ang = -Math.atan2(y0 - y1, x1 - x0);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 34), M.roof);
  panel.position.set((x0 + x1) / 2, (y0 + y1) / 2, 16);
  panel.rotation.z = ang;
  panel.castShadow = panel.receiveShadow = true;
  g.add(panel);
  // west high band (with clerestory windows) + east low band
  const bandW = new THREE.Group();
  const clear = [[5, 9], [13, 17], [21, 25]].map(() => null); // placeholder
  // west band built as wall segments with 3 clerestory windows (z 5-9, 13-17, 21-25; y 9.2-11.6)
  const segZ = [[-0.25, 5], [9, 13], [17, 21], [25, 32.25]];
  for (const [a, b] of segZ) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.5, b - a), M.wall);
    m.position.set(0, 8 + 2.25, (a + b) / 2);
    m.castShadow = m.receiveShadow = true; bandW.add(m);
  }
  for (const [a, b] of [[5, 9], [13, 17], [21, 25]]) {
    // sill + header + glass for each clerestory
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, b - a), M.wall);
    sill.position.set(0, 8.6, (a + b) / 2); bandW.add(sill);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, b - a), M.wall);
    head.position.set(0, 12.05, (a + b) / 2); bandW.add(head);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, b - a), M.glass);
    pane.position.set(0, 10.4, (a + b) / 2); bandW.add(pane);
  }
  bandW.children.forEach(m => { m.castShadow = m.receiveShadow = true; });
  g.add(bandW);
  const bandE = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 32.5), M.wall);
  bandE.position.set(24, 8.25, 16); bandE.castShadow = bandE.receiveShadow = true;
  g.add(bandE);
  // front & rear trapezoid infills
  const trap = new THREE.Shape();
  trap.moveTo(0, WALL_H); trap.lineTo(24, WALL_H); trap.lineTo(24, 8.5); trap.lineTo(0, 12.5); trap.closePath();
  const geo = new THREE.ExtrudeGeometry(trap, { depth: 0.5, bevelEnabled: false });
  for (const z of [-0.25, 31.75]) {
    const end = new THREE.Mesh(geo, M.wall);
    end.position.set(0, 0, z);
    end.castShadow = end.receiveShadow = true;
    g.add(end);
  }
  return g;
}

function buildFixtures(g, colliders) {
  const col = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });

  // BATH (x 0-9, z 12-18)
  box(2.4, 1.7, 5.2, M.white, 1.6, 0.85, 15, g); col(0.3, 2.9, 12.3, 17.7);                 // tub
  box(1.2, 1.5, 0.6, M.white, 4.65, 1.6, 12.65, g);                                          // toilet tank
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 1.3, 16), M.white);
  bowl.position.set(4.65, 0.65, 13.9); bowl.castShadow = true; g.add(bowl); col(3.8, 5.5, 12.3, 14.8);
  box(3, 2.7, 1.5, M.white, 7.1, 1.35, 17, g); col(5.6, 8.6, 16.2, 17.85);                   // vanity
  box(3, 0.1, 1.5, M.counter, 7.1, 2.75, 17, g);
  box(2.4, 2.4, 0.08, M.glass, 7.1, 4.6, 17.78, g);                                          // mirror

  // LAUNDRY (x 15-24, z 12-18)
  box(2.4, 3, 2.3, M.white, 16.7, 1.5, 13.4, g);                                             // washer
  box(2.4, 3, 2.3, M.white, 19.4, 1.5, 13.4, g); col(15.4, 20.7, 12.3, 14.6);                // dryer
  const wh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.6, 18), M.white);
  wh.position.set(22.2, 2.3, 16.4); wh.castShadow = true; g.add(wh); col(21.1, 23.3, 15.3, 17.5); // water heater

  // KITCHEN (in living, against east + band walls)
  box(1.25, 3, 7.5, M.cabinet, 23.1, 1.5, 22.15, g); col(22.4, 23.75, 18.4, 25.9);           // east run
  box(1.31, 0.12, 7.56, M.counter, 23.1, 3.06, 22.15, g);
  box(6.55, 3, 1.25, M.cabinet, 19.25, 1.5, 18.8, g); col(15.95, 22.55, 18.15, 19.45);       // band run
  box(6.61, 0.12, 1.31, M.counter, 19.25, 3.06, 18.8, g);
  box(2.5, 0.06, 1.31, M.tv, 17.8, 3.13, 18.8, g);                                           // cooktop
  box(1.5, 5.9, 1.5, M.steel, 23, 2.95, 26.7, g); col(22.2, 23.8, 25.9, 27.5);               // fridge
  box(2.45, 1.4, 1.2, M.steel, 17.8, 4.9, 18.32, g);                                         // range hood
}

function buildFurniture(g, colliders) {
  const col = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1, furn: true });

  // LIVING — sofa faces the TV on the band wall
  const sofaG = new THREE.Group();
  box(6, 1.1, 2.5, M.sofa, 5.5, 0.75, 27, sofaG);          // seat
  box(6, 1.6, 0.6, M.sofa, 5.5, 1.6, 28.15, sofaG);        // back
  box(0.55, 1.5, 2.5, M.sofa, 2.8, 1.05, 27, sofaG);       // arms
  box(0.55, 1.5, 2.5, M.sofa, 8.2, 1.05, 27, sofaG);
  g.add(sofaG); col(2.4, 8.6, 25.6, 28.5);
  box(3.5, 0.18, 2, M.wood, 5.5, 1.15, 23.6, g);           // coffee table top
  box(3.1, 1.06, 1.6, M.woodDark, 5.5, 0.53, 23.6, g);
  box(8, 0.05, 7, M.rug, 5.5, 0.06, 25, g).castShadow = false;
  box(5, 1.6, 1.2, M.woodDark, 5.5, 0.8, 18.95, g); col(2.9, 8.1, 18.2, 19.6);  // TV console
  box(4.2, 2.4, 0.15, M.tv, 5.5, 3.4, 18.5, g);            // TV

  // DINING — round table + 4 chairs at (17.5, 29.2)
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 24), M.wood);
  top.position.set(17.5, 2.45, 29.2); top.castShadow = true; g.add(top);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.5, 2.4, 12), M.woodDark);
  post.position.set(17.5, 1.2, 29.2); g.add(post);
  for (const [dx, dz] of [[-2.1, 0], [2.1, 0], [0, -2.1], [0, 2.1]]) {
    box(1.2, 1.5, 1.2, M.woodDark, 17.5 + dx, 0.75, 29.2 + dz, g);
  }
  col(15, 20, 26.7, 31.4);

  // BEDROOM 1 (x 0-12) — bed on rear wall
  bed(g, 5.5, 3.6, M.blanket); col(2.9, 8.1, 0.3, 7.2);
  box(1.3, 1.8, 1.3, M.woodDark, 1.9, 0.9, 1.2, g);        // nightstands
  box(1.3, 1.8, 1.3, M.woodDark, 9.1, 0.9, 1.2, g);
  box(1.6, 2.6, 4, M.woodDark, 11, 1.3, 7.5, g); col(10.2, 11.8, 5.5, 9.5);  // dresser
  box(6, 0.05, 4.5, M.rug2, 5.5, 0.06, 7.5, g).castShadow = false;

  // BEDROOM 2 (x 12-24) — mirrored
  bed(g, 18.5, 3.6, M.blanket2); col(15.9, 21.1, 0.3, 7.2);
  box(1.3, 1.8, 1.3, M.woodDark, 14.9, 0.9, 1.2, g);
  box(1.3, 1.8, 1.3, M.woodDark, 22.1, 0.9, 1.2, g);
  box(1.6, 2.6, 4, M.woodDark, 13, 1.3, 7.5, g); col(12.2, 13.8, 5.5, 9.5);
  box(6, 0.05, 4.5, M.rug2, 18.5, 0.06, 7.5, g).castShadow = false;
}

function bed(g, cx, cz, blanketMat) {
  box(5.2, 1, 6.8, M.woodDark, cx, 0.5, cz, g);                    // frame
  box(5, 0.7, 6.5, M.mattress, cx, 1.35, cz, g);                   // mattress
  box(5, 3.2, 0.3, M.woodDark, cx, 1.6, cz - 3.3, g);              // headboard
  box(5.02, 0.35, 4.2, blanketMat, cx, 1.78, cz + 1.1, g);         // blanket
  box(1.9, 0.45, 1.1, M.white, cx - 1.25, 1.9, cz - 2.3, g);       // pillows
  box(1.9, 0.45, 1.1, M.white, cx + 1.25, 1.9, cz - 2.3, g);
}

// Shared lighting rig
export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x99917f, 1.05));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
  sun.position.set(-32, 62, 48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const d = 45;
  sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
  sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
  sun.shadow.camera.far = 200;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  // soft interior fill so rooms read under the ceiling
  for (const [x, z] of [[12, 25], [5, 15], [19.5, 15], [6, 6], [18, 6]]) {
    const p = new THREE.PointLight(0xfff2dd, 11, 22, 2);
    p.position.set(x, 6.8, z);
    scene.add(p);
  }
}

export const HOME_INFO = {
  name: 'The Kennebec',
  beds: 2, baths: 1, sqft: 768,
  footprint: "24' × 32'",
};
