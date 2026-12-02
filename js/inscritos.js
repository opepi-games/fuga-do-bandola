'use strict';
// =====================================================================
//  MODO "JOGAR COM OS INSCRITOS" (v07) — só os trilhos, o Bandola atrás
//  e os objetos que o chat pediu na live de 01/12 (aprovados pelo Cristian).
//  Cada objeto aparece com o nome de quem pediu.
//  (carregado ANTES do jogo.js; usa as variáveis dele na hora em que é chamado)
// =====================================================================
let MODO = 'normal';   // versão pública: o modo 'inscritos' era só da live do Opepi (sem botão e sem ?modo=)   // 'normal' ou 'inscritos'
const MI = {                                            // materiais
  capaLivro: new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.6 }),
  folhas: new THREE.MeshStandardMaterial({ color: 0xf6f1e2, roughness: 0.9 }),
  manteiga: new THREE.MeshStandardMaterial({ color: 0xffe27a, roughness: 0.35 }),
  potinho: new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.4 }),
  tampa: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.5 }),
  vermelho: new THREE.MeshStandardMaterial({ color: 0xd32020, roughness: 0.35, metalness: 0.2 }),
  preto: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5 }),
  prata: new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.9, roughness: 0.2 }),
  cebola: new THREE.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.55 }),
  cebolaLinha: new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.6 }),
  casca: new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.95 }),
  madeiraIn: new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: 0.8 }),
  folhagem: new THREE.MeshStandardMaterial({ color: 0x3e8f3a, roughness: 0.8 }),
  caneco: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.35 }),
  branco: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
  pinho: new THREE.MeshStandardMaterial({ color: 0x23662a, roughness: 0.8 }),
  monstro: new THREE.MeshStandardMaterial({ color: 0x4a6b3a, roughness: 0.7 }),
  musgo: new THREE.MeshStandardMaterial({ color: 0x2f4a22, roughness: 0.95 }),
  dente: new THREE.MeshStandardMaterial({ color: 0xfff6d8, roughness: 0.4 }),
  olhoAmarelo: new THREE.MeshStandardMaterial({ color: 0xffe14a, emissive: 0x7a6000, roughness: 0.3 }),
  coracao: new THREE.MeshStandardMaterial({ color: 0xff3d6e, emissive: 0x7a0020, emissiveIntensity: 0.6, roughness: 0.3 }),
  dourado: new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.7, roughness: 0.25, emissive: 0x4a3000 }),
};
const texCaneco = canvasTex(256, 128, (g, w, h) => {      // caneco com o Opepi sorrindo
  g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e7a476'; g.beginPath(); g.arc(w / 2, h / 2, 46, 0, 7); g.fill();
  g.fillStyle = '#15100d'; g.beginPath(); g.arc(w / 2, h / 2 - 20, 46, Math.PI, 0); g.fill();
  g.fillStyle = '#111'; for (const x of [-16, 16]) { g.beginPath(); g.arc(w / 2 + x, h / 2 - 4, 6, 0, 7); g.fill(); }
  g.save(); g.translate(w / 2, h / 2 + 14); g.scale(0.55, 0.55);
  g.fill(new Path2D('M0 5 C12 18 30 16 40 5 C48 -2 55 4 58 14 C60 -8 42 -14 28 -8 C16 -4 6 -4 0 -2 C-6 -4 -16 -4 -28 -8 C-42 -14 -60 -8 -58 14 C-55 4 -48 -2 -40 5 C-30 16 -12 18 0 5Z')); g.restore();
  g.strokeStyle = '#7a1a1a'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2 + 18, 18, 0.2, Math.PI - 0.2); g.stroke();
});
const texLivro = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#1e5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd257'; g.fillRect(14, 14, w - 28, 8); g.fillRect(14, h - 22, w - 28, 8);
  g.fillStyle = '#fff'; g.font = '900 30px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('PORTUGUÊS', w / 2, h / 2 + 4);
  g.font = '700 16px system-ui,sans-serif'; g.fillText('gramática completa', w / 2, h / 2 + 30);
});

// ---------- rótulo com o objeto e quem pediu (fica em cima do objeto) ----------
function rotulo(texto) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#000000b0'; g.beginPath(); g.roundRect(4, 8, 504, 80, 30); g.fill();
  g.strokeStyle = '#ff7a1a'; g.lineWidth = 5; g.stroke();
  g.font = '900 38px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(texto, 256, 50, 490); g.fillStyle = '#ffe27a'; g.fillText(texto, 256, 50, 490);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(5.4, 1.01, 1); s.renderOrder = 5;          // maior: dá para ler quando vem vindo
  return s;
}

// ---------- catálogo (13 objetos aprovados) ----------
// tipo: 'obst' bate = perde · 'gatilho' passa por cima e acontece algo · 'item' pega · 'monstro' · 'rola'
const OBJETOS_CHAT = [
  { id: 'livro', nome: '📚 LIVRO DE PORTUGUÊS', por: '', tipo: 'obst', col: { w: 2.0, y0: 0, y1: 0.95, d: 1.2 } },
  { id: 'manteiga', nome: '🧈 POTE DE MANTEIGA', por: '', tipo: 'gatilho' },
  { id: 'noel', nome: '🎅 PAPAI NOEL', por: '', tipo: 'obst', col: { w: 1.3, y0: 0, y1: 2.2, d: 0.7 } },
  { id: 'extintorChao', nome: '🧯 EXTINTOR', por: '', tipo: 'obst', col: { w: 0.9, y0: 0, y1: 1.05, d: 0.7 } },
  { id: 'cupido', nome: '💘 FLECHA DO CUPIDO', por: '', tipo: 'item' },
  { id: 'cebola', nome: '🧅 CEBOLA GIGANTE', por: '', tipo: 'rola', col: { w: 1.7, y0: 0, y1: 1.7, d: 1.6 } },
  { id: 'arvore', nome: '🌳 ÁRVORE CAÍDA', por: '', tipo: 'obst', col: { w: 2.2, y0: 0, y1: 0.8, d: 0.8 } },
  { id: 'caneco', nome: '☕ CANECO DO PEPI', por: '', tipo: 'obst', col: { w: 1.6, y0: 0, y1: 2.3, d: 1.4 } },
  { id: 'leiteTurbo', nome: '🥛 LEITE TURBO', por: '', tipo: 'item' },
  { id: 'arvoreNatal', nome: '🎄 ÁRVORE DE NATAL', por: '', tipo: 'obst', col: { w: 1.8, y0: 0, y1: 3.0, d: 1.6 } },
  { id: 'bueiroAberto', nome: '🕳️ BUEIRO SEM TAMPA', por: '', tipo: 'gatilho' },
  { id: 'pepinoMal', nome: '🥒 PEPINO DO MAL', por: '', tipo: 'gatilho' },
  { id: 'monstro', nome: '👹 MONSTRÃO DO BREJO', por: '', tipo: 'monstro', col: { w: 1.6, y0: 0, y1: 2.4, d: 1.0 } },
];
const caixaM = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const cil = (rt, rb, h, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; return m; };

function modeloObjeto(id) {
  const g = new THREE.Group();
  if (id === 'livro') {                                  // livro gigante deitado
    const mats = [MI.folhas, MI.folhas, new THREE.MeshStandardMaterial({ map: texLivro, roughness: 0.6 }), MI.capaLivro, MI.folhas, MI.capaLivro];
    const l = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 1.2), mats); l.position.y = 0.45; l.castShadow = true; g.add(l);
  } else if (id === 'manteiga') {                        // pote de manteiga aberto + manteiga espalhada
    const pote = cil(0.45, 0.4, 0.35, MI.potinho); pote.position.set(0.6, 0.18, 0.4); g.add(pote);
    const dentro = cil(0.42, 0.42, 0.05, MI.manteiga); dentro.position.set(0.6, 0.34, 0.4); g.add(dentro);
    const tampa = cil(0.47, 0.47, 0.06, MI.tampa); tampa.position.set(-0.5, 0.05, 0.6); tampa.rotation.z = 0.3; g.add(tampa);
    const poca = new THREE.Mesh(new THREE.CircleGeometry(1, 20), MI.manteiga); poca.rotation.x = -Math.PI / 2; poca.scale.set(1, 1.4, 1); poca.position.y = 0.03; g.add(poca);
  } else if (id === 'noel') {
    const n = criarNPC('noel'); for (const b of n.userData.bracos) b.rotation.z *= 0.5; g.add(n);
    const saco = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), MI.vermelho); saco.position.set(0.55, 0.45, -0.3); g.add(saco);
  } else if (id === 'extintorChao') {
    const c = cil(0.32, 0.32, 0.9, MI.vermelho); c.position.y = 0.45; g.add(c);
    const topo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MI.vermelho); topo.position.y = 0.9; g.add(topo);
    const v = cil(0.08, 0.08, 0.18, MI.prata, 10); v.position.y = 1.25; g.add(v);
    const mang = cil(0.05, 0.05, 0.5, MI.preto, 8); mang.position.set(0.3, 1.1, 0); mang.rotation.z = 1.2; g.add(mang);
  } else if (id === 'cupido') {                          // flecha com coração, flutuando
    const haste = cil(0.035, 0.035, 1.6, MI.dourado, 8); haste.rotation.z = Math.PI / 2; g.add(haste);
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 10), MI.dourado); ponta.rotation.z = -Math.PI / 2; ponta.position.x = 0.95; g.add(ponta);
    for (const s of [1, -1]) { const pena = caixaM(0.3, 0.02, 0.18, MI.coracao, -0.75, 0, s * 0.08); pena.rotation.x = s * 0.5; g.add(pena); }
    const cor = coracao3D(0.4); cor.position.set(0.2, 0.05, 0); g.add(cor);
    g.userData.flutua = 1.3;
  } else if (id === 'cebola') {                          // cebola gigante (rola)
    const geo = new THREE.SphereGeometry(0.85, 24, 18); const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = v.y > 0 ? 1 + v.y * 0.35 : 1; pos.setXYZ(i, v.x / k * 1.05, v.y * 1.05, v.z / k * 1.05); }
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, MI.cebola); c.castShadow = true; g.add(c);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.015, 4, 30), MI.cebolaLinha); l.rotation.y = i / 6 * Math.PI; g.add(l); }
    const raiz = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 8), MI.cebolaLinha); raiz.position.y = 1.1; g.add(raiz);
    const corpo = new THREE.Group(); corpo.add(...g.children.splice(0)); corpo.position.y = 0.88; g.add(corpo); g.userData.rolar = corpo;
  } else if (id === 'arvore') {                          // tronco caído atravessado
    const t = cil(0.38, 0.42, 2.6, MI.casca, 14); t.rotation.z = Math.PI / 2; t.position.y = 0.4; g.add(t);
    for (const x of [-1.3, 1.3]) { const anel = new THREE.Mesh(new THREE.CircleGeometry(0.38, 14), MI.madeiraIn); anel.position.set(x, 0.4, 0); anel.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(anel); }
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), MI.folhagem); f.position.set(-0.8 + i * 0.8, 0.75, (i - 1) * 0.2); g.add(f); }
  } else if (id === 'caneco') {                          // caneca gigante com o Opepi sorrindo
    const lado = new THREE.MeshStandardMaterial({ map: texCaneco, roughness: 0.35 });
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.68, 2.0, 28, 1, false), [lado, MI.branco, MI.caneco]); c.position.y = 1.0; c.rotation.y = -Math.PI / 2; c.castShadow = true; g.add(c);
    const asa = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 10, 20), MI.caneco); asa.position.set(0.78, 1.0, 0); g.add(asa);
    const cafe = cil(0.66, 0.66, 0.04, new THREE.MeshStandardMaterial({ color: 0x3b2314 })); cafe.position.y = 1.95; g.add(cafe);
  } else if (id === 'leiteTurbo') {                      // caixinha de leite com raio
    const mats = [MI.branco, MI.branco, MI.branco, MI.branco, new THREE.MeshStandardMaterial({ map: TEX_LEITE }), new THREE.MeshStandardMaterial({ map: TEX_LEITE })];
    const cx = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), mats); cx.castShadow = true; g.add(cx);
    const topo = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 4), MI.branco); topo.rotation.y = Math.PI / 4; topo.position.y = 0.52; g.add(topo);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 28), new THREE.MeshStandardMaterial({ color: 0x3bc4ff, emissive: 0x1a6aff, emissiveIntensity: 1.2 })); g.add(aro);
    g.userData.flutua = 1.1;
  } else if (id === 'arvoreNatal') {                     // pinheiro com luzinhas + presente na frente (no trilho do lado)
    const t = criarArvore('natalina'); t.scale.setScalar(0.62); g.add(t);
  } else if (id === 'bueiroAberto') {
    const borda = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 8, 24), MI.prata); borda.rotation.x = Math.PI / 2; borda.position.y = 0.03; g.add(borda);
    const buraco = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshBasicMaterial({ color: 0x020202 })); buraco.rotation.x = -Math.PI / 2; buraco.position.y = 0.035; g.add(buraco);
    const cone = cil(0.05, 0.25, 0.6, M.cone || MI.caneco, 10); cone.position.set(1.0, 0.3, 0.6); g.add(cone);
  } else if (id === 'pepinoMal') {                       // pepino com cara de bravo
    const p = new THREE.Mesh(G.pepino, M.pepino); p.scale.setScalar(2.6); p.rotation.z = -0.5; p.position.y = 0.85; g.add(p);
    for (const l of [1, -1]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), MI.branco); o.position.set(l * 0.14, 1.15, 0.38); g.add(o);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), MI.preto); pu.position.set(l * 0.14, 1.13, 0.47); g.add(pu);
      const sob = caixaM(0.16, 0.035, 0.03, MI.preto, l * 0.15, 1.3, 0.45); sob.rotation.z = -l * 0.5; g.add(sob);
    }
    const boca = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), MI.preto); boca.position.set(0, 0.92, 0.44); g.add(boca);
  } else if (id === 'monstro') {                         // Monstrão do brejo (personagem próprio)
    const corpo = new THREE.Group(); g.add(corpo); g.userData.corpo = corpo;
    const geo = new THREE.SphereGeometry(0.85, 24, 18); const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.08 * Math.sin(v.x * 8) * Math.cos(v.y * 6); pos.setXYZ(i, v.x * n, v.y * 1.25 * n, v.z * 0.85 * n); }
    geo.computeVertexNormals();
    const b = new THREE.Mesh(geo, MI.monstro); b.position.y = 1.25; b.castShadow = true; corpo.add(b);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 6), MI.musgo); const a = i / 9 * Math.PI * 2; m.position.set(Math.cos(a) * 0.5, 2.25, Math.sin(a) * 0.4); m.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); corpo.add(m); }
    for (const l of [1, -1]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), MI.olhoAmarelo); o.position.set(l * 0.3, 1.7, 0.62); corpo.add(o);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), MI.preto); p.position.set(l * 0.3, 1.7, 0.8); corpo.add(p);
      const braco = cil(0.13, 0.17, 1.0, MI.monstro, 10); braco.position.set(l * 0.95, 1.3, 0.25); braco.rotation.set(-1.1, 0, l * 0.5); corpo.add(braco);
      const mao = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), MI.musgo); mao.position.set(l * 1.15, 1.45, 0.7); corpo.add(mao);
      const perna = cil(0.2, 0.22, 0.6, MI.monstro, 10); perna.position.set(l * 0.35, 0.3, 0); corpo.add(perna);
    }
    const boca = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MI.preto); boca.scale.set(1.2, 0.6, 0.5); boca.position.set(0, 1.25, 0.66); boca.rotation.x = -0.2; corpo.add(boca);
    for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), MI.dente); d.rotation.x = Math.PI; d.position.set(-0.21 + i * 0.14, 1.24, 0.78); corpo.add(d); }
  }
  return g;
}
function coracao3D(esc) {
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.35); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }); geo.center(); geo.scale(esc, esc, esc);
  return new THREE.Mesh(geo, MI.coracao);
}

// ---------- gerador do modo inscritos: 1 ou 2 objetos por trecho, sempre um trilho livre ----------
let ultimoObjetoChat = '';
function sortearObjetoChat() {
  let o; do { o = OBJETOS_CHAT[(Math.random() * OBJETOS_CHAT.length) | 0]; } while (o.id === ultimoObjetoChat && OBJETOS_CHAT.length > 1);
  ultimoObjetoChat = o.id; return o;
}
function criarObjetoChat(def, pista, z) {
  liberarEspaco(pista, z, 5);
  const g = def.id === 'caixa' ? modeloCaixa(def.texto) : def.id === 'ze' ? criarZe() : modeloObjeto(def.id);
  if (def.id === 'ze') g.userData.flutua = 1.0;
  const r = rotulo(def.por ? `${def.nome} · @${def.por}` : def.nome); r.position.y = def.id === 'arvoreNatal' ? 4.2 : def.id === 'monstro' ? 3.2 : 2.9; g.add(r);
  g.position.set(PISTAS[pista], g.userData.flutua || 0, z);
  const comp = def.col ? def.col.d : 1.4;
  const o = { tipo: 'chat', def, pista, malha: g, comp, vz: def.tipo === 'rola' ? 7 : def.tipo === 'monstro' ? 3 : 0, col: def.col, anunciado: false, alvoPista: pista, historico: [] };
  scene.add(g); obstaculos.push(o);
  if (def.id === 'arvoreNatal') {                         // o presente fica no trilho do lado
    const lado = pista === 0 ? 1 : pista === 2 ? 1 : (Math.random() < 0.5 ? 0 : 2);
    criarItem('presenteNatal', lado, z + 2, 1.0);
  }
  if (def.id === 'noel') { const lado = pista === 1 ? 0 : 1; criarItem('presente', lado, z, 1.0); }
  return o;
}
function trechoInscritos() {
  const z = LONGE;
  // primeiro a fila do chat (um pedido por vez); fila vazia → um dos objetos já aprovados
  const daFila = () => FILA.pedidos.length ? defDoPedido(FILA.pedidos.shift()) : sortearObjetoChat();
  const a = daFila(), pa = (Math.random() * 3) | 0;
  criarObjetoChat(a, pa, z);
  desenharFila();
  const doisJuntos = FILA.pedidos.length > 4 ? 0.7 : 0.25 + 0.3 * dificuldade();   // fila grande: solta dois por vez
  if (Math.random() < doisJuntos) {                      // nunca nos três trilhos
    const b = daFila(); const pb = [0, 1, 2].filter(p => p !== pa)[(Math.random() * 2) | 0];
    if (b.tipo !== 'monstro' && a.tipo !== 'monstro') criarObjetoChat(b, pb, z - 6);
  }
  const livre = [0, 1, 2].find(p => !obstaculos.some(o => o.pista === p && Math.abs(o.malha.position.z - z) < 8));
  if (livre !== undefined && Math.random() < 0.6) trilhaBigodes(livre, z + 4, 10, () => 0.9);
  return { ocupado: 8, livre: livre === undefined ? -1 : livre };
}

// ---------- o que acontece em cada objeto ----------
let embacado = 0;
function passoInscritos(dt) {
  if (MODO === 'inscritos') {                            // confere a fila do chat a cada 2 s, sem recarregar
    FILA.proximaLeitura -= dt;
    if (FILA.proximaLeitura <= 0) { FILA.proximaLeitura = 2; lerFilaAoVivo(false); }
  }
  for (const o of obstaculos) {
    if (o.tipo !== 'chat') continue;
    const g = o.malha, z = g.position.z;
    if (!o.anunciado && z > -55) { o.anunciado = true; if (o.def.por) anunciarPedido(o.def); }
    if (g.userData.flutua) { g.position.y = g.userData.flutua + Math.sin(tempo * 4 + z) * 0.15; g.rotation.y += dt * 2; }
    if (g.userData.rolar) g.userData.rolar.rotation.x += dt * (vEf + o.vz) / 0.85;
    if (o.def.tipo === 'monstro') {                        // segue o trilho do Opepi com ~1,3 s de atraso
      o.historico.push({ t: tempo, p: pista });
      while (o.historico.length && o.historico[0].t < tempo - 1.3) o.alvoPista = o.historico.shift().p;
      g.position.x += (PISTAS[o.alvoPista] - g.position.x) * Math.min(1, dt * 3.5);
      o.pista = Math.round((g.position.x + 2.5) / 2.5);
      if (g.userData.corpo) { g.userData.corpo.rotation.z = Math.sin(tempo * 8) * 0.08; g.userData.corpo.position.y = Math.abs(Math.sin(tempo * 8)) * 0.15; }
    }
  }
  if (embacado > 0) { embacado -= dt; if (embacado <= 0) el('embaca').classList.remove('ver'); }
}
function anunciarPedido(def) {                           // aviso no canto: "@fulano mandou um X"
  const f = el('feedChat'); if (!f) return;
  const d = document.createElement('div'); d.className = 'pedido'; d.innerHTML = `<b>@${def.por}</b> mandou ${def.nome}`;
  f.prepend(d); while (f.children.length > 3) f.lastChild.remove();
  setTimeout(() => d.classList.add('some'), 4500); setTimeout(() => d.remove(), 5200);
}
// colisão: devolve true se tratou o objeto (gatilhos e itens não usam a caixa de colisão)
function colisaoInscritos(o) {
  if (o.tipo !== 'chat') return false;
  const d = o.def, ox = o.malha.position.x, oz = o.malha.position.z;
  if (d.tipo === 'gatilho') {
    if (o.usado || y > 0.35 || Math.abs(x - ox) > 0.85 || Math.abs(oz) > 0.8) return true;
    o.usado = true;
    if (d.id === 'manteiga') {                           // escorrega e perde o controle (vai para o trilho do lado)
      escorregando = 1.2; const novo = pista === 0 ? 1 : pista === 2 ? 1 : (Math.random() < 0.5 ? 0 : 2);
      pistaAnterior = novo; pista = novo; Som.ruido(0.4, 0.2, 2200, 'bandpass'); aviso('ESCORREGOU NA MANTEIGA!', '#ffe27a');
    } else if (d.id === 'pepinoMal') {                   // espirra suco e embaça a tela
      embacado = 2; el('embaca').classList.add('ver'); Som.ruido(0.3, 0.25, 900); aviso('O PEPINO DO MAL TE CEGOU!', '#5fd34a');
      o.malha.visible = false;
    } else if (d.id === 'bueiroAberto') {                // caiu no bueiro: perde (o Bandola aparece)
      if (protecao > 0 || V5.bonus.escudo > 0 || vidas > 0 || poder.manteiga > 0) { bater('caiu no bueiro'); return true; }
      y = -0.9; bater('caiu no bueiro'); aviso('CAIU NO BUEIRO!', '#ff7a1a');
    }
    return true;
  }
  if (d.tipo === 'item') {
    if (o.usado) return true;
    const p = o.malha.position, dx = p.x - x, dy = p.y - (y + 0.9), dz = p.z;
    if (dx * dx + dy * dy * 0.4 + dz * dz < 1.6) {
      o.usado = true; o.malha.visible = false;
      if (d.id === 'cupido') {                          // flecha do cupido: voa soltando corações
        pegarPoder('extintor'); opepi.extras.extintor.visible = false; aviso('FLECHADA DO CUPIDO! VOOU!', '#ff6fae');
        for (let i = 0; i < 10; i++) soltarCoracao(x + (Math.random() - 0.5) * 1.5, y + 1 + Math.random(), Math.random());
      } else if (d.id === 'leiteTurbo') {               // leite turbo: mais rápido por uns segundos
        poder.turbo = 4; Som.poder(); aviso('LEITE TURBO!', '#3bc4ff');
      } else if (d.id === 'ze') {                       // o Zé: guarda uma ressurreição
        V5.ze = Math.min(3, (V5.ze || 0) + 1); Som.recorde(); aviso('O ZÉ TÁ CONTIGO! +1 RESSURREIÇÃO', '#3bc4ff');
      }
    }
    return true;
  }
  return false;                                         // obstáculos, cebola e monstro: colisão normal (caixa)
}
// presente da árvore de Natal: caneco do Opepi sorrindo + bigodinhos
function pegarPresenteNatal() {
  nBigodes += 100; pontosAcum += 100; Som.recorde();
  aviso('GANHOU O CANECO DO OPEPI! +100', '#ffd257');
  const c = modeloObjeto('caneco'); c.scale.setScalar(0.35); c.position.set(x, y + 1.8, -0.5); scene.add(c);
  efeitos.push({ m: c, t: 0 });
}

// =====================================================================
//  FILA AO VIVO: o Claude lê o chat, filtra e escreve em jogo/ao_vivo/fila.json;
//  o jogo confere a cada 2 s (sem recarregar) e solta um pedido por trecho.
//  Formato: { "pedidos": [ { "n": 1, "objeto": "cebola", "por": "fulano", "texto": "opcional" } ] }
//  objeto = um id do catálogo (livro, manteiga, noel, extintorChao, cupido, cebola, arvore, caneco,
//  leiteTurbo, arvoreNatal, bueiroAberto, pepinoMal, monstro) ou "caixa" (qualquer coisa, com o texto escrito)
// =====================================================================
// cada pedido aparece UMA vez: o número do último pedido usado fica guardado no navegador
const FILA = { pedidos: [], vistos: 0, proximaLeitura: 0, lendo: false };
try { FILA.vistos = +localStorage.getItem('fugaDoBandola.filaVistos') || 0; } catch (e) {}
// versão pública: sem chat ao vivo, os objetos criados pelo chat na live aparecem sozinhos
async function lerFilaAoVivo() {
  desenharFila(); return;
  if (FILA.lendo) return; FILA.lendo = true;
  try {
    const j = await (await fetch('ao_vivo/fila.json?t=' + Date.now(), { cache: 'no-store' })).json();
    for (const p of (j.pedidos || [])) {
      if (!(p.n > FILA.vistos)) continue;
      FILA.vistos = p.n; FILA.pedidos.push(p);
    }
    try { localStorage.setItem('fugaDoBandola.filaVistos', FILA.vistos); } catch (e) {}
  } catch (e) {}
  FILA.lendo = false; desenharFila();
}
function desenharFila() {
  const f = el('filaChat'); if (!f) return;
  f.classList.toggle('oculta', MODO !== 'inscritos' || estado !== 'jogando');
  document.body.classList.toggle('modoInscritos', MODO === 'inscritos' && estado === 'jogando');
  const prox = FILA.pedidos.slice(0, 3).map(p => `<li><b>@${String(p.por).replace(/[<>&]/g, '')}</b> ${nomeDoPedido(p)}</li>`).join('');
  el('filaLista').innerHTML = prox || '<li class="vazia">mandem no chat! 🎮</li>';
  el('filaTotal').textContent = FILA.pedidos.length;
}
function nomeDoPedido(p) {
  const d = OBJETOS_CHAT.find(o => o.id === p.objeto);
  return d ? d.nome : '📦 ' + String(p.texto || p.objeto).toUpperCase().replace(/[<>&]/g, '').slice(0, 22);
}
function defDoPedido(p) {
  const d = OBJETOS_CHAT.find(o => o.id === p.objeto);
  if (d) return { ...d, por: String(p.por).slice(0, 24) };
  return { id: 'caixa', nome: nomeDoPedido(p), por: String(p.por).slice(0, 24), tipo: 'obst', col: { w: 1.7, y0: 0, y1: 1.0, d: 1.4 }, texto: String(p.texto || p.objeto).toUpperCase().slice(0, 18) };
}
// caixa genérica com o nome escrito (para pedidos que não estão no catálogo)
function modeloCaixa(texto) {
  const tex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#b07a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4f1f'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(6, 6); g.lineTo(w - 6, h - 6); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.font = '900 34px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText(texto, w / 2, h / 2); g.fillText(texto, w / 2, h / 2);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), m); c.position.y = 0.5; c.castShadow = true; g.add(c);
  return g;
}

// =====================================================================
//  O ZÉ (pedido do Cristian): gota com cara de mafioso, chapéu, bigode e palito.
//  Achou ele no mapa → guarda uma ressurreição. Morreu → o Zé aparece e te salva.
// =====================================================================
function criarZe() {
  const g = new THREE.Group();
  const azul = new THREE.MeshPhysicalMaterial({ color: 0x5ab4ff, roughness: 0.15, clearcoat: 1, transmission: 0, emissive: 0x0a2a55, emissiveIntensity: 0.35 });
  const preto = MI.preto, branco = MI.branco;
  // corpo em gota (perfil torneado: redondo embaixo, ponta em cima)
  const perfil = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; perfil.push(new THREE.Vector2(Math.sin(a) * 0.55 * (1 - 0.55 * t * t) + 0.001, -Math.cos(a) * 0.55 + t * t * 0.75)); }
  const corpo = new THREE.Mesh(new THREE.LatheGeometry(perfil, 32), azul); corpo.position.y = 0.6; corpo.castShadow = true; g.add(corpo);
  // chapéu de mafioso (aba + copa + fita)
  const aba = cil(0.5, 0.5, 0.04, preto, 28); aba.position.set(0, 1.05, 0.02); aba.rotation.x = -0.12; g.add(aba);
  const copa = cil(0.3, 0.34, 0.32, preto, 24); copa.position.set(0, 1.22, 0); copa.rotation.x = -0.12; g.add(copa);
  const fita = cil(0.345, 0.345, 0.07, new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 }), 24); fita.position.set(0, 1.11, 0.01); fita.rotation.x = -0.12; g.add(fita);
  // olhos meio fechados e sobrancelhas de bravo
  for (const l of [1, -1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), branco); o.position.set(l * 0.17, 0.72, 0.43); o.scale.z = 0.6; g.add(o);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), preto); p.position.set(l * 0.15, 0.7, 0.49); g.add(p);
    const palp = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), azul); palp.position.set(l * 0.17, 0.72, 0.43); palp.scale.z = 0.62; palp.rotation.x = 0.5; g.add(palp);
    const sob = caixaM(0.2, 0.045, 0.04, preto, l * 0.17, 0.86, 0.46); sob.rotation.z = -l * 0.35; g.add(sob);
  }
  // bigode grosso (o mesmo desenho do canal, preto) e o palito no canto da boca
  const big = new THREE.Mesh(geoBigode(0.5, 0.06), preto); big.position.set(0, 0.55, 0.52); g.add(big);
  const palito = cil(0.012, 0.012, 0.32, MI.madeiraIn, 6); palito.position.set(0.2, 0.47, 0.5); palito.rotation.z = 1.2; palito.rotation.y = 0.3; g.add(palito);
  const queixo = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), preto); queixo.rotation.z = Math.PI; queixo.position.set(-0.04, 0.43, 0.5); g.add(queixo);
  // brilho em volta para chamar atenção
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 8, 32), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x3b8cff, emissiveIntensity: 1.3 })); aro.position.y = 0.7; g.add(aro);
  return g;
}
const DEF_ZE = { id: 'ze', nome: '💧 ZÉ — RESSURREIÇÃO', por: '', tipo: 'item' };
function talvezZe(r) {                                   // aparece de vez em quando (nos dois modos), se você ainda não tem
  if ((V5.ze || 0) >= 1 || r.livre < 0 || Math.random() > 0.035 || distancia < 200) return;
  criarObjetoChat(DEF_ZE, r.livre, LONGE - 14);
}
function reviverComZe() {                                // chamado quando morre: devolve true se o Zé salvou
  if (!(V5.ze > 0)) return false;
  V5.ze--; stats.reviveu++; comendo = 0; protecao = 2.5; tremor = 0.3;
  for (const o of obstaculos) if (o.pista >= 0 && zPertoDe(o) > -16 && zLongeDe(o) < 4) { scene.remove(o.malha); o.removido = true; }
  obstaculos = obstaculos.filter(o => !o.removido);
  bandolaPerto = 0; bandolaEvento = null; y = Math.max(y, 0);
  // o Zé aparece do lado, gira e some
  const z = criarZe(); z.position.set(x + 0.9, 0.3, 0.2); scene.add(z); efeitos.push({ m: z, t: 0, ze: true });
  Som.recorde(); aviso('O ZÉ TE SALVOU!', '#5ab4ff');
  return true;
}
