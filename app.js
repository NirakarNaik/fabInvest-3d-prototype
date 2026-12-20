/* global THREE */
(function () {
  'use strict';

  const loader = document.getElementById('loader');
  const errBox = document.getElementById('webgl-error');
  const errMsg = document.getElementById('webgl-error-msg');
  document.getElementById('retry-btn').addEventListener('click', () => window.location.reload());

  if (typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined') {
    loader.classList.add('fade-out');
    errBox.classList.remove('hidden');
    errMsg.textContent = 'Three.js could not be loaded from the CDN. Please check your internet connection and reload.';
    return;
  }

  // ---------------------------------------------------------------------------
  // Constants & Architectural Dimensions (meters, Y-up)
  // Illustrative G+2 Villa (~3,387 sq.ft built-up on ~1,809 sq.ft plot)
  // ---------------------------------------------------------------------------
  const FLOOR_H = 3.2;
  const SLAB_T = 0.22;
  const WALL_T = 0.16;

  const VW = 9.0;  // X: -4.5 .. +4.5
  const VD = 10.4; // Z: -5.8 .. +4.6
  const VX0 = -4.5, VX1 = 4.5;
  const VZ0 = -5.8, VZ1 = 4.6;

  const LEVEL_BASE_Y = [0.22, 0.22 + FLOOR_H, 0.22 + FLOOR_H * 2]; // 0.22, 3.42, 6.62
  const ROOF_BASE_Y = 0.22 + FLOOR_H * 3; // 9.82

  // Room camera presets (dollhouse & first-person walk positions)
  const ROOMS = {
    exterior: {
      floor: 'all',
      kicker: 'GATED COMMUNITY · OVERVIEW',
      title: 'Soulace Villa — Exterior Concept',
      body: 'Illustrative G+2 luxury villa modeled from public Soulace specs (~3,387 sq.ft built-up on ~1,809 sq.ft plot) inside a 266-villa BMRDA gated community near Sompura Gate, Sarjapur Road.',
      metrics: ['G+2 + Sky Terrace', '~3,387 sq.ft Built-up', '266 Villas'],
      orbitPos: [14.5, 11.0, 16.5],
      orbitTarget: [0.0, 4.1, -0.3],
      walkPos: [2.4, 1.85, 12.2],
      walkLook: [0.0, 3.6, 0.0],
    },
    living: {
      floor: 0,
      kicker: 'GROUND FLOOR · LIVING HALL',
      title: 'Grand Living Hall',
      body: 'Bright front-facing hall with floor-to-ceiling glazing opening toward the lawn. Strong natural light and seamless indoor–outdoor flow are top resale value drivers for Sarjapur luxury buyers.',
      metrics: ['~360 sq.ft (est.)', 'Full-Height Glazing', 'Front Lawn View'],
      orbitPos: [8.8, 6.6, 10.2],
      orbitTarget: [1.9, 1.4, 2.3],
      walkPos: [0.4, 1.82, 4.0],
      walkLook: [2.9, 1.5, 1.8],
    },
    kitchen: {
      floor: 0,
      kicker: 'GROUND FLOOR · CULINARY ZONE',
      title: 'Open Kitchen & Dining',
      body: 'Modern L-shaped kitchen paired with a breakfast island and 6-seat dining zone. Open layouts widen end-buyer appeal when exiting completed villas after construction.',
      metrics: ['~310 sq.ft (est.)', 'Island Counter', 'Open Plan'],
      orbitPos: [-8.5, 6.8, 3.2],
      orbitTarget: [-1.4, 1.3, -2.5],
      walkPos: [1.1, 1.82, -0.4],
      walkLook: [-2.6, 1.4, -3.9],
    },
    guest: {
      floor: 0,
      kicker: 'GROUND FLOOR · BEDROOM 1',
      title: 'Guest / Parents Suite',
      body: 'Ground-floor en-suite bedroom positioned away from street noise, overlooking the rear green setback. Essential for multi-generational families — reduces resale friction.',
      metrics: ['~210 sq.ft (est.)', 'Senior-Friendly', 'Garden Facing'],
      orbitPos: [8.8, 6.2, -8.5],
      orbitTarget: [2.1, 1.3, -4.0],
      walkPos: [0.2, 1.82, -2.9],
      walkLook: [2.9, 1.3, -4.6],
    },
    lift: {
      floor: 1,
      kicker: 'VERTICAL CORE · ALL FLOORS',
      title: 'Private Internal Lift & Stairs',
      body: 'Every Soulace villa includes a private internal lift connecting G to 2F alongside floating stairs — a standout differentiator versus standard row villas during exit liquidation.',
      metrics: ['G+2 Served', 'Glass & Bronze Shaft', 'High Resale Edge'],
      orbitPos: [-10.2, 9.2, 7.2],
      orbitTarget: [-2.6, 4.5, -0.8],
      walkPos: [-1.2, 5.02, 1.5],
      walkLook: [-3.3, 4.9, -0.6],
    },
    master: {
      floor: 1,
      kicker: 'FIRST FLOOR · MASTER SUITE',
      title: 'Master Bedroom & Balcony',
      body: 'Spacious front-facing suite opening onto a private cantilevered glass balcony. Elevates perceived ticket value above ₹3.5 Cr market benchmarks.',
      metrics: ['~320 sq.ft + Balcony', 'King Suite', 'Glass Balustrade'],
      orbitPos: [8.5, 9.2, 9.6],
      orbitTarget: [2.0, 4.7, 2.3],
      walkPos: [0.3, 5.02, 4.1],
      walkLook: [2.7, 4.7, 1.9],
    },
    lounge: {
      floor: 1,
      kicker: 'FIRST FLOOR · FAMILY ZONE',
      title: 'Family Lounge & Suites',
      body: 'Dedicated upper-floor lounge flanked by Bedroom 2 and Bedroom 3, giving families distinct social and private zones across the 3,387 sq.ft envelope.',
      metrics: ['~260 sq.ft (est.)', 'Front Balcony Access', '4+ BHK Layout'],
      orbitPos: [-9.2, 9.4, 9.5],
      orbitTarget: [-2.2, 4.7, 2.4],
      walkPos: [-1.1, 5.02, 3.8],
      walkLook: [-3.2, 4.6, 2.4],
    },
    terrace: {
      floor: 2,
      kicker: 'SECOND FLOOR · LIFESTYLE DECK',
      title: 'Sky Terrace & Media Suite',
      body: 'Pergola-shaded terrace deck paired with a rear media lounge and Bed 4 / home office suite. Outdoor entertaining decks strongly differentiate luxury Sarjapur villas.',
      metrics: ['~450 sq.ft Deck', 'Timber Pergola', 'Dusk Lighting'],
      orbitPos: [9.8, 12.6, 11.2],
      orbitTarget: [0.2, 7.8, 1.6],
      walkPos: [-2.8, 8.22, 4.0],
      walkLook: [2.2, 7.8, 1.8],
    },
  };

  const ROOM_ORDER = ['exterior', 'living', 'kitchen', 'guest', 'lift', 'master', 'lounge', 'terrace'];

  const HOTSPOTS = [
    { id: 'rera', num: '1', label: 'CAT-A & RERA', room: 'exterior', pos: [4.8, 10.6, 4.2], floor: 'all' },
    { id: 'living', num: '2', label: 'Daylit Living Hall', room: 'living', pos: [2.6, 2.1, 2.6], floor: 0 },
    { id: 'kitchen', num: '3', label: 'Island Kitchen', room: 'kitchen', pos: [-2.6, 1.8, -3.7], floor: 0 },
    { id: 'lift', num: '4', label: 'Private Lift Core', room: 'lift', pos: [-3.4, 5.2, -0.6], floor: 'all' },
    { id: 'master', num: '5', label: 'Master Suite + Balcony', room: 'master', pos: [2.6, 5.4, 3.6], floor: 1 },
    { id: 'terrace', num: '6', label: 'Sky Terrace Deck', room: 'terrace', pos: [1.6, 8.5, 2.8], floor: 2 },
  ];

  // ---------------------------------------------------------------------------
  // Renderer, Scene, Camera & Controls
  // ---------------------------------------------------------------------------
  const container = document.getElementById('canvas-container');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde0f2);
  scene.fog = new THREE.Fog(0xd8e6f2, 32, 78);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.12, 160);
  camera.position.set(14.5, 11.0, 16.5);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 2.0;
  controls.maxDistance = 42;
  controls.target.set(0.0, 4.1, -0.3);
  controls.update();

  // ---------------------------------------------------------------------------
  // Procedural Canvas Textures (zero external dependencies)
  // ---------------------------------------------------------------------------
  function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  const texMarble = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#ece6db';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = `rgba(176, 162, 144, ${0.08 + Math.random() * 0.12})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      let x = Math.random() * s, y = Math.random() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (Math.random() - 0.5) * 90;
        y += (Math.random() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 118, 102, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, s / 2, s / 2);
    ctx.strokeRect(s / 2, 0, s / 2, s / 2);
    ctx.strokeRect(0, s / 2, s / 2, s / 2);
    ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
  }, 4, 4);

  const texWood = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#b98d5f';
    ctx.fillRect(0, 0, s, s);
    const planks = 8;
    const ph = s / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 158 + Math.floor((Math.random() - 0.5) * 24);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade - 12}, ${shade - 52})`;
      ctx.fillRect(0, i * ph, s, ph - 1.5);
      ctx.strokeStyle = 'rgba(84, 52, 24, 0.18)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const gy = i * ph + Math.random() * ph;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(s * 0.3, gy + 2, s * 0.7, gy - 2, s, gy);
        ctx.stroke();
      }
    }
  }, 3, 3);

  const texDeck = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#7e5a3b';
    ctx.fillRect(0, 0, s, s);
    const n = 10;
    const w = s / n;
    for (let i = 0; i < n; i++) {
      const delta = (Math.random() - 0.5) * 18;
      ctx.fillStyle = `rgb(${132 + delta}, ${96 + delta * 0.7}, ${64 + delta * 0.5})`;
      ctx.fillRect(i * w + 1, 0, w - 2.5, s);
    }
  }, 2.5, 2);

  const texGrass = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#5c8149';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const l = 70 + Math.random() * 48;
      ctx.fillStyle = `rgb(${Math.floor(l * 0.72)}, ${Math.floor(l * 1.1)}, ${Math.floor(l * 0.55)})`;
      ctx.fillRect(x, y, 2, 4);
    }
  }, 6, 6);

  const texPaver = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(0, 0, s, s);
    const cells = 4;
    const step = s / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const v = 148 + Math.floor((Math.random() - 0.5) * 22);
        ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 6})`;
        ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      }
    }
  }, 3, 4);

  // ---------------------------------------------------------------------------
  // Material Palette (Curated Contemporary Tropical Villa Colors)
  // ---------------------------------------------------------------------------
  const MAT = {
    stuccoLight: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.86, metalness: 0.02 }),
    stuccoWarm: new THREE.MeshStandardMaterial({ color: 0xdecbb3, roughness: 0.86, metalness: 0.02 }),
    facadeTerracotta: new THREE.MeshStandardMaterial({ color: 0xc27a56, roughness: 0.82, metalness: 0.03 }),
    facadeCharcoal: new THREE.MeshStandardMaterial({ color: 0x353d46, roughness: 0.72, metalness: 0.12 }),
    wallSage: new THREE.MeshStandardMaterial({ color: 0x6f8776, roughness: 0.88, metalness: 0.01 }),
    wallTeal: new THREE.MeshStandardMaterial({ color: 0x2f585d, roughness: 0.8, metalness: 0.04 }),
    wallNavy: new THREE.MeshStandardMaterial({ color: 0x2d4558, roughness: 0.85, metalness: 0.03 }),
    wallClay: new THREE.MeshStandardMaterial({ color: 0xb87358, roughness: 0.86, metalness: 0.02 }),
    wallOchre: new THREE.MeshStandardMaterial({ color: 0xc69857, roughness: 0.86, metalness: 0.02 }),
    wallBlush: new THREE.MeshStandardMaterial({ color: 0xb78e7f, roughness: 0.86, metalness: 0.02 }),
    wallMedia: new THREE.MeshStandardMaterial({ color: 0x29323c, roughness: 0.82, metalness: 0.08 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.82, metalness: 0.06 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.34, metalness: 0.68 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xb4864b, roughness: 0.28, metalness: 0.8 }),
    woodSlats: new THREE.MeshStandardMaterial({ color: 0x9b6234, roughness: 0.68, metalness: 0.04 }),
    floorMarble: new THREE.MeshStandardMaterial({ map: texMarble, roughness: 0.3, metalness: 0.08 }),
    floorWood: new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.56, metalness: 0.05 }),
    floorDeck: new THREE.MeshStandardMaterial({ map: texDeck, roughness: 0.76, metalness: 0.03 }),
    floorBath: new THREE.MeshStandardMaterial({ color: 0xd6d2cb, roughness: 0.45, metalness: 0.06 }),
    grass: new THREE.MeshStandardMaterial({ map: texGrass, roughness: 0.96, metalness: 0 }),
    paver: new THREE.MeshStandardMaterial({ map: texPaver, roughness: 0.86, metalness: 0.04 }),
    road: new THREE.MeshStandardMaterial({ color: 0x3b4047, roughness: 0.92, metalness: 0.02 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xa8d2ea,
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassRail: new THREE.MeshPhysicalMaterial({
      color: 0xb7d9eb,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
    }),
    sofaCream: new THREE.MeshStandardMaterial({ color: 0xe8e1d4, roughness: 0.9 }),
    sofaSlate: new THREE.MeshStandardMaterial({ color: 0x425668, roughness: 0.88 }),
    rug: new THREE.MeshStandardMaterial({ color: 0x9c8266, roughness: 0.96 }),
    rugBlue: new THREE.MeshStandardMaterial({ color: 0x49667a, roughness: 0.96 }),
    bedLinen: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.85 }),
    bedThrow: new THREE.MeshStandardMaterial({ color: 0x2f5363, roughness: 0.9 }),
    bedThrowGold: new THREE.MeshStandardMaterial({ color: 0xc08a49, roughness: 0.9 }),
    cabinetDark: new THREE.MeshStandardMaterial({ color: 0x284b50, roughness: 0.44, metalness: 0.14 }),
    counterWhite: new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.22, metalness: 0.08 }),
    tvScreen: new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.2, metalness: 0.5 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x447339, roughness: 0.9 }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x61914a, roughness: 0.88 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5e422b, roughness: 0.94 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xffe6b8,
      emissive: 0xffb85c,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
    neighbor: new THREE.MeshStandardMaterial({ color: 0xcfd3d7, roughness: 0.92, transparent: true, opacity: 0.5 }),
    liftCabGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: 0xffbe6a,
      emissiveIntensity: 0.5,
      roughness: 0.25,
    }),
  };

  // ---------------------------------------------------------------------------
  // Lighting Setup (Day + Dusk presets)
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x6c7a5f, 0.82);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4df, 1.45);
  sunLight.position.set(16, 22, 13);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 58;
  sunLight.shadow.camera.left = -16;
  sunLight.shadow.camera.right = 16;
  sunLight.shadow.camera.top = 18;
  sunLight.shadow.camera.bottom = -14;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xaec8ea, 0.38);
  rimLight.position.set(-14, 10, -14);
  scene.add(rimLight);

  const interiorLights = [];
  function addWarmLight(parent, x, y, z, intensity = 0.7, dist = 10) {
    const pt = new THREE.PointLight(0xffcb80, intensity, dist, 1.6);
    pt.position.set(x, y, z);
    parent.add(pt);
    interiorLights.push(pt);
    return pt;
  }

  // ---------------------------------------------------------------------------
  // Geometry Helpers
  // ---------------------------------------------------------------------------
  function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  function addWallH(parent, x0, x1, z, baseY, h, mat = MAT.stuccoLight, thick = WALL_T) {
    const w = Math.abs(x1 - x0);
    return addBox(parent, w, h, thick, (x0 + x1) / 2, baseY + h / 2, z, mat);
  }

  function addWallV(parent, x, z0, z1, baseY, h, mat = MAT.stuccoLight, thick = WALL_T) {
    const d = Math.abs(z1 - z0);
    return addBox(parent, thick, h, d, x, baseY + h / 2, (z0 + z1) / 2, mat);
  }

  function addGlassPane(parent, w, h, d, x, y, z, mat = MAT.glass) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function addTree(parent, x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.6 * scale, 8), MAT.trunk);
    trunk.position.y = 0.8 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 1), MAT.foliage);
    c1.position.set(0, 2.25 * scale, 0);
    c1.castShadow = true;
    g.add(c1);

    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72 * scale, 1), MAT.foliageLight);
    c2.position.set(0.45 * scale, 2.65 * scale, 0.35 * scale);
    c2.castShadow = true;
    g.add(c2);

    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 * scale, 1), MAT.foliage);
    c3.position.set(-0.42 * scale, 2.48 * scale, -0.25 * scale);
    c3.castShadow = true;
    g.add(c3);

    parent.add(g);
  }

  function addPlanter(parent, x, y, z, w, d) {
    addBox(parent, w, 0.34, d, x, y + 0.17, z, MAT.concrete);
    addBox(parent, w - 0.14, 0.12, d - 0.14, x, y + 0.32, z, MAT.foliageLight, false, true);
    const count = Math.max(2, Math.floor(w / 0.55));
    for (let i = 0; i < count; i++) {
      const ox = x - w / 2 + (w / (count + 1)) * (i + 1);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.24 + (i % 2) * 0.06, 8, 8), i % 2 ? MAT.foliage : MAT.foliageLight);
      bush.position.set(ox, y + 0.52, z);
      bush.castShadow = true;
      parent.add(bush);
    }
  }

  function addSofa(parent, x, y, z, rotY = 0, mat = MAT.sofaCream, isL = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    addBox(g, 2.3, 0.42, 0.88, 0, 0.21, 0, mat);
    addBox(g, 2.3, 0.44, 0.2, 0, 0.62, -0.34, mat);
    addBox(g, 0.18, 0.58, 0.88, -1.06, 0.34, 0, mat);
    addBox(g, 0.18, 0.58, 0.88, 1.06, 0.34, 0, mat);
    if (isL) {
      addBox(g, 0.92, 0.42, 1.45, 0.69, 0.21, 1.12, mat);
      addBox(g, 0.18, 0.52, 1.45, 1.06, 0.34, 1.12, mat);
    }
    // accent cushions
    addBox(g, 0.34, 0.3, 0.12, -0.68, 0.55, -0.18, MAT.bedThrowGold, false);
    addBox(g, 0.34, 0.3, 0.12, 0.58, 0.55, -0.18, MAT.bedThrow, false);
    parent.add(g);
  }

  function addBed(parent, x, y, z, rotY = 0, throwMat = MAT.bedThrow, w = 1.9, d = 2.05) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    addBox(g, w + 0.14, 0.28, d + 0.1, 0, 0.14, 0, MAT.woodSlats);
    addBox(g, w + 0.24, 1.05, 0.12, 0, 0.58, -d / 2 - 0.04, MAT.sofaSlate);
    addBox(g, w, 0.28, d, 0, 0.41, 0, MAT.bedLinen);
    addBox(g, w + 0.02, 0.08, 0.72, 0, 0.56, d / 2 - 0.38, throwMat, false);
    addBox(g, 0.62, 0.16, 0.38, -0.45, 0.62, -d / 2 + 0.28, MAT.bedLinen, false);
    addBox(g, 0.62, 0.16, 0.38, 0.45, 0.62, -d / 2 + 0.28, MAT.bedLinen, false);
    // nightstands
    addBox(g, 0.44, 0.48, 0.4, -w / 2 - 0.36, 0.24, -d / 2 + 0.2, MAT.woodSlats);
    addBox(g, 0.44, 0.48, 0.4, w / 2 + 0.36, 0.24, -d / 2 + 0.2, MAT.woodSlats);
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10), MAT.lampGlow);
    l1.position.set(-w / 2 - 0.36, 0.6, -d / 2 + 0.2);
    g.add(l1);
    const l2 = l1.clone();
    l2.position.x = w / 2 + 0.36;
    g.add(l2);
    parent.add(g);
  }

  function addDiningSet(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    addBox(g, 2.0, 0.08, 1.0, 0, 0.74, 0, MAT.woodSlats);
    [[-0.82, -0.36], [0.82, -0.36], [-0.82, 0.36], [0.82, 0.36]].forEach(([lx, lz]) => {
      addBox(g, 0.08, 0.72, 0.08, lx, 0.36, lz, MAT.darkMetal);
    });
    [-0.62, 0, 0.62].forEach((cx) => {
      [-0.74, 0.74].forEach((cz) => {
        const seat = new THREE.Group();
        seat.position.set(cx, 0, cz);
        addBox(seat, 0.44, 0.06, 0.42, 0, 0.44, 0, MAT.sofaCream);
        addBox(seat, 0.44, 0.42, 0.06, 0, 0.67, cz > 0 ? 0.19 : -0.19, MAT.sofaCream);
        addBox(seat, 0.05, 0.42, 0.05, -0.17, 0.21, -0.15, MAT.darkMetal);
        addBox(seat, 0.05, 0.42, 0.05, 0.17, 0.21, -0.15, MAT.darkMetal);
        addBox(seat, 0.05, 0.42, 0.05, -0.17, 0.21, 0.15, MAT.darkMetal);
        addBox(seat, 0.05, 0.42, 0.05, 0.17, 0.21, 0.15, MAT.darkMetal);
        g.add(seat);
      });
    });
    // pendant lamp
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), MAT.darkMetal);
    cord.position.set(0, 2.55, 0);
    g.add(cord);
    const shade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.22), MAT.lampGlow);
    shade.position.set(0, 2.1, 0);
    g.add(shade);
    parent.add(g);
  }

  function addLiftCore(parent, baseY) {
    // Private glass lift shaft centered at X: -4.1..-2.7, Z: -1.4..0.0
    const cx = -3.4, cz = -0.7, lw = 1.42, ld = 1.42;
    const postOffsets = [
      [-lw / 2, -ld / 2], [lw / 2, -ld / 2], [-lw / 2, ld / 2], [lw / 2, ld / 2],
    ];
    postOffsets.forEach(([px, pz]) => {
      addBox(parent, 0.09, FLOOR_H, 0.09, cx + px, baseY + FLOOR_H / 2, cz + pz, MAT.bronze);
    });
    addGlassPane(parent, lw, FLOOR_H - 0.12, 0.04, cx, baseY + FLOOR_H / 2, cz + ld / 2);
    addGlassPane(parent, lw, FLOOR_H - 0.12, 0.04, cx, baseY + FLOOR_H / 2, cz - ld / 2);
    addGlassPane(parent, 0.04, FLOOR_H - 0.12, ld, cx - lw / 2, baseY + FLOOR_H / 2, cz);
    addGlassPane(parent, 0.04, FLOOR_H - 0.12, ld, cx + lw / 2, baseY + FLOOR_H / 2, cz);
    // Cab base trim & glowing ceiling on Ground & First
    addBox(parent, lw - 0.16, 0.08, ld - 0.16, cx, baseY + 0.05, cz, MAT.darkMetal);
    if (baseY === LEVEL_BASE_Y[1]) {
      // Park illuminated lift cab on 1F so it pops visually
      addBox(parent, lw - 0.24, 2.25, ld - 0.24, cx, baseY + 1.2, cz, new THREE.MeshStandardMaterial({
        color: 0xd9b37c, transparent: true, opacity: 0.42, roughness: 0.2, metalness: 0.4,
      }), false, false);
      addBox(parent, lw - 0.26, 0.07, ld - 0.26, cx, baseY + 2.34, cz, MAT.liftCabGlow, false, false);
    }
  }

  function addStairs(parent, baseY) {
    // Floating timber stair treads rising along X: -2.45..-1.05, Z: -1.8..+0.4
    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const ty = baseY + (FLOOR_H / steps) * (i + 0.6);
      const tz = 0.45 - i * 0.22;
      addBox(parent, 1.15, 0.07, 0.28, -1.75, ty, tz, MAT.woodSlats);
    }
    // central spine stringer
    addBox(parent, 0.14, 0.16, 2.65, -1.75, baseY + FLOOR_H * 0.48, -0.68, MAT.darkMetal).rotation.x = -0.78;
    // glass handrail panel
    addGlassPane(parent, 0.04, 1.1, 2.45, -1.16, baseY + FLOOR_H * 0.56, -0.68, MAT.glassRail);
  }

  function addCar(parent, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.08, z);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x264459, roughness: 0.24, metalness: 0.68 });
    addBox(g, 1.8, 0.56, 3.85, 0, 0.54, 0, bodyMat);
    addBox(g, 1.56, 0.5, 2.02, 0, 1.03, -0.22, bodyMat);
    addGlassPane(g, 1.46, 0.4, 0.05, 0, 1.02, 0.81, new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.1, metalness: 0.72 }));
    addGlassPane(g, 1.46, 0.4, 0.05, 0, 1.02, -1.25, new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.1, metalness: 0.72 }));
    // side window strip
    addGlassPane(g, 0.04, 0.34, 1.72, 0.79, 1.02, -0.22, new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.1, metalness: 0.72 }));
    addGlassPane(g, 0.04, 0.34, 1.72, -0.79, 1.02, -0.22, new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.1, metalness: 0.72 }));
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.25, metalness: 0.8 });
    [[-0.88, 1.18], [0.88, 1.18], [-0.88, -1.18], [0.88, -1.18]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.31, wz);
      w.castShadow = true;
      g.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.31, wz);
      g.add(rim);
    });
    // headlights & taillights
    addBox(g, 0.36, 0.11, 0.05, -0.58, 0.6, 1.93, MAT.lampGlow, false);
    addBox(g, 0.36, 0.11, 0.05, 0.58, 0.6, 1.93, MAT.lampGlow, false);
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xd94848, emissive: 0xa61d1d, emissiveIntensity: 0.4 });
    addBox(g, 0.42, 0.1, 0.05, -0.56, 0.62, -1.93, tailMat, false);
    addBox(g, 0.42, 0.1, 0.05, 0.56, 0.62, -1.93, tailMat, false);
    parent.add(g);
  }

  function addBollard(parent, x, z) {
    addBox(parent, 0.12, 0.55, 0.12, x, 0.28, z, MAT.facadeCharcoal);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), MAT.lampGlow);
    glow.position.set(x, 0.56, z);
    parent.add(glow);
    addBox(parent, 0.15, 0.04, 0.15, x, 0.64, z, MAT.facadeCharcoal);
  }

  // ---------------------------------------------------------------------------
  // Site / Plot / Gated Community Context
  // ---------------------------------------------------------------------------
  const siteGroup = new THREE.Group();
  scene.add(siteGroup);

  // Broad ground plane
  const worldGround = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: 0xc2ccd4, roughness: 0.96 }));
  worldGround.rotation.x = -Math.PI / 2;
  worldGround.position.y = -0.04;
  worldGround.receiveShadow = true;
  siteGroup.add(worldGround);

  // Plot grass pad (11.8m x 18.4m, Z: -8.2 .. +10.2 so car has full clearance inside gate)
  addBox(siteGroup, 11.8, 0.1, 18.4, 0, -0.02, 1.0, MAT.grass, false, true);

  // Approach road along front (+Z) cleanly outside the gate (Z = 10.2)
  addBox(siteGroup, 70, 0.06, 5.5, 0, -0.03, 13.05, MAT.road, false, true);
  // Road center dashed markings
  for (let rx = -24; rx <= 24; rx += 4.5) {
    addBox(siteGroup, 2.2, 0.02, 0.14, rx, 0.01, 13.05, MAT.stuccoLight, false, false);
  }

  // Paved car porch / driveway on front-left (Z: 4.6 .. 10.2)
  addBox(siteGroup, 3.85, 0.12, 5.55, -2.35, 0.02, 7.42, MAT.paver, false, true);
  // Stepping stones leading from main pivot door to front walkway gate
  for (let i = 0; i < 6; i++) {
    addBox(siteGroup, 1.5, 0.12, 0.56, 1.9, 0.04, 5.2 + i * 0.84, MAT.paver, false, true);
  }
  // Subtle garden bollard lights along walkway
  addBollard(siteGroup, 0.85, 5.9);
  addBollard(siteGroup, 0.85, 8.6);
  addBollard(siteGroup, 3.0, 7.2);

  // Two-tone modern compound wall (Z: -8.2 .. +10.2) with terracotta coping cap
  addBox(siteGroup, 0.2, 1.15, 18.4, -5.85, 0.58, 1.0, MAT.stuccoWarm);
  addBox(siteGroup, 0.28, 0.1, 18.5, -5.85, 1.18, 1.0, MAT.facadeTerracotta);
  addBox(siteGroup, 0.2, 1.15, 18.4, 5.85, 0.58, 1.0, MAT.stuccoWarm);
  addBox(siteGroup, 0.28, 0.1, 18.5, 5.85, 1.18, 1.0, MAT.facadeTerracotta);
  addBox(siteGroup, 11.9, 1.35, 0.2, 0, 0.68, -8.2, MAT.stuccoWarm);
  addBox(siteGroup, 12.0, 0.1, 0.28, 0, 1.38, -8.2, MAT.facadeTerracotta);

  // Front compound wall segments with clean driveway & pedestrian openings (at Z = 10.2)
  addBox(siteGroup, 3.0, 1.15, 0.2, 4.35, 0.58, 10.2, MAT.stuccoWarm);
  addBox(siteGroup, 3.1, 0.1, 0.28, 4.35, 1.18, 10.2, MAT.facadeTerracotta);
  addBox(siteGroup, 1.45, 1.15, 0.2, -5.12, 0.58, 10.2, MAT.stuccoWarm);
  addBox(siteGroup, 1.55, 0.1, 0.28, -5.12, 1.18, 10.2, MAT.facadeTerracotta);
  addBox(siteGroup, 1.35, 1.15, 0.2, 0.3, 0.58, 10.2, MAT.stuccoWarm);
  addBox(siteGroup, 1.45, 0.1, 0.28, 0.3, 1.18, 10.2, MAT.facadeTerracotta);

  // Charcoal gate pillars
  [[-4.35, 10.2], [-0.42, 10.2], [1.02, 10.2], [2.82, 10.2]].forEach(([px, pz]) => {
    addBox(siteGroup, 0.3, 1.42, 0.3, px, 0.71, pz, MAT.facadeCharcoal);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), MAT.lampGlow);
    cap.position.set(px, 1.46, pz);
    siteGroup.add(cap);
  });

  // Main driveway gate bars (X: -4.18 .. -0.6, Z = 10.2)
  for (let gx = -4.15; gx <= -0.6; gx += 0.25) {
    addBox(siteGroup, 0.05, 1.1, 0.05, gx, 0.58, 10.2, MAT.darkMetal);
  }
  addBox(siteGroup, 3.65, 0.06, 0.07, -2.38, 1.12, 10.2, MAT.darkMetal);
  // Pedestrian gate bars (X: 1.18 .. 2.66, Z = 10.2)
  for (let gx = 1.24; gx <= 2.62; gx += 0.23) {
    addBox(siteGroup, 0.045, 1.1, 0.045, gx, 0.58, 10.2, MAT.darkMetal);
  }
  addBox(siteGroup, 1.5, 0.06, 0.07, 1.92, 1.12, 10.2, MAT.darkMetal);

  // Stylized Car parked cleanly inside driveway (Z: 5.42 .. 9.28 — clear of both villa & fence!)
  addCar(siteGroup, -2.35, 7.35);

  // Landscaping trees & planters (clear of walls & fence)
  addTree(siteGroup, 4.7, 7.8, 1.0);
  addTree(siteGroup, -5.0, -6.9, 0.9);
  addTree(siteGroup, 4.9, -6.9, 0.94);
  addTree(siteGroup, -10.5, 5.2, 1.35);
  addTree(siteGroup, 11.5, 4.2, 1.25);
  addTree(siteGroup, 10.2, -7.8, 1.15);

  // Neighboring villa silhouettes (gated community context!)
  [[-13.8, -0.5, 8.8, 9.6, 10.0], [13.8, -0.5, 8.8, 9.8, 10.0], [-13.8, -14.5, 8.8, 9.4, 9.5], [0, -16.5, 9.2, 9.6, 9.6], [13.8, -14.5, 8.8, 9.2, 9.5]]
    .forEach(([nx, nz, nw, nh, nd]) => {
      addBox(siteGroup, nw, nh, nd, nx, nh / 2, nz, MAT.neighbor, false, false);
    });

  // ---------------------------------------------------------------------------
  // Build Floors (separate groups for smooth Floor Isolation & Exploded View!)
  // ---------------------------------------------------------------------------
  const floorGroups = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  const roofGroup = new THREE.Group();
  floorGroups.forEach((fg) => scene.add(fg));
  scene.add(roofGroup);

  // ---- GROUND FLOOR (Level 0) ----
  {
    const g = floorGroups[0];
    const y = LEVEL_BASE_Y[0];

    // Plinth & Slab (charcoal architectural base)
    addBox(g, VW + 0.4, 0.22, VD + 0.4, 0, 0.11, -0.6, MAT.facadeCharcoal, true, true);
    addBox(g, VW, 0.04, VD, 0, y + 0.02, -0.6, MAT.floorMarble, false, true);
    // Warm wooden car porch canopy spanning cleanly over the parked car (Z: 4.6 .. 9.0)
    addBox(g, 4.25, 0.16, 4.4, -2.35, y + FLOOR_H - 0.18, 6.8, MAT.woodSlats);
    addBox(g, 4.35, 0.22, 0.18, -2.35, y + FLOOR_H - 0.15, 8.98, MAT.facadeCharcoal);
    addBox(g, 0.2, FLOOR_H - 0.15, 0.2, -4.3, y + (FLOOR_H - 0.15) / 2, 8.78, MAT.facadeCharcoal);
    addBox(g, 0.2, FLOOR_H - 0.15, 0.2, -0.42, y + (FLOOR_H - 0.15) / 2, 8.78, MAT.facadeCharcoal);

    // Back & Side exterior walls with curated interior color accents
    addWallH(g, VX0, -0.6, VZ0, y, FLOOR_H, MAT.stuccoLight); // kitchen back wall
    addWallH(g, -0.6, VX1, VZ0, y, FLOOR_H, MAT.wallClay); // guest room terracotta feature wall
    addWallV(g, VX0, VZ0, VZ1, y, FLOOR_H, MAT.stuccoLight); // left wall
    // Right wall with big window opening in living room
    addWallV(g, VX1, VZ0, 0.2, y, FLOOR_H, MAT.stuccoLight);
    addBox(g, WALL_T, 0.5, 4.4, VX1, y + 0.25, 2.4, MAT.facadeTerracotta);
    addBox(g, WALL_T, 0.4, 4.4, VX1, y + FLOOR_H - 0.2, 2.4, MAT.facadeTerracotta);
    addGlassPane(g, 0.06, FLOOR_H - 0.9, 4.2, VX1, y + FLOOR_H / 2, 2.4);

    // Front facade: terracotta corner piers + grand glass sliding door + main wood pivot door
    addBox(g, 0.72, FLOOR_H, WALL_T + 0.08, VX0 + 0.36, y + FLOOR_H / 2, VZ1, MAT.facadeTerracotta);
    addBox(g, 0.52, FLOOR_H, WALL_T + 0.08, VX1 - 0.26, y + FLOOR_H / 2, VZ1, MAT.facadeTerracotta);
    // Main pivot entry door
    addBox(g, 1.35, 2.55, 0.14, 1.9, y + 1.28, VZ1, MAT.woodSlats);
    addBox(g, 0.06, 0.95, 0.08, 1.38, y + 1.22, VZ1 + 0.1, MAT.bronze);
    // Living room front glazing
    addGlassPane(g, 2.0, 2.65, 0.06, 3.55, y + 1.35, VZ1);
    addGlassPane(g, 2.2, 2.65, 0.06, -0.35, y + 1.35, VZ1);
    // Horizontal lintel beam
    addBox(g, VW + 0.1, 0.28, 0.26, 0, y + FLOOR_H - 0.14, VZ1, MAT.stuccoLight);

    // Interior partial partitions (colored accent walls!)
    addWallV(g, -0.6, VZ0, -2.2, y, FLOOR_H - 0.2, MAT.wallTeal, 0.12); // kitchen / guest divider
    addWallH(g, -0.6, 2.6, -2.2, y, FLOOR_H - 0.2, MAT.wallSage, 0.12); // sage feature wall facing dining/living

    // Core (Lift + Stairs)
    addLiftCore(g, y);
    addStairs(g, y);

    // Living Hall (front-right) — coffee table cleanly separated from L-sofa chaise!
    addBox(g, 3.2, 0.025, 2.6, 2.15, y + 0.04, 2.45, MAT.rug, false, true);
    addSofa(g, 1.95, y + 0.04, 1.95, 0, MAT.sofaCream, true);
    addBox(g, 1.08, 0.34, 0.66, 1.48, y + 0.21, 3.05, MAT.woodSlats); // coffee table (clear of chaise!)
    addBox(g, 0.08, 2.25, 2.45, 4.38, y + 1.15, 2.15, MAT.wallSage); // sage TV feature slat backdrop
    addBox(g, 0.26, 0.55, 2.35, 4.22, y + 0.3, 2.15, MAT.woodSlats); // TV console
    addBox(g, 0.08, 1.05, 1.85, 4.3, y + 1.45, 2.15, MAT.tvScreen); // Wall TV

    // Dining Zone (center-right)
    addDiningSet(g, 2.2, y + 0.04, -0.7);

    // Modular Kitchen (back-left) — deep teal cabinets + backsplash, zero overlap with fridge!
    addBox(g, 3.65, 0.72, 0.05, -2.55, y + 1.35, -5.66, MAT.wallTeal); // backsplash tile accent
    addBox(g, 2.86, 0.88, 0.68, -2.95, y + 0.46, -5.3, MAT.cabinetDark);
    addBox(g, 2.9, 0.07, 0.72, -2.95, y + 0.92, -5.3, MAT.counterWhite);
    addBox(g, 0.68, 0.88, 2.65, -4.02, y + 0.46, -3.7, MAT.cabinetDark);
    addBox(g, 0.72, 0.07, 2.68, -4.02, y + 0.92, -3.7, MAT.counterWhite);
    // Overhead warm wood cabinets
    addBox(g, 2.85, 0.68, 0.38, -2.95, y + 2.15, -5.48, MAT.woodSlats);
    // Breakfast island
    addBox(g, 1.85, 0.92, 0.8, -2.15, y + 0.48, -3.35, MAT.counterWhite);
    addBox(g, 1.75, 0.84, 0.72, -2.15, y + 0.44, -3.35, MAT.cabinetDark);
    // Tall fridge cleanly beside back counter (zero overlap!)
    addBox(g, 0.8, 1.98, 0.72, -1.08, y + 1.0, -5.28, new THREE.MeshStandardMaterial({ color: 0xbac2c9, roughness: 0.28, metalness: 0.74 }));

    // Guest Bedroom (back-right)
    addBox(g, 4.9, 0.03, 3.4, 1.95, y + 0.03, -4.0, MAT.floorWood, false, true);
    addBed(g, 2.35, y + 0.04, -4.45, 0, MAT.bedThrowGold, 1.75, 1.95);
    addBox(g, 0.55, 2.25, 1.7, 4.1, y + 1.15, -3.85, MAT.stuccoWarm); // wardrobe

    // Interior warm lights
    addWarmLight(g, 2.1, y + 2.6, 2.1, 0.55, 9);
    addWarmLight(g, -2.2, y + 2.6, -3.6, 0.45, 8);
    addWarmLight(g, 2.3, y + 2.5, -4.0, 0.38, 7);
  }

  // ---- FIRST FLOOR (Level 1) ----
  {
    const g = floorGroups[1];
    const y = LEVEL_BASE_Y[1];

    // Main slab + cantilevered front balcony
    addBox(g, VW + 0.25, SLAB_T, VD + 0.25, 0, y - SLAB_T / 2, -0.6, MAT.concrete, true, true);
    addBox(g, VW, 0.04, VD, 0, y + 0.02, -0.6, MAT.floorWood, false, true);
    // Balcony slab
    addBox(g, VW - 0.1, 0.18, 1.35, 0, y - 0.09, VZ1 + 0.68, MAT.concrete, true, true);
    addBox(g, VW - 0.2, 0.04, 1.25, 0, y + 0.02, VZ1 + 0.65, MAT.floorDeck, false, true);
    // Glass balustrade across balcony
    addGlassPane(g, VW - 0.2, 1.05, 0.06, 0, y + 0.55, VZ1 + 1.28, MAT.glassRail);
    addBox(g, VW - 0.16, 0.06, 0.08, 0, y + 1.08, VZ1 + 1.28, MAT.darkMetal);
    addPlanter(g, 3.65, y + 0.04, VZ1 + 0.92, 1.25, 0.42);
    addPlanter(g, -3.5, y + 0.04, VZ1 + 0.92, 1.25, 0.42);

    // Exterior walls with colored bedroom accent panels
    addWallH(g, VX0, -0.5, VZ0, y, FLOOR_H, MAT.wallBlush); // Bed 3 warm blush clay
    addWallH(g, -0.5, VX1, VZ0, y, FLOOR_H, MAT.wallSage); // Bed 2 eucalyptus sage
    addWallV(g, VX0, VZ0, VZ1, y, FLOOR_H, MAT.wallOchre); // Family lounge warm ochre feature wall
    // Right wall with panoramic window
    addWallV(g, VX1, VZ0, 0.3, y, FLOOR_H, MAT.stuccoLight);
    addBox(g, WALL_T, 0.75, 4.3, VX1, y + 0.38, 2.45, MAT.wallNavy);
    addGlassPane(g, 0.06, 2.1, 4.1, VX1, y + 1.8, 2.45);
    addBox(g, WALL_T, 0.36, 4.3, VX1, y + FLOOR_H - 0.18, 2.45, MAT.wallNavy);

    // Front architectural terracotta accent frame, wood louvers & full-height glass sliders
    addBox(g, 1.15, FLOOR_H, 0.24, -4.0, y + FLOOR_H / 2, VZ1, MAT.woodSlats);
    addBox(g, 0.62, FLOOR_H, 0.24, 4.22, y + FLOOR_H / 2, VZ1, MAT.facadeTerracotta);
    addGlassPane(g, 3.6, 2.65, 0.06, 2.0, y + 1.35, VZ1);
    addGlassPane(g, 2.8, 2.65, 0.06, -1.75, y + 1.35, VZ1);
    addBox(g, VW + 0.12, 0.28, 0.28, 0, y + FLOOR_H - 0.14, VZ1, MAT.facadeCharcoal);

    // Interior dividers (luxury navy feature wall in Master suite!)
    addWallV(g, -0.5, 0.6, VZ1, y, FLOOR_H - 0.2, MAT.wallNavy, 0.12); // Master / Lounge
    addWallH(g, -0.5, 2.5, -2.2, y, FLOOR_H - 0.2, MAT.stuccoLight, 0.12);
    addWallV(g, -0.5, VZ0, -2.2, y, FLOOR_H - 0.2, MAT.stuccoLight, 0.12);

    // Core
    addLiftCore(g, y);
    addStairs(g, y);

    // Master Bedroom Suite (front-right)
    addBox(g, 2.75, 0.025, 2.4, 2.35, y + 0.04, 2.25, MAT.rugBlue, false, true);
    addBed(g, 3.15, y + 0.04, 2.05, -Math.PI / 2, MAT.bedThrow, 1.95, 2.05);
    addBox(g, 0.52, 2.25, 1.9, -0.18, y + 1.15, 3.25, MAT.woodSlats); // walk-in wardrobe flush to wall

    // Family Lounge (front-left)
    addBox(g, 2.6, 0.025, 2.1, -2.4, y + 0.04, 2.75, MAT.rug, false, true);
    addSofa(g, -2.5, y + 0.04, 2.8, Math.PI / 2, MAT.sofaSlate, false);
    addBox(g, 0.65, 0.36, 1.05, -1.55, y + 0.22, 2.75, MAT.woodSlats);

    // Bedroom 2 (back-right)
    addBed(g, 2.4, y + 0.04, -4.4, 0, MAT.bedThrow, 1.75, 1.95);
    addBox(g, 1.1, 0.74, 0.55, 0.55, y + 0.4, -5.25, MAT.woodSlats); // study desk

    // Bedroom 3 (back-left)
    addBed(g, -2.55, y + 0.04, -4.4, 0, MAT.bedThrowGold, 1.65, 1.9);

    addWarmLight(g, 2.1, y + 2.55, 2.1, 0.55, 8);
    addWarmLight(g, -2.3, y + 2.55, 2.5, 0.48, 8);
    addWarmLight(g, 2.1, y + 2.55, -4.0, 0.35, 7);
    addWarmLight(g, -2.4, y + 2.55, -4.0, 0.35, 7);
  }

  // ---- SECOND FLOOR & SKY TERRACE (Level 2) ----
  {
    const g = floorGroups[2];
    const y = LEVEL_BASE_Y[2];

    // Floor slab
    addBox(g, VW + 0.25, SLAB_T, VD + 0.25, 0, y - SLAB_T / 2, -0.6, MAT.concrete, true, true);
    // Back enclosed zone wood floor
    addBox(g, VW, 0.04, 4.4, 0, y + 0.02, -3.6, MAT.floorWood, false, true);
    // Front sky terrace timber deck
    addBox(g, VW - 0.15, 0.05, 5.9, 0, y + 0.025, 1.6, MAT.floorDeck, false, true);

    // Enclosed rear suite walls with deep media wall & terracotta terrace pop
    addWallH(g, VX0, -0.5, VZ0, y, FLOOR_H, MAT.wallMedia); // cinema acoustic charcoal wall
    addWallH(g, -0.5, VX1, VZ0, y, FLOOR_H, MAT.wallClay); // Bed 4 / office terracotta accent wall
    addWallV(g, VX0, VZ0, -1.5, y, FLOOR_H, MAT.facadeTerracotta);
    addWallV(g, VX1, VZ0, -1.5, y, FLOOR_H, MAT.facadeTerracotta);
    addGlassPane(g, 3.6, 2.6, 0.06, 2.1, y + 1.32, -1.5);
    addGlassPane(g, 3.2, 2.6, 0.06, -2.0, y + 1.32, -1.5);
    addBox(g, VW + 0.1, 0.26, 0.24, 0, y + FLOOR_H - 0.13, -1.5, MAT.facadeCharcoal);
    addWallV(g, -0.5, VZ0, -1.5, y, FLOOR_H - 0.2, MAT.stuccoLight, 0.12);

    // Core (Lift + Stairs landing)
    addLiftCore(g, y);
    addStairs(g, y);

    // Bed 4 / Home Office Suite (back-right)
    addBed(g, 2.65, y + 0.04, -4.3, 0, MAT.bedThrowGold, 1.65, 1.9);
    addBox(g, 1.35, 0.74, 0.62, 0.6, y + 0.4, -5.2, MAT.woodSlats); // executive desk

    // Media / Entertainment Lounge (back-left)
    addSofa(g, -2.5, y + 0.04, -3.1, Math.PI, MAT.sofaSlate, false);
    addBox(g, 2.15, 1.12, 0.08, -2.5, y + 1.55, -5.62, MAT.tvScreen); // big cinema screen

    // Open Sky Terrace balustrade
    addGlassPane(g, VW - 0.2, 1.05, 0.06, 0, y + 0.55, VZ1 - 0.06, MAT.glassRail);
    addBox(g, VW - 0.14, 0.06, 0.08, 0, y + 1.08, VZ1 - 0.06, MAT.darkMetal);
    addGlassPane(g, 0.06, 1.05, 6.0, VX1 - 0.06, y + 0.55, 1.55, MAT.glassRail);
    addGlassPane(g, 0.06, 1.05, 6.0, VX0 + 0.06, y + 0.55, 1.55, MAT.glassRail);

    // Architectural Timber Pergola over terrace (fully supported front + rear + side steel beams!)
    addBox(g, 0.18, 2.95, 0.18, 4.2, y + 1.48, 4.2, MAT.darkMetal);
    addBox(g, 0.18, 2.95, 0.18, 0.2, y + 1.48, 4.2, MAT.darkMetal);
    addBox(g, 0.18, 2.95, 0.18, 4.2, y + 1.48, -1.2, MAT.darkMetal);
    addBox(g, 0.18, 2.95, 0.18, 0.2, y + 1.48, -1.2, MAT.darkMetal);
    addBox(g, 4.28, 0.2, 0.18, 2.2, y + 2.96, 4.2, MAT.darkMetal);
    addBox(g, 4.28, 0.2, 0.18, 2.2, y + 2.96, -1.2, MAT.darkMetal);
    addBox(g, 0.18, 0.2, 5.58, 4.2, y + 2.96, 1.5, MAT.darkMetal);
    addBox(g, 0.18, 0.2, 5.58, 0.2, y + 2.96, 1.5, MAT.darkMetal);
    for (let pz = -0.9; pz <= 4.05; pz += 0.55) {
      addBox(g, 4.18, 0.12, 0.1, 2.2, y + 3.0, pz, MAT.woodSlats);
    }

    // Terrace outdoor lounge + firepit table (cleanly clear of L-sofa chaise!)
    addSofa(g, 2.2, y + 0.05, 1.6, 0, MAT.sofaCream, true);
    addBox(g, 0.86, 0.34, 0.74, 1.68, y + 0.22, 2.75, MAT.facadeCharcoal);
    addBox(g, 0.46, 0.08, 0.28, 1.68, y + 0.42, 2.75, MAT.lampGlow, false); // firepit glow

    addPlanter(g, -2.5, y + 0.05, 3.85, 2.8, 0.65);
    addPlanter(g, 4.05, y + 0.05, 0.6, 0.55, 3.6);

    for (let i = 0; i < 6; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), MAT.lampGlow);
      bulb.position.set(0.55 + i * 0.68, y + 2.84, 3.8 - (i % 2) * 1.4);
      g.add(bulb);
    }

    addWarmLight(g, 2.2, y + 2.6, 2.1, 0.62, 9);
    addWarmLight(g, -2.4, y + 2.5, -3.5, 0.4, 8);
  }

  // ---- ROOF CAP (over enclosed 2F suite) ----
  {
    const y = ROOF_BASE_Y;
    addBox(roofGroup, VW + 0.35, 0.24, 4.85, 0, y + 0.12, -3.6, MAT.facadeCharcoal, true, true);
    addBox(roofGroup, VW + 0.35, 0.65, 0.2, 0, y + 0.52, -5.92, MAT.facadeTerracotta);
    addBox(roofGroup, VW + 0.35, 0.65, 0.2, 0, y + 0.52, -1.28, MAT.facadeTerracotta);
    addBox(roofGroup, 0.2, 0.65, 4.85, -4.58, y + 0.52, -3.6, MAT.facadeTerracotta);
    addBox(roofGroup, 0.2, 0.65, 4.85, 4.58, y + 0.52, -3.6, MAT.facadeTerracotta);
    // Solar panel rack array (modern sustainable villa touch)
    for (let s = 0; s < 3; s++) {
      const sp = addBox(roofGroup, 1.85, 0.06, 1.25, -2.2 + s * 2.2, y + 0.52, -3.6,
        new THREE.MeshStandardMaterial({ color: 0x1e3048, roughness: 0.25, metalness: 0.68 }));
      sp.rotation.x = 0.24;
    }
    // Lift shaft penthouse cap with bronze skylight frame
    addBox(roofGroup, 1.62, 0.22, 1.62, -3.4, y + 0.14, -0.7, MAT.facadeCharcoal);
    addBox(roofGroup, 1.56, 0.08, 1.56, -3.4, y + 0.28, -0.7, MAT.bronze);
    addGlassPane(roofGroup, 1.28, 0.05, 1.28, -3.4, y + 0.34, -0.7);
  }

  // ---------------------------------------------------------------------------
  // State, Floor Visibility, Exploded Animation & Lighting Toggle
  // ---------------------------------------------------------------------------
  let currentMode = 'dollhouse'; // 'dollhouse' | 'walk' | 'exploded'
  let currentFloor = 'all';      // 'all' | 0 | 1 | 2
  let currentRoom = 'exterior';
  let isDusk = false;
  let showHotspots = true;

  // Target Y offsets for smooth exploded/stacked animation
  const targetOffsets = [0, 0, 0, 0]; // 0,1,2 floors + 3 roof
  const currentOffsets = [0, 0, 0, 0];

  function applyFloorVisibility() {
    if (currentMode === 'exploded') {
      floorGroups.forEach((fg) => { fg.visible = true; });
      roofGroup.visible = true;
      targetOffsets[0] = 0;
      targetOffsets[1] = 2.6;
      targetOffsets[2] = 5.2;
      targetOffsets[3] = 7.4;
      return;
    }

    targetOffsets[0] = 0;
    targetOffsets[1] = 0;
    targetOffsets[2] = 0;
    targetOffsets[3] = 0;

    if (currentFloor === 'all') {
      floorGroups.forEach((fg) => { fg.visible = true; });
      roofGroup.visible = true;
    } else {
      const f = Number(currentFloor);
      floorGroups.forEach((fg, idx) => { fg.visible = idx <= f; });
      roofGroup.visible = false;
    }
  }

  function applyLighting(dusk) {
    isDusk = dusk;
    if (dusk) {
      scene.background.set(0x162233);
      scene.fog.color.set(0x1b293d);
      sunLight.color.set(0xffb478);
      sunLight.intensity = 0.52;
      sunLight.position.set(-14, 9, 11);
      hemiLight.color.set(0x4b6a96);
      hemiLight.groundColor.set(0x282118);
      hemiLight.intensity = 0.45;
      rimLight.intensity = 0.25;
      interiorLights.forEach((l) => { l.intensity = 2.1; });
      MAT.lampGlow.emissiveIntensity = 2.0;
      MAT.liftCabGlow.emissiveIntensity = 1.65;
      document.getElementById('lighting-icon').textContent = '☾';
      document.getElementById('lighting-label').textContent = 'Dusk';
    } else {
      scene.background.set(0xcde0f2);
      scene.fog.color.set(0xd8e6f2);
      sunLight.color.set(0xfff4df);
      sunLight.intensity = 1.45;
      sunLight.position.set(16, 22, 13);
      hemiLight.color.set(0xeef6ff);
      hemiLight.groundColor.set(0x6c7a5f);
      hemiLight.intensity = 0.82;
      rimLight.intensity = 0.38;
      interiorLights.forEach((l) => { l.intensity = 0.48; });
      MAT.lampGlow.emissiveIntensity = 0.65;
      MAT.liftCabGlow.emissiveIntensity = 0.5;
      document.getElementById('lighting-icon').textContent = '☀';
      document.getElementById('lighting-label').textContent = 'Day';
    }
  }

  // ---------------------------------------------------------------------------
  // Google Maps-style Street View Waypoint Graph (20 connected spots across G+2)
  // ---------------------------------------------------------------------------
  const EYE_H = 1.62;
  const SV_NODES = {
    // Exterior & Ground Floor
    gate:         { label: 'Front Gate',          short: 'Gate',          floor: 0, room: 'exterior', pos: [1.9, 0.08, 11.35],  lookAt: [0.2, 3.2, 1.5],     links: ['walkway', 'driveway'], entry: true },
    driveway:     { label: 'Car Porch',           short: 'Car Porch',     floor: 0, room: 'exterior', pos: [0.3, 0.08, 8.7],    lookAt: [-2.3, 1.4, 6.2],    links: ['gate', 'walkway', 'foyer'] },
    walkway:      { label: 'Garden Walkway',      short: 'Walkway',       floor: 0, room: 'exterior', pos: [1.9, 0.08, 7.25],   lookAt: [1.9, 2.1, 2.0],     links: ['gate', 'driveway', 'foyer'] },
    foyer:        { label: 'Entry Foyer',         short: 'Foyer',         floor: 0, room: 'living',   pos: [1.9, LEVEL_BASE_Y[0], 3.9],   lookAt: [1.6, 1.5, 0.2],   links: ['walkway', 'living', 'dining', 'lift0'], entry: true },
    living:       { label: 'Living Hall',         short: 'Living Hall',   floor: 0, room: 'living',   pos: [0.72, LEVEL_BASE_Y[0], 2.25], lookAt: [3.2, 1.45, 2.1],  links: ['foyer', 'dining', 'lift0'], entry: true },
    dining:       { label: 'Dining Area',         short: 'Dining',        floor: 0, room: 'kitchen',  pos: [0.45, LEVEL_BASE_Y[0], -0.7], lookAt: [2.2, 1.3, -0.7],  links: ['foyer', 'living', 'kitchen', 'guest', 'lift0'] },
    kitchen:      { label: 'Modular Kitchen',     short: 'Kitchen',       floor: 0, room: 'kitchen',  pos: [-2.15, LEVEL_BASE_Y[0], -2.0],lookAt: [-2.6, 1.3, -5.0], links: ['dining', 'lift0'], entry: true },
    guest:        { label: 'Guest Bedroom',       short: 'Guest Bed',     floor: 0, room: 'guest',    pos: [2.25, LEVEL_BASE_Y[0], -2.65],lookAt: [2.4, 1.3, -4.6],  links: ['dining'], entry: true },
    lift0:        { label: 'Ground Lift & Stairs',short: 'Lift (G)',      floor: 0, room: 'lift',     pos: [-1.75, LEVEL_BASE_Y[0], 1.75],lookAt: [-3.3, 1.6, -0.7], links: ['foyer', 'living', 'dining', 'kitchen', 'lift1'] },

    // First Floor
    lift1:        { label: '1F Lift Lobby',       short: 'Lift (1F)',     floor: 1, room: 'lift',     pos: [-1.75, LEVEL_BASE_Y[1], 1.45],lookAt: [-3.3, 4.9, -0.7], links: ['lift0', 'lift2', 'lounge', 'master', 'bed2'] },
    lounge:       { label: 'Family Lounge',       short: 'Lounge',        floor: 1, room: 'lounge',   pos: [-1.55, LEVEL_BASE_Y[1], 3.7], lookAt: [-2.6, 4.7, 2.3],  links: ['lift1', 'balcony1', 'bed3'], entry: true },
    balcony1:     { label: '1F Front Balcony',    short: 'Balcony',       floor: 1, room: 'master',   pos: [1.85, LEVEL_BASE_Y[1], 5.2],  lookAt: [0.2, 4.3, 11.0],  links: ['master', 'lounge'] },
    master:       { label: 'Master Suite',        short: 'Master Suite',  floor: 1, room: 'master',   pos: [1.1, LEVEL_BASE_Y[1], 1.35],  lookAt: [3.2, 4.8, 2.0],   links: ['lift1', 'balcony1', 'bed2'], entry: true },
    bed2:         { label: 'Bedroom 2',           short: 'Bedroom 2',     floor: 1, room: 'lounge',   pos: [1.6, LEVEL_BASE_Y[1], -2.85], lookAt: [2.4, 4.6, -4.5],  links: ['lift1', 'master', 'bed3'] },
    bed3:         { label: 'Bedroom 3',           short: 'Bedroom 3',     floor: 1, room: 'lounge',   pos: [-2.4, LEVEL_BASE_Y[1], -2.75],lookAt: [-2.5, 4.6, -4.5], links: ['lift1', 'lounge', 'bed2'] },

    // Second Floor & Sky Terrace
    lift2:        { label: '2F Lift Lobby',       short: 'Lift (2F)',     floor: 2, room: 'lift',     pos: [-1.75, LEVEL_BASE_Y[2], 0.55],lookAt: [-3.3, 8.0, -0.7], links: ['lift1', 'terrace', 'media', 'bed4'] },
    terrace:      { label: 'Sky Terrace Deck',    short: 'Sky Terrace',   floor: 2, room: 'terrace',  pos: [-1.1, LEVEL_BASE_Y[2], 2.35], lookAt: [2.2, 7.9, 1.8],   links: ['lift2', 'terraceFront'], entry: true },
    terraceFront: { label: 'Terrace Lounge Edge', short: 'Lounge Edge',   floor: 2, room: 'terrace',  pos: [0.55, LEVEL_BASE_Y[2], 3.55], lookAt: [2.1, 7.8, 1.5],   links: ['terrace', 'lift2'] },
    media:        { label: 'Media Lounge',        short: 'Media Lounge',  floor: 2, room: 'terrace',  pos: [-2.4, LEVEL_BASE_Y[2], -2.1], lookAt: [-2.5, 8.1, -5.6], links: ['lift2', 'bed4'] },
    bed4:         { label: 'Bed 4 / Home Office', short: 'Bed 4 / Office',floor: 2, room: 'terrace',  pos: [2.2, LEVEL_BASE_Y[2], -2.5],  lookAt: [2.6, 8.0, -4.6],  links: ['lift2', 'media'] },
  };

  const ROOM_TO_SV = {
    exterior: 'gate',
    living: 'living',
    kitchen: 'kitchen',
    guest: 'guest',
    lift: 'lift1',
    master: 'master',
    lounge: 'lounge',
    terrace: 'terrace',
  };

  // Crisp Street View chevron ground-marker texture
  const texChevron = makeCanvasTex(128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    // outer soft ring
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.43, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 32, 0.56)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();
    // inner gold chevron arrow pointing UP (toward -Z on plane)
    ctx.beginPath();
    ctx.moveTo(s * 0.28, s * 0.59);
    ctx.lineTo(s * 0.5, s * 0.34);
    ctx.lineTo(s * 0.72, s * 0.59);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#d8ad6b';
    ctx.stroke();
  }, 1, 1);

  const texLiftChevron = makeCanvasTex(128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.43, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 46, 36, 0.76)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#6ee7b7';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, s * 0.62);
    ctx.lineTo(s * 0.5, s * 0.36);
    ctx.lineTo(s * 0.7, s * 0.62);
    ctx.moveTo(s * 0.34, s * 0.44);
    ctx.lineTo(s * 0.5, s * 0.24);
    ctx.lineTo(s * 0.66, s * 0.44);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#a7f3d0';
    ctx.stroke();
  }, 1, 1);

  const svGroup = new THREE.Group();
  scene.add(svGroup);
  const svMeshes = [];
  const svMeshById = {};

  Object.entries(SV_NODES).forEach(([id, node]) => {
    const isLift = id.startsWith('lift');
    const discGeo = new THREE.PlaneGeometry(0.76, 0.76);
    const mat = new THREE.MeshBasicMaterial({
      map: isLift ? texLiftChevron : texChevron,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(discGeo, mat);
    disc.rotation.order = 'YXZ';
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(node.pos[0], node.pos[1] + 0.085, node.pos[2]);
    disc.userData = { svId: id, baseY: node.pos[1] + 0.085, baseFloor: node.floor };

    // Subtle pulsing outer halo ring
    const ringGeo = new THREE.RingGeometry(0.41, 0.48, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLift ? 0x34d399 : 0xd8ad6b,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.z = -0.002;
    disc.add(ring);
    disc.userData.ring = ring;

    svGroup.add(disc);
    svMeshes.push(disc);
    svMeshById[id] = disc;
  });

  // ---------------------------------------------------------------------------
  // Smooth Camera Transitions + True Google Street View First-Person Controls
  // ---------------------------------------------------------------------------
  let currentSvNode = 'gate';
  let hoveredSvId = null;
  let svYaw = 0;      // radians around Y (0 looks toward -Z)
  let svPitch = -0.08; // radians
  let svAnim = null;
  let camAnim = null;
  let lastNavYaw = 999;

  camera.rotation.order = 'YXZ';

  function computeYawPitchFromLook(fromArr, lookArr) {
    const dx = lookArr[0] - fromArr[0];
    const dy = lookArr[1] - fromArr[1];
    const dz = lookArr[2] - fromArr[2];
    const horiz = Math.hypot(dx, dz) || 0.0001;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.max(-1.02, Math.min(1.02, Math.atan2(dy, horiz)));
    return { yaw, pitch };
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function flyTo(pos, target, duration = 900) {
    svAnim = null;
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(target[0], target[1], target[2]),
      startTime: performance.now(),
      duration,
    };
  }

  function updateSvMarkerVisibility() {
    if (currentMode === 'exploded') {
      svGroup.visible = false;
      return;
    }
    svGroup.visible = true;
    const activeNode = SV_NODES[currentSvNode];
    const activeLinks = activeNode ? activeNode.links : [];

    svMeshes.forEach((mesh) => {
      const id = mesh.userData.svId;
      const node = SV_NODES[id];
      const fOffset = currentOffsets[node.floor] || 0;
      mesh.position.y = mesh.userData.baseY + fOffset;

      if (currentMode === 'walk') {
        const isCurrent = id === currentSvNode;
        const isLinked = activeLinks.includes(id);
        const sameFloor = node.floor === activeNode.floor;
        // Show all reachable chevrons on current floor (plus lift icon on same spot)
        mesh.visible = !isCurrent && (isLinked && sameFloor || (!isCurrent && sameFloor && id !== currentSvNode));
        mesh.material.opacity = isLinked ? 0.96 : 0.42;
      } else {
        // Dollhouse mode: show crisp key entry chevrons so user can click straight into Street View!
        const floorVisible = currentFloor === 'all' || Number(currentFloor) === node.floor;
        mesh.visible = Boolean(node.entry) && floorVisible;
        mesh.material.opacity = 0.86;
      }
    });
  }

  function getDirSymbol(angleDiff) {
    // angleDiff: 0 = straight ahead, +PI/2 = left, -PI/2 = right, +-PI = behind
    const deg = ((angleDiff * 180) / Math.PI + 360) % 360;
    if (deg <= 26 || deg >= 334) return '↑';
    if (deg > 26 && deg <= 68) return '↖';
    if (deg > 68 && deg <= 112) return '←';
    if (deg > 112 && deg <= 156) return '↙';
    if (deg > 156 && deg <= 204) return '↓';
    if (deg > 204 && deg <= 248) return '↘';
    if (deg > 248 && deg <= 292) return '→';
    return '↗';
  }

  const svNavBar = document.getElementById('sv-nav-bar');
  function renderSvNavBar() {
    if (currentMode !== 'walk') {
      svNavBar.classList.add('hidden');
      return;
    }
    svNavBar.classList.remove('hidden');
    const cur = SV_NODES[currentSvNode];
    if (!cur) return;

    const buttons = cur.links.map((targetId) => {
      const target = SV_NODES[targetId];
      if (!target) return null;
      const isUp = target.floor > cur.floor;
      const isDown = target.floor < cur.floor;
      let symbol = '↑';
      let sortScore = 0;

      if (isUp) {
        symbol = '⇪';
        sortScore = 100;
      } else if (isDown) {
        symbol = '⇩';
        sortScore = 101;
      } else {
        const dx = target.pos[0] - cur.pos[0];
        const dz = target.pos[2] - cur.pos[2];
        const bearing = Math.atan2(-dx, -dz);
        const rel = bearing - svYaw;
        symbol = getDirSymbol(rel);
        sortScore = Math.abs(Math.atan2(Math.sin(rel), Math.cos(rel)));
      }
      return { targetId, target, symbol, isFloor: isUp || isDown, sortScore };
    }).filter(Boolean);

    buttons.sort((a, b) => a.sortScore - b.sortScore);
    svNavBar.innerHTML = buttons.map((b) =>
      `<button type="button" class="sv-arrow-btn${b.isFloor ? ' sv-floor-btn' : ''}" data-sv-go="${b.targetId}">
        <span class="sv-dir">${b.symbol}</span>
        <span>${b.target.short}</span>
      </button>`
    ).join('');

    svNavBar.querySelectorAll('.sv-arrow-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        moveToSvNode(btn.dataset.svGo, true);
      });
    });
    lastNavYaw = svYaw;
  }

  function moveToSvNode(nodeId, keepHeadingOnSameFloor = false) {
    const node = SV_NODES[nodeId];
    if (!node) return;
    const prevNode = SV_NODES[currentSvNode];
    const wasWalk = currentMode === 'walk';

    currentMode = 'walk';
    controls.enabled = false;
    camAnim = null;

    currentSvNode = nodeId;
    currentFloor = node.floor;
    currentRoom = node.room;
    applyFloorVisibility();

    const targetPos = new THREE.Vector3(node.pos[0], node.pos[1] + EYE_H, node.pos[2]);

    // Determine natural Street View heading
    let endYaw = svYaw;
    let endPitch = svPitch;
    if (wasWalk && keepHeadingOnSameFloor && prevNode && prevNode.floor === node.floor && prevNode !== node) {
      // Gently align along travel direction (like walking forward down a street!)
      const dx = node.pos[0] - prevNode.pos[0];
      const dz = node.pos[2] - prevNode.pos[2];
      if (Math.hypot(dx, dz) > 0.2) {
        endYaw = Math.atan2(-dx, -dz);
        endPitch = -0.05;
      }
    } else {
      const targetOrient = computeYawPitchFromLook(
        [node.pos[0], node.pos[1] + EYE_H, node.pos[2]],
        node.lookAt
      );
      endYaw = targetOrient.yaw;
      endPitch = targetOrient.pitch;
    }

    if (!wasWalk) {
      const curDir = new THREE.Vector3();
      camera.getWorldDirection(curDir);
      const startOrient = computeYawPitchFromLook(
        [camera.position.x, camera.position.y, camera.position.z],
        [camera.position.x + curDir.x, camera.position.y + curDir.y, camera.position.z + curDir.z]
      );
      svYaw = startOrient.yaw;
      svPitch = startOrient.pitch;
    }

    svAnim = {
      startPos: camera.position.clone(),
      endPos: targetPos,
      startYaw: svYaw,
      endYaw,
      startPitch: svPitch,
      endPitch,
      startTime: performance.now(),
      duration: wasWalk ? 650 : 880,
    };

    showInsight(node.room);
    renderSvNavBar();
    updateSvMarkerVisibility();
    syncActiveButtons();
  }

  // First-person drag-to-look + click raycasting for 3D ground chevron arrows
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const svTooltip = document.getElementById('sv-tooltip');
  let isDragging = false;
  let downX = 0, downY = 0, lastX = 0, lastY = 0;

  function pickSvMarker(clientX, clientY) {
    if (!svGroup.visible) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const visibleMeshes = svMeshes.filter((m) => m.visible);
    const hits = raycaster.intersectObjects(visibleMeshes, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    camAnim = null;
    isDragging = true;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (currentMode === 'walk' && isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      svAnim = null;
      // Exact Google Street View grab-and-turn feel
      svYaw += dx * 0.0052;
      svPitch = Math.max(-1.05, Math.min(1.05, svPitch + dy * 0.0044));
    }

    // Hover highlight & tooltip on visible floor arrows
    const hit = pickSvMarker(e.clientX, e.clientY);
    hoveredSvId = hit ? hit.userData.svId : null;
    container.classList.toggle('cursor-pointer', Boolean(hoveredSvId));
    if (hoveredSvId && !isDragging) {
      const node = SV_NODES[hoveredSvId];
      svTooltip.innerHTML = `<span class="sv-tip-accent">↗</span>${currentMode === 'walk' ? 'Move to' : 'Walk into'} ${node.label}`;
      svTooltip.style.left = `${e.clientX}px`;
      svTooltip.style.top = `${e.clientY}px`;
      svTooltip.classList.remove('hidden');
    } else {
      svTooltip.classList.add('hidden');
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 6) {
      const hit = pickSvMarker(e.clientX, e.clientY);
      if (hit && hit.userData.svId) {
        moveToSvNode(hit.userData.svId, true);
      }
    }
  });

  // Wheel zoom in Walk mode (adjusts FOV like Google Street View!)
  renderer.domElement.addEventListener('wheel', (e) => {
    camAnim = null;
    if (currentMode === 'walk') {
      camera.fov = Math.max(32, Math.min(68, camera.fov + e.deltaY * 0.025));
      camera.updateProjectionMatrix();
    }
  }, { passive: true });

  // Walk mode WASD state
  const keys = {};
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // ---------------------------------------------------------------------------
  // Hotspot Pins Layer
  // ---------------------------------------------------------------------------
  const hotspotLayer = document.getElementById('hotspot-layer');
  const hotspotEls = HOTSPOTS.map((hs) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot-pin';
    btn.innerHTML = `<span class="pin-num">${hs.num}</span><span>${hs.label}</span>`;
    btn.addEventListener('click', () => {
      jumpToRoom(hs.room, true);
    });
    hotspotLayer.appendChild(btn);
    return { hs, el: btn };
  });

  const projVec = new THREE.Vector3();
  function updateHotspots() {
    if (!showHotspots) {
      hotspotLayer.classList.add('hidden');
      return;
    }
    hotspotLayer.classList.remove('hidden');

    const w = window.innerWidth;
    const h = window.innerHeight;
    hotspotEls.forEach(({ hs, el }) => {
      const floorVisible =
        currentMode === 'exploded' ||
        currentFloor === 'all' ||
        hs.floor === 'all' ||
        Number(currentFloor) >= Number(hs.floor);

      if (!floorVisible) {
        el.style.display = 'none';
        return;
      }

      const fIdx = hs.pos[1] < 3.4 ? 0 : hs.pos[1] < 6.6 ? 1 : 2;
      projVec.set(hs.pos[0], hs.pos[1] + currentOffsets[fIdx], hs.pos[2]);
      projVec.project(camera);

      if (projVec.z > 1 || projVec.x < -1.05 || projVec.x > 1.05 || projVec.y < -1.05 || projVec.y > 1.05) {
        el.style.display = 'none';
        return;
      }

      el.style.display = 'flex';
      el.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
      el.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
      el.classList.toggle('active', currentRoom === hs.room);
    });
  }

  // ---------------------------------------------------------------------------
  // UI Wiring
  // ---------------------------------------------------------------------------
  const insightCard = document.getElementById('insight-card');
  const walkHint = document.getElementById('walk-hint');
  const orbitHint = document.getElementById('orbit-hint');
  const dealPanel = document.getElementById('deal-panel');

  function showInsight(roomKey) {
    const r = ROOMS[roomKey];
    if (!r) return;
    document.getElementById('insight-kicker').textContent = r.kicker;
    document.getElementById('insight-title').textContent = r.title;
    document.getElementById('insight-body').textContent = r.body;
    const metricsEl = document.getElementById('insight-metrics');
    metricsEl.innerHTML = r.metrics.map((m) => `<span class="metric-tag">${m}</span>`).join('');
    document.getElementById('insight-walk-btn').textContent = currentMode === 'walk' ? 'Orbit Dollhouse View' : 'Street View Inside';
    insightCard.classList.remove('hidden');
  }

  function syncActiveButtons() {
    document.querySelectorAll('.room-chip').forEach((b) => b.classList.toggle('active', b.dataset.room === currentRoom));
    document.querySelectorAll('.floor-btn[data-floor]').forEach((b) => b.classList.toggle('active', String(b.dataset.floor) === String(currentFloor)));
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === currentMode));
    walkHint.classList.toggle('hidden', currentMode !== 'walk');
    orbitHint.classList.toggle('hidden', currentMode === 'walk');
  }

  function jumpToRoom(roomKey, openCard = true) {
    const r = ROOMS[roomKey];
    if (!r) return;
    currentRoom = roomKey;

    if (currentMode !== 'exploded') {
      currentFloor = r.floor;
      applyFloorVisibility();
    }

    if (currentMode === 'walk') {
      const svId = ROOM_TO_SV[roomKey] || 'living';
      moveToSvNode(svId, false);
      return;
    }

    controls.enabled = true;
    camera.fov = 44;
    camera.updateProjectionMatrix();
    svAnim = null;

    if (currentMode === 'exploded') {
      controls.minDistance = 2.5;
      controls.maxDistance = 42;
      controls.maxPolarAngle = Math.PI * 0.49;
      flyTo([17.5, 14.5, 19.5], [0, 7.6, -0.5], 850);
    } else {
      controls.minDistance = 2.0;
      controls.maxDistance = 42;
      controls.maxPolarAngle = Math.PI * 0.49;
      flyTo(r.orbitPos, r.orbitTarget, 900);
    }

    renderSvNavBar();
    updateSvMarkerVisibility();

    if (openCard && roomKey !== 'exterior') {
      showInsight(roomKey);
    } else if (roomKey === 'exterior' && openCard) {
      showInsight('exterior');
    }

    syncActiveButtons();
  }

  function setMode(mode) {
    currentMode = mode;
    if (mode === 'exploded') {
      controls.enabled = true;
      camera.fov = 44;
      camera.updateProjectionMatrix();
      svAnim = null;
      currentFloor = 'all';
      applyFloorVisibility();
      flyTo([17.8, 15.2, 20.5], [0, 7.6, -0.6], 900);
      controls.maxPolarAngle = Math.PI * 0.49;
      renderSvNavBar();
      updateSvMarkerVisibility();
    } else if (mode === 'walk') {
      const targetSv = ROOM_TO_SV[currentRoom] || 'foyer';
      moveToSvNode(currentRoom === 'exterior' ? 'gate' : targetSv, false);
      return;
    } else {
      // Transition cleanly back to OrbitControls looking ahead from current spot
      controls.enabled = true;
      camera.fov = 44;
      camera.updateProjectionMatrix();
      svAnim = null;
      applyFloorVisibility();
      jumpToRoom(currentRoom, false);
    }
    syncActiveButtons();
  }

  // Top mode buttons
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  // Floor rail
  document.querySelectorAll('.floor-btn[data-floor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFloor = btn.dataset.floor === 'all' ? 'all' : Number(btn.dataset.floor);
      if (currentMode === 'walk') {
        if (nextFloor === 'all') {
          currentMode = 'dollhouse';
          controls.enabled = true;
          camera.fov = 44;
          camera.updateProjectionMatrix();
          currentFloor = 'all';
          applyFloorVisibility();
          flyTo(ROOMS.exterior.orbitPos, ROOMS.exterior.orbitTarget, 750);
          renderSvNavBar();
          updateSvMarkerVisibility();
          syncActiveButtons();
        } else {
          // Teleport directly to that floor's Lift Lobby in Street View!
          moveToSvNode(`lift${nextFloor}`, false);
        }
        return;
      }
      if (currentMode === 'exploded') currentMode = 'dollhouse';
      controls.enabled = true;
      currentFloor = nextFloor;
      applyFloorVisibility();
      if (currentFloor === 'all') {
        flyTo(ROOMS.exterior.orbitPos, ROOMS.exterior.orbitTarget, 750);
      } else {
        const yFocus = LEVEL_BASE_Y[currentFloor] + 1.1;
        flyTo([11.8, yFocus + 7.2, 12.6], [0, yFocus, -0.5], 750);
      }
      updateSvMarkerVisibility();
      syncActiveButtons();
    });
  });

  document.getElementById('reset-cam').addEventListener('click', () => {
    currentMode = 'dollhouse';
    controls.enabled = true;
    camera.fov = 44;
    camera.updateProjectionMatrix();
    svAnim = null;
    currentFloor = 'all';
    currentRoom = 'exterior';
    applyFloorVisibility();
    insightCard.classList.add('hidden');
    flyTo(ROOMS.exterior.orbitPos, ROOMS.exterior.orbitTarget, 800);
    renderSvNavBar();
    updateSvMarkerVisibility();
    syncActiveButtons();
  });

  // Lighting & Hotspots toggles
  document.getElementById('toggle-lighting').addEventListener('click', () => {
    applyLighting(!isDusk);
  });

  const hsToggleBtn = document.getElementById('toggle-hotspots');
  hsToggleBtn.addEventListener('click', () => {
    showHotspots = !showHotspots;
    hsToggleBtn.classList.toggle('active', showHotspots);
  });

  // Deal Brief drawer toggle
  document.getElementById('toggle-brief').addEventListener('click', () => {
    dealPanel.classList.toggle('collapsed');
  });
  document.getElementById('close-brief').addEventListener('click', () => {
    dealPanel.classList.add('collapsed');
  });

  // Insight card actions
  document.getElementById('close-insight').addEventListener('click', () => {
    insightCard.classList.add('hidden');
  });
  document.getElementById('insight-walk-btn').addEventListener('click', () => {
    setMode(currentMode === 'walk' ? 'dollhouse' : 'walk');
    showInsight(currentRoom);
  });
  document.getElementById('insight-next-btn').addEventListener('click', () => {
    const idx = ROOM_ORDER.indexOf(currentRoom);
    const nextKey = ROOM_ORDER[(idx + 1) % ROOM_ORDER.length];
    jumpToRoom(nextKey, true);
  });

  // Room dock buttons
  document.querySelectorAll('.room-chip').forEach((chip) => {
    chip.addEventListener('click', () => jumpToRoom(chip.dataset.room, true));
  });

  // Deal Brief Tabs
  document.querySelectorAll('.deal-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.deal-tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab.dataset.tab}`));
    });
  });

  // Slot Calculator (public Soulace historical figures: ₹12.25 Cr = 1225L, 22,000 sq.ft, ~18% ROI)
  const slotSlider = document.getElementById('slot-slider');
  function formatINR(lakhs) {
    if (lakhs >= 100) {
      return `₹${(lakhs / 100).toFixed(lakhs % 100 === 0 ? 0 : 2)} Cr`;
    }
    return `₹${lakhs.toFixed(lakhs % 1 === 0 ? 0 : 1)} Lakhs`;
  }
  function updateCalc(lakhs) {
    const poolLakhs = 1225;
    const poolSqft = 22000;
    const roi = 0.18;
    const profit = lakhs * roi;
    const payout = lakhs + profit;
    const share = (lakhs / poolLakhs) * 100;
    const sqft = Math.round((lakhs / poolLakhs) * poolSqft);

    document.getElementById('calc-amount').textContent = formatINR(lakhs);
    document.getElementById('calc-payout').textContent = formatINR(payout);
    document.getElementById('calc-profit').textContent = `+${formatINR(profit)}`;
    document.getElementById('calc-share').textContent = `${share.toFixed(2)}%`;
    document.getElementById('calc-sqft').textContent = `~${sqft.toLocaleString('en-IN')} sq.ft`;

    document.querySelectorAll('.preset-btn').forEach((p) => {
      p.classList.toggle('active', Number(p.dataset.val) === Number(lakhs));
    });
  }
  slotSlider.addEventListener('input', () => updateCalc(Number(slotSlider.value)));
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      slotSlider.value = btn.dataset.val;
      updateCalc(Number(btn.dataset.val));
    });
  });
  updateCalc(50);

  // Investor Confidence Checklist
  const checks = document.querySelectorAll('.inv-check');
  function updateChecklist() {
    const done = Array.from(checks).filter((c) => c.checked).length;
    document.getElementById('score-val').textContent = `${done}/${checks.length}`;
    const sub = document.getElementById('score-sub');
    if (done === 0) sub.textContent = 'Review items while walking the villa';
    else if (done < 3) sub.textContent = 'Early review — explore more rooms';
    else if (done < 5) sub.textContent = 'Good clarity — check Deal Brief calc';
    else sub.textContent = 'Ready for an informed call with FabInvest';
  }
  checks.forEach((c) => c.addEventListener('change', updateChecklist));

  // Collapse Deal Brief by default on narrow viewports so 3D villa shines immediately
  if (window.innerWidth <= 920) {
    dealPanel.classList.add('collapsed');
  }

  // Resize handler (wheel/pointer handlers are wired in Street View section above)
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------------------------------------------------------------------------
  // Animation Loop
  // ---------------------------------------------------------------------------
  const moveFwd = new THREE.Vector3();
  const moveRight = new THREE.Vector3();
  let lastFrame = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    // Smooth floor Exploded / Stack interpolation
    floorGroups.forEach((fg, idx) => {
      currentOffsets[idx] += (targetOffsets[idx] - currentOffsets[idx]) * Math.min(1, dt * 6.5);
      fg.position.y = currentOffsets[idx];
    });
    currentOffsets[3] += (targetOffsets[3] - currentOffsets[3]) * Math.min(1, dt * 6.5);
    roofGroup.position.y = currentOffsets[3];

    // Animate Street View ground arrow markers (gentle hover pulse + lift height sync)
    if (svGroup.visible) {
      const pulse = 1 + Math.sin(now * 0.0042) * 0.08;
      svMeshes.forEach((mesh) => {
        if (!mesh.visible) return;
        const id = mesh.userData.svId;
        const isHov = id === hoveredSvId;
        const targetScale = isHov ? 1.24 : 1.0;
        mesh.scale.x += (targetScale - mesh.scale.x) * Math.min(1, dt * 12);
        mesh.scale.y += (targetScale - mesh.scale.y) * Math.min(1, dt * 12);
        if (mesh.userData.ring) {
          mesh.userData.ring.scale.set(pulse, pulse, 1);
          mesh.userData.ring.material.opacity = isHov ? 0.85 : 0.36;
        }
        // Keep markers aligned vertically when animating out of Exploded mode
        mesh.position.y = mesh.userData.baseY + (currentOffsets[mesh.userData.baseFloor] || 0);
        // Aim chevron outward along travel direction from camera in Walk mode
        if (currentMode === 'walk') {
          const dx = mesh.position.x - camera.position.x;
          const dz = mesh.position.z - camera.position.z;
          mesh.rotation.y = Math.atan2(-dx, -dz);
        } else {
          mesh.rotation.y = 0;
        }
      });
    }

    // Camera transition — Street View First-Person glide vs Orbit Dollhouse fly-to
    if (currentMode === 'walk') {
      if (svAnim) {
        const t = Math.min(1, (now - svAnim.startTime) / svAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(svAnim.startPos, svAnim.endPos, ease);
        svYaw = lerpAngle(svAnim.startYaw, svAnim.endYaw, ease);
        svPitch = svAnim.startPitch + (svAnim.endPitch - svAnim.startPitch) * ease;
        if (t >= 1) svAnim = null;
      }

      // Keyboard WASD / Arrow movement inside Street View
      const speed = 3.2 * dt;
      moveFwd.set(-Math.sin(svYaw), 0, -Math.cos(svYaw));
      moveRight.set(Math.cos(svYaw), 0, -Math.sin(svYaw));
      const delta = new THREE.Vector3();
      if (keys.KeyW || keys.ArrowUp) delta.addScaledVector(moveFwd, speed);
      if (keys.KeyS || keys.ArrowDown) delta.addScaledVector(moveFwd, -speed);
      if (keys.KeyD || keys.ArrowRight) delta.addScaledVector(moveRight, speed);
      if (keys.KeyA || keys.ArrowLeft) delta.addScaledVector(moveRight, -speed);
      if (delta.lengthSq() > 0) {
        svAnim = null;
        camera.position.add(delta);
      }

      camera.rotation.set(svPitch, svYaw, 0, 'YXZ');
      // Refresh floating directional arrow icons when camera turns significantly
      if (Math.abs(svYaw - lastNavYaw) > 0.14) {
        renderSvNavBar();
      }
    } else {
      if (camAnim) {
        const t = Math.min(1, (now - camAnim.startTime) / camAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
        controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
        if (t >= 1) camAnim = null;
      }
      controls.update();
    }

    renderer.render(scene, camera);
    updateHotspots();
  }

  // Reveal app smoothly
  applyFloorVisibility();
  applyLighting(false);
  updateSvMarkerVisibility();
  syncActiveButtons();
  requestAnimationFrame(animate);

  setTimeout(() => {
    loader.classList.add('fade-out');
  }, 450);
})();
