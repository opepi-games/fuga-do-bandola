'use strict';
// =====================================================================
//  FUGA DO BANDOLA — v04 (ideias do chat da live de 01/12)
//  menu → corrida (Opepi + Bandola + dino) → pego (abraço) → fim
// =====================================================================
const URL_P = new URLSearchParams(location.search);
const DEMO = URL_P.has('demo');                                  // piloto automático (testes e capturas)
if (DEMO) {
  let s = +URL_P.get('semente') || 7;
  Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const CELULAR = matchMedia('(pointer: coarse)').matches;
const GRAVIDADE = 28, PULO = 10, PULO_MOLA = 15.5, TEMPO_ROLAR = 0.65;
const VEL_INICIAL = 13, VEL_MAX = 32, ACELERACAO = 0.22;
const LONGE = -115, SUBIDA = 0.6, DIST_REGIAO = 650, ALT_VOO = 9;
// power-ups (os 3 primeiros já existiam; os outros vieram do chat)
const PODERES = {
  ima:      { nome: 'FONE ÍMÃ', dur: 10, cor: '#ff7a1a', peso: 1 },
  mola:     { nome: 'MOLA NO TÊNIS', dur: 10, cor: '#3bc4ff', peso: 1 },
  x2:       { nome: 'BIGODÃO x2', dur: 15, cor: '#ffd257', peso: 1 },
  extintor: { nome: 'EXTINTOR-JATO', dur: 8, cor: '#ff3b3b', peso: 1 },
  manteiga: { nome: 'SKATE DE MANTEIGA', dur: 15, cor: '#ffe27a', peso: 1 },
  turbo:    { nome: 'FONE TURBO', dur: 6, cor: '#ff9d00', peso: 1 },
  impulso:  { nome: 'EMPURRÃO DO BIGODITO', dur: 3, cor: '#ffc93c', peso: 0.8 },
  pinguim:  { nome: 'MUNDO DO GELO', dur: 22, cor: '#9fd8ff', peso: 0.7 },
  pepino:   { nome: 'PEPINO DA 2ª CHANCE', dur: 0, cor: '#5fd34a', peso: 0.6 },
  treno:    { nome: 'TRENÓ VOADOR', dur: 8, cor: '#e53935', peso: 0.8 },
  pulo2:    { nome: 'PULO DUPLO', dur: 12, cor: '#b07bff', peso: 1 },
  fumaca:   { nome: 'BOMBA DE FUMAÇA', dur: 8, cor: '#9aa3ad', peso: 0.8 },
  leitinho: { nome: 'LEITINHO SUPERPULO', dur: 3, cor: '#ffffff', peso: 0 },
  presente: { nome: 'PRESENTE DO NOEL', dur: 0, cor: '#d32020', peso: 0 },
  presenteNatal: { nome: 'PRESENTE DE NATAL', dur: 0, cor: '#2e7d32', peso: 0 },
};

// ---------- motor ----------
const renderer = new THREE.WebGLRenderer({ antialias: !CELULAR, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, CELULAR ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf3dcc0, 55, 150);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 175);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x8a6f55, 0.75));
const sol = new THREE.DirectionalLight(0xffe2b8, 1.35);
sol.position.set(8, 18, -2); sol.target.position.set(0, 0, -14);
sol.castShadow = true; sol.shadow.mapSize.set(CELULAR ? 1024 : 2048, CELULAR ? 1024 : 2048);
sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02;
Object.assign(sol.shadow.camera, { left: -18, right: 18, top: 28, bottom: -28, near: 1, far: 70 });
scene.add(sol, sol.target);
const contorno = new THREE.DirectionalLight(0xffc89a, 0.55); contorno.position.set(-6, 6, -12); scene.add(contorno);
const preenche = new THREE.DirectionalLight(0xbcd8ff, 0.35); preenche.position.set(-4, 3, 8); scene.add(preenche);

criarCeu(scene);
const CEN = criarCenario(scene);
if (CELULAR) for (const e of CEN.enfeites) e.o.traverse(m => { m.castShadow = false; });

// ---------- personagens ----------
const opepi = criarPersonagem('opepi');
const bandola = criarPersonagem('bandola');
const dino = criarDino();
const bigodito = criarBigodito(); bigodito.visible = false;
scene.add(opepi.raiz, bandola.raiz, dino.raiz, bigodito);
// skate de manteiga (fica embaixo dos pés)
const skate = (() => {
  const g = new THREE.Group();
  const tex = canvasTex(256, 128, (gg, w, h) => { gg.fillStyle = '#ffe27a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff4c2'; gg.fillRect(0, 0, w, 26); gg.fillStyle = '#c99a1a'; gg.font = '900 40px system-ui,sans-serif'; gg.textAlign = 'center'; gg.fillText('MANTEIGA', w / 2, 86); });
  const m = new THREE.Mesh(caixaRedonda(0.75, 0.16, 1.25, 0.06), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, emissive: 0x3a2a00 }));
  m.castShadow = true; g.add(m); g.visible = false; scene.add(g); return g;
})();
// espuma do extintor (partículas reaproveitadas)
const espuma = [];
for (let i = 0; i < 26; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9 })); e.visible = false; scene.add(e); espuma.push({ m: e, t: 9 }); }
let espumaI = 0;

// ---------- obstáculos ----------
const TIPOS = {
  baixa: { col: { w: 2.1, y0: 0, y1: 1.0, d: 0.3 }, criar() {
    const g = new THREE.Group(); g.add(caixa(2.2, 0.45, 0.14, M.listras, 0, 0.75, 0));
    for (const x of [-1, 1]) g.add(caixa(0.12, 0.98, 0.12, M.metal, x, 0.49, 0)); return g; } },
  alta: { col: { w: 2.1, y0: 1.2, y1: 2.7, d: 0.3 }, criar() {
    const g = new THREE.Group(); g.add(caixa(2.3, 0.5, 0.14, M.listras, 0, 1.5, 0)); g.add(caixa(1.3, 0.62, 0.1, M.pare, 0, 2.15, 0));
    for (const x of [-1.15, 1.15]) g.add(caixa(0.12, 2.5, 0.12, M.metal, x, 1.25, 0)); return g; } },
  muro: { col: { w: 2.1, y0: 0, y1: 3.2, d: 1.2 }, criar() {
    const g = new THREE.Group(); g.add(caixa(2.2, 3.2, 1.2, M.muro, 0, 1.6, 0));
    g.add(caixa(2.25, 0.35, 1.25, M.laranja, 0, 2.9, 0)); g.add(caixa(2.25, 0.35, 1.25, M.laranja, 0, 0.6, 0)); return g; } },
};
let obstaculos = [], bigodes = [], efeitos = [], itens = [];
function addObstaculo(o) { scene.add(o.malha); obstaculos.push(o); return o; }
function criarBarreira(tipo, pista, z) {
  const malha = TIPOS[tipo].criar(); malha.position.set(PISTAS[pista], 0, z);
  return addObstaculo({ tipo, pista, malha, col: TIPOS[tipo].col, comp: TIPOS[tipo].col.d, vz: 0 });
}
const MAT_DOURADO = (() => { const o = new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.85, roughness: 0.22, emissive: 0x5a3c00, emissiveIntensity: 0.6 }); return [o, o, o, M.roda, o, o]; })();
function criarTrem(pista, zPerto, nVagoes, vindo, dourado) {
  const g = new THREE.Group(), comp = nVagoes * VAGAO;
  const r = Math.random();
  // vindo: metade é metrô cheio de gente · parado: carga, passageiros, "expresso" ou pichado (ideias do chat)
  const mats = dourado ? MAT_DOURADO : vindo ? (r < 0.55 ? MAT_METRO : MAT_TRENS[(Math.random() * MAT_TRENS.length) | 0])
    : r < 0.26 ? MAT_CARGAS[(Math.random() * MAT_CARGAS.length) | 0] : r < 0.38 ? MAT_EXPRESSO : r < 0.56 ? MAT_PICHADOS[(Math.random() * MAT_PICHADOS.length) | 0] : MAT_TRENS[(Math.random() * MAT_TRENS.length) | 0];
  for (let i = 0; i < nVagoes; i++) {
    const zc = comp / 2 - VAGAO / 2 - i * VAGAO;
    const corpo = new THREE.Mesh(G.corpoVagao, mats); corpo.position.set(0, 0.45 + 2.75 / 2, zc); corpo.castShadow = corpo.receiveShadow = true; g.add(corpo);
    for (const dz of [-3.6, 3.6]) { const t = new THREE.Mesh(G.truque, M.roda); t.position.set(0, 0.3, zc + dz); g.add(t); }
    if (i > 0) { const e = new THREE.Mesh(G.engate, M.roda); e.position.set(0, 1, zc + VAGAO / 2); g.add(e); }
  }
  for (const x of [-0.75, 0.75]) { const f = new THREE.Mesh(G.farol, vindo ? M.farol : M.farolApagado); f.position.set(x, 0.9, comp / 2 + 0.01); g.add(f); }
  g.position.set(PISTAS[pista], 0, zPerto - comp / 2); fundir(g);
  return addObstaculo({ tipo: 'trem', pista, malha: g, comp, altura: ALT_TREM, w: 2.3, vz: vindo ? 6 + Math.random() * 4 : 0, vindo, dourado: !!dourado });
}
function criarRampa(pista, zPerto) {
  const g = new THREE.Group(); const m = new THREE.Mesh(G.rampa, [M.rampaLado, M.rampa]); m.castShadow = m.receiveShadow = true; g.add(m);
  g.position.set(PISTAS[pista], 0, zPerto - COMP_RAMPA / 2);
  return addObstaculo({ tipo: 'rampa', pista, malha: g, comp: COMP_RAMPA, altura: ALT_TREM, w: 2.1, vz: 0 });
}
function criarOnibus(pista, zPerto) {
  const g = criarOnibusMalha(); g.position.set(PISTAS[pista], 0, zPerto - 5.75);
  return addObstaculo({ tipo: 'onibus', pista, malha: g, comp: 11.5, altura: 3.35, w: 2.4, vz: 0 });
}
function criarTunel(zPerto) {
  const g = criarTunelMalha(); g.position.set(0, 0, zPerto - COMP_TUNEL / 2);
  return addObstaculo({ tipo: 'tunel', pista: -1, malha: g, comp: COMP_TUNEL, vz: 0 });
}
function criarLeite(pista, z) {
  const g = criarLeiteMalha(); g.position.set(PISTAS[pista], 0, z);
  return addObstaculo({ tipo: 'leite', pista, malha: g, comp: 3.2, vz: 0 });
}
function criarBueiro(pista, z) {
  const g = criarBueiroMalha(); g.position.set(PISTAS[pista], 0, z);
  return addObstaculo({ tipo: 'bueiro', pista, malha: g, comp: 1.5, vz: 0, col: { w: 1.4, y0: 0, y1: 2.0, d: 0.8 }, ativo: false });
}
const ehSolido = o => o.tipo === 'trem' || o.tipo === 'rampa' || o.tipo === 'onibus' || o.tipo === 'corrimao';
const semColisao = o => o.tipo === 'tunel' || o.tipo === 'leite' || o.tipo === 'bueiro';
const zPertoDe = o => o.malha.position.z + o.comp / 2;
const zLongeDe = o => o.malha.position.z - o.comp / 2;
function superficie(o, z) {
  const zc = o.malha.position.z, h = o.comp / 2;
  if (z < zc - h || z > zc + h) return -1;
  return o.tipo === 'rampa' ? o.altura * ((zc + h) - z) / o.comp : o.altura;
}
// v06: cada coisa no seu lugar — trilhas de bigodinhos mais espaçadas; pepino (vale 10) sempre SOZINHO,
// com aro verde brilhante; power-ups com espaço livre em volta (ninguém fica amontoado)
function criarBigode(pista, z, y) {
  const m = new THREE.Mesh(G.bigode, M.bigode);
  m.position.set(PISTAS[pista], y, z); m.castShadow = true; m.userData.valor = 1;
  scene.add(m); bigodes.push(m);
}
const MAT_ARO_PEPINO = new THREE.MeshStandardMaterial({ color: 0x9dff7a, emissive: 0x3fbf2a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 });
const GEO_ARO_PEPINO = new THREE.TorusGeometry(0.55, 0.045, 8, 28);
function criarPepino(pista, z, y) {
  liberarEspaco(pista, z, 4);
  const g = new THREE.Group();
  const p = new THREE.Mesh(G.pepino, M.pepino); p.scale.setScalar(1.5); p.castShadow = true; g.add(p);
  g.add(new THREE.Mesh(GEO_ARO_PEPINO, MAT_ARO_PEPINO));
  g.position.set(PISTAS[pista], y, z); g.userData.valor = 10;
  scene.add(g); bigodes.push(g);
}
function liberarEspaco(pista, z, raio) {             // tira bigodinhos que ficariam colados num pepino/power-up
  bigodes = bigodes.filter(b => {
    if (Math.abs(b.position.x - PISTAS[pista]) < 0.2 && Math.abs(b.position.z - z) < raio) { scene.remove(b); return false; }
    return true;
  });
}
function trilhaBigodes(pista, zIni, comp, alturaEm) { for (let d = 0; d <= comp; d += 2.1) criarBigode(pista, zIni - d, alturaEm(zIni - d)); }

// ---------- itens de power-up ----------
function texIcone(tipo) {
  return canvasTex(256, 256, (g, w, h) => {
    const cor = PODERES[tipo].cor;
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, cor);
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.strokeStyle = '#1b1b1f'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    const preto = '#1b1b1f';
    if (tipo === 'ima' || tipo === 'turbo') {
      g.beginPath(); g.arc(128, 140, 70, Math.PI, 0); g.stroke();
      g.fillStyle = preto; g.fillRect(45, 130, 36, 62); g.fillRect(175, 130, 36, 62);
      g.fillStyle = '#ff7a1a'; g.fillRect(52, 140, 22, 42); g.fillRect(182, 140, 22, 42);
      if (tipo === 'turbo') { g.fillStyle = '#ffeb3b'; g.strokeStyle = preto; g.lineWidth = 6; g.beginPath(); g.moveTo(140, 60); g.lineTo(100, 140); g.lineTo(130, 140); g.lineTo(112, 210); g.lineTo(165, 120); g.lineTo(135, 120); g.closePath(); g.fill(); g.stroke(); }
    } else if (tipo === 'mola') {
      g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(i % 2 ? 160 : 96, 200 - i * 22); g.stroke();
      g.beginPath(); g.moveTo(128, 40); g.lineTo(96, 76); g.moveTo(128, 40); g.lineTo(160, 76); g.stroke();
    } else if (tipo === 'x2') {
      g.fillStyle = preto; g.font = '900 120px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x2', 128, 140);
    } else if (tipo === 'extintor') {
      g.fillStyle = '#d32020'; g.fillRect(96, 70, 64, 140); g.beginPath(); g.arc(128, 70, 32, Math.PI, 0); g.fill();
      g.fillStyle = preto; g.fillRect(118, 26, 20, 22); g.fillRect(138, 30, 40, 10);
      g.fillStyle = '#ffffff'; g.fillRect(108, 110, 40, 50);
    } else if (tipo === 'manteiga') {
      g.fillStyle = '#ffe27a'; g.strokeStyle = preto; g.lineWidth = 8; g.beginPath(); g.moveTo(50, 150); g.lineTo(110, 110); g.lineTo(210, 130); g.lineTo(150, 175); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(50, 150); g.lineTo(50, 175); g.lineTo(150, 200); g.lineTo(210, 155); g.lineTo(210, 130); g.stroke(); g.beginPath(); g.moveTo(150, 175); g.lineTo(150, 200); g.stroke();
    } else if (tipo === 'impulso') {                      // o Bigodito
      g.fillStyle = '#ffc93c'; g.strokeStyle = preto; g.lineWidth = 6;
      const p = new Path2D('M0 5 C12 18 30 16 40 5 C48 -2 55 4 58 14 C60 -8 42 -14 28 -8 C16 -4 6 -4 0 -2 C-6 -4 -16 -4 -28 -8 C-42 -14 -60 -8 -58 14 C-55 4 -48 -2 -40 5 C-30 16 -12 18 0 5Z');
      g.save(); g.translate(128, 150); g.scale(1.8, 1.8); g.fill(p); g.lineWidth = 3; g.stroke(p); g.restore();
      for (const x of [104, 152]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 105, 18, 0, 7); g.fill(); g.stroke(); g.fillStyle = preto; g.beginPath(); g.arc(x + 4, 108, 8, 0, 7); g.fill(); }
    } else if (tipo === 'pinguim') {
      g.fillStyle = preto; g.beginPath(); g.ellipse(128, 140, 56, 80, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(128, 160, 36, 56, 0, 0, 7); g.fill();
      for (const x of [110, 146]) { g.beginPath(); g.arc(x, 100, 12, 0, 7); g.fill(); }
      g.fillStyle = preto; for (const x of [112, 148]) { g.beginPath(); g.arc(x, 102, 6, 0, 7); g.fill(); }
      g.fillStyle = '#ff9d00'; g.beginPath(); g.moveTo(116, 118); g.lineTo(140, 118); g.lineTo(128, 134); g.fill();
      g.beginPath(); g.ellipse(106, 218, 18, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(150, 218, 18, 8, 0, 0, 7); g.fill();
    } else if (tipo === 'treno') {
      g.fillStyle = '#d32020'; g.strokeStyle = preto; g.lineWidth = 7; g.fillRect(60, 100, 130, 60); g.strokeRect(60, 100, 130, 60);
      g.strokeStyle = '#f4c542'; g.lineWidth = 9; g.beginPath(); g.moveTo(50, 185); g.lineTo(200, 185); g.quadraticCurveTo(225, 185, 215, 160); g.stroke();
      g.strokeStyle = '#f4c542'; g.beginPath(); g.moveTo(80, 160); g.lineTo(80, 185); g.moveTo(170, 160); g.lineTo(170, 185); g.stroke();
    } else if (tipo === 'pulo2') {
      g.beginPath(); g.moveTo(128, 50); g.lineTo(92, 92); g.moveTo(128, 50); g.lineTo(164, 92); g.moveTo(128, 50); g.lineTo(128, 130); g.stroke();
      g.beginPath(); g.moveTo(128, 120); g.lineTo(92, 162); g.moveTo(128, 120); g.lineTo(164, 162); g.moveTo(128, 120); g.lineTo(128, 210); g.stroke();
    } else if (tipo === 'fumaca') {
      g.fillStyle = '#555c66'; g.beginPath(); g.arc(128, 150, 50, 0, 7); g.fill(); g.fillStyle = preto; g.fillRect(118, 80, 20, 28);
      g.fillStyle = '#cfd5dc'; for (const [cx, cy, r] of [[90, 70, 22], [120, 52, 26], [160, 64, 22]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
    } else if (tipo === 'leitinho') {
      g.fillStyle = '#fff'; g.strokeStyle = preto; g.lineWidth = 7; g.fillRect(84, 70, 88, 130); g.strokeRect(84, 70, 88, 130);
      g.fillStyle = '#1e5aa8'; g.fillRect(84, 70, 88, 30); g.font = '900 28px system-ui'; g.textAlign = 'center'; g.fillText('LEITE', 128, 160);
    } else if (tipo === 'presente' || tipo === 'presenteNatal') {
      g.fillStyle = '#d32020'; g.fillRect(70, 100, 116, 100); g.fillStyle = '#f4c542'; g.fillRect(118, 100, 20, 100); g.fillRect(70, 140, 116, 20);
      g.strokeStyle = '#f4c542'; g.lineWidth = 10; g.beginPath(); g.ellipse(108, 86, 22, 14, -0.4, 0, 7); g.stroke(); g.beginPath(); g.ellipse(148, 86, 22, 14, 0.4, 0, 7); g.stroke();
    } else if (tipo === 'pepino') {
      g.fillStyle = '#3f9a2f'; g.strokeStyle = preto; g.lineWidth = 8; g.beginPath(); g.ellipse(128, 128, 40, 92, 0.5, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#7fd36a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(100 + i * 8, 70 + i * 16, 5, 0, 7); g.fill(); }
      g.fillStyle = preto; g.font = '900 54px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('2ª', 128, 236);
    }
  });
}
const MAT_ITENS = {};
for (const t of Object.keys(PODERES)) MAT_ITENS[t] = new THREE.MeshStandardMaterial({ map: texIcone(t), roughness: 0.4 });
const GEO_ITEM = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 32); GEO_ITEM.rotateX(Math.PI / 2);
const MAT_ARO = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd257, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 });
const GEO_ARO = new THREE.TorusGeometry(0.62, 0.05, 8, 32);
function criarItem(tipo, pista, z, y) {
  liberarEspaco(pista, z, 4);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(GEO_ITEM, [MAT_ARO, MAT_ITENS[tipo], MAT_ITENS[tipo]]));
  g.add(new THREE.Mesh(GEO_ARO, MAT_ARO));
  g.position.set(PISTAS[pista], y, z); scene.add(g);
  itens.push({ tipo, malha: g, y0: y });
}
function sortearPoder() {
  const lista = Object.keys(PODERES), soma = lista.reduce((a, t) => a + PODERES[t].peso, 0);
  let r = Math.random() * soma;
  for (const t of lista) { r -= PODERES[t].peso; if (r <= 0) return t; }
  return 'ima';
}

// ---------- gerador de trechos ----------
let distanciaUltimoItem = 0, distanciaUltimoTunel = 0;
function dificuldade() { return Math.min(1, distancia / 3000); }
function trilhoLivreParaTremVindo(p, vz) {
  const v = velocidade;
  const coisas = obstaculos.filter(o => o.pista === p).map(zLongeDe)
    .concat(bigodes.filter(b => Math.abs(b.position.x - PISTAS[p]) < 0.1).map(b => b.position.z))
    .concat(itens.filter(i => Math.abs(i.malha.position.x - PISTAS[p]) < 0.1).map(i => i.malha.position.z));
  return coisas.every(zl => (zl - LONGE) / vz > (12 - zl) / v);
}
function gerarTrecho() {
  if (MODO === 'inscritos') { const r = trechoInscritos(); talvezZe(r); if (distancia - distanciaUltimoItem > 300 && r.livre >= 0) { distanciaUltimoItem = distancia; criarItem(sortearPoder(), r.livre, LONGE - 12, 1.1); } return r.ocupado; }
  const d = dificuldade();
  if (distancia - distanciaUltimoTunel > 260 && Math.random() < 0.14) {
    distanciaUltimoTunel = distancia; criarTunel(LONGE + 4);
    const p = (Math.random() * 3) | 0;                 // túnel com bônus (ideia do chat): trilha de bigodinhos lá dentro
    trilhaBigodes(p, LONGE + 2, COMP_TUNEL - 4, () => 0.9);
  }
  let r;
  if (distancia > 250 && !bandolaEvento && bandolaPerto <= 0 && !obstaculos.some(o => o.tipo === 'bueiro') && Math.random() < 0.08) r = trechoBueiro();
  else r = Math.random() < 0.38 + 0.17 * d ? trechoTrens(d) : trechoBarreiras(d);
  r = trechoExtraV5(r); talvezZe(r);
  if (distancia - distanciaUltimoItem > 240 + Math.random() * 160 && r.livre >= 0) {
    distanciaUltimoItem = distancia;
    criarItem(sortearPoder(), r.livre, LONGE - 10, 1.1);
  } else if (r.livre >= 0 && Math.random() < 0.1) {   // pepino raro, sozinho num trilho livre
    criarPepino(r.livre, LONGE - 10, 1.2);
  }
  return r.ocupado;
}
function trechoBarreiras(d) {
  const z = LONGE, r = Math.random(), linha = [null, null, null];
  let ocupado = 2;
  if (r < 0.12) for (let p = 0; p < 3; p++) linha[p] = Math.random() < 0.5 ? 'baixa' : 'alta';
  else {
    const n = Math.random() < 0.40 + 0.25 * d ? 2 : 1;
    const pistas = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, n);
    for (const p of pistas) { const q = Math.random(); linha[p] = q < 0.36 ? 'baixa' : q < 0.66 ? 'alta' : q < 0.84 ? 'muro' : 'onibus'; }
  }
  linha.forEach((t, p) => {
    if (t === 'onibus') { criarOnibus(p, z); ocupado = 12; }
    else if (t) criarBarreira(t, p, z);
  });
  const livres = [0, 1, 2].filter(p => !linha[p]);
  if (livres.length && Math.random() < 0.22) criarLeite(livres[(Math.random() * livres.length) | 0], z + 3);   // poça de leite
  if (Math.random() < 0.75) {
    const p = (Math.random() * 3) | 0, t = linha[p];
    if (t === 'baixa') trilhaBigodes(p, z + 6, 12, zz => 0.9 + 2.0 * Math.max(0, 1 - ((zz - z) / 6) ** 2));
    else if (t === 'alta') trilhaBigodes(p, z + 5, 10, () => 0.55);
    else if (!t) trilhaBigodes(p, z + 4, 10, () => 0.9);
  }
  return { ocupado, livre: livres.length ? livres[0] : -1 };
}
function trechoTrens(d) {
  const z = LONGE, nVag = () => 1 + ((Math.random() * (1.6 + 1.4 * d)) | 0);
  let plano;
  for (let tent = 0; tent < 10; tent++) {
    plano = [0, 1, 2].map(() => { const r = Math.random(); return r < 0.28 ? 'livre' : r < 0.52 ? 'rampa' : r < 0.78 - 0.2 * d ? 'parado' : 'vindo'; });
    if (plano.some(t => t === 'livre' || t === 'rampa') && plano.some(t => t !== 'livre')) break;
  }
  if (!plano.some(t => t === 'livre' || t === 'rampa')) plano[1] = 'rampa';
  let ocupado = 2, comRampa = -1;
  const vz = 6 + Math.random() * 4;
  plano.forEach((t, p) => {
    if (t === 'vindo' && !trilhoLivreParaTremVindo(p, vz)) t = plano[p] = 'parado';
    if (t === 'vindo') { criarTrem(p, z, nVag(), true).vz = vz; }
    else if (t === 'parado') ocupado = Math.max(ocupado, criarTrem(p, z, nVag(), false).comp);
    else if (t === 'rampa') {
      criarRampa(p, z); comRampa = p;
      const tr = criarTrem(p, z - COMP_RAMPA, nVag(), false);
      ocupado = Math.max(ocupado, COMP_RAMPA + tr.comp);
      if (Math.random() < 0.8) trilhaBigodes(p, z - 0.5, COMP_RAMPA + tr.comp - 2, zz => 0.9 + (z - zz < COMP_RAMPA ? ALT_TREM * (z - zz) / COMP_RAMPA : ALT_TREM));
    }
  });
  const livre = plano.findIndex(t => t === 'livre');
  if (livre >= 0 && Math.random() < 0.5) {
    if (Math.random() < 0.5) criarBarreira(Math.random() < 0.5 ? 'baixa' : 'alta', livre, z - 4);
    else trilhaBigodes(livre, z, 12, () => 0.9);
  }
  return { ocupado, livre: livre >= 0 ? livre : comRampa };
}
function trechoBueiro() {                              // o Bandola vai sair do bueiro neste trilho
  const p = (Math.random() * 3) | 0;
  criarBueiro(p, LONGE);
  const outro = [0, 1, 2].filter(q => q !== p)[(Math.random() * 2) | 0];
  trilhaBigodes(outro, LONGE + 6, 12, () => 0.9);
  return { ocupado: 4, livre: outro };
}
function limparTudo() {
  for (const o of obstaculos) scene.remove(o.malha);
  for (const b of bigodes) scene.remove(b);
  for (const e of efeitos) scene.remove(e.m);
  for (const i of itens) scene.remove(i.malha);
  obstaculos = []; bigodes = []; efeitos = []; itens = [];
}

// ---------- estado ----------
let estado = 'menu', tempoEstado = 0;
let pista = 1, pistaAnterior = 1, x = 0, y = 0, vy = 0, noChao = true;
let rolando = 0, rolarAoPousar = false, protecaoLado = 0, protecao = 0, tropecando = 0, escorregando = 0, comendo = 0, abracado = 0;
let velocidade = VEL_INICIAL, vEf = VEL_INICIAL, distancia = 0, proximoTrecho = 0, tempo = 0, tremor = 0;
let nBigodes = 0, pontosAcum = 0, vidas = 0;
let bandolaPerto = 0, bz = 14, bx = 0, by = 0, bandolaEvento = null;
const poder = { ima: 0, mola: 0, x2: 0, extintor: 0, manteiga: 0, turbo: 0, impulso: 0, pinguim: 0, treno: 0, pulo2: 0, fumaca: 0, leitinho: 0 };
let recorde = 0, carteira = 0, skinOpepi = 'normal', skinBandola = 'farda';
try {
  recorde = +localStorage.getItem('fugaDoBandola.recorde') || 0; carteira = +localStorage.getItem('fugaDoBandola.carteira') || 0;
  skinOpepi = localStorage.getItem('fugaDoBandola.skinOpepi') || 'normal'; skinBandola = localStorage.getItem('fugaDoBandola.skinBandola') || 'farda';
} catch (e) {}
const stats = { partidas: 0, mortes: 0, tropecos: 0, pulos: 0, rolagens: 0, trocas: 0, subidasTrem: 0, itens: 0, causa: '', _emCima: false, reviveu: 0, leite: 0, bueiros: 0, pepinos: 0 };

const el = id => document.getElementById(id);
const UI = {
  hud: el('hud'), pontos: el('pontos'), recorde: el('recordeHud'), bigodes: el('numBigodes'), mult: el('mult'), poderes: el('poderes'), vidas: el('vidas'),
  aviso: el('aviso'), menu: el('telaMenu'), fim: el('telaFim'), pausa: el('telaPausa'), fala: el('fala'), regiao: el('regiao'), flash: el('flash'), vel: el('linhasVel'),
};
const pontos = () => Math.floor(pontosAcum);
function mostrar(tela) { for (const t of [UI.menu, UI.fim, UI.pausa]) t.classList.toggle('oculta', t !== tela); UI.hud.classList.toggle('oculta', !(estado === 'jogando' || estado === 'pausa' || estado === 'batendo')); }
function atualizarMenu() { el('menuRecorde').textContent = recordeDoPerfil(); el('menuCarteira').textContent = carteira; el('menuPerfil').textContent = SALVO.perfil; desenharRanking(); }

// ---------- skins (ideia do chat) ----------
// skins: só as compradas na loja aparecem no seletor (no modo demo, todas)
const SKINS = { get opepi() { return LOJA_SKINS.opepi.filter(s => DEMO || SALVO.compradas.opepi.includes(s[0])); }, get bandola() { return LOJA_SKINS.bandola.filter(s => DEMO || SALVO.compradas.bandola.includes(s[0])); } };
function aplicarSkins() {
  opepi.skin(skinOpepi); bandola.skin(skinBandola);
  el('skinOpepi').textContent = (LOJA_SKINS.opepi.find(s => s[0] === skinOpepi) || ['', 'Normal'])[1];
  el('skinBandola').textContent = (LOJA_SKINS.bandola.find(s => s[0] === skinBandola) || ['', 'Farda'])[1];
  try { localStorage.setItem('fugaDoBandola.skinOpepi', skinOpepi); localStorage.setItem('fugaDoBandola.skinBandola', skinBandola); } catch (e) {}
}
function trocarSkin(quem, dir) {
  const lista = SKINS[quem], atual = quem === 'opepi' ? skinOpepi : skinBandola;
  const i = (lista.findIndex(s => s[0] === atual) + dir + lista.length) % lista.length;
  if (quem === 'opepi') skinOpepi = lista[i][0]; else skinBandola = lista[i][0];
  aplicarSkins(); Som.iniciar(); Som.clique();
}

// ---------- regiões (ideia do chat) ----------
let temaAtual = 'patio';
const corCeu = TEMAS.patio.ceu.map(c => new THREE.Color(c)), corCeuAlvo = corCeu.map(c => c.clone());
let ceuMudando = false;
function temaDaDistancia(dist) {                 // começa no mapa escolhido no painel; "só este mapa" não troca
  if (poder.pinguim > 0) return 'gelo';
  const i0 = Math.max(0, ORDEM_TEMAS.indexOf(SALVO.mapa || 'patio'));
  if (SALVO.mapaFixo) return ORDEM_TEMAS[i0];
  return ORDEM_TEMAS[(i0 + Math.floor(Math.max(0, dist) / DIST_REGIAO)) % ORDEM_TEMAS.length];
}
function entrarNoTema(tema, anunciar) {
  temaAtual = tema;
  const T = TEMAS[tema];
  T.ceu.forEach((c, i) => corCeuAlvo[i].set(c)); ceuMudando = true;
  CEN.matGrama.color.set(T.chao);
  CEN.matCalcada.color.set(tema === 'gelo' ? '#eef4ff' : '#ffffff');
  CEN.chao.material.color.set(tema === 'gelo' ? '#dfeaff' : '#ffffff');
  for (const [n, g] of Object.entries(CEN.marcos)) g.visible = n === T.marco;
  CEN.mar.visible = !!T.mar; CEN.neve.visible = !!T.neve;
  V5.chovendo = ['portoalegre', 'manaus', 'rio', 'escola'].includes(tema) && Math.random() < 0.6;   // chuva em algumas regiões
  if (anunciar && T.lento) setTimeout(() => aviso('DEVAGAR, É ESCOLA!', '#ffd257'), 1400);
  if (anunciar) {
    UI.regiao.innerHTML = `<small>${tema === 'gelo' ? 'o pinguim te levou para o' : 'bem-vindo a'}</small>${T.nome}`;
    UI.regiao.classList.remove('ver'); void UI.regiao.offsetWidth; UI.regiao.classList.add('ver');
    Som.poder();
  }
}
function retemaTudo(tema) { for (const e of CEN.enfeites) temaEnfeite(e, tema); }
function piscarTela() { UI.flash.classList.remove('ver'); void UI.flash.offsetWidth; UI.flash.classList.add('ver'); }

// ---------- falas do Bandola ("BOA NOITE, OPEPI!" — ideia do chat) ----------
let falaTempo = 0;
// fala do Bandola: toca a voz gravada (áudio do Cristian) e mostra o balão com o texto da fala
function falar(texto, chave) {
  const t = (chave && typeof chave === 'string' && vozBandola(chave)) || texto;
  UI.fala.textContent = t; UI.fala.classList.add('ver');
  falaTempo = vozTocando() ? VOZ.fimEm - Som.ctx.currentTime + 0.3 : 2.4;   // o balão fica enquanto ele fala
}
const _proj = new THREE.Vector3();
function posicionarFala() {
  if (falaTempo <= 0) { UI.fala.classList.remove('ver'); return; }
  _proj.copy(bandola.raiz.position).add(V3(0, 2.45, 0)).project(camera);
  let sx = (_proj.x * 0.5 + 0.5) * innerWidth, sy = (-_proj.y * 0.5 + 0.5) * innerHeight;
  if (estado === 'jogando' && !bandolaEvento) { sx += Math.min(260, innerWidth * 0.2); sy += 60; }   // correndo atrás: balão ao lado, sem cobrir o Opepi
  if (_proj.z > 1 || sy > innerHeight - 60) { sx = innerWidth / 2 + Math.min(260, innerWidth * 0.2); sy = innerHeight - 110; }
  sx = Math.max(120, Math.min(innerWidth - 120, sx)); sy = Math.max(70, sy);
  UI.fala.style.left = sx + 'px'; UI.fala.style.top = sy + 'px';
}

// ---------- fluxo da partida ----------
function irParaMenu() {
  pararVoz(); falaTempo = 0;
  limparTudo(); estado = 'menu'; tempoEstado = 0;
  x = 0; y = 0; pista = pistaAnterior = 1; zerarPoderes();
  { const m0 = SALVO.mapa || 'patio'; if (temaAtual !== m0) { entrarNoTema(m0, false); retemaTudo(m0); } }
  mostrar(UI.menu); atualizarMenu(); Som.intensidade = 0.25; Som.menuTocar();
}
function zerarPoderes() {
  for (const t of Object.keys(poder)) poder[t] = 0;
  opepi.brilharTenis(false); opepi.extras.extintor.visible = false; skate.visible = false; bigodito.visible = false;
}
function comecar() {
  Som.iniciar(); Som.menuParar(); Som.clique(); pararVoz(); falaTempo = 0;
  limparTudo(); zerarPoderes();
  pista = pistaAnterior = 1; x = 0; y = 0; vy = 0; noChao = true; rolando = 0; rolarAoPousar = false; protecaoLado = 0; protecao = 0; tropecando = 0; escorregando = 0; comendo = 0;
  velocidade = VEL_INICIAL; vEf = velocidade; distancia = 0; tempo = 0; tremor = 0; nBigodes = 0; pontosAcum = 0; vidas = 0;
  distanciaUltimoItem = -120; distanciaUltimoTunel = 0; bandolaEvento = null;
  { const m0 = SALVO.mapa || 'patio'; if (temaAtual !== m0) { entrarNoTema(m0, false); retemaTudo(m0); } }
  proximoTrecho = 30;
  for (let z = -40; z > LONGE; z -= 24) { const p = (Math.random() * 3) | 0; criarBarreira(Math.random() < 0.5 ? 'baixa' : 'alta', p, z); }
  trilhaBigodes(1, -8, 14, () => 0.9);
  const cena = URL_P.get('cena');
  if (cena === 'rampa') {
    limparTudo();
    criarRampa(1, -12); criarTrem(1, -12 - COMP_RAMPA, 2, false); criarTrem(0, -20, 2, true); criarTrem(2, -30, 1, true);
    trilhaBigodes(1, -12.5, COMP_RAMPA + 20, zz => 0.9 + (-12 - zz < COMP_RAMPA ? ALT_TREM * (-12 - zz) / COMP_RAMPA : ALT_TREM));
  }
  if (cena === 'novidades') {                         // vitrine das ideias do chat (testes e capturas)
    limparTudo(); criarTunel(-6); criarLeite(1, -14); criarOnibus(0, -18); criarItem('extintor', 1, -26, 1.1);
    criarTrem(2, -24, 2, true); trilhaBigodes(1, -30, 10, () => 0.9); criarBueiro(2, -60);
  }
  if (DEMO && cena === 'v05') {                       // vitrine da v05: corrimão, abraço, Noel e pepinos
    limparTudo(); criarCorrimao(0, -8); trilhaBigodes(0, -9, 18, () => ALT_CORRIMAO + 1.1);
    criarAbracador(2, -14, 'engenheiro'); criarAbracador(1, -26, 'advogado'); criarItem('presente', 1, -12, 1.1);
    const m = new THREE.Mesh(G.bigode, M.bigode); m.scale.setScalar(2.6); m.position.set(PISTAS[1], 2.5, -18); m.userData.valor = 100; m.userData.gigante = true; scene.add(m); bigodes.push(m);
  }
  const rg = URL_P.get('regiao');                     // teste: começar direto numa região
  if (DEMO && rg && ORDEM_TEMAS.includes(rg)) { distancia = ORDEM_TEMAS.indexOf(rg) * DIST_REGIAO + 1; entrarNoTema(rg, true); retemaTudo(rg); }
  if (DEMO && rg === 'gelo') pegarPoder('pinguim');
  if (DEMO && URL_P.get('poder')) pegarPoder(URL_P.get('poder'));
  bandolaPerto = 3.2; bz = 4.4; bx = 0; by = 0;
  aoComecarV5(); V5.ze = 0;
  if (MODO === 'inscritos') { limparTudo(); trilhaBigodes(1, -8, 12, () => 0.9); lerFilaAoVivo(); FILA.proximaLeitura = 2; aviso('OBSTÁCULOS CRIADOS PELO CHAT!', '#ff7a1a'); }
  desenharFila();
  if (DEMO && cena === 'chefe') iniciarChefe();
  if (DEMO && cena === 'v05') { V5.noel.visible = true; V5.noel.userData = { ...V5.noel.userData, z: -12, x: PISTAS[1] + 1.25, y: 6 }; }
  setTimeout(() => { if (estado === 'jogando') { Som.apito(); falar('BOA NOITE, OPEPI!', 'largada'); } }, 250);
  estado = 'jogando'; tempoEstado = 0; stats.partidas++;
  mostrar(null); Som.intensidade = 0.7;
}
function pausar(sim) {
  if (sim && estado === 'jogando') { estado = 'pausa'; mostrar(UI.pausa); }
  else if (!sim && estado === 'pausa') { estado = 'jogando'; mostrar(null); anterior = performance.now(); }
}
function bater(causa) {
  if (estado !== 'jogando') return;
  if (V5.bonus.escudo > 0) {                          // escudo (melhoria escolhida)
    V5.bonus.escudo--; protecao = 1.5; tremor = 0.3; Som.tropeco(); aviso('O ESCUDO SEGUROU!', '#3bc4ff'); return;
  }
  if (poder.manteiga > 0) {                           // o skate de manteiga segura uma batida
    poder.manteiga = 0; skate.visible = false; protecao = 1.5; tremor = 0.3;
    Som.tropeco(); aviso('A MANTEIGA DERRETEU!', '#ffe27a'); return;
  }
  if (reviverComZe()) return;                         // o Zé te ressuscita
  if (vidas > 0) {                                    // pepino da segunda chance
    vidas--; stats.reviveu++; comendo = 1.0; protecao = 2.5; tremor = 0.3;
    for (const o of obstaculos) if (o.pista >= 0 && zPertoDe(o) > -16 && zLongeDe(o) < 4) { scene.remove(o.malha); o.removido = true; }
    obstaculos = obstaculos.filter(o => !o.removido);
    bandolaPerto = 0; bandolaEvento = null; y = Math.max(y, 0);
    Som.poder(); aviso('PEPINO DA 2ª CHANCE!', '#5fd34a'); return;
  }
  estado = 'batendo'; tempoEstado = 0; tremor = 0.55; stats.mortes++; stats.causa = causa;
  bandolaEvento = null; V5.chefe = null; V5.carrinho.visible = false;
  Som.batida(); Som.intensidade = 0.25;
  falar('BURRO, ANIMAL!', 'batida');
}
function pego() {
  estado = 'pego'; tempoEstado = 0; zerarPoderes();
  const pts = pontos(), novo = pts > recorde;
  if (novo) recorde = pts;
  const novoPerfil = pts > recordeDoPerfil();
  carteira += nBigodes; registrarRecorde(pts);
  try { localStorage.setItem('fugaDoBandola.recorde', recorde); localStorage.setItem('fugaDoBandola.carteira', carteira); } catch (e) {}
  el('fimPontos').textContent = pts; el('fimBigodes').textContent = nBigodes;
  el('fimRecorde').innerHTML = novo ? '<b class="novo">NOVO RECORDE!</b>' : novoPerfil ? `<b class="novo">NOVO RECORDE DE ${SALVO.perfil.replace(/[<>&]/g, '')}!</b>` : `recorde de ${SALVO.perfil.replace(/[<>&]/g, '')}: ${recordeDoPerfil()}`;
  if (novo || novoPerfil) setTimeout(() => Som.recorde(), 500);
  Som.apito();
  fimEtapa = 0;   // a tela de fim só aparece depois que o Bandola termina as falas (passo → etapas)
}
let fimEtapa = 0;
function passoFim() {                                // espera a fala da batida, fala "te peguei" e só então mostra a tela
  if (estado !== 'pego') return;
  if (fimEtapa === 0 && tempoEstado > 0.6 && !vozTocando()) { fimEtapa = 2; mostrar(UI.fim); }   // no fim ele só fala "burro, animal" (pedido do Cristian)
  else if (fimEtapa === 1 && tempoEstado > 1.2 && !vozTocando()) { fimEtapa = 2; mostrar(UI.fim); }
}
function tropecar() {
  if (bandolaPerto > 0) { bater('tropeçou de novo'); return; }
  stats.tropecos++; tropecando = 0.45; tremor = 0.25; protecaoLado = 0.35;
  if (poder.fumaca > 0) { Som.tropeco(); aviso('A FUMAÇA TE ESCONDEU!', '#cfd5dc'); return; }
  bandolaPerto = Math.max(2, 5 - V5.bonus.bandolaLento);
  Som.tropeco(); setTimeout(() => Som.apito(), 150);
  aviso('O BANDOLA TÁ CHEGANDO!');
  falar('VEM AQUI, SEU PEIDÃO! EU VOU TE PEGAR!', 'tropeco');
}
function aviso(t, cor) {
  UI.aviso.textContent = t; UI.aviso.style.color = cor || ''; UI.aviso.classList.add('ver');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => UI.aviso.classList.remove('ver'), 1000);
}
function pegarPoder(tipo) {
  stats.itens++; Som.poder();
  const P = PODERES[tipo];
  aviso(P.nome + '!', P.cor);
  if (tipo === 'pepino') { vidas = Math.min(3, vidas + 1); return; }
  if (tipo === 'presenteNatal') { pegarPresenteNatal(); return; }
  if (tipo === 'presente') {                          // presente do Noel: 50 bigodinhos + um poder surpresa
    nBigodes += 50; pontosAcum += 50;
    const surpresas = ['ima', 'mola', 'x2', 'extintor', 'manteiga', 'turbo', 'treno', 'pulo2'];
    setTimeout(() => { if (estado === 'jogando') pegarPoder(surpresas[(Math.random() * surpresas.length) | 0]); }, 500);
    return;
  }
  if (tipo === 'fumaca' && (bandolaPerto > 0 || bandolaEvento)) {   // bomba de fumaça: o Bandola se perde
    bandolaPerto = 0; bandolaEvento = null; bz = 15;
    for (let i = 0; i < 14; i++) { const e = espuma[espumaI++ % espuma.length]; e.t = 0; e.m.visible = true; e.m.material.color.set(0x9aa3ad); e.m.position.set(x + (Math.random() - 0.5) * 3, Math.random() * 2, 2 + Math.random() * 3); e.m.scale.setScalar(1.2); }
    aviso('O BANDOLA SE PERDEU NA FUMAÇA!', '#cfd5dc');
  }
  poder[tipo] = duracaoPoder(tipo);
  if (tipo === 'treno') { noChao = false; vy = 0; rolando = 0; let p = pista; for (let d = 10; d < P.dur * vEf * 1.15; d += 1.7) { if (d % 24 < 1.7 && Math.random() < 0.6) p = Math.max(0, Math.min(2, p + (Math.random() < 0.5 ? -1 : 1))); criarBigode(p, -d, ALT_VOO + 0.9); } }
  if (tipo === 'mola') opepi.brilharTenis(true);
  if (tipo === 'manteiga') skate.visible = true;
  if (tipo === 'impulso') { bigodito.visible = true; protecao = Math.max(protecao, P.dur + 0.8); }
  if (tipo === 'extintor') {                          // voo: sobe e aparece uma trilha de bigodinhos no ar
    opepi.extras.extintor.visible = true; noChao = false; vy = 0; rolando = 0;
    let p = pista;
    for (let d = 10; d < P.dur * vEf * 1.15; d += 1.7) {
      if (d % 24 < 1.7 && Math.random() < 0.6) p = Math.max(0, Math.min(2, p + (Math.random() < 0.5 ? -1 : 1)));
      criarBigode(p, -d, ALT_VOO + 0.9);
    }
  }
  if (tipo === 'pinguim') { piscarTela(); entrarNoTema('gelo', true); retemaTudo('gelo'); }
}
function fimDoPoder(t) {
  Som.fimPoder();
  if (t === 'mola') opepi.brilharTenis(false);
  if (t === 'manteiga') skate.visible = false;
  if (t === 'impulso') bigodito.visible = false;
  if (t === 'extintor' || t === 'treno') { opepi.extras.extintor.visible = false; vy = 0; noChao = false; protecao = Math.max(protecao, 1.2); }
  if (t === 'pinguim') { piscarTela(); const tm = temaDaDistancia(distancia); entrarNoTema(tm, true); retemaTudo(tm); }
}

const voando = () => poder.extintor > 0 || poder.treno > 0;
// ---------- controles ----------
function acao(a) {
  if (estado === 'escolha') return;
  if (estado === 'menu') { if (a === 'iniciar' && !painelAberto()) comecar(); return; }   // no menu só começa pelo JOGAR, Enter ou espaço
  if (estado === 'pego') { if ((a === 'pular' || a === 'iniciar') && fimEtapa === 2 && !vozTocando() && !painelAberto()) comecar(); return; }
  if (estado === 'pausa') { if (a === 'pular' || a === 'iniciar') pausar(false); return; }
  if (estado !== 'jogando' || comendo > 0) return;
  if (a === 'esq' && pista > 0) { pistaAnterior = pista; pista--; stats.trocas++; Som.troca(); }
  if (a === 'dir' && pista < 2) { pistaAnterior = pista; pista++; stats.trocas++; Som.troca(); }
  if (voando()) return;                     // voando: só troca de trilho
  const forcaPulo = (poder.mola > 0 || poder.leitinho > 0 ? PULO_MOLA : PULO) * (1 + 0.07 * V5.bonus.puloExtra);
  if (a === 'pular' && noChao) { vy = forcaPulo; noChao = false; rolando = 0; escorregando = 0; stats.pulos++; Som.pulo(); V5.puloDuploUsado = false; }
  else if (a === 'pular' && !noChao && poder.pulo2 > 0 && !V5.puloDuploUsado) { vy = forcaPulo * 0.95; V5.puloDuploUsado = true; opepi.pousar(); Som.pulo(); }   // pulo duplo
  if (a === 'rolar') {
    if (rolando > 0 || rolarAoPousar) return;         // só rola de novo quando o rolamento terminar
    if (!noChao) { vy = -24; rolarAoPousar = true; } else { rolando = TEMPO_ROLAR; }
    stats.rolagens++; Som.rolar();
  }
}
addEventListener('keydown', e => {
  if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;   // digitando o nome: não mexe no jogo
  const k = e.key.toLowerCase();
  if (k === 'escape' && painelAberto()) { fecharPaineis(); e.preventDefault(); return; }
  if ((estado === 'menu' || estado === 'pego') && k === ' ') { acao('iniciar'); e.preventDefault(); return; }
  if (k === 'arrowleft' || k === 'a') acao('esq');
  else if (k === 'arrowright' || k === 'd') acao('dir');
  else if (k === 'arrowup' || k === 'w' || k === ' ') acao('pular');
  else if (k === 'arrowdown' || k === 's') acao('rolar');
  else if (k === 'enter') acao('iniciar');
  else if (k === 'p' || k === 'escape') pausar(estado === 'jogando');
  else if (k === 'm') alternarSom();
  else return;
  e.preventDefault();
});
let toque = null;
addEventListener('pointerdown', e => { if (e.target.closest('button')) return; toque = { x: e.clientX, y: e.clientY, usado: false }; });
addEventListener('pointermove', e => {
  if (!toque || toque.usado) return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  toque.usado = true;
  if (Math.abs(dx) > Math.abs(dy)) acao(dx < 0 ? 'esq' : 'dir'); else acao(dy < 0 ? 'pular' : 'rolar');
});
addEventListener('pointerup', () => { toque = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !DEMO) pausar(true); });
function alternarSom() { Som.iniciar(); const on = Som.alternar(); el('btnSom').textContent = on ? '🔊' : '🔇'; el('btnSomMenu').textContent = on ? '🔊' : '🔇'; if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); }
// versão pública: no celular, JOGAR já abre em tela cheia (onde o navegador deixa)
// menu: todo mundo dança na batida da música (sem música tocando, segue um relógio de 130 bpm)
function batidaMenu() { const b = Som.menuBatida(); return b != null ? b : performance.now() / 1000 * 130 / 60; }
// o navegador só libera o som depois de um toque: o 1º toque/tecla no menu já começa a música
function liberarSomMenu() { if (estado !== 'menu') return; Som.iniciar(); Som.menuTocar(); }
for (const ev of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(ev, liberarSomMenu, { passive: true });
// app em segundo plano: o som para; ao voltar, continua
document.addEventListener('visibilitychange', () => { if (!Som.ctx) return; if (document.hidden) Som.ctx.suspend(); else Som.ctx.resume(); });
function telaCheia() { try { if (CELULAR && !document.fullscreenElement && !matchMedia('(display-mode: standalone)').matches && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} }
el('btnJogar').onclick = () => { telaCheia(); MODO = 'normal'; comecar(); };
el('btnInscritos').onclick = () => { MODO = 'inscritos'; comecar(); };
el('btnDeNovo').onclick = () => comecar();
el('btnMenu').onclick = () => { Som.clique(); irParaMenu(); };
el('btnContinuar').onclick = () => pausar(false);
el('btnSair').onclick = () => { pausar(false); estado = 'pego'; irParaMenu(); };
el('btnPausa').onclick = () => pausar(true);
el('btnSom').onclick = alternarSom;
el('btnSomMenu').onclick = alternarSom;
for (const b of document.querySelectorAll('[data-skin]')) b.onclick = () => trocarSkin(b.dataset.skin, +b.dataset.dir);

function ajustarTela() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = Math.max(62, 2 * Math.atan((3.7 / 7.4) / camera.aspect) * 180 / Math.PI);
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', ajustarTela); ajustarTela();

// ---------- piloto automático (?demo) ----------
function perigoNoTrilho(p, alcanceT) {
  let pior = null;
  for (const o of obstaculos) {
    if (o.pista !== p || o.tipo === 'leite' || o.tipo === 'tunel') continue;
    if (o.tipo === 'chat' && (o.def.tipo === 'item' || o.def.id === 'manteiga' || o.def.id === 'pepinoMal' || (o.col && o.col.y1 <= 1.05))) continue;
    const zp = zPertoDe(o), zl = zLongeDe(o);
    if (zl > 0.3) continue;
    const tempoAte = Math.max(0, -zp) / (vEf + o.vz);
    if (tempoAte > alcanceT) continue;
    let bloqueia;
    if (o.tipo === 'rampa') bloqueia = false;
    else if (o.tipo === 'abraco') bloqueia = y < 2;
    else if (o.tipo === 'trem' || o.tipo === 'onibus' || o.tipo === 'corrimao') {
      const temRampa = o.tipo === 'trem' && obstaculos.some(r => r.tipo === 'rampa' && r.pista === p && Math.abs(zLongeDe(r) - zp) < 0.5);
      bloqueia = !(y > o.altura - SUBIDA) && !(temRampa && !o.vindo);
    } else bloqueia = (o.tipo === 'muro' || o.tipo === 'bueiro') ? y < 3 : false;
    const item = { o, tempoAte, bloqueia };
    if (!pior || (bloqueia && !pior.bloqueia) || (bloqueia === pior.bloqueia && tempoAte < pior.tempoAte)) pior = item;
  }
  return pior;
}
function ladoBloqueado(p) {
  return obstaculos.some(o => o.pista === p && ehSolido(o) && Math.max(superficie(o, 0), superficie(o, -1.5), superficie(o, 1)) > y + SUBIDA) ||
    obstaculos.some(o => o.pista === p && (o.tipo === 'muro' || o.tipo === 'bueiro') && Math.abs(o.malha.position.z) < 2.5 && y < 3);
}
function pilotoAutomatico() {
  if (estado === 'menu' && tempoEstado > 0.5) { comecar(); return; }
  if (estado === 'pego' && tempoEstado > 2.5) { comecar(); return; }
  if (estado !== 'jogando') return;
  if (Math.abs(x - PISTAS[pista]) > 0.3 || voando()) return;
  const aqui = perigoNoTrilho(pista, 1.3);
  if (aqui && aqui.bloqueia) {
    const opcoes = [pista - 1, pista + 1].filter(p => p >= 0 && p <= 2 && !ladoBloqueado(p))
      .map(p => ({ p, perigo: perigoNoTrilho(p, 1.6) }))
      .filter(c => !c.perigo || !c.perigo.bloqueia || c.perigo.tempoAte > 0.9)
      .sort((a, b) => (a.perigo && a.perigo.bloqueia ? 1 : 0) - (b.perigo && b.perigo.bloqueia ? 1 : 0));
    if (opcoes.length) acao(opcoes[0].p < pista ? 'esq' : 'dir');
    return;
  }
  for (const o of obstaculos) {
    if (o.pista !== pista || ehSolido(o) || semColisao(o)) continue;
    const dist = -o.malha.position.z;
    if (dist < 0 || y > 1.5) continue;
    if ((o.tipo === 'baixa' || o.tipo === 'cone' || (o.tipo === 'chat' && o.col && o.col.y1 <= 1.05)) && dist < vEf * 0.3 && noChao) acao('pular');
    else if (o.tipo === 'alta' && dist < vEf * 0.28 && rolando <= 0) acao('rolar');
  }
}

// ---------- física e colisão ----------
const J = { w: 0.7, d: 0.6 };
function alturaDoChao() {
  let h = 0;
  for (const o of obstaculos) {
    if (!ehSolido(o) || Math.abs(x - o.malha.position.x) > o.w / 2) continue;
    const s = Math.max(superficie(o, -J.d / 2), superficie(o, 0), superficie(o, J.d / 2));
    if (s > h && s <= y + SUBIDA) h = s;
  }
  return h;
}
function alturaEm(px, pz) {
  let h = 0;
  for (const o of obstaculos) { if (!ehSolido(o) || Math.abs(px - o.malha.position.x) > o.w / 2) continue; const s = superficie(o, pz); if (s > h) h = s; }
  return h;
}
function colidiu(sx, sz, causa, o) {
  if (sx < sz && pista !== pistaAnterior) {
    if (protecaoLado > 0) return true;
    pista = pistaAnterior; tropecar(); return true;
  }
  if (protecaoLado > 0 && sx < sz) return true;
  if (poder.turbo > 0 && o && (TIPOS[o.tipo] || o.tipo === 'cone')) {        // fone turbo: derruba as barreiras
    scene.remove(o.malha); obstaculos = obstaculos.filter(q => q !== o);
    efeitos.push({ m: o.malha, t: 0, voa: true }); scene.add(o.malha); Som.batida(); tremor = 0.15; return true;
  }
  bater(causa); return true;
}
function colisoes() {
  if (protecao > 0 || voando()) return;
  const alturaJ = rolando > 0 ? 0.85 : escorregando > 0 ? 1.2 : 1.8;
  for (const o of obstaculos) {
    const ox = o.malha.position.x, oz = o.malha.position.z;
    if (o.tipo === 'tunel') continue;
    if (colisaoInscritos(o)) continue;               // objetos do chat e o Zé
    if (o.tipo === 'leite') {                         // poça de leite: escorrega e acelera
      if (!o.usado && y < 0.3 && Math.abs(x - ox) < 1.0 && Math.abs(oz) < 1.4) {
        o.usado = true; escorregando = 1.6; stats.leite++; Som.ruido(0.4, 0.2, 2200, 'bandpass'); aviso('ESCORREGOU NO LEITE!', '#ffffff');
      }
      continue;
    }
    if (o.tipo === 'bueiro' && !o.ativo) continue;
    if (o.tipo === 'abraco') {                        // advogado/engenheiro: abraça, solta corações e deixa lento (ideia do chat)
      if (!o.usado && y < 1.5 && Math.abs(x - ox) < 1.0 && Math.abs(oz) < 0.8) {
        o.usado = true; abracado = 1.4; bandolaPerto = Math.max(bandolaPerto, 2.5);
        for (const b of o.malha.userData.bracos || []) b.rotation.z *= 0.3;
        for (let i = 0; i < 6; i++) soltarCoracao(x + (Math.random() - 0.5), 1.6 + Math.random() * 0.6, 0);
        Som.tom(660, 0.3, 'sine', 0.12, 880); aviso(o.npc === 'advogado' ? 'ABRAÇO DO ADVOGADO!' : 'ABRAÇO DO ENGENHEIRO!', '#ff6fae');
      }
      continue;
    }
    if (ehSolido(o)) {
      const sx = Math.min(x + J.w / 2, ox + o.w / 2) - Math.max(x - J.w / 2, ox - o.w / 2);
      const sz = Math.min(J.d / 2, oz + o.comp / 2) - Math.max(-J.d / 2, oz - o.comp / 2);
      if (sx <= 0 || sz <= 0) continue;
      const topo = Math.max(superficie(o, -J.d / 2), superficie(o, 0), superficie(o, J.d / 2));
      if (topo > y + SUBIDA && colidiu(sx, sz, o.tipo === 'onibus' ? 'ônibus' : o.vindo ? 'trem vindo' : 'trem parado', o)) return;
      continue;
    }
    const c = o.col;
    const sx = Math.min(x + J.w / 2, ox + c.w / 2) - Math.max(x - J.w / 2, ox - c.w / 2);
    const sz = Math.min(J.d / 2, oz + c.d / 2) - Math.max(-J.d / 2, oz - c.d / 2);
    const sy = Math.min(y + alturaJ, c.y1) - Math.max(y, c.y0);
    if (sx <= 0 || sz <= 0 || sy <= 0) continue;
    if (colidiu(sx, sz, o.tipo === 'bueiro' ? 'Bandola no bueiro' : o.tipo, o)) return;
  }
}
let contaBigodes = 0;
function pegarBigodes(dt) {
  const cy = y + (rolando > 0 ? 0.45 : 0.9);
  const mult = (poder.x2 > 0 ? 2 : 1) * (poder.turbo > 0 ? 3 : 1);
  bigodes = bigodes.filter(b => {
    if (poder.ima > 0 && b.position.z > -16 && b.position.z < 2) {
      const k = Math.min(1, dt * 9);
      b.position.x += (x - b.position.x) * k; b.position.y += (cy - b.position.y) * k; b.position.z += (0 - b.position.z) * k * 0.6;
    }
    const dx = b.position.x - x, dy = b.position.y - cy, dz = b.position.z;
    if (dx * dx + dy * dy * 0.5 + dz * dz < 1.1) {
      const v = (b.userData.valor + (b.userData.valor === 1 ? V5.bonus.valorBigode : 0)) * mult;
      nBigodes += v; pontosAcum += v; efeitos.push({ m: b, t: 0 });
      if (b.userData.gigante) { Som.recorde(); aviso('BIGODÃO GIGANTE! +' + v, '#ffd257'); }
      else if (b.userData.valor > 1) { stats.pepinos++; Som.poder(); aviso('PEPINO! +' + v, '#5fd34a'); } else Som.bigode(contaBigodes++);
      return false;
    }
    return true;
  });
  itens = itens.filter(it => {
    const p = it.malha.position, dx = p.x - x, dy = p.y - cy, dz = p.z;
    if (dx * dx + dy * dy * 0.4 + dz * dz < 1.4) { pegarPoder(it.tipo); scene.remove(it.malha); return false; }
    return true;
  });
}

// ---------- HUD ----------
function desenharPoderes() {
  let h = '';
  for (const t of Object.keys(poder)) if (poder[t] > 0) {
    const f = poder[t] / PODERES[t].dur;
    h += `<div class="poder" style="--cor:${PODERES[t].cor}"><span>${PODERES[t].nome}</span><i style="width:${(f * 100).toFixed(0)}%"></i></div>`;
  }
  if (UI.poderes.innerHTML !== h) UI.poderes.innerHTML = h;
  UI.mult.classList.toggle('oculta', !(poder.x2 > 0 || poder.turbo > 0));
  UI.mult.textContent = 'x' + ((poder.x2 > 0 ? 2 : 1) * (poder.turbo > 0 ? 3 : 1));
  const v = (vidas > 0 ? '🥒'.repeat(vidas) + ' 2ª chance ' : '') + (V5.ze > 0 ? '💧'.repeat(V5.ze) + ' Zé' : '');
  if (UI.vidas.textContent !== v) UI.vidas.textContent = v;
  UI.vel.classList.toggle('ver', poder.turbo > 0 || poder.impulso > 0 || escorregando > 0);
}

// ---------- câmera ----------
const camAlvo = new THREE.Vector3(0, 1.3, -9), camPos = new THREE.Vector3(0, 3.7, 7.4);
let offsetTela = 0;
function cameraPalco(dt, tipo) {
  const emPe = camera.aspect < 1;
  let pos, alvo;
  if (tipo === 'menu') { pos = emPe ? V3(0.15, 1.45, 4.9) : V3(-0.95, 1.4, 3.75); alvo = emPe ? V3(0.15, 1.05, 0) : V3(-1.15, 1.02, 0); }
  else { pos = emPe ? V3(x, 1.55, 4.7) : V3(x - 0.9, 1.5, 3.6); alvo = emPe ? V3(x, 1.25, 0) : V3(x - 1.1, 1.22, 0); }
  const k = Math.min(1, dt * 3.5);
  camPos.lerp(pos, k); camAlvo.lerp(alvo, k);
}

// ---------- laço principal ----------
let anterior = performance.now(), quadros = 0, t0 = anterior, fps = 0;
function loop(agora) { passo(agora); requestAnimationFrame(loop); }
function passo(agora) {
  const dt = Math.max(0, Math.min(0.05, (agora - anterior) / 1000)); anterior = agora;
  tempoEstado += dt;
  if (DEMO) pilotoAutomatico();

  if (estado === 'jogando') {
    tempo += dt;
    velocidade = Math.min(VEL_MAX, velocidade + ACELERACAO * dt);
    vEf = velocidade * (poder.turbo > 0 ? 1.4 : 1) * (poder.impulso > 0 ? 1.8 : 1) * (poder.manteiga > 0 ? 1.12 : 1) * (escorregando > 0 ? 1.3 : 1) * (TEMAS[temaAtual].lento ? 0.8 : 1) * (abracado > 0 ? 0.55 : 1);
    const dz = vEf * dt;
    distancia += dz; pontosAcum += dz * (poder.x2 > 0 ? 2 : 1) * (poder.turbo > 0 ? 3 : 1);
    protecaoLado = Math.max(0, protecaoLado - dt); protecao = Math.max(0, protecao - dt); tropecando = Math.max(0, tropecando - dt);
    escorregando = Math.max(0, escorregando - dt); comendo = Math.max(0, comendo - dt);
    bandolaPerto = Math.max(0, bandolaPerto - dt);
    for (const t of Object.keys(poder)) if (poder[t] > 0) { poder[t] -= dt; if (poder[t] <= 0) { poder[t] = 0; fimDoPoder(t); } }

    // região: os objetos que reciclam lá na frente já vêm com a próxima; céu e marcos trocam quando o Opepi chega
    const temaFuturo = temaDaDistancia(distancia + 250), temaAgora = temaDaDistancia(distancia);
    if (temaAgora !== temaAtual) entrarNoTema(temaAgora, true);

    CEN.chao.material.map.offset.y += dz / COMP_TILE;
    TEX.calcada.offset.y += dz / 4; TEX.grama.offset.y += dz / 8; TEX.mar.offset.y += dz / 26; TEX.mar.offset.x += dt * 0.02;
    for (const o of obstaculos) o.malha.position.z += dz + o.vz * dt;
    for (const b of bigodes) { b.position.z += dz; b.rotation.y += dt * 3; }
    for (const it of itens) { it.malha.position.z += dz; it.malha.rotation.y += dt * 2.5; it.malha.position.y = it.y0 + Math.sin(tempo * 4) * 0.15; }
    for (const e of CEN.enfeites) { e.o.position.z += dz; if (e.o.position.z > 14) { e.o.position.z -= e.passo; temaEnfeite(e, temaFuturo); } }
    obstaculos = obstaculos.filter(o => { if (zLongeDe(o) > 12) { scene.remove(o.malha); if (o === bandolaEvento) bandolaEvento = null; return false; } return true; });
    bigodes = bigodes.filter(b => { if (b.position.z > 6) { scene.remove(b); return false; } return true; });
    itens = itens.filter(i => { if (i.malha.position.z > 6) { scene.remove(i.malha); return false; } return true; });
    proximoTrecho -= dz;
    if (proximoTrecho <= 0) {
      const ocupado = gerarTrecho(), d = dificuldade();
      proximoTrecho = ocupado + Math.max(12, vEf * (1.05 - 0.2 * d)) + Math.random() * 8;
    }

    // bueiro: o Bandola sai de surpresa quando o bueiro chega perto
    for (const o of obstaculos) if (o.tipo === 'bueiro' && !o.ativo && o.malha.position.z > -34 && bandolaPerto <= 0) {
      o.ativo = true; bandolaEvento = o; stats.bueiros++; o.malha.userData.tampa.position.set(0.9, 0.05, 0.3); by = -1.9;
      falar('BOA NOITE, OPEPI!'); Som.apito();
    }
    if (bandolaEvento && bandolaEvento.malha.position.z > 2.2) {   // passou por ele: volta a correr atrás
      bz = bandolaEvento.malha.position.z; bx = bandolaEvento.malha.position.x; bandolaEvento = null; bandolaPerto = 2.5;
    }

    // jogador: troca de trilho (escorrega no gelo), pulo, voo, rolamento
    const alvoX = PISTAS[pista];
    x += (alvoX - x) * Math.min(1, dt * (temaAtual === 'gelo' ? 8 : 14));
    if (Math.abs(alvoX - x) < 0.05) { x = alvoX; pistaAnterior = pista; }
    if (voando()) {
      y += (ALT_VOO - y) * Math.min(1, dt * 3); vy = 0; noChao = false;
      const e = espuma[espumaI++ % espuma.length]; e.t = 0; e.m.visible = true; e.m.position.set(x + (Math.random() - 0.5) * 0.2, y + 0.5, 0.75); e.m.scale.setScalar(0.6);
    } else {
      const chaoAqui = alturaDoChao();
      if (noChao) { if (chaoAqui < y - 0.05) { noChao = false; vy = 0; } else y = chaoAqui; }
      if (!noChao) {
        vy -= GRAVIDADE * dt; y += vy * dt;
        if (y <= chaoAqui && vy <= 0) {
          y = chaoAqui; vy = 0; noChao = true; opepi.pousar(); Som.pouso();
          V5.puloDuploUsado = false; if (rolarAoPousar) { rolando = TEMPO_ROLAR; rolarAoPousar = false; }
        }
      }
    }
    if (rolando > 0) rolando -= dt;
    if (y >= ALT_TREM - 0.01 && y < 4 && !stats._emCima) { stats.subidasTrem++; stats._emCima = true; }
    if (y < 1) stats._emCima = false;

    abracado = Math.max(0, abracado - dt); colisoes(); if (estado === "jogando") { passoJogoV5(dt); passoInscritos(dt); }
    if (estado === 'jogando') pegarBigodes(dt);
    if (estado === 'jogando' && URL_P.get('cena') === 'fim' && tempo > 1.2) bater('teste');
  }

  // ----- Opepi -----
  const op = opepi.raiz;
  if (estado === 'menu') {
    op.position.set(0, 0, 0); op.rotation.y += (0.15 - op.rotation.y) * Math.min(1, dt * 6);
    opepi.animar(dt, 'dancar', { expr: 'alegre', batida: batidaMenu(), rapido: true });
  } else if (estado === 'jogando') {
    const hSkate = poder.manteiga > 0 && noChao ? 0.17 : 0;
    op.position.set(x, y + hSkate, 0);
    op.rotation.y += (Math.PI - op.rotation.y) * Math.min(1, dt * 10);
    let modo = 'correr';
    if (comendo > 0) modo = 'comer';
    else if (voando()) modo = poder.treno > 0 ? 'skate' : 'voar';
    else if (rolando > 0) modo = 'rolar';
    else if (!noChao) modo = vy > 0 ? 'pular' : 'cair';
    else if (tropecando > 0) modo = 'tropeco';
    else if (V5.grind) modo = 'skate';
    else if (bandolaPerto > 0 && !bandolaEvento) modo = 'desespero';
    else if (escorregando > 0) modo = 'deslizar';
    else if (poder.manteiga > 0) modo = 'skate';
    opepi.animar(dt, modo, { vel: vEf, prog: 1 - Math.max(0, rolando) / TEMPO_ROLAR, lean: (x - PISTAS[pista]) * 0.14, vy,
      expr: tropecando > 0 || bandolaPerto > 0 || bandolaEvento ? 'susto' : (Object.values(poder).some(v => v > 0) ? 'piscadinha' : 'alegre') });
    op.visible = !(protecao > 0 && poder.impulso <= 0 && Math.floor(tempo * 12) % 2 === 0);   // pisca quando está protegido
    skate.position.set(x, y + 0.08, 0); skate.rotation.set(0, Math.sin(tempo * 3) * 0.05, (x - PISTAS[pista]) * 0.2);
    if (poder.impulso > 0) { bigodito.position.set(x, y, 1.1); bigodito.rotation.y = Math.PI; bigodito.position.y += Math.abs(Math.sin(tempo * 18)) * 0.1; }
  } else if (estado === 'batendo') {
    op.visible = true; op.position.set(x, y, 0);
    opepi.animar(dt, 'batido', { expr: 'susto' });
    if (tempoEstado > 0.85) pego();
  } else if (estado === 'pego') {
    // palco: o Bandola pegou e deu um ABRAÇO no Opepi (ideia do chat)
    op.visible = true; op.position.set(x + 0.22, 0.2 + Math.sin(tempoEstado * 6) * 0.03, 0.05);
    op.rotation.y += (-0.45 - op.rotation.y) * Math.min(1, dt * 8);
    opepi.animar(dt, 'erguido', { expr: 'susto' });
  }

  // ----- Bandola + dino -----
  const ba = bandola.raiz, di = dino.raiz;
  if (estado === 'menu') {
    const emPeMenu = camera.aspect < 1;                // deitado: o cartão do menu fica à esquerda, então a turma dança à direita
    ba.visible = true; if (emPeMenu) ba.position.set(-1.25, 0, -1.7); else ba.position.set(1.5, 0, -1.5);
    ba.rotation.y += ((emPeMenu ? 0.45 : -0.35) - ba.rotation.y) * Math.min(1, dt * 6);
    bandola.animar(dt, 'dancar', { expr: 'alegre', batida: batidaMenu(), extintor: true, rapido: true });
    di.visible = true; if (emPeMenu) di.position.set(1.0, 0, -0.9); else di.position.set(2.4, 0, -0.3); di.rotation.y = emPeMenu ? -0.35 : -0.6; dino.animar(dt, 'dancar', { batida: batidaMenu() });
  } else if (estado === 'jogando') {
    if (passoChefe(dt)) { /* chefão: o Bandola está no carrinho de linha */ }
    else if (bandolaEvento) {                         // saindo do bueiro de braços abertos
      const o = bandolaEvento.malha.position;
      ba.visible = true; by += (0 - by) * Math.min(1, dt * 6); if (by < -1.9) by = -1.9;
      ba.position.set(o.x, by, o.z); ba.rotation.y = 0;
      bandola.animar(dt, 'bracosAbertos', { expr: 'alegre' });
      di.visible = false;
    } else {
      const alvoZ = bandolaPerto > 0 ? 4.4 : 15;
      bz += (alvoZ - bz) * Math.min(1, dt * (bandolaPerto > 0 ? 3 : 0.9));
      bx += (x - bx) * Math.min(1, dt * 5);
      by += (alturaEm(bx, bz) - by) * Math.min(1, dt * 14);
      ba.visible = bz < 9.5; ba.position.set(bx, by, bz); ba.rotation.y = Math.PI;
      bandola.animar(dt, bandolaPerto > 0 && Math.sin(tempo * 3) > 0.6 ? 'apitar' : 'correr', { vel: vEf, expr: 'bravo' });
      const dxD = bx > 1 ? -1.0 : 1.0;
      di.visible = ba.visible; di.position.set(bx + dxD, alturaEm(bx + dxD, bz + 0.8), bz + 0.8); di.rotation.y = Math.PI; dino.animar(dt, 'correr');
    }
    if (!bandolaEvento && !obstaculos.some(o => o.tipo === 'bueiro' && o.ativo)) by = Math.max(by, -0.01);
  } else if (estado === 'batendo') {
    ba.visible = true;
    bz += (1.1 - bz) * Math.min(1, dt * 5); bx += (x - bx) * Math.min(1, dt * 6);
    ba.position.set(bx, 0, bz); ba.rotation.y = Math.PI;
    bandola.animar(dt, 'correr', { vel: 12, expr: 'bravo' });
    di.visible = true; di.position.set(bx + 1, 0, bz + 0.8); dino.animar(dt, 'correr');
  } else if (estado === 'pego') {
    ba.visible = true; ba.position.set(x - 0.5, 0, -0.2);
    ba.rotation.y += (0.75 - ba.rotation.y) * Math.min(1, dt * 8);
    bandola.animar(dt, 'abracar', { expr: 'alegre' });
    di.visible = true; di.position.set(x - 1.05, 0, 0.1); di.rotation.y = 0.4; dino.animar(dt, 'pular');
  }
  if (bandolaEvento === null && estado === 'jogando' && by < -0.5) by = 0;

  // ----- efeitos -----
  efeitos = efeitos.filter(e => {
    e.t += dt;
    if (e.ze) { e.m.rotation.y += dt * 6; e.m.position.y += dt * 1.2; if (e.t > 1.6) { scene.remove(e.m); return false; } return true; }
    if (e.voa) { e.m.position.y += dt * 9; e.m.position.z -= dt * 6; e.m.rotation.x += dt * 8; if (e.t > 0.8) { scene.remove(e.m); return false; } return true; }
    e.m.position.y += dt * 5; e.m.scale.setScalar(1 + e.t * 3); e.m.rotation.y += dt * 12;
    if (e.t > 0.25) { scene.remove(e.m); return false; }
    return true;
  });
  for (const e of espuma) if (e.m.visible) { e.t += dt; e.m.position.y -= dt * 4; e.m.position.z += dt * 6; e.m.scale.setScalar(0.6 + e.t * 2.5); e.m.material.opacity = Math.max(0, 0.9 - e.t * 1.6); if (e.t > 0.55) e.m.visible = false; }
  if (CEN.neve.visible) {                             // neve caindo
    const p = CEN.neve.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let yy = p.getY(i) - dt * 3, zz = p.getZ(i) + (estado === 'jogando' ? vEf * dt * 0.3 : 0); if (yy < 0) yy += 20; if (zz > 8) zz -= 60; p.setY(i, yy); p.setZ(i, zz); }
    p.needsUpdate = true; CEN.neve.position.set(x * 0.5, 0, 0);
  }
  const palco = estado === 'menu' || estado === 'pego';
  for (const o of obstaculos) o.malha.visible = !palco;
  for (const b of bigodes) b.visible = !palco;
  for (const i of itens) i.malha.visible = !palco;
  if (palco) skate.visible = false;

  // ----- céu e neblina da região (transição suave) -----
  if (ceuMudando) {
    let falta = 0;
    corCeu.forEach((c, i) => { c.lerp(corCeuAlvo[i], Math.min(1, dt * 1.5)); falta += Math.abs(c.r - corCeuAlvo[i].r) + Math.abs(c.g - corCeuAlvo[i].g) + Math.abs(c.b - corCeuAlvo[i].b); });
    pintarCeu(corCeu); scene.fog.color.copy(corCeu[2]);
    if (falta < 0.01) ceuMudando = false;
  }

  passoSempreV5(dt); passoFim();

  // ----- câmera -----
  tremor = Math.max(0, tremor - dt);
  if (palco) cameraPalco(dt, estado);
  else {
    const k = Math.min(1, dt * 7);
    camPos.lerp(V3(x * 0.6, 3.7 + y * 0.75, 7.4 + (poder.impulso > 0 || poder.turbo > 0 ? 0.8 : 0)), k);
    camAlvo.lerp(V3(x * 0.65, 1.3 + y * 0.6, -9), k);
  }
  camera.position.copy(camPos).add(V3((Math.random() - 0.5) * tremor, (Math.random() - 0.5) * tremor, 0));
  camera.lookAt(camAlvo);
  const deslocar = palco && camera.aspect < 1 ? 0.22 : 0;
  offsetTela += (deslocar - offsetTela) * Math.min(1, dt * 4);
  if (offsetTela > 0.002) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * offsetTela, innerWidth, innerHeight);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();

  // ----- HUD -----
  falaTempo = Math.max(0, falaTempo - dt); posicionarFala();
  if (estado === 'jogando' || estado === 'batendo') {
    UI.pontos.textContent = pontos(); UI.bigodes.textContent = nBigodes; UI.recorde.textContent = 'recorde ' + recorde;
    desenharPoderes();
  }
  renderer.render(scene, camera);

  quadros++;
  if (agora - t0 > 500) { fps = Math.round(quadros * 1000 / (agora - t0)); quadros = 0; t0 = agora; }
  window.__jogo = { estado, pontos: pontos(), bigodinhos: nBigodes, velocidade: +velocidade.toFixed(1), vEf: +vEf.toFixed(1), fps,
    obstaculos: obstaculos.length, pista, y: +y.toFixed(2), bandolaZ: +bz.toFixed(1), tema: temaAtual, vidas,
    partidas: stats.partidas, mortes: stats.mortes, tropecos: stats.tropecos, pulos: stats.pulos, rolagens: stats.rolagens,
    trocas: stats.trocas, subidasTrem: stats.subidasTrem, itens: stats.itens, causa: stats.causa, reviveu: stats.reviveu,
    leite: stats.leite, bueiros: stats.bueiros, pepinos: stats.pepinos,
    poderes: { ...poder }, desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles };
}
camera.position.copy(camPos);
if (DEMO && URL_P.get('skinO')) skinOpepi = URL_P.get('skinO');
if (DEMO && URL_P.get('skinB')) skinBandola = URL_P.get('skinB');
iniciarV5();
aplicarSkins();
irParaMenu();
const AVANCAR = +URL_P.get('avancar') || 0;
if (DEMO && AVANCAR > 0) {
  let t = performance.now();
  for (let i = 0; i < AVANCAR * 60; i++) { t += 1000 / 60; passo(t); }
  anterior = performance.now();
}
requestAnimationFrame(loop);
