'use strict';
// =====================================================================
//  v05 — 2ª leva do chat + mecânicas do Claude aprovadas pelo Cristian
//  loja (skins e melhorias) · perfis com recordes · escolha de melhoria a cada 30 s
//  dia/noite + chuva · Natal (Noel, presente, trenó) · corrimão · pulo duplo
//  chefão do Bandola no carrinho de linha · trem dourado · bigodão gigante
//  chuva de pepinos · abraçadores (advogado/engenheiro) · bomba de fumaça
//  leitinho superpulo · pet pepino · corações · voz do Bandola
//  (carregado ANTES do jogo.js; usa as variáveis dele na hora em que é chamado)
// =====================================================================
const V5 = {
  noite: 0, chovendo: false, chuva: null, ceuNoite: null, coracoes: [], pet: null, treno: null,
  carrinho: null, chefe: null, voadores: [], noel: null, tempoEscolha: 30, escolhaAtiva: false,
  bonus: { imaExtra: 0, valorBigode: 0, puloExtra: 0, bandolaLento: 0, escudo: 0, duracao: 0 },
  puloDuploUsado: false, ultimoChefe: 0, ultimoEvento: 0, regiaoBigodao: '', grind: false, faisca: 0,
};

// ---------- dados salvos (carteira, skins compradas, melhorias, perfis) ----------
const LOJA_PRECO_SKIN = 1000;
const LOJA_SKINS = {
  opepi: [['normal', 'Normal', 0], ['emo', 'Emo', 1000], ['cavanhaque', 'Cavanhaque', 1000], ['roqueiro', 'Roqueiro', 1000], ['menina', 'Opepi menina', 1000], ['arcoiris', 'Blusa arco-íris', 1000]],
  bandola: [['farda', 'Farda', 0], ['praia', 'Praia', 1000], ['neve', 'Neve', 1000], ['marombeiro', 'Marombeiro', 1000]],
};
const LOJA_MELHORIAS = [
  ['ima', 'Fone Ímã dura mais'], ['mola', 'Mola no Tênis dura mais'], ['x2', 'Bigodão x2 dura mais'], ['extintor', 'Extintor-Jato voa mais'],
  ['manteiga', 'Skate de Manteiga dura mais'], ['turbo', 'Fone Turbo dura mais'], ['pulo2', 'Pulo duplo dura mais'],
];
const SALVO = { compradas: { opepi: ['normal'], bandola: ['farda'] }, niveis: {}, pet: false, pepinosIniciais: 0, perfil: 'Jogador', recordes: {} };
function carregarSalvo() {
  try { Object.assign(SALVO, JSON.parse(localStorage.getItem('fugaDoBandola.salvo') || '{}')); } catch (e) {}
  // quem já usava as skins grátis da v04 continua com elas
  if (skinOpepi && !SALVO.compradas.opepi.includes(skinOpepi)) SALVO.compradas.opepi.push(skinOpepi);
  if (skinBandola && !SALVO.compradas.bandola.includes(skinBandola)) SALVO.compradas.bandola.push(skinBandola);
}
function salvar() { try { localStorage.setItem('fugaDoBandola.salvo', JSON.stringify(SALVO)); localStorage.setItem('fugaDoBandola.carteira', carteira); } catch (e) {} }
function nivelMelhoria(t) { return SALVO.niveis[t] || 0; }
function duracaoPoder(t) { return PODERES[t].dur * (1 + 0.2 * nivelMelhoria(t)) + V5.bonus.duracao; }

// ---------- perfis e recordes por jogador (ideia do chat) ----------
function recordeDoPerfil() { return SALVO.recordes[SALVO.perfil] || 0; }
function registrarRecorde(pts) {
  if (pts > (SALVO.recordes[SALVO.perfil] || 0)) SALVO.recordes[SALVO.perfil] = pts;
  salvar();
}
function desenharRanking() {
  const lista = Object.entries(SALVO.recordes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  el('ranking').innerHTML = lista.length ? lista.map(([n, p], i) => `<li><span>${i + 1}. ${n.replace(/[<>&]/g, '')}</span><b>${p}</b></li>`).join('') : '<li><span>ninguém jogou ainda</span></li>';
  el('nomePerfil').value = SALVO.perfil;
  if (el('mapaAtual') && typeof INFO_MAPAS !== 'undefined') el('mapaAtual').textContent = (INFO_MAPAS[SALVO.mapa || 'patio'] || INFO_MAPAS.patio)[1];
}

// ---------- loja (v08: cartões com ícone, níveis em bolinhas e preço em destaque) ----------
const ICONE_PODER = { ima: '🧲', mola: '🦘', x2: '✖️', extintor: '🧯', manteiga: '🧈', turbo: '🎧', pulo2: '⏫' };
function abrirLoja() {
  Som.iniciar();
  el('telaLoja').classList.remove('oculta'); el('lojaCarteira').textContent = carteira;
  el('lojaMelhorias').innerHTML = LOJA_MELHORIAS.map(([t, nome]) => {
    const n = nivelMelhoria(t), preco = 400 * (n + 1), max = n >= 5;
    const bolinhas = [0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    return `<button class="cartaItem" ${max ? 'disabled' : `data-melhorar="${t}"`}><span class="ic">${ICONE_PODER[t] || '⭐'}</span><b>${nome.replace(' dura mais', '').replace(' voa mais', '')}</b>
      <small>dura +${n * 20}%</small><span class="niveis">${bolinhas}</span>
      <span class="preco${max || carteira < preco ? ' nao' : ''}">${max ? 'MÁXIMO' : '🥸 ' + preco}</span></button>`;
  }).join('');
  el('lojaExtras').innerHTML =
    `<button class="cartaItem${SALVO.pet ? ' sel' : ''}" ${SALVO.pet ? 'disabled' : 'data-pet="1"'}><span class="ic">🥒</span><b>Pet pepino</b><small>corre do seu lado</small>
      <span class="preco${SALVO.pet || carteira < 1500 ? ' nao' : ''}">${SALVO.pet ? 'JÁ É SEU' : '🥸 1500'}</span></button>` +
    `<button class="cartaItem" data-pepino="1"><span class="ic">🛡️</span><b>Começar com pepino</b><small>2ª chance · você tem ${SALVO.pepinosIniciais}</small>
      <span class="preco${carteira < 300 ? ' nao' : ''}">🥸 300</span></button>`;
  const falta = p => { aviso(`FALTAM ${p - carteira} BIGODINHOS`, '#ffd257'); };
  for (const b of document.querySelectorAll('#telaLoja [data-melhorar]')) b.onclick = () => { const t = b.dataset.melhorar, p = 400 * (nivelMelhoria(t) + 1); if (carteira < p) return falta(p); carteira -= p; SALVO.niveis[t] = nivelMelhoria(t) + 1; salvar(); Som.poder(); abrirLoja(); };
  for (const b of document.querySelectorAll('#telaLoja [data-pet]')) b.onclick = () => { if (carteira < 1500) return falta(1500); carteira -= 1500; SALVO.pet = true; salvar(); Som.poder(); abrirLoja(); };
  for (const b of document.querySelectorAll('#telaLoja [data-pepino]')) b.onclick = () => { if (carteira < 300) return falta(300); carteira -= 300; SALVO.pepinosIniciais++; salvar(); Som.poder(); abrirLoja(); };
  atualizarMenu();
}
function fecharLoja() { el('telaLoja').classList.add('oculta'); atualizarMenu(); Som.clique(); }

// ---------- escolha de melhoria a cada 30 s (ideia do chat) ----------
const ESCOLHAS = [
  ['imaExtra', '🧲', 'Ímã fraquinho', 'puxa bigodinhos de perto o tempo todo'],
  ['valorBigode', '🥸', 'Bigode valioso', 'cada bigodinho vale +1'],
  ['puloExtra', '🦘', 'Pulo mais alto', 'pula 15% mais alto'],
  ['bandolaLento', '🐢', 'Bandola cansado', 'o Bandola demora mais para te alcançar'],
  ['escudo', '🛡️', 'Escudo', 'segura a próxima batida'],
  ['pepino', '🥒', 'Pepino extra', 'ganha uma 2ª chance'],
  ['duracao', '⏱️', 'Poderes +3 s', 'todo power-up dura 3 s a mais'],
];
function abrirEscolha() {
  V5.escolhaAtiva = true; estado = 'escolha';
  const op = [...ESCOLHAS].sort(() => Math.random() - 0.5).slice(0, 3);
  el('escolhas').innerHTML = op.map((e, i) => `<button class="carta" data-esc="${e[0]}"><i>${e[1]}</i><b>${e[2]}</b><small>${e[3]}</small><kbd>${i + 1}</kbd></button>`).join('');
  for (const b of document.querySelectorAll('[data-esc]')) b.onclick = () => escolher(b.dataset.esc);
  el('telaEscolha').classList.remove('oculta'); Som.poder();
  V5._opcoes = op.map(e => e[0]);
  if (DEMO) escolher(op[0][0]);
}
function escolher(id) {
  if (!V5.escolhaAtiva) return;
  if (id === 'pepino') vidas = Math.min(3, vidas + 1);
  else if (id === 'duracao') V5.bonus.duracao += 3;
  else if (id === 'escudo') V5.bonus.escudo++;
  else V5.bonus[id] = (V5.bonus[id] || 0) + 1;
  V5.escolhaAtiva = false; estado = 'jogando'; anterior = performance.now();
  el('telaEscolha').classList.add('oculta'); Som.clique();
  aviso(ESCOLHAS.find(e => e[0] === id)[2].toUpperCase() + '!', '#ffd257');
}

// ---------- voz do Bandola (áudio gravado; trechos do mesmo arquivo) ----------
const VOZ = { buf: null, falas: null };
async function carregarVoz() {
  try {
    VOZ.falas = await (await fetch('audio/falas_bandola.json')).json();
    try { const s = JSON.parse(localStorage.getItem('fugaDoBandola.falas') || 'null'); if (s) VOZ.falas = s; } catch (e) {}   // ajuste feito em falas.html
    if (!Som.ctx) return;
    VOZ.buf = await Som.ctx.decodeAudioData(await (await fetch('audio/bandola.mp3')).arrayBuffer());
  } catch (e) { VOZ.falas = VOZ.falas || null; }
}
function vozBandola(chave) {
  // chave: largada · tropeco · batida · pego · bueiro · chefe
  if (!VOZ.falas) return null;
  const lista = VOZ.falas[chave]; if (!lista || !lista.length) return null;
  const f = lista[(Math.random() * lista.length) | 0];
  if (VOZ.buf && Som.ligado && Som.ctx) {
    pararVoz();                                       // nunca uma fala em cima da outra
    const s = Som.ctx.createBufferSource(), g = Som.ctx.createGain(); g.gain.value = 1.6;
    s.buffer = VOZ.buf; s.connect(g); g.connect(Som.mestre); s.start(0, f.ini, f.fim - f.ini);
    VOZ.fonte = s; VOZ.fimEm = Som.ctx.currentTime + (f.fim - f.ini);
  }
  return f.texto;
}
function vozTocando() { return !!(Som.ctx && VOZ.fonte && Som.ctx.currentTime < VOZ.fimEm); }
function pararVoz() { if (VOZ.fonte) { try { VOZ.fonte.stop(); } catch (e) {} VOZ.fonte = null; VOZ.fimEm = 0; } }

// ---------- montagem (chamada pelo jogo.js depois de criar a cena) ----------
function iniciarV5() {
  carregarSalvo();
  V5.chuva = criarChuva(scene); V5.ceuNoite = criarCeuNoite(scene);
  V5.coracoes = criarCoracoes(scene, 16);
  V5.pet = criarPetPepino(); V5.pet.visible = false; scene.add(V5.pet);
  V5.treno = criarTreno(); V5.treno.visible = false; scene.add(V5.treno);
  V5.carrinho = criarCarrinhoLinha(); V5.carrinho.visible = false; scene.add(V5.carrinho);
  V5.noel = criarNPC('noel'); V5.noel.visible = false; scene.add(V5.noel);
  // paraquedas do Noel (gomos vermelhos e brancos + cordinhas)
  V5.paraquedas = new THREE.Group(); V5.paraquedas.position.y = 3.6; V5.noel.add(V5.paraquedas);
  for (let i = 0; i < 8; i++) {
    const gomo = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 8, i / 8 * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.2), i % 2 ? MN.branco : MN.vermelho);
    gomo.material.side = THREE.DoubleSide; V5.paraquedas.add(gomo);
  }
  for (const [cx, cz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
    const corda = new THREE.Mesh(tuboAfunilado([V3(cx, 0.2, cz), V3(0, -1.9, 0)], 0.01, 0.01, 2, 4), MN.preto); V5.paraquedas.add(corda);
  }
  const gal = criarGalinha(), jato = criarJato();
  gal.visible = jato.visible = false; scene.add(gal, jato);
  V5.voadores = [{ o: gal, tipo: 'galinha', t: -1 }, { o: jato, tipo: 'jato', t: -1 }];
  // lâmpadas dos postes (acendem à noite)
  V5.matLampada = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 0 });
  for (const e of CEN.enfeites) if (e.tipo === 'poste') {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), V5.matLampada);
    l.position.set(-Math.sign(e.o.position.x) * 1.3, 5.95, 0); e.o.add(l);
  }
  iniciarPaineis();
  el('nomePerfil').onchange = () => { SALVO.perfil = (el('nomePerfil').value || 'Jogador').trim().slice(0, 16) || 'Jogador'; salvar(); desenharRanking(); atualizarMenu(); };
  addEventListener('keydown', e => { if (V5.escolhaAtiva && ['1', '2', '3'].includes(e.key)) escolher(V5._opcoes[+e.key - 1]); });
  desenharRanking();
}
function aoComecarV5() {
  V5.bonus = { imaExtra: 0, valorBigode: 0, puloExtra: 0, bandolaLento: 0, escudo: 0, duracao: 0 };
  V5.tempoEscolha = 30; V5.escolhaAtiva = false; V5.puloDuploUsado = false; V5.chefe = null; V5.carrinho.visible = false;
  V5.ultimoChefe = 0; V5.ultimoEvento = 0; V5.regiaoBigodao = ''; V5.noel.visible = false; V5.treno.visible = false;
  if (SALVO.pepinosIniciais > 0) { SALVO.pepinosIniciais--; vidas = Math.min(3, vidas + 1); salvar(); }
  if (!VOZ.buf) carregarVoz();
}

// ---------- extras do gerador de trechos ----------
function trechoExtraV5(r) {
  const z = LONGE, tema = temaAtual;
  // bigodão gigante: um por região, alto (precisa pular)
  if (V5.regiaoBigodao !== temaDaDistancia(distancia + 120) && r.livre >= 0 && Math.random() < 0.5) {
    V5.regiaoBigodao = temaDaDistancia(distancia + 120);
    const m = new THREE.Mesh(G.bigode, M.bigode); m.scale.setScalar(2.6); m.position.set(PISTAS[r.livre], 2.5, z - 6); m.userData.valor = 100; m.userData.gigante = true;
    scene.add(m); bigodes.push(m);
  }
  if (distancia - V5.ultimoEvento < 160) return r;
  const sorte = Math.random();
  if (sorte < 0.08) {                                  // corrimão para deslizar
    V5.ultimoEvento = distancia; const p = r.livre >= 0 ? r.livre : 1;
    const o = criarCorrimao(p, z - 10);
    trilhaBigodes(p, z - 11, COMP_CORRIMAO - 2, () => ALT_CORRIMAO + 1.1);
  } else if (sorte < 0.14) {                           // advogado/engenheiro que abraçam
    V5.ultimoEvento = distancia; const p = (Math.random() * 3) | 0;
    if (!obstaculos.some(o => o.pista === p && zPertoDe(o) < z + 1 && zLongeDe(o) > z - 14)) criarAbracador(p, z - 8, Math.random() < 0.5 ? 'advogado' : 'engenheiro');
  } else if (sorte < 0.17) {                           // chuva de pepinos
    V5.ultimoEvento = distancia; aviso('CHUVA DE PEPINOS!', '#5fd34a');
    // zigue-zague de pepinos espaçados (um por vez, fácil de ver e de pegar)
    for (let i = 0; i < 9; i++) criarPepino([1, 0, 1, 2, 1, 0, 1, 2, 1][i], z - 16 - i * 4.2, 1.2);
    r.ocupado = Math.max(r.ocupado, 44);
  } else if (sorte < 0.2 && distancia > 400) {        // trem dourado com rampa
    V5.ultimoEvento = distancia; const p = r.livre >= 0 ? r.livre : 1;
    criarRampa(p, z - 14); const t = criarTrem(p, z - 14 - COMP_RAMPA, 2, false, true); r.ocupado = Math.max(r.ocupado, 14 + COMP_RAMPA + t.comp);
  } else if (sorte < 0.24 || (tema === 'natal' && sorte < 0.4)) {   // Papai Noel caindo do céu com presente
    V5.ultimoEvento = distancia; const p = r.livre >= 0 ? r.livre : 1;
    criarItem('presente', p, z - 4, 1.1);
    // desce de paraquedas DENTRO dos trilhos, entre o trilho do presente e o vizinho (sem colisão)
    V5.noel.visible = true; V5.noel.userData = { ...V5.noel.userData, z: z - 5.5, x: PISTAS[p] + (p === 2 ? -1.25 : 1.25), y: 18 };
  } else if (sorte < 0.29) {                           // leitinho de caixinha (superpulo 3 s)
    V5.ultimoEvento = distancia; criarItem('leitinho', r.livre >= 0 ? r.livre : 1, z - 3, 1.1);
  }
  // chefão: Bandola no carrinho de linha
  if (!V5.chefe && distancia > 600 && distancia - V5.ultimoChefe > 1100 && bandolaPerto <= 0 && !bandolaEvento && Math.random() < 0.35) {
    V5.ultimoChefe = distancia; iniciarChefe();
  }
  return r;
}
function criarAbracador(pista, z, tipo) {
  const g = criarNPC(tipo); g.rotation.y = 0; g.position.set(PISTAS[pista], 0, z);
  return addObstaculo({ tipo: 'abraco', pista, malha: g, comp: 0.8, vz: 0, col: { w: 1.4, y0: 0, y1: 1.9, d: 0.6 }, npc: tipo });
}
function criarCorrimao(pista, zPerto) {
  const g = criarCorrimaoMalha(); g.position.set(PISTAS[pista], 0, zPerto - COMP_CORRIMAO / 2);
  return addObstaculo({ tipo: 'corrimao', pista, malha: g, comp: COMP_CORRIMAO, altura: ALT_CORRIMAO, w: 1.3, vz: 0 });
}
function criarCone(pista, z) {
  const g = criarConeMalha(); g.position.set(PISTAS[pista], 0, z);
  return addObstaculo({ tipo: 'cone', pista, malha: g, comp: 0.7, vz: 0, col: { w: 0.8, y0: 0, y1: 0.8, d: 0.6 } });
}

// ---------- chefão: o Bandola no carrinho de linha jogando cones ----------
function iniciarChefe() {
  const p = (Math.random() * 3) | 0;
  V5.chefe = { pista: p, t: 0, dur: 11, proxCone: 1.2, x: PISTAS[p] };
  V5.carrinho.visible = true; V5.carrinho.position.set(PISTAS[p], 0, 12);
  aviso('O BANDOLA PEGOU O CARRINHO DE LINHA!', '#ff7a1a');
  const txt = vozBandola('chefe'); falar(txt || 'VOLTA AQUI, MOLEQUE!', false); Som.apito();
}
function passoChefe(dt) {
  const c = V5.chefe; if (!c) return false;
  c.t += dt;
  // o carrinho passa o Opepi pelo trilho vizinho e fica na frente, jogando cones
  let alvoZ = c.t < 1.5 ? 12 - c.t * 16 : c.t < c.dur ? -14 : -14 - (c.t - c.dur) * 25;
  const car = V5.carrinho;
  car.position.z += (alvoZ - car.position.z) * Math.min(1, dt * 3);
  if (c.t > 1.5 && c.t < c.dur) {                     // muda de trilho de vez em quando
    if (Math.random() < dt * 0.4) c.pista = Math.max(0, Math.min(2, c.pista + (Math.random() < 0.5 ? -1 : 1)));
    c.proxCone -= dt;
    if (c.proxCone <= 0) { c.proxCone = 1.1 + Math.random() * 0.8; criarCone((Math.random() * 3) | 0, car.position.z - 22); Som.troca(); }
  }
  car.position.x += (PISTAS[c.pista] - car.position.x) * Math.min(1, dt * 4);
  car.userData.alavanca.rotation.x = Math.sin(c.t * 10) * 0.5;
  const ba = bandola.raiz; ba.visible = true; ba.position.set(car.position.x, 0.68, car.position.z); ba.rotation.y = c.t < 1.5 ? Math.PI : 0;
  bandola.animar(dt, c.t < 1.5 ? 'apitar' : 'bracosAbertos', { expr: 'bravo' });
  dino.raiz.visible = false;
  if (c.t > c.dur + 1.6) { V5.chefe = null; car.visible = false; bz = 15; aviso('O BANDOLA FICOU PRA TRÁS!', '#7fe06a'); }
  return true;
}

// ---------- passo por quadro (jogando) ----------
function passoJogoV5(dt) {
  // escolha de melhoria a cada 30 s
  V5.tempoEscolha -= dt;
  if (V5.tempoEscolha <= 0) { V5.tempoEscolha = 30; abrirEscolha(); return; }
  // ímã fraquinho (melhoria)
  if (V5.bonus.imaExtra > 0) for (const b of bigodes) if (b.position.z > -5 && b.position.z < 1.5 && Math.abs(b.position.x - x) < 2.6 + V5.bonus.imaExtra) { b.position.x += (x - b.position.x) * Math.min(1, dt * 5); b.position.y += (y + 0.9 - b.position.y) * Math.min(1, dt * 5); }
  // corrimão: deslizando faz faíscas
  V5.grind = noChao && obstaculos.some(o => o.tipo === 'corrimao' && Math.abs(x - o.malha.position.x) < 0.65 && superficie(o, 0) > 0 && Math.abs(y - ALT_CORRIMAO) < 0.05);
  if (V5.grind) { V5.faisca += dt; if (V5.faisca > 0.04) { V5.faisca = 0; const e = espuma[espumaI++ % espuma.length]; e.t = 0.25; e.m.visible = true; e.m.material.color.set(0xffc040); e.m.position.set(x + (Math.random() - 0.5) * 0.3, y + 0.05, 0.4); e.m.scale.setScalar(0.25); } }
  // trem dourado: chegou no teto → bônus
  for (const o of obstaculos) if (o.dourado && !o.pago && y > ALT_TREM - 0.1 && Math.abs(x - o.malha.position.x) < 1 && superficie(o, 0) > 0) {
    o.pago = true; nBigodes += 500; pontosAcum += 500; Som.recorde(); aviso('TREM DOURADO! +500', '#ffd257');
  }
  // Papai Noel caindo de paraquedas ao lado dos trilhos
  if (V5.noel.visible) {
    const u = V5.noel.userData; u.z += vEf * dt; u.y = Math.max(0, u.y - dt * 6);
    V5.noel.position.set(u.x, u.y, u.z); V5.noel.rotation.y = 0;
    V5.paraquedas.visible = u.y > 0.05;                 // no chão: guarda o paraquedas e acena
    V5.paraquedas.rotation.z = Math.sin(tempo * 2) * 0.08;
    for (const [i, b] of u.bracos.entries()) b.rotation.x = u.y > 0.05 ? -0.4 : (i ? Math.sin(tempo * 10) * 0.6 : 0);
    if (u.z > 10) V5.noel.visible = false;
  }
  // trenó (voo igual ao extintor)
  V5.treno.visible = poder.treno > 0;
  if (poder.treno > 0) { V5.treno.position.set(x, y + 0.02, 0.15); V5.treno.rotation.set(Math.sin(tempo * 3) * 0.05, Math.PI, 0); }
}
// ---------- passo por quadro (sempre: noite, chuva, voadores, pet, corações) ----------
function passoSempreV5(dt) {
  // ciclo dia → pôr do sol → noite → amanhecer (por distância); menu e tela final de dia
  const ciclo = (distancia % 2800) / 2800;
  let alvoN = ciclo < 0.45 ? 0 : ciclo < 0.55 ? (ciclo - 0.45) / 0.1 : ciclo < 0.88 ? 1 : 1 - (ciclo - 0.88) / 0.12;
  if (estado === 'menu') alvoN = 0;
  if (TEMAS[temaAtual].noite) alvoN = Math.max(alvoN, 0.85);
  V5.noite += (alvoN - V5.noite) * Math.min(1, dt * 0.8);
  const n = V5.noite;
  sol.intensity = 1.35 * (1 - 0.72 * n); contorno.intensity = 0.55 * (1 - 0.4 * n);
  scene.children.forEach(c => { if (c.isHemisphereLight) c.intensity = 0.75 * (1 - 0.45 * n); });
  V5.ceuNoite.estrelas.material.opacity = Math.max(0, n * 1.1 - 0.15); V5.ceuNoite.lua.material.opacity = n;
  V5.matLampada.emissiveIntensity = n * 2.2;
  // céu: cor da região misturada com o azul da noite
  const noiteCores = [new THREE.Color('#06102a'), new THREE.Color('#13224a'), new THREE.Color('#2a3566')];
  const mix = corCeu.map((c, i) => c.clone().lerp(noiteCores[i], n * 0.92));
  pintarCeu(mix); scene.fog.color.copy(mix[2]);
  // chuva (algumas regiões)
  V5.chuva.visible = V5.chovendo && estado !== 'menu';
  if (V5.chuva.visible) {
    const p = V5.chuva.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      let yy = p.getY(i) - dt * 22, zz = p.getZ(i) + (estado === 'jogando' ? vEf * dt * 0.4 : 0);
      if (yy < 0) yy += 22; if (zz > 8) zz -= 60;
      p.setY(i, yy); p.setZ(i, zz); p.setY(i + 1, yy - 0.7); p.setZ(i + 1, zz + 0.15);
    }
    p.needsUpdate = true; V5.chuva.position.x = x * 0.5;
  }
  // galinha voadora e caça cruzando o céu de vez em quando
  for (const v of V5.voadores) {
    if (v.t < 0) { if (estado === 'jogando' && Math.random() < dt * 0.035) { v.t = 0; v.o.visible = true; v.lado = Math.random() < 0.5 ? -1 : 1; v.z = -30 - Math.random() * 30; } continue; }
    v.t += dt; const vel = v.tipo === 'jato' ? 70 : 9;
    v.o.position.set(v.lado * (-60 + v.t * vel), v.tipo === 'jato' ? 34 : 9 + Math.sin(v.t * 3) * 1.5, v.z);
    v.o.rotation.y = v.lado * Math.PI / 2;
    if (v.tipo === 'galinha') for (const [i, a] of v.o.userData.asas.entries()) a.rotation.z = (i ? -1 : 1) * Math.sin(v.t * 20) * 0.7;
    if (v.t * vel > 120) { v.t = -1; v.o.visible = false; }
  }
  // pet pepino (comprado na loja) corre do lado do Opepi
  V5.pet.visible = SALVO.pet && (estado === 'jogando' || estado === 'menu' || estado === 'pego');
  if (V5.pet.visible) {
    const px = estado === 'menu' ? 0.75 : estado === 'pego' ? x + 1.0 : x + (x > 1 ? -0.95 : 0.95);
    V5.pet.position.set(px, (estado === 'jogando' ? y : 0) + Math.abs(Math.sin(performance.now() / 80)) * 0.08, estado === 'jogando' ? 0.3 : 0.2);
    V5.pet.rotation.y = estado === 'jogando' ? Math.PI : -0.3;
  }
  // corações quando o Bandola pega (ideia do chat)
  for (const c of V5.coracoes) if (c.s.visible) {
    c.t += dt; c.s.position.y += dt * 0.9; c.s.position.x += Math.sin(c.t * 4 + c.vida) * dt * 0.4;
    const k = c.t < 0.3 ? c.t / 0.3 : Math.max(0, 1 - (c.t - 1.4) / 0.6); c.s.material.opacity = k; c.s.scale.setScalar(0.35 + c.t * 0.15);
    if (c.t > 2) c.s.visible = false;
  }
  if (estado === 'pego' && tempoEstado > 0.3 && Math.random() < dt * 9) soltarCoracao(x - 0.1 + (Math.random() - 0.5) * 0.9, 1.9 + Math.random() * 0.5, 0);
}
function soltarCoracao(px, py, pz) {
  const c = V5.coracoes.find(c => !c.s.visible); if (!c) return;
  c.s.visible = true; c.t = 0; c.vida = Math.random() * 6; c.s.position.set(px, py, pz);
}

// =====================================================================
//  v06 — painéis do menu: MAPAS (escolher onde começar) e ROUPAS (guarda-roupa)
// =====================================================================
const INFO_MAPAS = {
  patio: ['🚉', 'Pátio do Opepi', 'prédios coloridos e palmeiras'], brasilia: ['🏛️', 'Brasília', 'Congresso, Catedral e ipês'],
  portoalegre: ['🧱', 'Porto Alegre', 'tijolinho e pôr do sol'], escola: ['🏫', 'Escola', 'aqui o Opepi fica lento'],
  vitoria: ['🌉', 'Vitória', 'mar, Terceira Ponte e o convento'], rio: ['🏖️', 'Rio de Janeiro', 'praia e Pão de Açúcar'],
  minas: ['🧀', 'Minas Gerais', 'casarões e pão de queijo gigante'], natal: ['🎄', 'Natal do Opepi', 'noite, neve e luzinhas'],
  manaus: ['🌳', 'Manaus', 'floresta e o teatro'], comida: ['🍔', 'Apocalipse de Comida', 'comida gigante por todo lado'],
};
function painelAberto() { return ['telaLoja', 'telaMapas', 'telaRoupas'].some(id => !el(id).classList.contains('oculta')); }
function fecharPaineis() {
  cancelarPrevia();                                     // saiu sem comprar: volta para a roupa dele
  for (const id of ['telaLoja', 'telaMapas', 'telaRoupas']) el(id).classList.add('oculta');
  if (estado === 'menu') UI.menu.classList.remove('oculta');
  atualizarMenu();
}
function abrirPainel(id) {
  Som.iniciar(); Som.clique();
  for (const p of ['telaLoja', 'telaMapas', 'telaRoupas']) el(p).classList.toggle('oculta', p !== id);
  UI.menu.classList.add('oculta');
}
function abrirMapas() {
  abrirPainel('telaMapas');
  el('listaMapas').innerHTML = ORDEM_TEMAS.map(t => {
    const T = TEMAS[t], [ic, nome, desc] = INFO_MAPAS[t];
    return `<button class="mapa cartaItem${SALVO.mapa === t ? ' sel' : ''}" data-mapa="${t}" style="background:linear-gradient(160deg,${T.ceu[0]},${T.ceu[2]})"><i>${ic}</i><b>${nome}</b><small>${desc}</small></button>`;
  }).join('');
  el('mapaFixo').checked = !!SALVO.mapaFixo;
  for (const b of document.querySelectorAll('[data-mapa]')) b.onclick = () => { escolherMapa(b.dataset.mapa); abrirMapas(); };
}
function escolherMapa(t) {
  SALVO.mapa = t; salvar(); Som.clique();
  entrarNoTema(t, false); retemaTudo(t);                // o fundo do menu já mostra o mapa escolhido
}
// roupas: tocar em QUALQUER roupa mostra ela no personagem (prévia); trancada só veste depois de comprar
V5.previa = null;   // { q, id } da roupa trancada que está sendo vista
function mostrarPrevia() {
  // no personagem do menu: veste a prévia (se houver) sem trocar a roupa salva
  const p = V5.previa;
  opepi.skin(p && p.q === 'opepi' ? p.id : skinOpepi);
  bandola.skin(p && p.q === 'bandola' ? p.id : skinBandola);
}
function cancelarPrevia() { if (V5.previa) { V5.previa = null; mostrarPrevia(); } }
const ICONE_ROUPA = { normal: '🧢', emo: '🖤', cavanhaque: '🧔', roqueiro: '🎸', menina: '🎀', arcoiris: '🌈', farda: '🪖', praia: '🌺', neve: '❄️', marombeiro: '💪' };
function abrirRoupas() {
  abrirPainel('telaRoupas');
  const col = (quem) => LOJA_SKINS[quem].map(([id, nome, preco]) => {
    const tem = DEMO || SALVO.compradas[quem].includes(id), uso = (quem === 'opepi' ? skinOpepi : skinBandola) === id;
    const vendo = V5.previa && V5.previa.q === quem && V5.previa.id === id;
    const selo = uso ? '<span class="selo">VESTINDO</span>' : vendo ? '<span class="selo" style="background:#3bc4ff">VENDO</span>' : '';
    const rodape = uso ? '' : tem ? '<span class="preco nao">VESTIR</span>'
      : vendo ? `<span class="preco${carteira < preco ? ' nao' : ''}" data-comprar-roupa="${quem}:${id}">${carteira >= preco ? 'COMPRAR 🥸 ' + preco : 'faltam ' + (preco - carteira)}</span>`
      : `<span class="preco nao">🔒 🥸 ${preco}</span>`;
    return `<button class="cartaItem${uso ? ' sel' : ''}${tem ? '' : ' trancada'}${vendo ? ' vendo' : ''}" data-roupa="${quem}:${id}">${selo}<span class="ic">${ICONE_ROUPA[id] || '👕'}</span><b>${nome}</b>${rodape}</button>`;
  }).join('');
  el('roupasOpepi').innerHTML = col('opepi'); el('roupasBandola').innerHTML = col('bandola');
  el('roupasCarteira').textContent = carteira;
  el('avisoPrevia').classList.toggle('oculta', !V5.previa);
  for (const b of document.querySelectorAll('[data-roupa]')) b.onclick = (ev) => {
    const [q, id] = b.dataset.roupa.split(':'), preco = LOJA_SKINS[q].find(s => s[0] === id)[2];
    const tem = DEMO || SALVO.compradas[q].includes(id);
    if (ev.target.closest('[data-comprar-roupa]')) {                  // comprar a que está sendo vista
      if (carteira < preco) { aviso(`FALTAM ${preco - carteira} BIGODINHOS`, '#ffd257'); return; }
      carteira -= preco; SALVO.compradas[q].push(id); salvar(); Som.poder();
      if (q === 'opepi') skinOpepi = id; else skinBandola = id;
      V5.previa = null; aplicarSkins(); abrirRoupas(); return;
    }
    if (!tem) { V5.previa = { q, id }; mostrarPrevia(); Som.clique(); abrirRoupas(); return; }   // só ver
    V5.previa = null;
    if (q === 'opepi') skinOpepi = id; else skinBandola = id;
    aplicarSkins(); Som.clique(); abrirRoupas();
  };
}
function iniciarPaineis() {
  for (const b of document.querySelectorAll('[data-loja]')) b.onclick = () => { abrirPainel('telaLoja'); abrirLoja(); };
  el('btnMapas').onclick = abrirMapas; el('btnRoupas').onclick = abrirRoupas;
  for (const b of document.querySelectorAll('[data-fechar]')) b.onclick = () => { Som.clique(); fecharPaineis(); };
  el('btnFecharLoja').onclick = () => { Som.clique(); fecharPaineis(); };
  el('mapaFixo').onchange = () => { SALVO.mapaFixo = el('mapaFixo').checked; salvar(); };
  if (!SALVO.mapa) SALVO.mapa = 'patio';
  const pn = new URLSearchParams(location.search).get('painel');   // capturas: ?painel=mapas|roupas|loja
  if (pn) setTimeout(() => pn === 'mapas' ? abrirMapas() : pn === 'roupas' ? abrirRoupas() : (abrirPainel('telaLoja'), abrirLoja()), 50);
}
