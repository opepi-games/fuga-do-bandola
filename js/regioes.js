'use strict';
// =====================================================================
//  REGIÕES E OBJETOS NOVOS (ideias do chat da live de 01/12)
//  O cenário vai mudando: Pátio → Brasília → Porto Alegre → Vitória →
//  Minas → Manaus (e o Mundo do Gelo, pelo pinguim). Túnel, metrô com
//  passageiros, ônibus, poça de leite, pepino, bueiro.
// =====================================================================
const TEMAS = {
  patio:       { nome: 'PÁTIO DO OPEPI', ceu: ['#4ea7f2', '#9fd3ff', '#ffe0b8'], nevoa: '#f3dcc0', chao: '#7f9a4c', cores: CORES_PREDIOS, estilos: [0, 1, 2], arvore: 'palmeira', marco: null },
  brasilia:    { nome: 'BRASÍLIA', ceu: ['#2f8fe8', '#8cc8ff', '#f6e7c8'], nevoa: '#f1e2c4', chao: '#b57a3f', cores: ['#f6f6f2', '#e9ecef', '#dfe9f0', '#f2efe6'], estilos: [5], arvore: 'ipe', marco: 'congresso' },
  portoalegre: { nome: 'PORTO ALEGRE', ceu: ['#4b5fc4', '#f4a46b', '#ffc38a'], nevoa: '#f0b386', chao: '#6f8f45', cores: ['#b5533c', '#c9714f', '#a8442f', '#d9a066'], estilos: [4], arvore: 'arvore', marco: 'gasometro' },
  vitoria:     { nome: 'VITÓRIA', ceu: ['#2f9ff0', '#9fe0ff', '#eef8ff'], nevoa: '#e2f3ff', chao: '#e8d39c', cores: CORES_PREDIOS, estilos: [0, 1], arvore: 'palmeira', marco: 'penha', mar: true },
  minas:       { nome: 'MINAS GERAIS', ceu: ['#4a9be8', '#a8d4ff', '#fbe9cf'], nevoa: '#f0e2cc', chao: '#5f8f3a', cores: ['#fbf8f0', '#f6efe0', '#fffaf2'], estilos: [3], arvore: 'arvore', marco: 'serra', baixo: true },
  manaus:      { nome: 'MANAUS', ceu: ['#3d8fd6', '#a7d8e8', '#e6f2df'], nevoa: '#d4e8cf', chao: '#2f6b2a', cores: ['#f2c94c'], estilos: [0], arvore: 'amazonica', marco: 'teatro', selva: true },
  rio:         { nome: 'RIO DE JANEIRO', ceu: ['#2a98f0', '#8fd6ff', '#fff0d0'], nevoa: '#f6ead2', chao: '#e9d59c', cores: CORES_PREDIOS, estilos: [0, 1, 2], arvore: 'palmeira', marco: 'paodeacucar', mar: true },
  escola:      { nome: 'ESCOLA', ceu: ['#4ea7f2', '#a9dcff', '#fff3d6'], nevoa: '#f5ead6', chao: '#7fae4c', cores: ['#f6d25e', '#f2b84b', '#9fd18b'], estilos: [7], arvore: 'arvore', marco: null, lento: true },
  natal:       { noite: true, nome: 'NATAL DO OPEPI', ceu: ['#16307a', '#4f6fb8', '#c9d8f2'], nevoa: '#c9d8f2', chao: '#f4f8ff', cores: ['#c62828', '#2e7d32', '#f4f1ea', '#b71c1c'], estilos: [8], arvore: 'natalina', marco: null, neve: true },
  comida:      { nome: 'APOCALIPSE DE COMIDA', ceu: ['#7a2e1a', '#e0703a', '#ffc070'], nevoa: '#f2a565', chao: '#8a6a3a', cores: ['#6b5a4a', '#5a4a3e', '#7a6a58'], estilos: [2], arvore: 'comida', marco: null },
  gelo:        { nome: 'MUNDO DO GELO', ceu: ['#6fa8e0', '#cfe8ff', '#ffffff'], nevoa: '#eef6ff', chao: '#f4f8ff', cores: ['#e3eefc', '#d4e4f7', '#eaf2ff'], estilos: [6], arvore: 'pinheiro', marco: 'iceberg', neve: true },
};
const ORDEM_TEMAS = ['patio', 'brasilia', 'portoalegre', 'escola', 'vitoria', 'rio', 'minas', 'natal', 'manaus', 'comida'];

// pepino (moeda rara que vale 10 e easter egg nas janelas) — usado também pelos prédios
G.pepino = (() => {
  const geo = new THREE.CapsuleGeometry(0.16, 0.5, 6, 14);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.06 * Math.sin(v.y * 40) * Math.cos(Math.atan2(v.z, v.x) * 6); pos.setXYZ(i, v.x * n, v.y, v.z * n); }
  geo.computeVertexNormals(); geo.rotateZ(0.5);
  return geo;
})();
M.pepino = new THREE.MeshStandardMaterial({ color: 0x3f9a2f, roughness: 0.45, emissive: 0x0d2a08, emissiveIntensity: 0.6 });

// easter egg (ideia do chat): o meme no muro
const TEX_IRINEU = canvasTex(1024, 160, (g, w, h) => {
  g.fillStyle = '#a39d93'; g.fillRect(0, 0, w, h); ruido(g, w, h, [150, 144, 135], 30, 4000);
  g.font = "900 58px Impact, 'Arial Black', sans-serif"; g.lineJoin = 'round';
  g.lineWidth = 14; g.strokeStyle = '#1b1b1f'; g.strokeText('IRINEU, VOCÊ NÃO SABE NEM EU', 40, 104);
  g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText('IRINEU, VOCÊ NÃO SABE NEM EU', 40, 104);
  g.fillStyle = '#ffd257'; g.fillText('IRINEU, VOCÊ NÃO SABE NEM EU', 40, 104);
});
// trens pichados (ideia do chat — só letras e desenhos, nada +18)
function texLadoPichado(p) {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = p.corpo; g.fillRect(0, 0, w, h);
    g.fillStyle = p.faixa; g.fillRect(0, h * 0.68, w, h * 0.13); g.fillStyle = '#1b1b1f'; g.fillRect(0, h * 0.88, w, h * 0.12);
    for (let i = 0; i < 6; i++) { const x = 40 + i * 165; g.fillStyle = '#1e2c44'; g.fillRect(x, h * 0.17, 120, h * 0.4); }
    const cores = ['#ff4fa3', '#3bc4ff', '#7ee05a', '#ffd257', '#b07bff', '#ff7a1a'], tags = ['OPEPI', 'BIGODE', 'CORRE!', 'TRILHO', 'VAI!'];
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(60 + i * 320, h * 0.86); g.rotate(-0.08 + Math.random() * 0.16);
      g.font = "900 78px Impact, 'Arial Black', sans-serif"; g.lineJoin = 'round';
      const t = tags[(Math.random() * tags.length) | 0];
      g.lineWidth = 14; g.strokeStyle = '#111'; g.strokeText(t, 0, 0); g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(t, 0, 0);
      g.fillStyle = cores[(Math.random() * cores.length) | 0]; g.fillText(t, 0, 0); g.restore();
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = cores[i % cores.length] + '99'; g.beginPath(); g.arc(Math.random() * w, h * 0.6 + Math.random() * h * 0.3, 1 + Math.random() * 3, 0, 7); g.fill(); }
  });
}
const MAT_PICHADOS = PINTURAS.slice(0, 5).map(p => { const l = new THREE.MeshStandardMaterial({ map: texLadoPichado(p), roughness: 0.45 }), f = new THREE.MeshStandardMaterial({ map: texFrente(p.frente), roughness: 0.45 }); return [l, l, M.teto, M.roda, f, f]; });

// ---------- fachadas extras: 3 colonial (Minas) · 4 tijolo (Porto Alegre) · 5 moderna (Brasília) · 6 gelo ----------
function texFachadaTema(cor, estilo) {
  if (estilo <= 2) return texFachada(cor, estilo);
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    const andar = h / 4;
    if (estilo === 4) for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -14 : 0; x < w; x += 28) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; g.fillRect(x + 1, y + 1, 26, 10); }
    if (estilo === 6) for (let i = 0; i < 900; i++) { g.fillStyle = '#ffffff55'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let a = 0; a < 4; a++) {
      const y0 = a * andar;
      if (estilo === 3) {                                 // colonial: janelões com moldura colorida e beiral
        const corM = ['#1e5aa8', '#2e7d32', '#8e2424', '#b8860b'][(Math.random() * 4) | 0];
        g.fillStyle = '#c0622b'; g.fillRect(0, y0, w, 10);
        for (let j = 0; j < 2; j++) {
          const x = 34 + j * 118, wy = y0 + 26, ww = 70, wh = 86;
          g.fillStyle = corM; g.fillRect(x - 8, wy - 8, ww + 16, wh + 12);
          g.fillStyle = '#4a2c17'; g.fillRect(x, wy, ww, wh);
          g.fillStyle = '#6b4226'; g.fillRect(x + 4, wy + 4, ww / 2 - 6, wh - 8); g.fillRect(x + ww / 2 + 2, wy + 4, ww / 2 - 6, wh - 8);
        }
      } else if (estilo === 7) {                          // escola: janelões com desenhos de criança + placa
        if (a === 3) { g.fillStyle = '#1e5aa8'; g.fillRect(20, y0 + 20, w - 40, 50); g.fillStyle = '#fff'; g.font = '900 34px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('ESCOLA', w / 2, y0 + 58); g.textAlign = 'left'; continue; }
        for (let j = 0; j < 2; j++) {
          const x = 24 + j * 118, wy = y0 + 22, ww = 92, wh = 80;
          g.fillStyle = '#ffffff'; g.fillRect(x - 5, wy - 5, ww + 10, wh + 10); g.fillStyle = '#8fc0e2'; g.fillRect(x, wy, ww, wh);
          const c = ['#e53935', '#43a047', '#fdd835', '#8e24aa'];
          g.fillStyle = c[(a + j) % 4]; g.beginPath(); g.arc(x + 28, wy + 30, 12, 0, 7); g.fill();
          g.strokeStyle = c[(a + j + 1) % 4]; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 50, wy + 62); g.lineTo(x + 66, wy + 36); g.lineTo(x + 82, wy + 62); g.closePath(); g.stroke();
          g.fillStyle = '#fdd835'; g.beginPath(); g.arc(x + 76, wy + 16, 8, 0, 7); g.fill();
        }
      } else if (estilo === 8) {                          // natal: janelas com luzinhas coloridas e guirlanda
        g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + 12 + Math.sin(x / 20) * 6); g.stroke();
        for (let x = 6; x < w; x += 18) { g.fillStyle = ['#ff4040', '#ffd740', '#40c4ff', '#69f0ae'][(x / 18 | 0) % 4]; g.beginPath(); g.arc(x, y0 + 14 + Math.sin(x / 20) * 6, 4, 0, 7); g.fill(); }
        for (let j = 0; j < 3; j++) {
          const x = 18 + j * 80, wy = y0 + 30, ww = 58, wh = 70;
          g.fillStyle = '#ffffff'; g.fillRect(x - 5, wy - 5, ww + 10, wh + 10);
          g.fillStyle = Math.random() < 0.6 ? '#ffd98a' : '#5a7aa0'; g.fillRect(x, wy, ww, wh);
          if (Math.random() < 0.4) { g.strokeStyle = '#1b5e20'; g.lineWidth = 7; g.beginPath(); g.arc(x + ww / 2, wy + wh / 2, 16, 0, 7); g.stroke(); g.fillStyle = '#d32f2f'; g.fillRect(x + ww / 2 - 5, wy + wh / 2 + 12, 10, 8); }
        }
      } else if (estilo === 5) {                          // moderna (Brasília): faixas de vidro contínuas
        const gr = g.createLinearGradient(0, y0 + 20, 0, y0 + 100); gr.addColorStop(0, '#2f5d82'); gr.addColorStop(1, '#8fc0e2');
        g.fillStyle = gr; g.fillRect(10, y0 + 22, w - 20, 74);
        g.fillStyle = '#ffffffaa'; for (let x = 10; x < w; x += 40) g.fillRect(x, y0 + 22, 3, 74);
        g.fillStyle = '#00000018'; g.fillRect(0, y0 + 100, w, 6);
      } else {                                            // tijolo e gelo: janelas simples
        for (let j = 0; j < 3; j++) {
          const x = 18 + j * 80, wy = y0 + 24, ww = 58, wh = 70;
          g.fillStyle = estilo === 6 ? '#ffffff' : '#e9dccb'; g.fillRect(x - 5, wy - 5, ww + 10, wh + 10);
          const gr = g.createLinearGradient(0, wy, 0, wy + wh), acesa = Math.random() < 0.2;
          gr.addColorStop(0, acesa ? '#ffe7a8' : '#3c5a7a'); gr.addColorStop(1, acesa ? '#f7c76a' : '#9cc4e4');
          g.fillStyle = gr; g.fillRect(x, wy, ww, wh);
          if (estilo === 6) { g.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + k * 11, wy + wh + 5); g.lineTo(x + k * 11 + 5, wy + wh + 18 + Math.random() * 10); g.lineTo(x + k * 11 + 10, wy + wh + 5); g.fill(); } }
        }
      }
    }
  });
}
const FACHADAS_TEMA = {};
function fachadasDoTema(tema) {
  if (!FACHADAS_TEMA[tema]) {
    const T = TEMAS[tema];
    FACHADAS_TEMA[tema] = tema === 'patio' ? FACHADAS : T.cores.flatMap(c => T.estilos.map(e => texFachadaTema(c, e)));
  }
  return FACHADAS_TEMA[tema];
}

// ---------- céu (cores mudam com a região) ----------
let CEU_GEO = null;
function pintarCeu(c3) {
  const pos = CEU_GEO.attributes.position, cor = CEU_GEO.attributes.color, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 160;
    if (y > 0.25) c.copy(c3[1]).lerp(c3[0], Math.min(1, (y - 0.25) / 0.6)); else c.copy(c3[2]).lerp(c3[1], Math.max(0, y / 0.25));
    cor.setXYZ(i, c.r, c.g, c.b);
  }
  cor.needsUpdate = true;
}
function criarCeu(scene) {
  CEU_GEO = new THREE.SphereGeometry(160, 32, 16);
  CEU_GEO.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(CEU_GEO.attributes.position.count * 3), 3));
  pintarCeu(TEMAS.patio.ceu.map(c => new THREE.Color(c)));
  const ceu = new THREE.Mesh(CEU_GEO, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  ceu.renderOrder = -1; scene.add(ceu);
  const sol = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c4, fog: false }));
  sol.position.set(-50, 38, -135); scene.add(sol);
  const nuvemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, fog: false, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const n = new THREE.Group();
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 4, 12, 8), nuvemMat); s.position.set(k * 5 - 10, Math.random() * 3, Math.random() * 3); s.scale.y = 0.6; n.add(s); }
    n.position.set((Math.random() - 0.5) * 220, 38 + Math.random() * 25, -105 - Math.random() * 40); fundir(n);
    scene.add(n);
  }
  return ceu;
}

// ---------- prédios (com versão "selva" para Manaus) ----------
function criarPredio(lado) {
  const w = 6 + Math.random() * 5, h = 7 + Math.random() * 17, d = 6 + Math.random() * 4;
  const tex = FACHADAS[(Math.random() * FACHADAS.length) | 0];
  const t1 = tex.clone(); t1.needsUpdate = true; t1.repeat.set(Math.max(1, Math.round(d / 8)), h / 12);
  const t2 = tex.clone(); t2.needsUpdate = true; t2.repeat.set(Math.max(1, Math.round(w / 8)), h / 12);
  const mLado = new THREE.MeshStandardMaterial({ map: t1, roughness: 0.85 });
  const mFrente = new THREE.MeshStandardMaterial({ map: t2, roughness: 0.85 });
  const mTopo = new THREE.MeshStandardMaterial({ color: 0x8c857a, roughness: 0.9 });
  const mPlat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.8 });
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mLado, mLado, mTopo, mTopo, mFrente, mFrente]);
  corpo.position.y = h / 2; corpo.castShadow = false; corpo.receiveShadow = true; g.add(corpo);
  g.add(caixa(w + 0.3, 0.5, d + 0.3, mPlat, 0, h + 0.25, 0));
  if (Math.random() < 0.5) {
    const cx = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.4, 14), M.caixaDagua);
    cx.position.set((Math.random() - 0.5) * w * 0.5, h + 1.2, (Math.random() - 0.5) * d * 0.5); cx.castShadow = true; g.add(cx);
  }
  for (let i = 0; i < 2; i++) if (Math.random() < 0.6) g.add(caixa(0.9, 0.6, 0.7, M.arCond, (Math.random() - 0.5) * w * 0.6, h + 0.6, (Math.random() - 0.5) * d * 0.6));
  if (Math.random() < 0.55) {
    const toldo = caixa(0.9, 0.12, d * 0.7, M.toldo[(Math.random() * 4) | 0], -lado * (w / 2 + 0.4), 3.2, 0);
    toldo.rotation.z = lado * 0.35; g.add(toldo);
  }
  if (Math.random() < 0.08) {                         // easter egg (ideia do chat): pepino espiando numa janela
    const p = new THREE.Mesh(G.pepino, M.pepino); p.scale.setScalar(2.4);
    p.position.set(-lado * (w / 2 + 0.3), 4 + Math.floor(Math.random() * Math.max(1, (h - 6) / 3)) * 3, (Math.random() - 0.5) * d * 0.5);
    p.rotation.set(0.3, 0, lado * 0.5); g.add(p);
  }
  fundir(g);
  const slot = new THREE.Group(); slot.add(g);
  const selva = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = criarArvore('amazonica'); a.scale.setScalar(1.4 + Math.random() * 0.6); a.position.set((Math.random() - 0.5) * w, 0, (Math.random() - 0.5) * d); selva.add(a); }
  selva.visible = false; slot.add(selva);
  slot.userData = { largura: w, prof: d, h, lado, predio: g, selva, mLado, mFrente, t1, t2 };
  return slot;
}
function temaPredio(slot, tema) {
  const T = TEMAS[tema], u = slot.userData;
  const esconde = T.selva || (T.mar && u.lado > 0);
  u.predio.visible = !esconde; u.selva.visible = !!T.selva;
  if (esconde) return;
  const lista = fachadasDoTema(tema), tex = lista[(Math.random() * lista.length) | 0];
  const ry = T.baixo ? u.h / 24 : u.h / 12;
  for (const [m, rx, velho] of [[u.mLado, Math.max(1, Math.round(u.prof / 8)), 't1'], [u.mFrente, Math.max(1, Math.round(u.largura / 8)), 't2']]) {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    u[velho].dispose(); u[velho] = t; m.map = t; m.needsUpdate = true;
  }
  u.predio.scale.y = T.baixo ? 0.5 : 1;
}

// ---------- árvores (uma de cada tipo por vaga; aparece a da região) ----------
let geoFolha = null;
function criarPalmeira() {
  if (!geoFolha) {
    const segs = 12, pos = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, x = t * 2.6, y = 0.6 * t - 1.3 * t * t, w = 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02;
      pos.push(x, y - 0.06, -w, x, y + 0.05, 0, x, y - 0.06, w);
      if (i < segs) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
    }
    geoFolha = new THREE.BufferGeometry(); geoFolha.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geoFolha.setIndex(idx); geoFolha.computeVertexNormals();
  }
  const g = new THREE.Group();
  const alt = 5 + Math.random() * 2.5, curva = (Math.random() - 0.5) * 1.2;
  const pts = [V3(0, 0, 0), V3(curva * 0.3, alt * 0.35, 0), V3(curva * 0.8, alt * 0.7, 0), V3(curva, alt, 0)];
  const tronco = new THREE.Mesh(tuboAfunilado(pts, 0.26, 0.16, 12, 8), M.tronco); tronco.castShadow = true; g.add(tronco);
  const copa = new THREE.Group(); copa.position.copy(pts[3]); g.add(copa);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(geoFolha, M.folha); f.rotation.y = i / 8 * Math.PI * 2 + Math.random() * 0.3; f.rotation.z = 0.15 + Math.random() * 0.25; f.castShadow = true; copa.add(f);
  }
  const cocos = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), M.tronco); cocos.position.y = -0.15; cocos.castShadow = true; copa.add(cocos);
  return fundir(g);
}
const MAT_ARV = {
  ipeRosa: new THREE.MeshStandardMaterial({ color: 0xe85aa8, roughness: 0.8 }),
  ipeAmarelo: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.8 }),
  copa: new THREE.MeshStandardMaterial({ color: 0x4f9a3a, roughness: 0.85 }),
  selva: new THREE.MeshStandardMaterial({ color: 0x23662a, roughness: 0.85 }),
  pinho: new THREE.MeshStandardMaterial({ color: 0x2b5d3b, roughness: 0.85 }),
  neve: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
};
const MAT_LUZES = ['#ff4040', '#ffd740', '#40c4ff', '#69f0ae'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 }));
function criarArvore(tipo) {
  if (tipo === 'palmeira') return criarPalmeira();
  if (tipo === 'comida') return criarComidaGigante();
  if (tipo === 'paodequeijo') return criarPaoDeQueijo();
  const g = new THREE.Group();
  if (tipo === 'natalina') {                            // pinheiro de Natal com luzinhas e estrela
    g.add(caixa(0.3, 1.0, 0.3, M.tronco, 0, 0.5, 0));
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.9 - i * 0.42, 1.7, 12), MAT_ARV.pinho); c.position.y = 1.5 + i * 1.0; c.castShadow = true; g.add(c); }
    for (let i = 0; i < 22; i++) { const h = 1.0 + Math.random() * 3.6, r = (1.9 - (h - 1) * 0.42) * 0.85 * Math.max(0.2, 1 - (h - 1) / 4.4), a = Math.random() * 6.28; const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), MAT_LUZES[i % 4]); l.position.set(Math.cos(a) * r, h, Math.sin(a) * r); g.add(l); }
    const est = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), MAT_LUZES[1]); est.position.y = 5.5; g.add(est);
    return fundir(g);
  }
  if (tipo === 'pinheiro') {
    g.add(caixa(0.3, 1.2, 0.3, M.tronco, 0, 0.6, 0));
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 - i * 0.4, 1.8, 10), MAT_ARV.pinho); c.position.y = 1.6 + i * 1.1; c.castShadow = true; g.add(c);
      const n = new THREE.Mesh(new THREE.ConeGeometry(0.75 - i * 0.2, 0.7, 10), MAT_ARV.neve); n.position.y = 2.15 + i * 1.1; g.add(n);
    }
    return fundir(g);
  }
  const alt = tipo === 'amazonica' ? 7 + Math.random() * 3 : 3 + Math.random() * 1.5;
  const tronco = new THREE.Mesh(tuboAfunilado([V3(0, 0, 0), V3(0.2, alt * 0.5, 0), V3(-0.1, alt, 0)], tipo === 'amazonica' ? 0.4 : 0.22, 0.12, 8, 7), M.tronco); tronco.castShadow = true; g.add(tronco);
  const mat = tipo === 'ipe' ? (Math.random() < 0.5 ? MAT_ARV.ipeRosa : MAT_ARV.ipeAmarelo) : tipo === 'amazonica' ? MAT_ARV.selva : MAT_ARV.copa;
  const n = tipo === 'amazonica' ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const r = (tipo === 'amazonica' ? 1.6 : 1.1) * (0.7 + Math.random() * 0.5);
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    s.position.set((Math.random() - 0.5) * r * 2, alt + (Math.random() - 0.3) * r, (Math.random() - 0.5) * r * 2); s.castShadow = true; g.add(s);
  }
  return fundir(g);
}
const TIPOS_ARVORE = ['palmeira', 'ipe', 'arvore', 'amazonica', 'pinheiro', 'natalina', 'comida', 'paodequeijo'];
function temaArvore(slot, tema) {
  let a = TEMAS[tema].arvore;
  if (tema === 'minas' && (slot.userData.r === undefined ? (slot.userData.r = Math.random()) : slot.userData.r) < 0.28) a = 'paodequeijo';   // pão de queijo gigante (ideia do chat)
  for (const c of slot.children) c.visible = c.userData.tipo === a;
}

// ---------- marcos de cada região (no horizonte, sem neblina) ----------
function criarMarcos(scene) {
  const semNevoa = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, fog: false });
  const m = {};
  const add = (nome, g) => { g.visible = false; g.position.z = -150; scene.add(g); m[nome] = g; };
  { // Brasília: as duas torres e as duas cúpulas
    const g = new THREE.Group(), br = semNevoa(0xf2f2ee);
    for (const x of [-2.2, 2.2]) { const t = new THREE.Mesh(new THREE.BoxGeometry(3.6, 34, 7), br); t.position.set(x, 17, 0); g.add(t); }
    const ponte = new THREE.Mesh(new THREE.BoxGeometry(8, 2.5, 7), br); ponte.position.y = 24; g.add(ponte);
    const base = new THREE.Mesh(new THREE.BoxGeometry(70, 4, 14), br); base.position.y = 2; g.add(base);
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), br); cupula.position.set(-22, 4, 0); g.add(cupula);
    const tigela = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), br); tigela.position.set(22, 13, 0); g.add(tigela);
    // Catedral (coroa de colunas curvas) e o espelho d'água — Brasília mais parecida com a real
    const cat = new THREE.Group();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const c = new THREE.Mesh(tuboAfunilado([V3(Math.cos(a) * 7, 0, Math.sin(a) * 7), V3(Math.cos(a) * 3, 9, Math.sin(a) * 3), V3(Math.cos(a) * 5, 17, Math.sin(a) * 5)], 0.9, 0.4, 10, 6), br); cat.add(c); }
    const vidro = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.5, 14, 16), new THREE.MeshStandardMaterial({ color: 0x6fa8d6, transparent: true, opacity: 0.6, fog: false })); vidro.position.y = 6; cat.add(vidro);
    cat.position.set(-48, 0, 10); g.add(cat);
    const espelho = new THREE.Mesh(new THREE.BoxGeometry(60, 0.4, 10), semNevoa(0x5aa0d8)); espelho.position.set(0, 0.2, 12); g.add(espelho);
    add('congresso', g);
  }
  { // Porto Alegre: a chaminé da usina na beira do rio
    const g = new THREE.Group(), tij = semNevoa(0xb0533a);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 42, 16), tij); ch.position.y = 21; g.add(ch);
    const pr = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 12), tij); pr.position.set(14, 6, 0); g.add(pr);
    const tel = new THREE.Mesh(new THREE.BoxGeometry(27, 1.5, 13), semNevoa(0x7a3324)); tel.position.set(14, 12.5, 0); g.add(tel);
    add('gasometro', g);
  }
  { // Vitória: morro com o convento branco lá em cima
    const g = new THREE.Group();
    const morro = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), semNevoa(0x3f8f3a)); morro.scale.y = 0.9; g.add(morro);
    const ig = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 6), semNevoa(0xffffff)); ig.position.y = 29; g.add(ig);
    const torre = new THREE.Mesh(new THREE.BoxGeometry(2.5, 10, 2.5), semNevoa(0xffffff)); torre.position.set(3, 33, 0); g.add(torre);
    const tel = new THREE.Mesh(new THREE.ConeGeometry(6, 3, 4), semNevoa(0xc0622b)); tel.rotation.y = Math.PI / 4; tel.position.y = 33.5; g.add(tel);
    // Terceira Ponte (ideia do chat): tabuleiro longo com arco por baixo
    const ponte = new THREE.Group(), conc = semNevoa(0xd8d4cc);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(120, 2, 6), conc); tab.position.y = 22; ponte.add(tab);
    for (let i = -4; i <= 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.5, 22 - Math.abs(i) * 1.8, 4), conc); p.position.set(i * 13, (22 - Math.abs(i) * 1.8) / 2 + Math.abs(i) * 1.8 - 1, 0); ponte.add(p); }
    const arco = new THREE.Mesh(new THREE.TorusGeometry(26, 1.2, 8, 30, Math.PI), conc); arco.position.y = -4; ponte.add(arco);
    ponte.position.set(40, 0, 25); ponte.rotation.y = -0.25; g.add(ponte);
    add('penha', g);
  }
  { // Minas: serras + igreja barroca de duas torres
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(20 + Math.random() * 12, 22 + Math.random() * 14, 8), semNevoa(i % 2 ? 0x4f7f3a : 0x5f8f45)); s.position.set(-70 + i * 28, 10, -10 - Math.random() * 10); g.add(s); }
    const ig = new THREE.Group(), br = semNevoa(0xfffaf0), az = semNevoa(0x1e5aa8);
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(12, 10, 8), br); corpo.position.y = 5; ig.add(corpo);
    for (const x of [-5, 5]) { const t = new THREE.Mesh(new THREE.BoxGeometry(3.4, 16, 3.4), br); t.position.set(x, 8, 2); ig.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.5, 8), az); c.position.set(x, 17.7, 2); ig.add(c); }
    const front = new THREE.Mesh(new THREE.ConeGeometry(6.5, 4, 3), br); front.position.set(0, 11.5, 3.5); ig.add(front);
    ig.position.set(0, 0, 20); g.add(ig);
    add('serra', g);
  }
  { // Manaus: teatro rosa com a cúpula colorida
    const g = new THREE.Group();
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 16), semNevoa(0xf0a6b6)); corpo.position.y = 6; g.add(corpo);
    for (let i = 0; i < 6; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 8, 8), semNevoa(0xffffff)); col.position.set(-7.5 + i * 3, 4, 8.2); g.add(col); }
    const texCupula = canvasTex(256, 128, (gg, w, h) => { const c = ['#1b8f3a', '#f2c230', '#2156b8']; for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -8 : 0; x < w; x += 16) { gg.fillStyle = c[((x + y) / 4 | 0) % 3]; gg.beginPath(); gg.arc(x + 8, y + 6, 8, 0, 7); gg.fill(); } });
    const cup = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: texCupula, fog: false, roughness: 0.5 })); cup.position.y = 14; g.add(cup);
    const tambor = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 3, 24), semNevoa(0xf7e9c8)); tambor.position.y = 13.2; g.add(tambor);
    add('teatro', g);
  }
  { // Rio: Pão de Açúcar (dois morros arredondados + bondinho)
    const g = new THREE.Group(), verde = semNevoa(0x3d7a3a), pedra = semNevoa(0x6f7a6a);
    const m1 = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 12), pedra); m1.scale.set(0.8, 1.9, 0.8); m1.position.set(18, 0, 0); g.add(m1);
    const m2 = new THREE.Mesh(new THREE.SphereGeometry(13, 20, 12), verde); m2.scale.set(1, 1.2, 1); m2.position.set(-14, 0, 6); g.add(m2);
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 36, 4), semNevoa(0x333333)); cabo.rotation.z = Math.PI / 2 - 0.42; cabo.position.set(2, 22, 3); g.add(cabo);
    const bonde = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 1.6), semNevoa(0xff7a1a)); bonde.position.set(4, 21, 3); g.add(bonde);
    add('paodeacucar', g);
  }
  { // gelo: icebergs
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) { const ic = new THREE.Mesh(new THREE.IcosahedronGeometry(10 + Math.random() * 10, 0), semNevoa(i % 2 ? 0xe9f4ff : 0xbfe0ff)); ic.position.set(-60 + i * 30, 5, -Math.random() * 15); ic.scale.y = 1.3; g.add(ic); }
    add('iceberg', g);
  }
  return m;
}

// ---------- mar de Vitória (lado direito) ----------
TEX.mar = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#1f8fd6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { g.strokeStyle = '#ffffff55'; g.lineWidth = 2; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 4, x + 16, y); g.stroke(); }
}, 10, 30);
function criarMar(scene) {
  const g = new THREE.Group();
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(160, COMP_CHAO), new THREE.MeshStandardMaterial({ map: TEX.mar, roughness: 0.25, metalness: 0.1 }));
  mar.rotation.x = -Math.PI / 2; mar.position.set(95, 0.04, -COMP_CHAO / 2 + 15); g.add(mar);
  const areia = new THREE.Mesh(new THREE.PlaneGeometry(6, COMP_CHAO), new THREE.MeshStandardMaterial({ color: 0xf0dca6, roughness: 1 }));
  areia.rotation.x = -Math.PI / 2; areia.position.set(14, 0.05, -COMP_CHAO / 2 + 15); areia.receiveShadow = true; g.add(areia);
  g.visible = false; scene.add(g);
  return g;
}
// ---------- neve caindo (Mundo do Gelo) ----------
function criarNeve(scene) {
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 20; pos[i * 3 + 2] = -Math.random() * 60 + 8; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.9 }));
  p.visible = false; p.frustumCulled = false; scene.add(p);
  return p;
}

function criarCenario(scene) {
  const enfeites = [];
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(LARG_LEITO, COMP_CHAO), new THREE.MeshStandardMaterial({ map: TEX.trilhos, roughness: 0.95 }));
  chao.rotation.x = -Math.PI / 2; chao.position.z = -COMP_CHAO / 2 + 15; chao.receiveShadow = true; scene.add(chao);
  const matGrama = new THREE.MeshStandardMaterial({ map: TEX.grama, roughness: 1 });
  const matCalcada = new THREE.MeshStandardMaterial({ map: TEX.calcada, roughness: 0.95 });
  for (const lado of [-1, 1]) {
    const cal = new THREE.Mesh(new THREE.PlaneGeometry(6, COMP_CHAO), matCalcada);
    cal.rotation.x = -Math.PI / 2; cal.position.set(lado * (LARG_LEITO / 2 + 3), 0.01, chao.position.z); cal.receiveShadow = true; scene.add(cal);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, COMP_CHAO), matGrama);
    gr.rotation.x = -Math.PI / 2; gr.position.set(lado * (LARG_LEITO / 2 + 6 + 30), 0, chao.position.z); gr.receiveShadow = true; scene.add(gr);
  }
  for (let i = 0; i < 26; i++) for (const lado of [-1, 1]) {
    const g = new THREE.Group();
    g.add(caixa(0.22, 6.5, 0.22, M.poste, 0, 3.25, 0));
    g.add(caixa(1.6, 0.14, 0.14, M.poste, -lado * 0.6, 6.1, 0));
    g.position.set(lado * 5.2, 0, -i * 10); fundir(g); scene.add(g); enfeites.push({ o: g, passo: 260, tipo: 'poste' });
  }
  for (let i = 0; i < 20; i++) for (const lado of [-1, 1]) {
    const mat = new THREE.MeshStandardMaterial({ map: (i === 9 && lado > 0) ? TEX_IRINEU : GRAFITES[(i + (lado > 0 ? 3 : 0)) % GRAFITES.length], roughness: 0.9 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.7, 13), [mat, mat, M.concreto, M.concreto, M.concreto, M.concreto]);
    m.position.set(lado * 6.6, 0.85, -i * 13); m.castShadow = m.receiveShadow = true;
    scene.add(m); enfeites.push({ o: m, passo: 260, tipo: 'muro' });
  }
  for (let i = 0; i < 16; i++) for (const lado of [-1, 1]) {
    const slot = new THREE.Group();
    for (const t of TIPOS_ARVORE) { const a = criarArvore(t); a.userData.tipo = t; slot.add(a); }
    temaArvore(slot, 'patio');
    slot.position.set(lado * (8.6 + Math.random() * 1.2), 0, -i * 16.25 - Math.random() * 6);
    scene.add(slot); enfeites.push({ o: slot, passo: 260, tipo: 'arvore' });
  }
  for (const lado of [-1, 1]) {
    let z = 10;
    while (z > -250) {
      const p = criarPredio(lado);
      const w = p.userData.largura, d = p.userData.prof;
      p.position.set(lado * (12 + w / 2 + Math.random() * 2), 0, z - d / 2);
      scene.add(p); enfeites.push({ o: p, passo: 260, tipo: 'predio' });
      z -= d + 0.5 + Math.random() * 2;
    }
  }
  return { chao, enfeites, matGrama, matCalcada, marcos: criarMarcos(scene), mar: criarMar(scene), neve: criarNeve(scene) };
}
function temaEnfeite(e, tema) {
  if (e.tipo === 'predio') temaPredio(e.o, tema);
  else if (e.tipo === 'arvore') temaArvore(e.o, tema);
}

// =====================================================================
//  OBJETOS NOVOS
// =====================================================================
function texLadoMetro() {                              // metrô com passageiros nas janelas
  return canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e2e6ec'); gr.addColorStop(1, '#a9b1bb');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1565c0'; g.fillRect(0, h * 0.7, w, h * 0.1); g.fillStyle = '#ff7a1a'; g.fillRect(0, h * 0.8, w, h * 0.04);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, h * 0.9, w, h * 0.1);
    const peles = ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'], roupas = ['#e53935', '#43a047', '#1e88e5', '#fdd835', '#8e24aa', '#fb8c00', '#212121'];
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 140; g.fillStyle = '#9fc4e0'; g.fillRect(x, h * 0.14, 110, h * 0.46);
      for (let p = 0; p < 2; p++) if (Math.random() < 0.85) {
        const px = x + 22 + p * 55 + Math.random() * 10, py = h * 0.6;
        g.fillStyle = roupas[(Math.random() * roupas.length) | 0]; g.beginPath(); g.ellipse(px, py, 22, 26, 0, Math.PI, 0); g.fill();
        g.fillStyle = peles[(Math.random() * peles.length) | 0]; g.beginPath(); g.arc(px, py - 40, 15, 0, 7); g.fill();
        g.fillStyle = '#2b1b10'; g.beginPath(); g.arc(px, py - 46, 14, Math.PI, 0); g.fill();
      }
      g.fillStyle = '#ffffff40'; g.fillRect(x + 6, h * 0.16, 18, h * 0.42);
      g.strokeStyle = '#55606c'; g.lineWidth = 5; g.strokeRect(x, h * 0.14, 110, h * 0.46);
    }
  });
}
function texLadoExpresso() {                           // ônibus de viagem (versão própria, sem marca)
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b2a40'; g.fillRect(0, h * 0.16, w, h * 0.32);
    for (const [cor, dy] of [['#1e88e5', 0], ['#2fae66', 26]]) {
      g.fillStyle = cor; g.beginPath(); g.moveTo(w * 0.15, h * 0.95 - dy); g.lineTo(w * 0.45, h * 0.55 - dy); g.lineTo(w, h * 0.55 - dy); g.lineTo(w, h * 0.66 - dy); g.lineTo(w * 0.48, h * 0.66 - dy); g.lineTo(w * 0.24, h * 0.95 - dy); g.fill();
    }
    g.fillStyle = '#1b2a40'; g.font = 'italic 900 40px system-ui,sans-serif'; g.fillText('EXPRESSO OPEPI', 40, h * 0.8);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, h * 0.92, w, h * 0.08);
  });
}
const MAT_METRO = (() => { const l = new THREE.MeshStandardMaterial({ map: texLadoMetro(), roughness: 0.35, metalness: 0.35 }), f = new THREE.MeshStandardMaterial({ map: texFrente('#c9ced6'), roughness: 0.4 }); return [l, l, M.teto, M.roda, f, f]; })();
const MAT_EXPRESSO = (() => { const l = new THREE.MeshStandardMaterial({ map: texLadoExpresso(), roughness: 0.4 }), f = new THREE.MeshStandardMaterial({ map: texFrente('#1e88e5'), roughness: 0.4 }); return [l, l, M.teto, M.roda, f, f]; })();

G.onibusCorpo = new THREE.BoxGeometry(2.4, 2.9, 11.5);
G.roda = new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16); G.roda.rotateZ(Math.PI / 2);
function criarOnibusMalha() {                          // ônibus parado nos trilhos (obstáculo)
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(G.onibusCorpo, MAT_EXPRESSO); corpo.position.y = 0.45 + 1.45; corpo.castShadow = corpo.receiveShadow = true; g.add(corpo);
  for (const z of [-4, 3.6]) for (const x of [-1.1, 1.1]) { const r = new THREE.Mesh(G.roda, M.roda); r.position.set(x, 0.5, z); g.add(r); }
  for (const x of [-0.8, 0.8]) { const f = new THREE.Mesh(G.farol, M.farolApagado); f.position.set(x, 0.9, 5.76); g.add(f); }
  return fundir(g);
}

const COMP_TUNEL = 40;
function criarTunelMalha() {                           // túnel por cima dos 3 trilhos (cenário, sem colisão)
  const g = new THREE.Group();
  const conc = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.95 });
  const escuro = new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 1 });
  for (const x of [-5.9, 5.9]) g.add(caixa(0.6, 7.4, COMP_TUNEL, escuro, x, 3.7, 0));
  g.add(caixa(12.4, 0.7, COMP_TUNEL, escuro, 0, 7.55, 0));
  const s = new THREE.Shape(); s.moveTo(-8, 0); s.lineTo(8, 0); s.lineTo(8, 10); s.lineTo(-8, 10); s.lineTo(-8, 0);
  const furo = new THREE.Path(); furo.moveTo(-5.6, 0); furo.lineTo(5.6, 0); furo.lineTo(5.6, 6.2); furo.absarc(0, 6.2, 5.6, 0, Math.PI, false); furo.lineTo(-5.6, 0);
  s.holes.push(furo);
  const fachada = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), conc); fachada.position.z = COMP_TUNEL / 2 - 0.5; fachada.castShadow = true; g.add(fachada);
  g.add(caixa(16.2, 0.6, 1.1, M.laranja, 0, 9.4, COMP_TUNEL / 2));
  for (let z = -COMP_TUNEL / 2 + 3; z < COMP_TUNEL / 2; z += 6) for (const x of [-5.5, 5.5]) { const l = caixa(0.15, 0.3, 1.2, M.farol, x, 5.2, z); l.castShadow = false; g.add(l); }
  return fundir(g);
}

const TEX_LEITE = canvasTex(128, 192, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e5aa8'; g.fillRect(0, 0, w, 36);
  g.fillStyle = '#111'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(Math.random() * w, 60 + Math.random() * 120, 10 + Math.random() * 10, 7, Math.random(), 0, 7); g.fill(); }
  g.fillStyle = '#1e5aa8'; g.font = '900 30px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('LEITE', w / 2, 120);
});
const MAT_LEITE = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, emissive: 0x333333 });
const MAT_CAIXA_LEITE = [M.concreto, M.concreto, new THREE.MeshStandardMaterial({ color: 0xffffff }), M.concreto, new THREE.MeshStandardMaterial({ map: TEX_LEITE }), new THREE.MeshStandardMaterial({ map: TEX_LEITE })];
function criarLeiteMalha() {                           // poça de leite + caixinhas (faz escorregar mais rápido)
  const g = new THREE.Group();
  const poca = new THREE.Mesh(new THREE.CircleGeometry(1, 24), MAT_LEITE); poca.rotation.x = -Math.PI / 2; poca.scale.set(1.0, 1.6, 1); poca.position.y = 0.03; g.add(poca);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.25 + Math.random() * 0.2, 12), MAT_LEITE); b.rotation.x = -Math.PI / 2; b.position.set((Math.random() - 0.5) * 2, 0.031, (Math.random() - 0.5) * 2.6); g.add(b); }
  const cx = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.35), MAT_CAIXA_LEITE); cx.position.set(0.85, 0.27, 0.9); cx.rotation.y = 0.4; cx.castShadow = true; g.add(cx);
  const cx2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.35), MAT_CAIXA_LEITE); cx2.position.set(-0.7, 0.17, -0.5); cx2.rotation.set(Math.PI / 2, 0, 0.8); cx2.castShadow = true; g.add(cx2);
  return g;
}

function criarBueiroMalha() {                          // bueiro (de onde o Bandola sai de surpresa)
  const g = new THREE.Group();
  const tex = canvasTex(128, 128, (gg) => { gg.fillStyle = '#3a3c40'; gg.beginPath(); gg.arc(64, 64, 62, 0, 7); gg.fill(); gg.strokeStyle = '#55585e'; gg.lineWidth = 5; for (let i = 20; i < 110; i += 16) { gg.beginPath(); gg.moveTo(i, 16); gg.lineTo(i, 112); gg.stroke(); } });
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 24), [M.metal, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), M.metal]); tampa.position.y = 0.04; g.add(tampa);
  const buraco = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshBasicMaterial({ color: 0x050505 })); buraco.rotation.x = -Math.PI / 2; buraco.position.y = 0.02; g.add(buraco);
  g.userData.tampa = tampa;
  return g;
}
