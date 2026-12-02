'use strict';
// =====================================================================
//  NOVIDADES v05 (2ª leitura do chat + mecânicas sugeridas pelo Claude)
//  Modelos: advogado, engenheiro, Papai Noel, pet pepino, galinha, caça,
//  carrinho de linha do Bandola, corrimão, pão de queijo gigante,
//  comidas gigantes, presente, trenó, corações, chuva e noite.
// =====================================================================
const MN = {
  pele: new THREE.MeshStandardMaterial({ color: 0xe0a47c, roughness: 0.6 }),
  pele2: new THREE.MeshStandardMaterial({ color: 0x9a6440, roughness: 0.6 }),
  terno: new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.7 }),
  camisa: new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6 }),
  gravata: new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.5 }),
  colete: new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.5, emissive: 0x401800 }),
  faixaRefl: new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.2, metalness: 0.6 }),
  capacete: new THREE.MeshStandardMaterial({ color: 0xffd600, roughness: 0.35 }),
  jeans: new THREE.MeshStandardMaterial({ color: 0x2d4a7a, roughness: 0.85 }),
  preto: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5 }),
  marrom: new THREE.MeshStandardMaterial({ color: 0x5d3a1a, roughness: 0.6 }),
  branco: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
  vermelho: new THREE.MeshStandardMaterial({ color: 0xd32020, roughness: 0.55 }),
  ouro: new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.3, metalness: 0.6, emissive: 0x4a3000 }),
  verdeEsc: new THREE.MeshStandardMaterial({ color: 0x1f6b33, roughness: 0.6 }),
  cinzaJato: new THREE.MeshStandardMaterial({ color: 0x8a939c, roughness: 0.45, metalness: 0.5 }),
  madeira: new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: 0.4, metalness: 0.6 }),
  laranja: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 }),
  pao: new THREE.MeshStandardMaterial({ color: 0xe8b55a, roughness: 0.75 }),
  pao2: new THREE.MeshStandardMaterial({ color: 0xf6d58f, roughness: 0.8 }),
};

// ---------- pessoas simples (advogado, engenheiro, Papai Noel) — braços abertos para abraçar ----------
function criarNPC(tipo) {
  const g = new THREE.Group();
  const roupa = tipo === 'advogado' ? MN.terno : tipo === 'noel' ? MN.vermelho : MN.colete;
  const calca = tipo === 'advogado' ? MN.terno : tipo === 'noel' ? MN.vermelho : MN.jeans;
  const pele = tipo === 'engenheiro' ? MN.pele2 : MN.pele;
  for (const l of [1, -1]) {
    const perna = malha(new THREE.CylinderGeometry(0.1, 0.09, 0.75, 12), calca); perna.position.set(l * 0.12, 0.42, 0); g.add(perna);
    const sap = malha(elipsoide(0.09, 0.06, 0.16), MN.preto); sap.position.set(l * 0.12, 0.05, 0.05); g.add(sap);
  }
  const corpo = malha(new THREE.CylinderGeometry(0.24, 0.27, 0.62, 18), roupa); corpo.position.y = 1.1; corpo.scale.z = 0.75; g.add(corpo);
  if (tipo === 'advogado') {
    const cam = malha(new THREE.BoxGeometry(0.14, 0.4, 0.05), MN.camisa); cam.position.set(0, 1.18, 0.19); g.add(cam);
    const gr = malha(new THREE.BoxGeometry(0.05, 0.3, 0.03), MN.gravata); gr.position.set(0, 1.15, 0.22); g.add(gr);
    const pasta = malha(caixaRedonda(0.35, 0.26, 0.08, 0.02), MN.marrom); pasta.position.set(0.42, 0.7, 0.05); g.add(pasta);
  } else if (tipo === 'engenheiro') {
    for (const y of [1.0, 1.2]) { const f = malha(new THREE.CylinderGeometry(0.255, 0.27, 0.04, 18), MN.faixaRefl); f.position.y = y; f.scale.z = 0.76; g.add(f); }
  } else {
    const cinto = malha(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 18), MN.preto); cinto.position.y = 0.95; cinto.scale.z = 0.78; g.add(cinto);
    const fiv = malha(new THREE.BoxGeometry(0.1, 0.08, 0.02), MN.ouro); fiv.position.set(0, 0.95, 0.22); g.add(fiv);
    const barraB = malha(new THREE.TorusGeometry(0.25, 0.04, 8, 20), MN.branco); barraB.rotation.x = Math.PI / 2; barraB.position.y = 0.8; barraB.scale.y = 0.78; g.add(barraB);
  }
  const cab = new THREE.Group(); cab.position.y = 1.62; g.add(cab);
  cab.add(malha(new THREE.SphereGeometry(0.22, 20, 16), pele));
  const nariz = malha(new THREE.SphereGeometry(0.05, 10, 8), pele); nariz.position.set(0, -0.01, 0.22); cab.add(nariz);
  for (const l of [1, -1]) {
    const o = malha(new THREE.SphereGeometry(0.035, 10, 8), MN.branco); o.position.set(l * 0.075, 0.05, 0.19); cab.add(o);
    const p = malha(new THREE.SphereGeometry(0.018, 8, 6), MN.preto); p.position.set(l * 0.075, 0.05, 0.222); cab.add(p);
  }
  const boca = malha(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), MN.preto); boca.rotation.z = Math.PI; boca.position.set(0, -0.07, 0.2); cab.add(boca);
  if (tipo === 'advogado') { const c = malha(new THREE.SphereGeometry(0.23, 18, 10, 0, Math.PI * 2, 0, 1.2), MN.preto); c.rotation.x = -0.3; cab.add(c); const ocl = malha(new THREE.TorusGeometry(0.045, 0.008, 6, 16), MN.preto); ocl.position.set(0.075, 0.05, 0.2); cab.add(ocl); const ocl2 = ocl.clone(); ocl2.position.x = -0.075; cab.add(ocl2); }
  if (tipo === 'engenheiro') { const cap = malha(new THREE.SphereGeometry(0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), MN.capacete); cap.position.y = 0.04; cab.add(cap); const aba = malha(new THREE.CylinderGeometry(0.3, 0.3, 0.025, 20), MN.capacete); aba.position.set(0, 0.04, 0.04); cab.add(aba); }
  if (tipo === 'noel') {
    const barba = malha(elipsoide(0.2, 0.2, 0.14), MN.branco); barba.position.set(0, -0.15, 0.1); cab.add(barba);
    const gorro = malha(new THREE.ConeGeometry(0.21, 0.42, 16), MN.vermelho); gorro.position.set(0, 0.3, -0.03); gorro.rotation.x = -0.4; cab.add(gorro);
    const borda = malha(new THREE.TorusGeometry(0.2, 0.045, 8, 20), MN.branco); borda.rotation.x = Math.PI / 2; borda.position.y = 0.13; cab.add(borda);
    const pomp = malha(new THREE.SphereGeometry(0.06, 10, 8), MN.branco); pomp.position.set(0, 0.48, -0.2); cab.add(pomp);
  }
  // braços abertos (vão abraçar o Opepi)
  const bracos = [];
  for (const l of [1, -1]) {
    const b = new THREE.Group(); b.position.set(l * 0.3, 1.35, 0); b.rotation.z = l * 1.25; g.add(b);
    const m = malha(new THREE.CylinderGeometry(0.07, 0.06, 0.55, 10), roupa); m.position.y = -0.27; b.add(m);
    const mao = malha(new THREE.SphereGeometry(0.07, 10, 8), tipo === 'noel' ? MN.branco : pele); mao.position.y = -0.56; b.add(mao);
    bracos.push(b);
  }
  fundir(g);
  g.userData.bracos = bracos;
  return g;
}

// ---------- pet pepino do Opepi (corre do lado) ----------
function criarPetPepino() {
  const g = new THREE.Group();
  const corpo = malha(G.pepino, M.pepino); corpo.rotation.z = -0.5; corpo.scale.setScalar(1.3); corpo.position.y = 0.45; g.add(corpo);
  for (const l of [1, -1]) {
    const o = malha(new THREE.SphereGeometry(0.06, 10, 8), MN.branco); o.position.set(l * 0.07, 0.62, 0.17); g.add(o);
    const p = malha(new THREE.SphereGeometry(0.03, 8, 6), MN.preto); p.position.set(l * 0.07, 0.62, 0.22); g.add(p);
    const pe = malha(elipsoide(0.05, 0.03, 0.08), MN.verdeEsc); pe.position.set(l * 0.08, 0.04, 0.02); g.add(pe);
  }
  const sorriso = malha(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI), MN.preto); sorriso.rotation.z = Math.PI; sorriso.position.set(0, 0.52, 0.2); g.add(sorriso);
  return g;
}

// ---------- galinha voadora e caça (passam no céu) ----------
function criarGalinha() {
  const g = new THREE.Group();
  g.add(malha(elipsoide(0.5, 0.42, 0.6), MN.branco));
  const cab = malha(new THREE.SphereGeometry(0.28, 14, 10), MN.branco); cab.position.set(0, 0.45, 0.45); g.add(cab);
  const crista = malha(elipsoide(0.06, 0.14, 0.14), MN.vermelho); crista.position.set(0, 0.75, 0.45); g.add(crista);
  const bico = malha(new THREE.ConeGeometry(0.08, 0.2, 8), MN.laranja); bico.rotation.x = Math.PI / 2; bico.position.set(0, 0.42, 0.78); g.add(bico);
  const asas = [];
  for (const l of [1, -1]) { const a = new THREE.Group(); a.position.set(l * 0.45, 0.1, 0); const m = malha(elipsoide(0.5, 0.08, 0.32), MN.branco); m.position.x = l * 0.45; a.add(m); g.add(a); asas.push(a); }
  g.userData.asas = asas;
  return g;
}
function criarJato() {
  const g = new THREE.Group();
  const f = malha(new THREE.CylinderGeometry(0.35, 0.5, 7, 12), MN.cinzaJato); f.rotation.x = Math.PI / 2; g.add(f);
  const n = malha(new THREE.ConeGeometry(0.35, 1.8, 12), MN.cinzaJato); n.rotation.x = Math.PI / 2; n.position.z = 4.4; g.add(n);
  const asa = malha(new THREE.BoxGeometry(7, 0.12, 2.4), MN.cinzaJato); asa.position.z = -0.5; g.add(asa);
  const leme = malha(new THREE.BoxGeometry(0.12, 1.6, 1.4), MN.cinzaJato); leme.position.set(0, 0.8, -3); g.add(leme);
  const cab = malha(elipsoide(0.3, 0.25, 0.9), new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.4 })); cab.position.set(0, 0.35, 2.2); g.add(cab);
  const fogo = malha(new THREE.ConeGeometry(0.35, 1.4, 10), new THREE.MeshBasicMaterial({ color: 0xffa040 })); fogo.rotation.x = -Math.PI / 2; fogo.position.z = -4.2; g.add(fogo);
  return g;
}

// ---------- carrinho de linha do Bandola (chefão) ----------
function criarCarrinhoLinha() {
  const g = new THREE.Group();
  g.add(caixa(2.0, 0.25, 2.6, MN.madeira, 0, 0.55, 0));
  for (const z of [-0.9, 0.9]) for (const x of [-0.75, 0.75]) { const r = new THREE.Mesh(G.roda, MN.metal); r.scale.setScalar(0.7); r.position.set(x, 0.35, z); g.add(r); }
  g.add(caixa(0.15, 1.0, 0.15, MN.metal, 0, 1.15, 0));
  const alav = caixa(1.6, 0.1, 0.1, MN.laranja, 0, 1.65, 0); g.add(alav);
  g.userData.alavanca = alav;
  return g;
}
G.cone = (() => { const g = new THREE.ConeGeometry(0.32, 0.8, 14); g.translate(0, 0.4, 0); return g; })();
M.cone = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.5 });
function criarConeMalha() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(G.cone, M.cone); c.castShadow = true; g.add(c);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 14), MN.branco); f.position.y = 0.42; g.add(f);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.7), M.cone); base.position.y = 0.03; g.add(base);
  return g;
}

// ---------- corrimão para deslizar (grind) ----------
const COMP_CORRIMAO = 22, ALT_CORRIMAO = 1.15;
function criarCorrimaoMalha() {
  const g = new THREE.Group();
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, COMP_CORRIMAO, 12), MN.laranja); barra.rotation.x = Math.PI / 2; barra.position.y = ALT_CORRIMAO; barra.castShadow = true; g.add(barra);
  for (let z = -COMP_CORRIMAO / 2 + 1; z < COMP_CORRIMAO / 2; z += 4) g.add(caixa(0.12, ALT_CORRIMAO, 0.12, MN.metal, 0, ALT_CORRIMAO / 2, z));
  const pe = caixa(1.1, 0.12, 0.3, MN.metal, 0, 0.06, COMP_CORRIMAO / 2 - 0.15); g.add(pe);
  return fundir(g);
}

// ---------- pão de queijo gigante (Minas) e comidas gigantes (apocalipse de comida) ----------
function criarPaoDeQueijo() {
  const g = new THREE.Group();
  const pao = new THREE.SphereGeometry(1.6, 28, 18);
  const pos = pao.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.07 * Math.sin(v.x * 4) * Math.cos(v.z * 4) + 0.04 * Math.sin(v.y * 7); pos.setXYZ(i, v.x * n, v.y * 0.8 * n, v.z * n); }
  pao.computeVertexNormals();
  const m = malha(pao, MN.pao); m.position.y = 2.6; g.add(m);
  const ped = malha(new THREE.CylinderGeometry(1.2, 1.4, 1.2, 16), MN.branco); ped.position.y = 0.6; g.add(ped);
  return g;
}
function criarComidaGigante() {
  const g = new THREE.Group(), r = Math.random();
  if (r < 0.34) {                                        // hambúrguer
    const pao = malha(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), MN.pao); pao.position.y = 1.5; g.add(pao);
    const carne = malha(new THREE.CylinderGeometry(1.55, 1.55, 0.45, 20), MN.marrom); carne.position.y = 1.2; g.add(carne);
    const queijo = malha(new THREE.BoxGeometry(2.6, 0.08, 2.6), MN.capacete); queijo.position.y = 1.45; queijo.rotation.y = 0.4; g.add(queijo);
    const alface = malha(new THREE.CylinderGeometry(1.65, 1.6, 0.12, 20), MN.verdeEsc); alface.position.y = 0.95; g.add(alface);
    const base = malha(new THREE.CylinderGeometry(1.5, 1.4, 0.7, 20), MN.pao); base.position.y = 0.4; g.add(base);
  } else if (r < 0.67) {                                 // rosquinha
    const d = malha(new THREE.TorusGeometry(1.3, 0.6, 16, 28), MN.pao); d.position.y = 1.9; g.add(d);
    const cob = malha(new THREE.TorusGeometry(1.3, 0.45, 12, 28), new THREE.MeshStandardMaterial({ color: 0xff6fae, roughness: 0.4 })); cob.position.set(0, 1.9, 0.15); g.add(cob);
  } else {                                               // batata frita
    const caixaB = malha(new THREE.CylinderGeometry(1.0, 0.75, 1.8, 4), MN.vermelho); caixaB.rotation.y = Math.PI / 4; caixaB.position.y = 0.9; g.add(caixaB);
    for (let i = 0; i < 9; i++) { const b = malha(new THREE.BoxGeometry(0.22, 1.6, 0.22), MN.capacete); b.position.set((Math.random() - 0.5) * 1.1, 2.0, (Math.random() - 0.5) * 1.1); b.rotation.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4); g.add(b); }
  }
  g.rotation.y = Math.random() * 6;
  return fundir(g);
}

// ---------- presente do Papai Noel e trenó ----------
function criarPresente() {
  const g = new THREE.Group();
  g.add(caixa(0.8, 0.7, 0.8, MN.vermelho, 0, 0.35, 0));
  g.add(caixa(0.84, 0.72, 0.16, MN.ouro, 0, 0.35, 0)); g.add(caixa(0.16, 0.72, 0.84, MN.ouro, 0, 0.35, 0));
  for (const l of [1, -1]) { const a = malha(new THREE.TorusGeometry(0.14, 0.05, 8, 16), MN.ouro); a.position.set(l * 0.12, 0.78, 0); a.rotation.y = Math.PI / 2; a.rotation.x = l * 0.5; g.add(a); }
  return g;
}
function criarTreno() {
  const g = new THREE.Group();
  g.add(caixa(1.1, 0.5, 1.6, MN.vermelho, 0, 0.45, 0));
  g.add(caixa(1.15, 0.12, 1.65, MN.ouro, 0, 0.72, 0));
  g.add(caixa(1.1, 0.6, 0.2, MN.vermelho, 0, 0.75, -0.75));
  for (const l of [1, -1]) {
    const esqui = malha(tuboAfunilado([V3(l * 0.5, 0.05, -0.9), V3(l * 0.5, 0.05, 0.8), V3(l * 0.5, 0.25, 1.1), V3(l * 0.5, 0.45, 1.0)], 0.04, 0.04, 12, 6), MN.ouro); g.add(esqui);
  }
  return g;
}

// ---------- corações (quando o Bandola pega) ----------
const TEX_CORACAO = canvasTex(128, 128, (g) => {
  g.fillStyle = '#ff3d6e'; g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(0, 70, 10, 10, 64, 40); g.bezierCurveTo(118, 10, 128, 70, 64, 110); g.fill();
  g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(44, 42, 10, 0, 7); g.fill();
});
function criarCoracoes(scene, n = 14) {
  const lista = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_CORACAO, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); lista.push({ s, t: 0, vida: 0 }); }
  return lista;
}

// ---------- chuva, estrelas e lua ----------
function criarChuva(scene) {
  const n = 1400, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 40, y = Math.random() * 22, z = -Math.random() * 60 + 8; pos.set([x, y, z, x, y - 0.7, z + 0.15], i * 6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaecbe6, transparent: true, opacity: 0.55 }));
  c.visible = false; c.frustumCulled = false; scene.add(c);
  return c;
}
function criarCeuNoite(scene) {
  const n = 500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.3, r = 150; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const estrelas = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  estrelas.renderOrder = 0; scene.add(estrelas);
  const lua = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf4f1dc, fog: false, transparent: true, opacity: 0 }));
  lua.position.set(45, 52, -130); scene.add(lua);
  return { estrelas, lua };
}
