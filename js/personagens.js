'use strict';
// =====================================================================
//  PERSONAGENS — Opepi e Bandola, modelados só com código (Three.js).
//  Cada personagem: rosto em malha única, cabelo/bigode em mechas
//  afuniladas, braços e pernas contínuos com esqueleto (SkinnedMesh),
//  olhos com pálpebras e poses misturadas suavemente.
// =====================================================================

// cores em hexadecimal tratadas como sRGB (laranja de verdade, preto de verdade)
THREE.ColorManagement.legacyMode = false;

// ---------- utilidades de geometria ----------
const V3 =(x, y, z) => new THREE.Vector3(x, y, z);

// tubo que afina (mecha de cabelo, bigode, sobrancelha, alça…)
function tuboAfunilado(pts, r0, r1, segs = 18, radial = 8, perfil) {
  const curva = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curva, segs, 1, radial, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; curva.getPointAt(t, c);
    const r = perfil ? perfil(t) : r0 + (r1 - r0) * t;
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}
// junta várias geometrias numa só (menos chamadas de desenho)
function mesclar(lista) {
  let nV = 0, nI = 0;
  for (const g of lista) { nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = new Uint32Array(nI);
  let ov = 0, oi = 0;
  for (const g of lista) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, ov * 3);
    if (!g.attributes.normal) g.computeVertexNormals();
    nor.set(g.attributes.normal.array, ov * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.array[i] + ov; oi += g.index.count; }
    else { for (let i = 0; i < c; i++) idx[oi + i] = i + ov; oi += c; }
    ov += c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}
// funde as peças fixas de cada grupo por material (bem menos chamadas de desenho, mesmo visual)
function fundir(raiz) {
  const grupos = [];
  raiz.traverse(o => { if (o.children && o.children.length > 1) grupos.push(o); });
  for (const g of grupos) {
    const porMat = new Map();
    for (const c of g.children) {
      if (!c.isMesh || c.isSkinnedMesh || c.children.length || Array.isArray(c.material) || c.userData.solto) continue;
      if (!porMat.has(c.material)) porMat.set(c.material, []);
      porMat.get(c.material).push(c);
    }
    for (const [mat, lista] of porMat) {
      if (lista.length < 2) continue;
      const geos = lista.map(c => { c.updateMatrix(); const gg = c.geometry.clone(); gg.applyMatrix4(c.matrix); return gg; });
      const m = new THREE.Mesh(mesclar(geos), mat);
      m.castShadow = lista.some(c => c.castShadow); m.receiveShadow = lista.some(c => c.receiveShadow);
      for (const c of lista) g.remove(c);
      g.add(m);
    }
  }
  return raiz;
}
// caixa de cantos arredondados
function caixaRedonda(w, h, d, r) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y);
  s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r);
  s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H);
  s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: 3, curveSegments: 6 });
  geo.center(); geo.computeVertexNormals();
  return geo;
}
// esfera esticada (elipsoide)
function elipsoide(rx, ry, rz, ws = 24, hs = 16) { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(rx, ry, rz); return g; }
// bigode (o logo do Opepi) extrudado — também usado na moeda
function geoBigode(esc, prof = 0.09) {
  const p = (x, y) => [x / 100, -y / 100];
  const s = new THREE.Shape();
  s.moveTo(...p(0, 5));
  s.bezierCurveTo(...p(12, 18), ...p(30, 16), ...p(40, 5));
  s.bezierCurveTo(...p(48, -2), ...p(55, 4), ...p(58, 14));
  s.bezierCurveTo(...p(60, -8), ...p(42, -14), ...p(28, -8));
  s.bezierCurveTo(...p(16, -4), ...p(6, -4), ...p(0, -2));
  s.bezierCurveTo(...p(-6, -4), ...p(-16, -4), ...p(-28, -8));
  s.bezierCurveTo(...p(-42, -14), ...p(-60, -8), ...p(-58, 14));
  s.bezierCurveTo(...p(-55, 4), ...p(-48, -2), ...p(-40, 5));
  s.bezierCurveTo(...p(-30, 16), ...p(-12, 18), ...p(0, 5));
  const geo = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: prof * 0.33, bevelSize: prof * 0.28, bevelSegments: 2, curveSegments: 10 });
  geo.center(); geo.scale(esc, esc, esc);
  return geo;
}
// cabeça: UMA malha (esfera deformada) — nariz, bochechas, queixo e sobrancelha saem da mesma superfície
function geoCabeca(R, feicoes, sy, queixo) {
  const fs = feicoes.map(f => ({ c: V3(...f.d).normalize(), s2: 2 * f.s * f.s, a: f.a }));
  const raio = d => { let r = R; for (const f of fs) r += f.a * Math.exp(-d.distanceToSquared(f.c) / f.s2); return r; };
  const transf = (d, extra = 0) => {
    const p = d.clone().multiplyScalar(raio(d) + extra);
    if (d.y < 0) { p.x *= 1 - queixo * Math.min(1, -d.y); p.z += 0.025 * (-d.y) * Math.max(0, d.z); }
    p.y *= sy; return p;
  };
  const geo = new THREE.SphereGeometry(1, 64, 48);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); const p = transf(v); pos.setXYZ(i, p.x, p.y, p.z); }
  geo.computeVertexNormals();
  geo.userData.ponto = (x, y, z, extra = 0) => transf(V3(x, y, z).normalize(), extra);
  return geo;
}
// braço/perna contínuo com esqueleto: dobra no meio "como borracha"
function membro(comp, perfil, mat, radial = 14, segs = 18) {
  const geo = new THREE.CylinderGeometry(1, 1, comp, radial, segs, false);
  geo.translate(0, -comp / 2, 0);
  const pos = geo.attributes.position, ind = [], pes = [];
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, -pos.getY(i) / comp)), r = perfil(t);
    pos.setX(i, pos.getX(i) * r); pos.setZ(i, pos.getZ(i) * r);
    const w = THREE.MathUtils.smoothstep(t, 0.36, 0.64);
    ind.push(0, 1, 0, 0); pes.push(1 - w, w, 0, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ind, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pes, 4));
  geo.computeVertexNormals();
  const o0 = new THREE.Bone(), o1 = new THREE.Bone(), o2 = new THREE.Bone();
  o1.position.y = -comp / 2; o2.position.y = -comp / 2; o0.add(o1); o1.add(o2);
  const malha = new THREE.SkinnedMesh(geo, mat);
  malha.add(o0); malha.bind(new THREE.Skeleton([o0, o1, o2]));
  malha.castShadow = true; malha.frustumCulled = false;
  return { malha, o0, o1, o2 };
}
function malha(geo, mat, sombra = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = false; return m; }
// sorteio repetível (o personagem sai sempre igual)
function sorteador(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// ---------- texturas de tecido ----------
function texCanvas(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
}
const TEX_P = {
  moletom: texCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#1d1d22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const v = 22 + Math.random() * 14 | 0; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 2); }
  }),
  canelado: texCanvas(64, 16, (g, w, h) => {
    g.fillStyle = '#1d1d22'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) { g.fillStyle = '#121215'; g.fillRect(x, 0, 2, h); }
  }),
  camuflado: texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#6b7448'; g.fillRect(0, 0, w, h);
    const cores = ['#4a5232', '#8a8458', '#3a3424', '#59613b'];
    for (let i = 0; i < 70; i++) {
      g.fillStyle = cores[i % 4]; g.beginPath();
      const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 22;
      for (let a = 0; a < 6.28; a += 0.5) { const rr = r * (0.6 + Math.random() * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
      g.fill();
    }
  }),
  nome: texCanvas(256, 64, (g, w, h) => {
    g.fillStyle = '#e9e4d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b1f'; g.font = 'bold 40px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BANDOLA', w / 2, h / 2 + 2);
  }),
};
TEX_P.florido = texCanvas(256, 256, (g, w, h) => {           // camisa florida (skin praia do Bandola)
  g.fillStyle = '#1e88e5'; g.fillRect(0, 0, w, h);
  const cores = ['#ffeb3b', '#ff7043', '#f06292', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * w, y = Math.random() * h, c = cores[i % 4];
    g.fillStyle = '#2e7d32'; g.beginPath(); g.ellipse(x + 14, y + 6, 14, 6, 0.6, 0, 7); g.fill();
    g.fillStyle = c; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.256) * 9, y + Math.sin(p * 1.256) * 9, 7, 0, 7); g.fill(); }
    g.fillStyle = '#ffb300'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
});
TEX_P.bermuda = texCanvas(64, 64, (g, w, h) => { g.fillStyle = '#c8b27d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = '#00000010'; g.fillRect(Math.random() * w, Math.random() * h, 1, 2); } });
TEX_P.neve = texCanvas(256, 256, (g, w, h) => {              // camuflado de neve (skin neve do Bandola)
  g.fillStyle = '#eef2f6'; g.fillRect(0, 0, w, h);
  const cores = ['#c9d3dd', '#9aa8b6', '#dde4ea'];
  for (let i = 0; i < 60; i++) {
    g.fillStyle = cores[i % 3]; g.beginPath();
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 20;
    for (let a = 0; a < 6.28; a += 0.5) { const rr = r * (0.6 + Math.random() * 0.6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); }
    g.fill();
  }
});
TEX_P.florido.repeat.set(2, 2); TEX_P.neve.repeat.set(2, 2);
TEX_P.arcoiris = texCanvas(64, 256, (g, w, h) => {            // blusa arco-íris
  const c = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
  c.forEach((cor, i) => { g.fillStyle = cor; g.fillRect(0, i * h / 6, w, h / 6 + 1); });
});
TEX_P.arcoiris.repeat.set(1, 1.6);
TEX_P.couro = texCanvas(128, 128, (g, w, h) => {              // jaqueta de couro (roqueiro)
  g.fillStyle = '#121214'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#ffffff0c' : '#0000002a'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); }
});
TEX_P.moletom.repeat.set(3, 3); TEX_P.canelado.repeat.set(8, 1); TEX_P.camuflado.repeat.set(2, 2);

// ---------- personagem ----------
// tipo: 'opepi' ou 'bandola'
function criarPersonagem(tipo) {
  const B = tipo === 'bandola';
  const rnd = sorteador(B ? 4242 : 1717);
  const mat = {
    pele: new THREE.MeshStandardMaterial({ color: B ? 0xe2a27e : 0xe7a476, roughness: 0.55 }),
    cabelo: new THREE.MeshStandardMaterial({ color: B ? 0xeeece6 : 0x15100d, roughness: B ? 0.75 : 0.45 }),
    roupa: B ? new THREE.MeshStandardMaterial({ map: TEX_P.camuflado, roughness: 0.9 })
             : new THREE.MeshStandardMaterial({ map: TEX_P.moletom, roughness: 0.95 }),
    canelado: B ? new THREE.MeshStandardMaterial({ color: 0x4d5534, roughness: 0.9 })
                : new THREE.MeshStandardMaterial({ map: TEX_P.canelado, roughness: 0.95 }),
    calca: B ? new THREE.MeshStandardMaterial({ map: TEX_P.camuflado, roughness: 0.9 })
             : new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.85 }),
    laranja: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.55 }),
    branco: new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.6 }),
    preto: new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    cinza: new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.7 }),
    olho: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }),
    iris: new THREE.MeshStandardMaterial({ color: B ? 0x3d5a73 : 0x5a3218, roughness: 0.3 }),
    pupila: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 }),
    brilho: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    boca: new THREE.MeshStandardMaterial({ color: 0x4a1616, roughness: 0.6 }),
    dente: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
    boina: new THREE.MeshStandardMaterial({ color: 0x3e4a2b, roughness: 0.85 }),
    ouro: new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: 0.8, roughness: 0.3 }),
    prata: new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.9, roughness: 0.2 }),
    couro: new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 0.5 }),
    nome: new THREE.MeshStandardMaterial({ map: TEX_P.nome, roughness: 0.7 }),
  };
  const E = B ? 1.07 : 1;                          // Bandola é maior e mais forte

  // hierarquia: raiz (pés no chão) → giro (centro do corpo, para rolar) → base → quadril → tronco → cabeça
  const raiz = new THREE.Group(), giro = new THREE.Group(), base = new THREE.Group();
  giro.position.y = 0.55; base.position.y = -0.55; raiz.add(giro); giro.add(base);
  const quadril = new THREE.Group(); quadril.position.y = 0.8 * E; base.add(quadril);
  const tronco = new THREE.Group(); tronco.position.y = 0.04; quadril.add(tronco);
  const pescoco = new THREE.Group(); pescoco.position.y = 0.5 * E; tronco.add(pescoco);
  const cab = new THREE.Group(); cab.position.y = 0.24; pescoco.add(cab);

  // ----- quadril / calça -----
  const larg = B ? 1.14 : 1;
  const quadrilGeo = new THREE.LatheGeometry([V3(0.001, 0.06), V3(0.2 * larg, 0.06), V3(0.215 * larg, 0), V3(0.2 * larg, -0.13), V3(0.001, -0.13)].map(p => new THREE.Vector2(p.x, p.y)), 28);
  const quadrilM = malha(quadrilGeo, mat.calca); quadrilM.scale.z = 0.76; quadril.add(quadrilM);
  if (B) {                                           // cinto com fivela
    const cinto = malha(new THREE.CylinderGeometry(0.222 * larg, 0.222 * larg, 0.06, 28), mat.couro); cinto.scale.z = 0.78; cinto.position.y = 0.04; quadril.add(cinto);
    const fivela = malha(caixaRedonda(0.08, 0.06, 0.02, 0.008), mat.ouro); fivela.position.set(0, 0.04, 0.175 * larg); quadril.add(fivela);
  }

  // ----- pernas -----
  const pernas = [];
  for (const lado of [1, -1]) {
    const perfil = B ? t => 0.112 - 0.02 * t : t => 0.108 - 0.022 * t + 0.008 * Math.sin(t * Math.PI);
    const p = membro(0.64 * E, perfil, mat.calca);
    p.malha.position.set(lado * 0.115 * larg, -0.02, 0);
    quadril.add(p.malha);
    // bolso cargo com aba (calça do Opepi)
    if (!B) {
      const bolso = malha(caixaRedonda(0.04, 0.13, 0.12, 0.012), mat.calca); bolso.position.set(lado * 0.1, -0.3, 0.0); p.o0.add(bolso);
      const aba = malha(caixaRedonda(0.045, 0.035, 0.125, 0.01), mat.cinza); aba.position.set(lado * 0.105, -0.24, 0.0); p.o0.add(aba);
    } else {
      const bolso = malha(caixaRedonda(0.04, 0.12, 0.11, 0.012), mat.roupa); bolso.position.set(lado * 0.11, -0.3, 0.0); p.o0.add(bolso);
    }
    // barra da calça (cobre a emenda com o tênis)
    const barra = malha(new THREE.TorusGeometry(0.083, 0.024, 8, 18), B ? mat.calca : mat.calca); barra.rotation.x = Math.PI / 2; barra.position.y = 0.02; p.o2.add(barra);
    const pe = B ? criarCoturno(mat) : criarTenis(mat);
    p.o2.add(pe);
    pernas.push({ ...p, lado, pe });
  }

  // ----- tronco -----
  if (!B) {
    const perfilMoletom = [[0.001, -0.02], [0.205, -0.02], [0.22, 0.04], [0.238, 0.16], [0.256, 0.3], [0.25, 0.38], [0.215, 0.45], [0.13, 0.5], [0.07, 0.52], [0.001, 0.52]];
    const corpo = malha(new THREE.LatheGeometry(perfilMoletom.map(p => new THREE.Vector2(p[0], p[1])), 32), mat.roupa); corpo.scale.z = 0.74; tronco.add(corpo);
    const barraM = malha(new THREE.CylinderGeometry(0.224, 0.214, 0.075, 32, 1, true), mat.canelado); barraM.scale.z = 0.75; barraM.position.y = 0.015; tronco.add(barraM);
    const camiseta = malha(new THREE.CylinderGeometry(0.207, 0.2, 0.06, 32), mat.branco); camiseta.scale.z = 0.76; camiseta.position.y = -0.045; tronco.add(camiseta);
    // capuz: forro laranja em volta do pescoço + capuz caído nas costas
    const forro = malha(new THREE.TorusGeometry(0.125, 0.045, 10, 26), mat.laranja); forro.rotation.x = Math.PI / 2 - 0.25; forro.scale.set(1, 0.85, 1); forro.position.set(0, 0.5, -0.015); tronco.add(forro);
    const capuzFora = malha(new THREE.TorusGeometry(0.15, 0.05, 10, 26), mat.roupa); capuzFora.rotation.x = Math.PI / 2 - 0.3; capuzFora.position.set(0, 0.49, -0.03); tronco.add(capuzFora);
    const capuz = malha(elipsoide(0.17, 0.13, 0.08), mat.roupa); capuz.position.set(0, 0.42, -0.17); capuz.rotation.x = 0.35; tronco.add(capuz);
    const capuzDentro = malha(elipsoide(0.12, 0.08, 0.04), mat.laranja); capuzDentro.position.set(0, 0.46, -0.16); capuzDentro.rotation.x = 0.6; tronco.add(capuzDentro);
    for (const l of [1, -1]) {                       // cordões
      const c = malha(tuboAfunilado([V3(l * 0.05, 0.47, 0.13), V3(l * 0.055, 0.38, 0.175), V3(l * 0.05, 0.3, 0.18)], 0.008, 0.007, 8, 5), mat.branco); tronco.add(c);
    }
    const bolsoCanguru = malha(caixaRedonda(0.27, 0.12, 0.025, 0.01), mat.canelado); bolsoCanguru.position.set(0, 0.11, 0.165); bolsoCanguru.rotation.x = -0.12; tronco.add(bolsoCanguru);
    const logo = malha(geoBigode(0.19, 0.03), mat.branco); logo.position.set(0, 0.29, 0.188); logo.rotation.x = -0.1; tronco.add(logo);
  } else {
    const perfilFarda = [[0.001, -0.03], [0.235, -0.03], [0.26, 0.06], [0.285, 0.2], [0.29, 0.32], [0.275, 0.4], [0.23, 0.47], [0.14, 0.52], [0.08, 0.53], [0.001, 0.53]];
    const corpo = malha(new THREE.LatheGeometry(perfilFarda.map(p => new THREE.Vector2(p[0], p[1])), 32), mat.roupa); corpo.scale.z = 0.78; tronco.add(corpo);
    for (const l of [1, -1]) {                       // gola, bolsos com aba, ombreiras
      const gola = malha(caixaRedonda(0.12, 0.08, 0.02, 0.008), mat.canelado); gola.position.set(l * 0.065, 0.47, 0.13); gola.rotation.set(-0.5, 0, l * 0.5); tronco.add(gola);
      const bolso = malha(caixaRedonda(0.1, 0.1, 0.03, 0.01), mat.roupa); bolso.position.set(l * 0.12, 0.3, 0.2); tronco.add(bolso);
      const aba = malha(caixaRedonda(0.105, 0.035, 0.035, 0.01), mat.canelado); aba.position.set(l * 0.12, 0.35, 0.205); tronco.add(aba);
      const omb = malha(caixaRedonda(0.1, 0.02, 0.16, 0.008), mat.canelado); omb.position.set(l * 0.22, 0.46, 0); omb.rotation.z = l * -0.4; tronco.add(omb);
    }
    const placa = malha(new THREE.PlaneGeometry(0.15, 0.04), mat.nome); placa.position.set(0.12, 0.415, 0.215); placa.rotation.x = -0.15; tronco.add(placa);
    // cordão laranja + apito prateado
    const cordao = malha(tuboAfunilado([V3(-0.09, 0.5, 0.06), V3(-0.08, 0.4, 0.19), V3(-0.03, 0.27, 0.225), V3(0.02, 0.24, 0.23)], 0.007, 0.007, 10, 5), mat.laranja); tronco.add(cordao);
    const apito = malha(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 12), mat.prata); apito.rotation.z = Math.PI / 2; apito.position.set(0.045, 0.235, 0.235); tronco.add(apito);
  }
  const pesc = malha(new THREE.CylinderGeometry(0.075 * E, 0.085 * E, 0.14, 16), mat.pele); pesc.position.y = -0.03; pescoco.add(pesc);

  // ----- braços -----
  const bracos = [];
  for (const lado of [1, -1]) {
    const om = new THREE.Group(); om.position.set(lado * 0.255 * larg, 0.42 * E, 0); tronco.add(om);
    const ombro = malha(new THREE.SphereGeometry(0.088 * E, 16, 12), mat.roupa); om.add(ombro);
    const b = membro(0.5 * E, t => (0.083 - 0.018 * t) * E, mat.roupa);
    om.add(b.malha);
    const punho = malha(new THREE.CylinderGeometry(0.07 * E, 0.072 * E, 0.07, 16), B ? mat.canelado : mat.laranja); punho.position.y = -0.005; b.o2.add(punho);
    const mao = new THREE.Group(); mao.position.y = -0.075 * E; b.o2.add(mao);
    mao.add(malha(elipsoide(0.062 * E, 0.07 * E, 0.058 * E), mat.pele));
    const dedao = malha(elipsoide(0.022, 0.035, 0.022), mat.pele); dedao.position.set(-lado * 0.045, 0.0, 0.035); mao.add(dedao);
    bracos.push({ ...b, lado, om, mao });
  }

  // ----- mochila (Opepi) -----
  let mochila = null;
  if (!B) {
    mochila = new THREE.Group(); mochila.position.set(0, 0.27, -0.2); tronco.add(mochila);
    const corpoM = new THREE.Group(); corpoM.position.z = -0.1; mochila.add(corpoM);
    corpoM.add(malha(caixaRedonda(0.36, 0.42, 0.17, 0.06), mat.preto));
    const bolso = malha(caixaRedonda(0.28, 0.19, 0.06, 0.03), mat.preto); bolso.position.set(0, -0.08, -0.09); corpoM.add(bolso);
    const ziper = malha(caixaRedonda(0.27, 0.012, 0.01, 0.004), mat.cinza); ziper.position.set(0, 0.012, -0.12); corpoM.add(ziper);
    const puxador = malha(caixaRedonda(0.03, 0.05, 0.012, 0.005), mat.laranja); puxador.position.set(0.09, -0.012, -0.125); corpoM.add(puxador);
    const vivo = malha(new THREE.TorusGeometry(0.19, 0.008, 6, 40), mat.laranja); vivo.scale.set(0.95, 1.1, 1); vivo.position.z = -0.0; corpoM.add(vivo);
    const logoM = malha(geoBigode(0.15, 0.025), mat.branco); logoM.position.set(0, -0.075, -0.125); logoM.rotation.y = Math.PI; corpoM.add(logoM);
    const alcaMao = malha(new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI), mat.preto); alcaMao.position.set(0, 0.21, 0); corpoM.add(alcaMao);
    for (const l of [1, -1]) {                         // alças acolchoadas por cima dos ombros
      const alca = malha(tuboAfunilado([V3(l * 0.11, 0.18, 0.0), V3(l * 0.13, 0.25, 0.12), V3(l * 0.14, 0.2, 0.3), V3(l * 0.15, 0.0, 0.38), V3(l * 0.16, -0.2, 0.33)], 0.028, 0.024, 16, 8), mat.preto);
      alca.scale.x = 0.8; mochila.add(alca);
    }
  }

  // ----- cabeça -----
  const R = B ? 0.255 : 0.26;
  const feicoes = [
    { d: [0, -0.06, 1], s: B ? 0.15 : 0.13, a: B ? 0.095 : 0.078 },     // nariz
    { d: [0.13, -0.13, 1], s: 0.08, a: 0.022 }, { d: [-0.13, -0.13, 1], s: 0.08, a: 0.022 },   // asas do nariz
    { d: [0, 0.12, 1], s: 0.1, a: 0.018 },                                // ponte
    { d: [0.5, -0.25, 0.83], s: 0.2, a: 0.03 }, { d: [-0.5, -0.25, 0.83], s: 0.2, a: 0.03 },  // bochechas
    { d: [0.32, 0.32, 0.9], s: 0.14, a: B ? 0.03 : 0.02 }, { d: [-0.32, 0.32, 0.9], s: 0.14, a: B ? 0.03 : 0.02 }, // sobrancelha
    { d: [0.34, 0.16, 0.93], s: 0.1, a: -0.012 }, { d: [-0.34, 0.16, 0.93], s: 0.1, a: -0.012 },  // olheiras
    { d: [0, -0.82, 0.58], s: 0.22, a: B ? 0.02 : 0.035 },                // queixo
    { d: [0.97, 0.05, 0], s: 0.18, a: 0.02 }, { d: [-0.97, 0.05, 0], s: 0.18, a: 0.02 },     // orelhas (embaixo do fone)
  ];
  const geoCab = geoCabeca(R, feicoes, B ? 1.04 : 1.08, B ? 0.06 : 0.16);
  const P = geoCab.userData.ponto;
  cab.add(malha(geoCab, mat.pele));

  // olhos: globo + íris + pupila + 2 brilhos + pálpebra animável
  const olhos = [];
  for (const lado of [1, -1]) {
    const g = new THREE.Group(); g.position.copy(P(lado * 0.34, 0.15, 0.93, -0.035));
    g.rotation.y = lado * 0.32; cab.add(g);
    const ro = B ? 0.05 : 0.062;
    const globo = malha(new THREE.SphereGeometry(ro, 20, 14), mat.olho, false); globo.scale.z = 0.8; g.add(globo);
    const iris = new THREE.Group(); g.add(iris);
    const ir = malha(new THREE.SphereGeometry(ro * 0.6, 16, 12), mat.iris, false); ir.scale.z = 0.4; ir.position.z = ro * 0.62; iris.add(ir);
    const pu = malha(new THREE.SphereGeometry(ro * 0.33, 12, 10), mat.pupila, false); pu.scale.z = 0.35; pu.position.z = ro * 0.72; iris.add(pu);
    const b1 = malha(new THREE.SphereGeometry(ro * 0.13, 8, 6), mat.brilho, false); b1.position.set(ro * 0.2, ro * 0.22, ro * 0.8); iris.add(b1);
    const b2 = malha(new THREE.SphereGeometry(ro * 0.07, 8, 6), mat.brilho, false); b2.position.set(-ro * 0.18, -ro * 0.15, ro * 0.8); iris.add(b2);
    const palp = malha(new THREE.SphereGeometry(ro * 1.08, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.pele, false);
    const palpG = new THREE.Group(); palpG.add(palp); g.add(palpG);
    const palpBaixo = malha(new THREE.SphereGeometry(ro * 1.06, 20, 8, 0, Math.PI * 2, Math.PI * 0.7, Math.PI * 0.3), mat.pele, false); g.add(palpBaixo);
    olhos.push({ g, iris, palpG, lado, ro });
  }
  // sobrancelhas grossas
  const sobr = [];
  for (const lado of [1, -1]) {
    const g = new THREE.Group(); g.position.copy(P(lado * 0.3, 0.37, 0.9, 0.0)); cab.add(g);
    const larg2 = B ? 0.2 : 0.15, esp = B ? 0.036 : 0.03;
    const geo = tuboAfunilado([V3(-lado * 0.07, -0.012, 0.012), V3(0, 0.012, 0.004), V3(lado * 0.075, -0.005, -0.03)], esp, esp * 0.45, 12, 8,
      t => esp * (1 - 0.55 * t) * (0.75 + 0.25 * Math.sin(Math.min(1, t * 3) * Math.PI / 2)));
    if (B) {                                           // Bandola: sobrancelha peluda (várias mechas)
      const fios = [];
      fios.push(geo);
      for (let i = 0; i < 9; i++) {
        const o = (rnd() - 0.5) * 0.03;
        fios.push(tuboAfunilado([V3(-lado * (0.07 - rnd() * 0.03), -0.005 + o, 0.014), V3(-lado * 0.01, 0.02 + o, 0.01), V3(lado * (0.08 + rnd() * 0.04), 0.02 + o * 2 + rnd() * 0.02, -0.03)], 0.024, 0.004, 10, 6));
      }
      g.add(malha(mesclar(fios), mat.cabelo));
      larg2;
    } else g.add(malha(geo, mat.cabelo));
    sobr.push({ g, lado });
  }
  // bigode: mechas grossas afuniladas com pontas enroladas
  const bigode = new THREE.Group(); bigode.position.copy(P(0, -0.27, 0.96, 0.005)); cab.add(bigode);
  {
    const fios = [];
    const n = B ? 9 : 6;
    for (const lado of [1, -1]) for (let i = 0; i < n; i++) {
      const o = (i / (n - 1) - 0.5);
      if (!B) {
        fios.push(tuboAfunilado([V3(lado * 0.01, 0.01 + o * 0.02, 0.01), V3(lado * 0.06, -0.005 + o * 0.02, 0.0), V3(lado * 0.115, -0.035 + o * 0.015, -0.035),
          V3(lado * 0.155, -0.03 + o * 0.01, -0.075), V3(lado * 0.17, 0.005, -0.09)], 0.036 - Math.abs(o) * 0.02, 0.006, 16, 8,
          t => (0.036 - Math.abs(o) * 0.02) * Math.pow(1 - t, 0.7) + 0.004));
      } else {                                         // Bandola: bigodão branco e caído
        fios.push(tuboAfunilado([V3(lado * 0.01, 0.015 + o * 0.03, 0.012), V3(lado * 0.07, -0.0 + o * 0.03, 0.0), V3(lado * 0.13, -0.05 + o * 0.02, -0.04),
          V3(lado * (0.15 + rnd() * 0.02), -0.11 + o * 0.02, -0.07)], 0.04, 0.008, 14, 7, t => 0.042 * Math.pow(1 - t, 0.6) + 0.006));
      }
    }
    bigode.add(malha(mesclar(fios), mat.cabelo));
    bigode.add(malha(elipsoide(0.05, 0.03, 0.025), mat.cabelo));
  }
  // boca (aberta com dentes; muda com a expressão)
  const boca = new THREE.Group(); boca.position.copy(P(0, -0.45, 0.89, -0.012)); boca.rotation.x = 0.4; cab.add(boca);
  const bocaDentro = malha(elipsoide(0.085, 0.038, 0.025, 20, 12), mat.boca, false); boca.add(bocaDentro);
  const dentes = malha(elipsoide(0.07, 0.016, 0.02, 16, 8), mat.dente, false); dentes.position.set(0, 0.016, 0.01); dentes.userData.solto = true; boca.add(dentes);

  // ----- cabelo -----
  const cabeloG = new THREE.Group(); cab.add(cabeloG);
  {
    const sy = B ? 1.04 : 1.08;
    const touca = new THREE.SphereGeometry(R * (B ? 1.025 : 1.045), 36, 20, 0, Math.PI * 2, 0, B ? 1.25 : 1.4);
    touca.scale(1, sy, 1); touca.rotateX(-0.42);
    const pecas = [touca];
    const raizEm = (az, el, ex = 0) => V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(R * (1.03 + ex)).multiply(V3(1, sy, 1));
    if (!B) {
      // Opepi: cabelo preto ondulado, volumoso, mechas com pontas enroladas
      // Opepi: mechas grossas que abraçam a cabeça (ondas), volume no topo, pontas enroladas
      for (let i = 0; i < 120; i++) {
        const az = rnd() * Math.PI * 2, el = 0.12 + rnd() * 1.42;
        const d = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
        if (d.z > 0.25 && el < 0.98) continue;         // deixa a testa e o rosto livres
        if (Math.abs(d.x) > 0.8 && el < 0.5 && d.z > -0.3) continue; // orelhas (fone)
        const r0 = raizEm(az, el, -0.03);
        let fluxo;
        if (d.z > 0.15) fluxo = V3(d.x * 0.9, -0.35, 0.55).normalize();        // franja ondulada caindo na testa
        else if (el > 1.0) fluxo = V3(d.x * 0.7, -0.05, -0.75).normalize();    // topo: volume penteado para trás
        else fluxo = V3(d.x * 0.45, -0.85, d.z * 0.35 - 0.3).normalize();      // lados e nuca: para baixo
        // direção tangente à cabeça (a mecha deita em vez de espetar)
        const tang = fluxo.clone().addScaledVector(d, -fluxo.dot(d)).normalize();
        const comp = 0.09 + rnd() * 0.07 + (el > 1.0 ? 0.03 : 0);
        const pts = [r0];
        let p = r0.clone();
        const perp = V3().crossVectors(tang, d).normalize();
        for (let k = 1; k <= 5; k++) {
          const onda = Math.sin(k * 1.9 + i * 0.7) * 0.016;
          p = p.clone().addScaledVector(tang, comp / 5).addScaledVector(perp, onda).addScaledVector(d, 0.012 + (el > 1.0 ? 0.008 : 0));
          pts.push(p);
        }
        // ponta enrolada para fora
        pts.push(p.clone().addScaledVector(d, 0.025).addScaledVector(tang, -0.012).add(V3(0, 0.012, 0)));
        const rr = 0.04 + rnd() * 0.025;
        pecas.push(tuboAfunilado(pts, rr, 0.004, 16, 8, t => rr * Math.pow(1 - t, 0.8) + 0.003));
      }
      // costeletas
      for (const l of [1, -1]) pecas.push(tuboAfunilado([raizEm(l * 1.35, 0.35, -0.03), raizEm(l * 1.4, 0.15, -0.01), raizEm(l * 1.42, -0.05, -0.03)], 0.03, 0.01, 8, 6));
    } else {
      // Bandola: cabelo branco curto e arrepiado (corte militar)
      for (let i = 0; i < 70; i++) {
        const az = rnd() * Math.PI * 2, el = 0.2 + rnd() * 1.3;
        const d = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
        if (d.z > 0.3 && el < 1.0) continue;
        const r0 = raizEm(az, el, -0.02);
        const ponta = r0.clone().addScaledVector(d, 0.022 + rnd() * 0.02).add(V3(0, 0.008, -0.012));
        pecas.push(tuboAfunilado([r0, r0.clone().lerp(ponta, 0.5).addScaledVector(d, 0.004), ponta], 0.022, 0.004, 6, 6));
      }
    }
    cabeloG.add(malha(mesclar(pecas), mat.cabelo));
  }
  // barba branca (Bandola)
  if (B) {
    const barba = [];
    const massa = new THREE.SphereGeometry(1, 32, 24);
    const pos = massa.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = 1 + 0.08 * Math.sin(v.x * 9) * Math.cos(v.y * 7) + 0.05 * Math.sin(v.z * 11 + v.y * 5);
      pos.setXYZ(i, v.x * 0.235 * n, v.y * 0.17 * n, v.z * 0.19 * n);
    }
    massa.computeVertexNormals(); massa.translate(0, -0.16, 0.075);
    barba.push(massa);
    for (let i = 0; i < 34; i++) {                       // pontas da barba (tufos irregulares)
      const a = (rnd() - 0.5) * 2.7, h = rnd();
      const r0 = V3(Math.sin(a) * 0.18, -0.17 - h * 0.05, 0.06 + Math.cos(a) * 0.12);
      const caida = 0.05 + rnd() * 0.08 * Math.cos(a * 0.6);
      barba.push(tuboAfunilado([r0, r0.clone().add(V3(Math.sin(a) * 0.025, -caida * 0.5, Math.cos(a) * 0.03)),
        r0.clone().add(V3(Math.sin(a) * 0.015 + (rnd() - 0.5) * 0.03, -caida, Math.cos(a) * 0.035 + 0.01))], 0.04 + rnd() * 0.015, 0.005, 8, 6));
    }
    const barbaM = malha(mesclar(barba), mat.cabelo); cab.add(barbaM);
    // a boca do Bandola fica na frente da barba
    boca.position.copy(P(0, -0.47, 0.88, 0.035));
  }

  const extras = {};                                   // peças das skins e power-ups (ligam/desligam)
  // ----- fone (Opepi) ou boina (Bandola) -----
  if (!B) {
    const fone = new THREE.Group(); fone.rotation.x = -0.12; cab.add(fone);
    const arco = malha(new THREE.TorusGeometry(R * 1.16, 0.028, 10, 40, Math.PI), mat.preto); arco.scale.y = 1.12; fone.add(arco);
    const arcoL = malha(new THREE.TorusGeometry(R * 1.12, 0.012, 8, 40, Math.PI), mat.laranja); arcoL.scale.y = 1.12; arcoL.position.z = 0.012; fone.add(arcoL);
    for (const l of [1, -1]) {
      const conc = new THREE.Group(); conc.position.set(l * R * 1.1, -0.02, -0.005); fone.add(conc);
      const cx = malha(new THREE.CylinderGeometry(0.105, 0.11, 0.085, 28), mat.preto); cx.rotation.z = Math.PI / 2; conc.add(cx);
      const almofada = malha(new THREE.TorusGeometry(0.085, 0.028, 10, 24), mat.cinza); almofada.rotation.y = Math.PI / 2; almofada.position.x = -l * 0.04; conc.add(almofada);
      const anel = malha(new THREE.TorusGeometry(0.098, 0.011, 8, 28), mat.laranja); anel.rotation.y = Math.PI / 2; anel.position.x = l * 0.044; conc.add(anel);
      const logoF = malha(geoBigode(0.1, 0.015), mat.branco); logoF.rotation.y = l * Math.PI / 2; logoF.position.x = l * 0.047; conc.add(logoF);
    }
    const mic = malha(tuboAfunilado([V3(R * 1.12, -0.06, 0.03), V3(R * 1.0, -0.17, 0.13), V3(R * 0.62, -0.21, 0.24), V3(0.11, -0.2, 0.28)], 0.012, 0.01, 14, 6), mat.preto);
    fone.add(mic);
    const micPonta = malha(new THREE.SphereGeometry(0.024, 12, 10), mat.preto); micPonta.position.set(0.11, -0.2, 0.28); fone.add(micPonta);
  } else {
    const boina = new THREE.Group(); boina.position.set(-0.02, R * 0.95, -0.02); boina.rotation.set(-0.15, 0, 0.22); cab.add(boina); extras.boina = boina;
    boina.add(malha(elipsoide(0.24, 0.085, 0.235, 28, 14), mat.boina));
    const faixa = malha(new THREE.TorusGeometry(0.205, 0.02, 8, 30), mat.couro); faixa.rotation.x = Math.PI / 2; faixa.position.y = -0.04; boina.add(faixa);
    const dist = malha(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 6), mat.ouro); dist.rotation.x = Math.PI / 2 - 0.3; dist.position.set(0.12, 0.0, 0.17); boina.add(dist);
    for (const l of [1, -1]) {                           // orelhas de verdade
      const o = malha(elipsoide(0.035, 0.06, 0.03), mat.pele); o.position.copy(P(l, 0.05, 0.05, -0.01)); cab.add(o);
    }
  }

  // ----- extras das skins (ideias do chat) -----
  if (!B) {
    // skin EMO: franja longa caindo sobre um olho
    extras.franja = new THREE.Group(); cab.add(extras.franja);
    const fr = [];
    for (let i = 0; i < 11; i++) {
      const o = i / 10;
      fr.push(tuboAfunilado([V3(-0.16 + o * 0.22, R * 1.02, 0.02 + o * 0.02), V3(-0.1 + o * 0.2, R * 0.8, R * 0.72), V3(-0.02 + o * 0.17, R * 0.42, R * 0.98),
        V3(0.05 + o * 0.13, R * 0.12 - o * 0.03, R * 1.02)], 0.045, 0.006, 16, 7, t => 0.045 * Math.pow(1 - t, 0.7) + 0.005));
    }
    extras.franja.add(malha(mesclar(fr), mat.cabelo)); extras.franja.visible = false;
    // skin CAVANHAQUE
    extras.cavanhaque = new THREE.Group(); cab.add(extras.cavanhaque);
    const cv = [];
    for (let i = 0; i < 10; i++) {
      const o = (i / 9 - 0.5);
      const r0 = P(o * 0.35, -0.74, 0.66, -0.004);
      cv.push(tuboAfunilado([r0, r0.clone().add(V3(o * 0.02, -0.05, 0.02)), r0.clone().add(V3(o * 0.01, -0.1 - (0.5 - Math.abs(o)) * 0.05, 0.02))], 0.022, 0.004, 8, 6));
    }
    extras.cavanhaque.add(malha(mesclar(cv), mat.cabelo)); extras.cavanhaque.visible = false;
    // power-up EXTINTOR: extintor vermelho preso na mochila (vira jetpack)
    extras.extintor = new THREE.Group(); extras.extintor.position.set(0, 0.06, -0.34); mochila.add(extras.extintor);
    const vermelho = new THREE.MeshStandardMaterial({ color: 0xd32020, roughness: 0.35, metalness: 0.2 });
    const cil = malha(new THREE.CylinderGeometry(0.085, 0.085, 0.36, 18), vermelho); extras.extintor.add(cil);
    const tampa = malha(new THREE.SphereGeometry(0.085, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), vermelho); tampa.position.y = 0.18; extras.extintor.add(tampa);
    const valv = malha(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 10), mat.prata); valv.position.y = 0.27; extras.extintor.add(valv);
    const bico = malha(new THREE.CylinderGeometry(0.035, 0.02, 0.1, 10), mat.preto); bico.position.y = -0.22; extras.extintor.add(bico);
    const rot = malha(new THREE.PlaneGeometry(0.1, 0.12), mat.branco); rot.position.set(0, 0.02, -0.087); rot.rotation.y = Math.PI; extras.extintor.add(rot);
    extras.extintor.visible = false;
    // skin ROQUEIRO: óculos escuros + spikes no ombro
    extras.oculos = new THREE.Group(); cab.add(extras.oculos);
    const lenteO = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0d, roughness: 0.1, clearcoat: 1 });
    for (const l of [1, -1]) { const le = malha(elipsoide(0.085, 0.055, 0.025), lenteO); le.position.copy(P(l * 0.34, 0.15, 0.93, 0.035)); le.rotation.y = l * 0.3; extras.oculos.add(le); }
    const ponteO = malha(caixaRedonda(0.1, 0.016, 0.016, 0.006), mat.prata); ponteO.position.copy(P(0, 0.2, 1, 0.05)); extras.oculos.add(ponteO);
    extras.oculos.visible = false;
    extras.spikes = new THREE.Group(); tronco.add(extras.spikes);
    for (const l of [1, -1]) for (let i = 0; i < 4; i++) { const s = malha(new THREE.ConeGeometry(0.022, 0.06, 8), mat.prata); s.position.set(l * (0.2 + i * 0.025), 0.47 - i * 0.012, -0.05 + i * 0.03); s.rotation.z = -l * 0.6; extras.spikes.add(s); }
    extras.spikes.visible = false;
    // skin MENINA: cabelo comprido + laço (mantém bigode, rosto e fone)
    extras.cabeloLongo = new THREE.Group(); cab.add(extras.cabeloLongo);
    const cl = [];
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * 0.35 + (i / 25) * Math.PI * 1.3, r0 = V3(Math.sin(a) * R * 0.95, R * 0.55, Math.cos(a) * R * 0.95);
      const fora = V3(Math.sin(a), 0, Math.cos(a));
      cl.push(tuboAfunilado([r0, r0.clone().addScaledVector(fora, 0.08).add(V3(0, -0.12, 0)), r0.clone().addScaledVector(fora, 0.1).add(V3(0, -0.36, -0.02)),
        r0.clone().addScaledVector(fora, 0.08).add(V3(0, -0.56 - rnd() * 0.06, -0.04))], 0.05, 0.01, 14, 7));
    }
    extras.cabeloLongo.add(malha(mesclar(cl), mat.cabelo));
    const rosa = new THREE.MeshStandardMaterial({ color: 0xff5fa8, roughness: 0.45 });
    const laco = new THREE.Group(); laco.position.set(0.12, R * 1.0, 0.1); laco.rotation.set(-0.3, 0.3, 0.3); extras.cabeloLongo.add(laco);
    for (const l of [1, -1]) { const asa = malha(elipsoide(0.07, 0.045, 0.03), rosa); asa.position.x = l * 0.06; asa.rotation.z = l * 0.4; laco.add(asa); }
    laco.add(malha(new THREE.SphereGeometry(0.03, 10, 8), rosa));
    extras.cabeloLongo.visible = false;
  } else {
    // skin PRAIA: óculos escuros
    extras.oculos = new THREE.Group(); cab.add(extras.oculos);
    const lente = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.1, clearcoat: 1 });
    for (const l of [1, -1]) { const le = malha(elipsoide(0.075, 0.05, 0.025), lente); le.position.copy(P(l * 0.34, 0.15, 0.93, 0.03)); le.rotation.y = l * 0.3; extras.oculos.add(le); }
    const ponte = malha(caixaRedonda(0.09, 0.015, 0.015, 0.006), mat.preto); ponte.position.copy(P(0, 0.2, 1, 0.04)); extras.oculos.add(ponte);
    extras.oculos.visible = false;
  }

  // xícara de café (Bandola no menu)
  let xicara = null;
  if (B) {
    xicara = new THREE.Group();
    const copo = malha(new THREE.CylinderGeometry(0.045, 0.036, 0.09, 16), mat.branco); xicara.add(copo);
    const cafe = malha(new THREE.CylinderGeometry(0.04, 0.04, 0.005, 16), mat.couro); cafe.position.y = 0.04; xicara.add(cafe);
    const asa = malha(new THREE.TorusGeometry(0.022, 0.007, 6, 12), mat.branco); asa.position.x = 0.05; xicara.add(asa);
    xicara.position.set(0, -0.03, 0.07);
    bracos[1].mao.add(xicara);
  }
  // extintor na mão direita do Bandola (dança do menu — pedido do Cristian)
  let extintorMao = null;
  if (B) {
    extintorMao = new THREE.Group();
    const verm = new THREE.MeshStandardMaterial({ color: 0xd32020, roughness: 0.35, metalness: 0.2 });
    const cil = malha(new THREE.CylinderGeometry(0.075, 0.075, 0.32, 18), verm); extintorMao.add(cil);
    const tampa = malha(new THREE.SphereGeometry(0.075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), verm); tampa.position.y = 0.16; extintorMao.add(tampa);
    const valv = malha(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 10), mat.prata); valv.position.y = 0.24; extintorMao.add(valv);
    const mang = malha(new THREE.CylinderGeometry(0.018, 0.012, 0.16, 8), mat.preto); mang.position.set(0.05, 0.27, 0); mang.rotation.z = -1.0; extintorMao.add(mang);
    const rot = malha(new THREE.PlaneGeometry(0.09, 0.11), mat.branco); rot.position.set(0, 0.0, 0.077); extintorMao.add(rot);
    extintorMao.rotation.x = Math.PI; extintorMao.position.set(0, -0.13, 0.03);
    extintorMao.visible = false; bracos[1].mao.add(extintorMao);
  }

  // ----- poses -----
  const NOMES = ['qy', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'cE', 'jE', 'cD', 'jD', 'aE', 'aD', 'bE', 'oE', 'bD', 'oD', 'bEz', 'bDz', 'gx', 'gz', 'pern'];
  const atual = {}; NOMES.forEach(n => atual[n] = 0);
  const alvo = {}; NOMES.forEach(n => alvo[n] = 0);
  const est = { fase: 0, tempo: 0, piscar: 2, piscando: 0, expr: 'normal', mochilaV: 0, mochilaA: 0, cabeloA: 0, cabeloV: 0, esmagar: 0, ultimoQY: 0 };

  function poseCorrida(f, intens = 1) {
    const s = Math.sin(f), c = Math.cos(f);
    alvo.cE = (-0.85 * s - 0.15) * intens; alvo.jE = 0.25 + 1.35 * Math.pow(Math.max(0, c), 1.2) * intens;
    alvo.cD = (0.85 * s - 0.15) * intens; alvo.jD = 0.25 + 1.35 * Math.pow(Math.max(0, -c), 1.2) * intens;
    alvo.bE = 0.8 * s * intens; alvo.bD = -0.8 * s * intens; alvo.oE = -1.35; alvo.oD = -1.35;
    alvo.bEz = 0.12; alvo.bDz = -0.12;
    alvo.qy = 0.055 * Math.abs(c) * intens - 0.02; alvo.tx = 0.22; alvo.ty = 0.2 * s * intens; alvo.tz = 0;
    alvo.hx = -0.12; alvo.hy = -0.13 * s * intens; alvo.hz = 0;
  }
  function zerar() { NOMES.forEach(n => alvo[n] = 0); alvo.oE = alvo.oD = -0.25; alvo.bEz = 0.1; alvo.bDz = -0.1; }

  // modo: 'parado' 'correr' 'pular' 'cair' 'rolar' 'tropeco' 'batido' 'erguido' 'agarrar' 'cafe' 'apitar'
  function animar(dt, modo, o = {}) {
    est.tempo += dt; const t = est.tempo;
    zerar();
    const vel = o.vel || 14;
    if (modo === 'correr' || modo === 'tropeco' || modo === 'apitar') {
      est.fase += dt * (vel * 0.62 + 4.5);
      poseCorrida(est.fase);
      if (modo === 'tropeco') {
        alvo.bE = -2.5 + Math.sin(t * 28) * 0.5; alvo.bD = -2.3 + Math.cos(t * 26) * 0.5; alvo.bEz = 0.9; alvo.bDz = -0.9;
        alvo.oE = alvo.oD = -0.4; alvo.tx = -0.25; alvo.hx = -0.3;
      }
      if (modo === 'apitar') { alvo.bD = -2.25; alvo.oD = -2.1; alvo.bDz = 0.35; alvo.hx = -0.25; }
    } else if (modo === 'pular' || modo === 'cair') {
      const subindo = modo === 'pular';
      alvo.cE = subindo ? -1.15 : -0.55; alvo.jE = subindo ? 1.7 : 0.6; alvo.cD = subindo ? -0.25 : -0.2; alvo.jD = subindo ? 0.9 : 0.35;
      alvo.bE = -2.3; alvo.bD = -1.0; alvo.bEz = 0.55; alvo.bDz = -0.4; alvo.oE = -0.5; alvo.oD = -1.2;
      alvo.tx = 0.12; alvo.hx = 0.08; alvo.qy = 0;
    } else if (modo === 'rolar') {
      alvo.cE = alvo.cD = -2.0; alvo.jE = alvo.jD = 2.35; alvo.tx = 0.95; alvo.hx = 0.45;
      alvo.bE = alvo.bD = -1.3; alvo.oE = alvo.oD = -1.9; alvo.bEz = 0.3; alvo.bDz = -0.3;
      alvo.qy = -0.18; alvo.gx = (o.prog || 0) * Math.PI * 2;
    } else if (modo === 'batido') {                    // bateu: cai para trás
      alvo.tx = -0.55; alvo.hx = -0.4; alvo.cE = -0.9; alvo.jE = 0.4; alvo.cD = -0.5; alvo.jD = 0.8;
      alvo.bE = -2.6; alvo.bD = -2.4; alvo.bEz = 1.1; alvo.bDz = -1.1; alvo.qy = -0.25;
    } else if (modo === 'erguido') {                   // pendurado pela gola, esperneando
      alvo.cE = -0.35 + Math.sin(t * 15) * 0.55; alvo.jE = 0.7 + Math.sin(t * 15 + 1) * 0.4;
      alvo.cD = -0.35 - Math.sin(t * 15) * 0.55; alvo.jD = 0.7 - Math.sin(t * 15 + 1) * 0.4;
      alvo.bE = -2.4 + Math.sin(t * 18) * 0.45; alvo.bD = -2.4 + Math.cos(t * 17) * 0.45; alvo.bEz = 0.7; alvo.bDz = -0.7; alvo.oE = alvo.oD = -0.6;
      alvo.tx = -0.08; alvo.hx = -0.12 + Math.sin(t * 9) * 0.06; alvo.hz = Math.sin(t * 7) * 0.08;
    } else if (modo === 'agarrar') {                   // Bandola segurando pela gola e sacudindo o punho
      alvo.bE = -2.05; alvo.bEz = -0.35; alvo.oE = -0.55;
      alvo.bD = -2.7; alvo.bDz = 0.2; alvo.oD = -1.6 + Math.sin(t * 16) * 0.4;
      alvo.tx = 0.08; alvo.hx = -0.05 + Math.sin(t * 16) * 0.03; alvo.cE = -0.1; alvo.cD = 0.15; alvo.jE = 0.15; alvo.jD = 0.1;
    } else if (modo === 'abracar') {                   // Bandola: pegou e deu um abraço
      alvo.bE = -1.5; alvo.bEz = -0.8; alvo.oE = -1.0; alvo.bD = -1.5; alvo.bDz = 0.8; alvo.oD = -1.0;
      alvo.tx = 0.1; alvo.hx = 0.08; alvo.hz = Math.sin(t * 3) * 0.12; alvo.ty = Math.sin(t * 3) * 0.15; alvo.qy = Math.abs(Math.sin(t * 6)) * 0.02;
    } else if (modo === 'bracosAbertos') {             // Bandola saindo do bueiro: "BOA NOITE, OPEPI!"
      alvo.bE = -0.5; alvo.bEz = 1.35; alvo.oE = -0.4 + Math.sin(t * 10) * 0.2; alvo.bD = -0.5; alvo.bDz = -1.35; alvo.oD = -0.4 - Math.sin(t * 10) * 0.2;
      alvo.tx = -0.1; alvo.hx = -0.15; alvo.cE = -0.2; alvo.cD = 0.2;
    } else if (modo === 'voar') {                      // jetpack de extintor
      alvo.cE = -0.35 + Math.sin(t * 6) * 0.15; alvo.jE = 0.6; alvo.cD = -0.15 - Math.sin(t * 6) * 0.15; alvo.jD = 0.5;
      alvo.bE = -0.4; alvo.bEz = 1.0; alvo.oE = -0.3; alvo.bD = -0.4; alvo.bDz = -1.0; alvo.oD = -0.3;
      alvo.tx = 0.45; alvo.hx = -0.35; alvo.qy = Math.sin(t * 4) * 0.03;
    } else if (modo === 'skate' || modo === 'deslizar') {  // em cima da manteiga / escorregando no leite
      alvo.cE = -0.55; alvo.jE = 0.9; alvo.cD = 0.25; alvo.jD = 0.6; alvo.ty = 0.55; alvo.tx = 0.15; alvo.hy = -0.45;
      alvo.bE = -0.3; alvo.bEz = 1.1 + Math.sin(t * 5) * 0.1; alvo.bD = 0.3; alvo.bDz = -1.1 - Math.sin(t * 5) * 0.1; alvo.oE = alvo.oD = -0.3;
      alvo.qy = -0.12 + Math.sin(t * 7) * 0.015;
      if (modo === 'deslizar') { alvo.bE = -1.8; alvo.bD = -1.6; alvo.hx = -0.2; }
    } else if (modo === 'desespero') {                 // Bandola encostou: corre com os braços para cima
      est.fase += dt * (vel * 0.7 + 5); poseCorrida(est.fase);
      alvo.bE = -2.7 + Math.sin(t * 22) * 0.35; alvo.bD = -2.7 + Math.cos(t * 22) * 0.35; alvo.bEz = 0.5; alvo.bDz = -0.5; alvo.oE = alvo.oD = -0.35;
      alvo.tx = 0.05; alvo.hx = -0.2;
    } else if (modo === 'comer') {                     // comendo o pepino da segunda chance
      alvo.bD = -1.75; alvo.oD = -2.2 + Math.sin(t * 20) * 0.15; alvo.bDz = 0.2; alvo.hx = 0.1; alvo.qy = 0;
    } else if (modo === 'cafe') {                      // Bandola tomando café, distraído
      const gole = (t % 4) < 1.2;
      alvo.bD = gole ? -1.75 : -1.1; alvo.oD = gole ? -2.1 : -1.7; alvo.bDz = 0.15;
      alvo.bE = 0.05; alvo.oE = -0.3; alvo.hx = gole ? -0.25 : 0.05 + Math.sin(t * 0.8) * 0.03; alvo.hy = gole ? 0 : Math.sin(t * 0.5) * 0.25;
      alvo.qy = Math.sin(t * 1.6) * 0.008;
    } else if (modo === 'dancar') {                    // menu: dança no ritmo da música (o.batida = posição em batidas)
      const b = o.batida != null ? o.batida : t * 130 / 60, fb = b * Math.PI * 2;
      const desce = Math.pow(Math.max(0, Math.cos(fb)), 2);       // abaixa em cada batida
      const lado = Math.sin(fb / 2);                               // vai e volta a cada 2 batidas
      const passo = Math.floor(b / 8) % 2;                         // troca de passo a cada 2 compassos
      alvo.qy = 0.01 - 0.07 * desce; alvo.cE = alvo.cD = -0.32 * desce; alvo.jE = alvo.jD = 0.62 * desce;
      alvo.ty = 0.28 * lado; alvo.tz = 0.07 * lado; alvo.tx = 0.05 + 0.07 * desce;
      alvo.hx = -0.06 + 0.14 * desce; alvo.hy = -0.15 * lado; alvo.hz = -0.1 * lado;
      if (passo === 0) {                                           // braços revezando para cima
        alvo.bE = -1.35 - 1.2 * lado; alvo.bEz = 0.25; alvo.oE = -0.35 - 0.8 * Math.max(0, -lado);
        alvo.bD = -1.35 + 1.2 * lado; alvo.bDz = -0.25; alvo.oD = -0.35 - 0.8 * Math.max(0, lado);
      } else {                                                     // braços abertos balançando + chutinho
        const s2 = Math.sin(fb), k1 = Math.max(0, lado), k2 = Math.max(0, -lado);
        alvo.bE = -0.35; alvo.bEz = 1.05 + 0.3 * s2; alvo.oE = -0.5 - 0.4 * s2;
        alvo.bD = -0.35; alvo.bDz = -1.05 - 0.3 * s2; alvo.oD = -0.5 + 0.4 * s2;
        alvo.gz = 0.08 * lado;
        alvo.cE -= 0.55 * k1; alvo.jE += 0.5 * k1; alvo.cD -= 0.55 * k2; alvo.jD += 0.5 * k2;
      }
      if (o.extintor) { alvo.bD = -2.45 + 0.3 * Math.sin(fb); alvo.bDz = 0.12; alvo.oD = -0.35 - 0.25 * Math.max(0, Math.sin(fb)); }
    } else {                                           // parado (menu): respira e arruma o fone
      const arrumar = (t % 5) < 1.6;
      alvo.qy = Math.sin(t * 1.8) * 0.01; alvo.tx = 0.02; alvo.ty = Math.sin(t * 0.6) * 0.06;
      alvo.hx = Math.sin(t * 0.9) * 0.04; alvo.hy = Math.sin(t * 0.45) * 0.15; alvo.hz = 0.05;
      alvo.bD = arrumar ? -0.5 : 0.05; alvo.bDz = arrumar ? -2.15 : -0.12; alvo.oD = arrumar ? -1.95 : -0.3;
      alvo.bE = 0.08; alvo.bEz = 0.12; alvo.oE = -0.25; alvo.cE = -0.04; alvo.cD = 0.03;
    }
    if (o.lean) alvo.gz = o.lean;
    // mistura suave entre poses (transições sem estalo); o giro do rolamento não é misturado
    const k = 1 - Math.exp(-dt * (o.rapido ? 30 : 16));
    for (const n of NOMES) atual[n] += (alvo[n] - atual[n]) * k;
    if (modo === 'rolar') atual.gx = alvo.gx; else if (Math.abs(atual.gx) > 0.01 && modo !== 'rolar') atual.gx = 0;

    // aplica
    quadril.position.y = 0.8 * E + atual.qy;
    tronco.rotation.set(atual.tx, atual.ty, atual.tz);
    cab.rotation.set(atual.hx, atual.hy, atual.hz);
    giro.rotation.set(atual.gx, 0, atual.gz);
    const [pE, pD] = pernas;
    pE.o0.rotation.x = atual.cE; pE.o1.rotation.x = atual.jE; pE.o2.rotation.x = -(atual.cE + atual.jE) * 0.6;
    pD.o0.rotation.x = atual.cD; pD.o1.rotation.x = atual.jD; pD.o2.rotation.x = -(atual.cD + atual.jD) * 0.6;
    const [bE, bD] = bracos;
    bE.o0.rotation.set(atual.bE, 0, atual.bEz); bE.o1.rotation.x = atual.oE;
    bD.o0.rotation.set(atual.bD, 0, atual.bDz); bD.o1.rotation.x = atual.oD;
    if (xicara) xicara.visible = modo === 'cafe';
    if (extintorMao) extintorMao.visible = modo === 'dancar' && !!o.extintor;

    // esmagar/esticar (pulo e aterrissagem)
    est.esmagar *= Math.exp(-dt * 9);
    const sq = est.esmagar;
    base.scale.set(1 + sq * 0.14, 1 - sq * 0.18, 1 + sq * 0.14);

    // movimento secundário: mochila e cabelo com mola
    const vy = (atual.qy - est.ultimoQY) / Math.max(dt, 1e-3) + (o.vy || 0) * 0.08; est.ultimoQY = atual.qy;
    if (mochila) {
      const alvoM = THREE.MathUtils.clamp(-vy * 0.12, -0.45, 0.45);
      est.mochilaV += ((alvoM - est.mochilaA) * 160 - est.mochilaV * 12) * dt; est.mochilaA += est.mochilaV * dt;
      mochila.rotation.x = est.mochilaA * 0.6;
    }
    est.cabeloV += ((THREE.MathUtils.clamp(-vy * 0.04, -0.12, 0.12) - est.cabeloA) * 200 - est.cabeloV * 14) * dt; est.cabeloA += est.cabeloV * dt;
    cabeloG.rotation.x = est.cabeloA;

    // olhos: piscar + expressões
    est.piscar -= dt;
    if (est.piscar <= 0) { est.piscando = 0.14; est.piscar = 2 + Math.random() * 3; }
    if (est.piscando > 0) est.piscando -= dt;
    const fechado = est.piscando > 0 ? 1 : 0;
    const ex = o.expr || (B ? 'bravo' : 'alegre');
    for (const ol of olhos) {
      let aberto = B ? -0.15 : -0.55, inclina = 0;
      if (ex === 'susto') aberto = -0.95;
      if (ex === 'bravo') { aberto = B ? 0.05 : -0.15; inclina = -ol.lado * 0.38; }
      if (ex === 'piscadinha' && ol.lado === 1) aberto = 1.5;
      const a = fechado ? 1.55 : aberto;
      ol.palpG.rotation.x += (a - ol.palpG.rotation.x) * Math.min(1, dt * (fechado ? 40 : 14));
      ol.palpG.rotation.z = inclina;
      ol.iris.rotation.y = o.olharX || Math.sin(t * 0.7) * 0.15;
      ol.iris.rotation.x = o.olharY || 0;
    }
    for (const s of sobr) {
      let rz = 0, y = 0;
      if (ex === 'susto') { y = 0.03; rz = s.lado * 0.15; }
      if (ex === 'bravo') { y = -0.01; rz = -s.lado * 0.4; }
      if (ex === 'alegre') { y = 0.008; }
      s.g.rotation.z += (rz - s.g.rotation.z) * Math.min(1, dt * 12);
      s.g.position.y += ((P(s.lado * 0.3, 0.37, 0.9).y + y) - s.g.position.y) * Math.min(1, dt * 12);
    }
    let by = 1, bx = 1;
    if (ex === 'susto') { by = 2.4; bx = 0.65; }
    if (ex === 'bravo') { by = B ? 1.9 + Math.sin(t * 14) * 0.4 : 1.2; bx = 1.1; }
    if (ex === 'alegre') { by = 1.2; }
    boca.scale.x += (bx - boca.scale.x) * Math.min(1, dt * 12);
    boca.scale.y += (by - boca.scale.y) * Math.min(1, dt * 12);
    dentes.visible = ex !== 'susto';
  }

  fundir(raiz);
  return {
    raiz, animar, est, pernas, bracos, mat,
    pousar() { est.esmagar = 1; },
    extras,
    // skins pedidas pelo chat — Opepi: normal · emo · cavanhaque | Bandola: farda · praia · neve
    skin(nome) {
      if (!B) {
        extras.franja.visible = nome === 'emo';
        extras.cavanhaque.visible = nome === 'cavanhaque';
        extras.oculos.visible = extras.spikes.visible = nome === 'roqueiro';
        extras.cabeloLongo.visible = nome === 'menina';
        mat.laranja.color.set(nome === 'emo' || nome === 'menina' ? 0xff3d9a : nome === 'roqueiro' ? 0xd01818 : 0xff7a1a);
        mat.roupa.map = nome === 'arcoiris' ? TEX_P.arcoiris : nome === 'roqueiro' ? TEX_P.couro : TEX_P.moletom;
        mat.roupa.roughness = nome === 'roqueiro' ? 0.35 : 0.95; mat.roupa.needsUpdate = true;
      } else {
        const forte = nome === 'marombeiro';                 // Bandola marombeiro: braços e peito enormes
        tronco.scale.set(forte ? 1.22 : 1, 1, forte ? 1.15 : 1);
        for (const b of bracos) b.om.scale.set(forte ? 1.5 : 1, forte ? 1.04 : 1, forte ? 1.5 : 1);
        pescoco.scale.set(forte ? 1 / 1.22 : 1, 1, forte ? 1 / 1.15 : 1);
        if (forte) nome = 'farda';
        const tex = nome === 'praia' ? TEX_P.florido : nome === 'neve' ? TEX_P.neve : TEX_P.camuflado;
        mat.roupa.map = tex; mat.calca.map = nome === 'praia' ? TEX_P.bermuda : tex;
        mat.roupa.needsUpdate = mat.calca.needsUpdate = true;
        extras.oculos.visible = nome === 'praia';
        extras.boina.visible = nome !== 'praia';
        mat.boina.color.set(nome === 'neve' ? 0xc62828 : 0x3e4a2b);
        mat.canelado.color.set(nome === 'neve' ? 0xdfe6ee : nome === 'praia' ? 0x1e88e5 : 0x4d5534);
      }
    },
    brilharTenis(on) { for (const p of pernas) p.pe.traverse(m => { if (m.isMesh && m.material.emissive && m.material.userData.tenis) m.material.emissive.setHex(on ? 0x2a6fff : 0); }); },
  };
}

// tênis grandes estilo mobile (~40% maiores), faixa lateral própria (sem marca)
function criarTenis(mat) {
  const g = new THREE.Group();
  const laranja = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 }); laranja.userData.tenis = true;
  const branco = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.45 }); branco.userData.tenis = true;
  const sola = malha(caixaRedonda(0.19, 0.075, 0.4, 0.032), branco); sola.position.set(0, -0.125, 0.055); g.add(sola);
  const solaFaixa = malha(caixaRedonda(0.195, 0.018, 0.405, 0.008), mat.laranja); solaFaixa.position.set(0, -0.1, 0.055); g.add(solaFaixa);
  const cabedal = malha(elipsoide(0.09, 0.075, 0.18, 24, 16), laranja); cabedal.position.set(0, -0.075, 0.05); g.add(cabedal);
  const biqueira = malha(elipsoide(0.087, 0.058, 0.09, 20, 12), branco); biqueira.position.set(0, -0.088, 0.15); g.add(biqueira);
  const gola = malha(new THREE.TorusGeometry(0.068, 0.026, 8, 20), mat.preto); gola.rotation.x = Math.PI / 2 - 0.2; gola.position.set(0, -0.015, -0.025); g.add(gola);
  const lingua = malha(caixaRedonda(0.08, 0.1, 0.03, 0.012), laranja); lingua.position.set(0, -0.005, 0.045); lingua.rotation.x = -0.5; g.add(lingua);
  for (let i = 0; i < 3; i++) {                        // cadarços
    const c = malha(caixaRedonda(0.1, 0.014, 0.018, 0.006), branco); c.position.set(0, -0.025 - i * 0.012, 0.075 + i * 0.03); c.rotation.x = -0.45; g.add(c);
  }
  for (const l of [1, -1]) {                           // faixa dupla lateral (desenho próprio)
    for (const dy of [0, 0.022]) {
      const f = malha(tuboAfunilado([V3(l * 0.088, -0.1 + dy, -0.07), V3(l * 0.094, -0.085 + dy, 0.02), V3(l * 0.088, -0.07 + dy, 0.11)], 0.007, 0.007, 8, 5), branco);
      g.add(f);
    }
  }
  return g;
}
// coturno militar (Bandola)
function criarCoturno(mat) {
  const g = new THREE.Group();
  const sola = malha(caixaRedonda(0.17, 0.06, 0.32, 0.02), mat.couro); sola.position.set(0, -0.13, 0.045); g.add(sola);
  const cano = malha(new THREE.CylinderGeometry(0.085, 0.09, 0.17, 16), mat.preto); cano.position.set(0, -0.03, -0.01); g.add(cano);
  const peito = malha(elipsoide(0.082, 0.065, 0.15, 20, 12), mat.preto); peito.position.set(0, -0.085, 0.06); g.add(peito);
  for (let i = 0; i < 4; i++) {
    const c = malha(caixaRedonda(0.07, 0.01, 0.012, 0.004), mat.cinza); c.position.set(0, 0.03 - i * 0.03, 0.08 - i * 0.004); g.add(c);
  }
  return g;
}

// ---------- PET DO BANDOLA: dinossauro (ideia do chat) ----------
function criarDino() {
  const verde = new THREE.MeshStandardMaterial({ color: 0x47b04b, roughness: 0.55 });
  const barrigaM = new THREE.MeshStandardMaterial({ color: 0xd8ecb0, roughness: 0.6 });
  const laranja = new THREE.MeshStandardMaterial({ color: 0xff8a1a, roughness: 0.5 });
  const branco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const preto = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
  const raiz = new THREE.Group(), corpo = new THREE.Group(); corpo.position.y = 0.42; raiz.add(corpo);
  corpo.add(malha(elipsoide(0.26, 0.24, 0.34), verde));
  const barriga = malha(elipsoide(0.19, 0.18, 0.2), barrigaM); barriga.position.set(0, -0.04, 0.16); corpo.add(barriga);
  const cabeca = new THREE.Group(); cabeca.position.set(0, 0.32, 0.28); corpo.add(cabeca);
  cabeca.add(malha(elipsoide(0.19, 0.17, 0.22), verde));
  const focinho = malha(elipsoide(0.15, 0.1, 0.14), verde); focinho.position.set(0, -0.04, 0.16); cabeca.add(focinho);
  const sorriso = malha(new THREE.TorusGeometry(0.08, 0.012, 6, 16, Math.PI), preto); sorriso.rotation.z = Math.PI; sorriso.position.set(0, -0.06, 0.28); cabeca.add(sorriso);
  for (const l of [1, -1]) {
    const o = malha(new THREE.SphereGeometry(0.055, 12, 10), branco); o.position.set(l * 0.09, 0.07, 0.14); cabeca.add(o);
    const p = malha(new THREE.SphereGeometry(0.028, 10, 8), preto); p.position.set(l * 0.095, 0.075, 0.19); cabeca.add(p);
    const narina = malha(new THREE.SphereGeometry(0.012, 6, 6), preto); narina.position.set(l * 0.04, 0.0, 0.3); cabeca.add(narina);
  }
  const pescoco = malha(elipsoide(0.13, 0.17, 0.13), verde); pescoco.position.set(0, 0.17, 0.2); corpo.add(pescoco);
  const cauda = malha(tuboAfunilado([V3(0, 0, -0.22), V3(0, -0.06, -0.45), V3(0, 0.02, -0.7), V3(0, 0.12, -0.85)], 0.14, 0.02, 14, 10), verde); corpo.add(cauda);
  for (let i = 0; i < 6; i++) {                       // espinhos laranja nas costas
    const e = malha(new THREE.ConeGeometry(0.045, 0.1, 8), laranja); const z = 0.2 - i * 0.16;
    e.position.set(0, 0.24 - Math.max(0, -z) * 0.25 + (i === 0 ? 0.05 : 0), z); corpo.add(e);
  }
  const pernas = [];
  for (const l of [1, -1]) {
    const pg = new THREE.Group(); pg.position.set(l * 0.15, -0.12, -0.02); corpo.add(pg);
    const coxa = malha(elipsoide(0.09, 0.16, 0.1), verde); coxa.position.y = -0.1; pg.add(coxa);
    const pe = malha(elipsoide(0.08, 0.05, 0.13), verde); pe.position.set(0, -0.26, 0.05); pg.add(pe);
    pernas.push(pg);
    if (l === 1) continue;                             // o braço de fora fica solto (segura o pepino na dança)
    const braco = malha(elipsoide(0.035, 0.08, 0.035), verde); braco.position.set(l * 0.17, 0.04, 0.22); braco.rotation.x = -0.8; corpo.add(braco);
  }
  fundir(raiz);
  const ombro = new THREE.Group(); ombro.position.set(0.17, 0.1, 0.19); corpo.add(ombro);
  const bracoD = malha(elipsoide(0.035, 0.08, 0.035), verde); bracoD.position.set(0, -0.05, 0.04); bracoD.rotation.x = -0.8; ombro.add(bracoD);
  const pepinoMao = malha(G.pepino, M.pepino); pepinoMao.scale.setScalar(0.62); pepinoMao.position.set(0, -0.3, 0.06); pepinoMao.rotation.set(0, 0, -0.5);   // em pé, na ponta do braço
  pepinoMao.visible = false; ombro.add(pepinoMao);
  let t = 0;
  return {
    raiz,
    animar(dt, modo, o = {}) {
      t += dt;
      corpo.rotation.set(0, 0, 0); cabeca.rotation.z = 0; ombro.rotation.set(0, 0, 0); pepinoMao.visible = modo === 'dancar';
      if (modo === 'dancar') {                         // menu: dança segurando o pepino
        const b = o.batida != null ? o.batida : t * 130 / 60, fb = b * Math.PI * 2;
        const desce = Math.pow(Math.max(0, Math.cos(fb)), 2), lado = Math.sin(fb / 2);
        corpo.position.y = 0.42 + 0.1 * (1 - desce);
        corpo.rotation.z = 0.16 * lado; corpo.rotation.y = 0.3 * lado;
        pernas[0].rotation.x = 0.55 * Math.max(0, lado); pernas[1].rotation.x = 0.55 * Math.max(0, -lado);
        cauda.rotation.y = Math.sin(fb) * 0.6; cabeca.rotation.x = -0.1 + 0.2 * desce; cabeca.rotation.z = -0.15 * lado; cabeca.rotation.y = 0;
        ombro.rotation.z = 2.55 + 0.35 * Math.sin(fb); ombro.rotation.x = -0.2;    // pepino lá no alto, sacudindo no ritmo
        return;
      }
      if (modo === 'correr') {
        const f = t * 16;
        corpo.position.y = 0.42 + Math.abs(Math.sin(f)) * 0.07;
        pernas[0].rotation.x = Math.sin(f) * 0.9; pernas[1].rotation.x = -Math.sin(f) * 0.9;
        cauda.rotation.y = Math.sin(f) * 0.25; cabeca.rotation.x = Math.sin(f * 2) * 0.08;
      } else {                                         // parado: balança a cauda e olha em volta
        corpo.position.y = 0.42 + (modo === 'pular' ? Math.abs(Math.sin(t * 8)) * 0.25 : 0);
        pernas[0].rotation.x = pernas[1].rotation.x = 0;
        cauda.rotation.y = Math.sin(t * 3) * 0.4; cabeca.rotation.y = Math.sin(t * 0.8) * 0.5;
      }
    },
  };
}

// ---------- MASCOTE DO IMPULSO: "Bigodito" (versão própria do pedido do impulso) ----------
function criarBigodito() {
  const ouro = new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0x7a4000, emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.3 });
  const branco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const preto = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const raiz = new THREE.Group();
  const corpo = malha(geoBigode(1.6, 0.16), ouro); corpo.position.y = 0.9; raiz.add(corpo);
  for (const l of [1, -1]) {
    const o = malha(new THREE.SphereGeometry(0.11, 14, 10), branco); o.position.set(l * 0.16, 1.12, 0.1); raiz.add(o);
    const p = malha(new THREE.SphereGeometry(0.05, 10, 8), preto); p.position.set(l * 0.16, 1.12, 0.2); raiz.add(p);
    const braco = malha(tuboAfunilado([V3(l * 0.5, 0.95, 0), V3(l * 0.7, 1.1, 0.15), V3(l * 0.65, 1.3, 0.3)], 0.04, 0.03, 8, 6), ouro); raiz.add(braco);
    const perna = malha(tuboAfunilado([V3(l * 0.15, 0.8, 0), V3(l * 0.2, 0.45, 0), V3(l * 0.22, 0.1, 0.05)], 0.045, 0.035, 8, 6), ouro); raiz.add(perna);
    const pe = malha(elipsoide(0.09, 0.05, 0.14), preto); pe.position.set(l * 0.22, 0.06, 0.08); raiz.add(pe);
  }
  return raiz;
}
