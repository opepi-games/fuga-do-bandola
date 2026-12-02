'use strict';
// =====================================================================
//  CENÁRIO — céu, trilhos, prédios com fachada, palmeiras, muros
//  grafitados, postes, trens com cores variadas e rampas.
// =====================================================================
const PISTAS = [-2.5, 0, 2.5];
const VAGAO = 11, ALT_TREM = 3.2, COMP_RAMPA = 6.5;
const LARG_LEITO = 9, COMP_TILE = 8, COMP_CHAO = 260;

function canvasTex(w, h, desenhar, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return t;
}
function ruido(g, w, h, base, varia, n) {
  for (let i = 0; i < n; i++) {
    const v = (Math.random() * varia) | 0;
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
}
const caixa = (w, h, d, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};

// ---------- texturas ----------
const TEX = {};
TEX.trilhos = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7a7168'; g.fillRect(0, 0, w, h);
  ruido(g, w, h, [95, 88, 80], 60, 9000);
  const px = m => (m + LARG_LEITO / 2) / LARG_LEITO * w, py = m => m / COMP_TILE * h;
  for (const L of PISTAS) {
    for (let z = 0; z < COMP_TILE; z += 0.8) {
      g.fillStyle = '#5b3f2a'; g.fillRect(px(L - 1.15), py(z), px(L + 1.15) - px(L - 1.15), py(0.26));
      g.fillStyle = '#6e4d34'; g.fillRect(px(L - 1.15), py(z), px(L + 1.15) - px(L - 1.15), py(0.07));
    }
    for (const r of [-0.72, 0.72]) {
      g.fillStyle = '#3d3f44'; g.fillRect(px(L + r - 0.07), 0, px(0.14) - px(0), h);
      g.fillStyle = '#c9ced6'; g.fillRect(px(L + r - 0.03), 0, px(0.05) - px(0), h);
    }
  }
}, 1, COMP_CHAO / COMP_TILE);
TEX.calcada = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h); ruido(g, w, h, [170, 163, 152], 30, 2500);
  g.strokeStyle = '#9d968a'; g.lineWidth = 3;
  for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
}, 8, COMP_CHAO / 4);
TEX.grama = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); ruido(g, w, h, [185, 185, 185], 50, 3000);
}, 3, COMP_CHAO / 8);
TEX.listras = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7a1a';
  for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 24 - h, h); g.lineTo(x - h, h); g.fill(); }
});
TEX.pare = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#d32f2f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#fff'; g.font = 'bold 72px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('PARE', w / 2, h / 2 + 4);
});
TEX.teto = canvasTex(128, 512, (g, w, h) => {
  g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) { g.fillStyle = '#a3a6ad'; g.fillRect(0, y, w, 4); }
  g.fillStyle = '#8e9198'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
});
TEX.rampa = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#c96a12'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) { g.fillStyle = '#7a3f0a'; g.fillRect(0, y, w, 8); }
});

// trens: várias cores (sem bigode), passageiros e carga
const PINTURAS = [
  { corpo: '#f4f1ea', faixa: '#ff7a1a', frente: '#ff7a1a' },
  { corpo: '#2f6fd6', faixa: '#ffd257', frente: '#ffd257' },
  { corpo: '#25a35f', faixa: '#f4f1ea', frente: '#f4f1ea' },
  { corpo: '#d63c3c', faixa: '#f4f1ea', frente: '#f4f1ea' },
  { corpo: '#7b4bd1', faixa: '#ffd257', frente: '#ffd257' },
  { corpo: '#f2c230', faixa: '#2a2a30', frente: '#2a2a30' },
  { corpo: '#1fb5b0', faixa: '#ff7a1a', frente: '#ff7a1a' },
];
const CARGAS = ['#9b3d2c', '#2d6e73', '#c58b2a', '#4f5a6b', '#6b3f7a'];
function texLadoPassageiro(p) {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = p.corpo; g.fillRect(0, 0, w, h);
    g.fillStyle = p.faixa; g.fillRect(0, h * 0.68, w, h * 0.13);
    g.fillStyle = '#ffffff22'; g.fillRect(0, h * 0.06, w, h * 0.05);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, h * 0.88, w, h * 0.12);
    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 165; g.fillStyle = '#1e2c44'; g.fillRect(x, h * 0.17, 120, h * 0.4);
      g.fillStyle = '#ffffff30'; g.fillRect(x + 8, h * 0.2, 30, h * 0.34);
      g.strokeStyle = '#0006'; g.lineWidth = 4; g.strokeRect(x, h * 0.17, 120, h * 0.4);
    }
    g.fillStyle = '#0000002a'; g.fillRect(w * 0.47, h * 0.12, 60, h * 0.56);
    g.strokeStyle = '#0005'; g.lineWidth = 3; g.strokeRect(w * 0.47, h * 0.12, 60, h * 0.56);
  });
}
function texLadoCarga(cor) {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = '#00000030'; g.fillRect(x, 0, 10, h); g.fillStyle = '#ffffff18'; g.fillRect(x + 10, 0, 4, h); }
    g.fillStyle = '#2a2a2e'; g.fillRect(0, h * 0.9, w, h * 0.1);
    g.fillStyle = '#ffffffcc'; g.font = 'bold 46px system-ui,sans-serif'; g.fillText('CARGAS', 70, h * 0.5);
    g.fillStyle = '#ffffff99'; g.font = 'bold 28px system-ui,sans-serif'; g.fillText('Nº ' + (100 + (Math.random() * 900 | 0)), 70, h * 0.68);
  });
}
function texFrente(cor) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b2a40'; g.fillRect(w * 0.1, h * 0.12, w * 0.8, h * 0.36);
    g.fillStyle = '#ffffff40'; g.fillRect(w * 0.14, h * 0.15, w * 0.18, h * 0.3);
    g.fillStyle = '#00000040'; g.fillRect(w * 0.36, h * 0.56, w * 0.28, h * 0.1);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, h * 0.86, w, h * 0.14);
    g.fillStyle = '#e8e8e8'; g.fillRect(w * 0.2, h * 0.74, w * 0.6, h * 0.05);
  });
}

// fachadas de prédio (janelas, varandas, aparelhos de ar)
const CORES_PREDIOS = ['#ffb15a', '#f2e3c6', '#7fc8c2', '#e98a6b', '#f6d25e', '#b9a6e0', '#9fd18b', '#f4a3a8', '#8fb8e6'];
function texFachada(cor, estilo) {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    ruido(g, w, h, [0, 0, 0], 0, 0);
    for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < 0.5 ? '#00000010' : '#ffffff12'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const andar = h / 4;
    for (let a = 0; a < 4; a++) {
      const y0 = a * andar;
      g.fillStyle = '#00000014'; g.fillRect(0, y0 + andar - 8, w, 8);         // friso entre andares
      for (let j = 0; j < 3; j++) {
        const x = 18 + j * 80, wy = y0 + 24, ww = 58, wh = 70;
        g.fillStyle = '#ffffffcc'; g.fillRect(x - 5, wy - 5, ww + 10, wh + 10);  // moldura
        const acesa = Math.random() < 0.18;
        const gr = g.createLinearGradient(0, wy, 0, wy + wh);
        gr.addColorStop(0, acesa ? '#ffe7a8' : '#3c5a7a'); gr.addColorStop(1, acesa ? '#f7c76a' : '#9cc4e4');
        g.fillStyle = gr; g.fillRect(x, wy, ww, wh);
        g.fillStyle = '#ffffff55'; g.fillRect(x + ww / 2 - 1, wy, 3, wh);
        if (estilo === 1) {                                                    // varanda com grade
          g.fillStyle = '#00000030'; g.fillRect(x - 8, wy + wh + 2, ww + 16, 8);
          g.strokeStyle = '#ffffffbb'; g.lineWidth = 2;
          for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(x - 6 + k * (ww + 12) / 8, wy + wh - 18); g.lineTo(x - 6 + k * (ww + 12) / 8, wy + wh + 2); g.stroke(); }
          g.beginPath(); g.moveTo(x - 8, wy + wh - 18); g.lineTo(x + ww + 8, wy + wh - 18); g.stroke();
        } else if (estilo === 2 && Math.random() < 0.5) {                     // ar-condicionado
          g.fillStyle = '#e8e8e8'; g.fillRect(x + ww - 22, wy + wh + 10, 26, 18);
          g.fillStyle = '#9a9a9a'; g.fillRect(x + ww - 18, wy + wh + 14, 18, 2); g.fillRect(x + ww - 18, wy + wh + 20, 18, 2);
        } else if (estilo === 0) {                                             // toldo/persiana
          g.fillStyle = '#00000025'; g.fillRect(x - 5, wy - 9, ww + 10, 6);
        }
      }
    }
  });
}
const FACHADAS = [];
for (const c of CORES_PREDIOS) for (let e = 0; e < 3; e++) FACHADAS.push(texFachada(c, e));

// muro grafitado (letras próprias)
function texGrafite(seed) {
  return canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#a39d93'; g.fillRect(0, 0, w, h); ruido(g, w, h, [150, 144, 135], 30, 4000);
    g.fillStyle = '#8d877d'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 4, h);
    const cores = ['#ff7a1a', '#ffd257', '#3bc4ff', '#ff4fa3', '#7ee05a', '#b07bff', '#ffffff'];
    const palavras = ['OPEPI', 'CORRE!', 'BIGODE', 'IRINEU?', 'TRILHO', 'VAI!', 'OPEPI', 'NEM EU!'];
    let x = 30 + (seed * 37) % 80;
    for (let i = 0; i < 4; i++) {
      const p = palavras[(seed + i) % palavras.length], cor = cores[(seed * 3 + i) % cores.length];
      const tam = 62 + ((seed + i * 13) % 30);
      g.save(); g.translate(x, h * 0.62); g.rotate(((seed + i) % 5 - 2) * 0.04);
      g.font = `900 ${tam}px Impact, 'Arial Black', sans-serif`;
      g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#1b1b1f'; g.strokeText(p, 0, 0);
      g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.strokeText(p, 0, 0);
      g.fillStyle = cor; g.fillText(p, 0, 0); var largura = g.measureText(p).width;
      g.restore();
      x += largura + 60;
      if (x > w - 60) break;
    }
    for (let i = 0; i < 30; i++) {                                            // respingos de spray
      g.fillStyle = cores[i % cores.length] + '88'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill();
    }
  });
}
const GRAFITES = [0, 1, 2, 3, 4, 5].map(texGrafite);

// ---------- materiais e geometrias compartilhados ----------
const M = {
  listras: new THREE.MeshStandardMaterial({ map: TEX.listras, roughness: 0.6 }),
  pare: new THREE.MeshStandardMaterial({ map: TEX.pare, roughness: 0.6 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.6, roughness: 0.4 }),
  muro: new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.8 }),
  laranja: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }),
  poste: new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.7 }),
  roda: new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.6, metalness: 0.4 }),
  teto: new THREE.MeshStandardMaterial({ map: TEX.teto, roughness: 0.6 }),
  farol: new THREE.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xfff2a8, emissiveIntensity: 2.2 }),
  farolApagado: new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.4 }),
  rampa: new THREE.MeshStandardMaterial({ map: TEX.rampa, roughness: 0.75 }),
  rampaLado: new THREE.MeshStandardMaterial({ color: 0x5d6168, roughness: 0.8 }),
  bigode: new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0x6a3a00, emissiveIntensity: 0.55, metalness: 0.55, roughness: 0.28 }),
  concreto: new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95 }),
  tronco: new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 }),
  folha: new THREE.MeshStandardMaterial({ color: 0x3f9a3a, roughness: 0.7, side: THREE.DoubleSide }),
  caixaDagua: new THREE.MeshStandardMaterial({ color: 0x2d6fb5, roughness: 0.6 }),
  arCond: new THREE.MeshStandardMaterial({ color: 0xe6e6e6, roughness: 0.6 }),
  toldo: [0xff7a1a, 0x3bc4ff, 0xe84a5f, 0x2fae66].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })),
};
const MAT_TRENS = PINTURAS.map(p => {
  const lado = new THREE.MeshStandardMaterial({ map: texLadoPassageiro(p), roughness: 0.45, metalness: 0.1 });
  const frente = new THREE.MeshStandardMaterial({ map: texFrente(p.frente), roughness: 0.45 });
  return [lado, lado, M.teto, M.roda, frente, frente];
});
const MAT_CARGAS = CARGAS.map(c => {
  const lado = new THREE.MeshStandardMaterial({ map: texLadoCarga(c), roughness: 0.75 });
  const frente = new THREE.MeshStandardMaterial({ map: texFrente(c), roughness: 0.6 });
  return [lado, lado, M.teto, M.roda, frente, frente];
});
const G = {
  corpoVagao: new THREE.BoxGeometry(2.3, 2.75, VAGAO - 0.5),
  truque: new THREE.BoxGeometry(1.6, 0.45, 2.2),
  engate: new THREE.BoxGeometry(0.5, 0.4, 0.6),
  farol: new THREE.BoxGeometry(0.34, 0.22, 0.08),
  bigode: geoBigode(1.15, 0.09),
};
G.rampa = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(COMP_RAMPA, 0); s.lineTo(COMP_RAMPA, ALT_TREM); s.lineTo(0, 0.04);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: false });
  geo.translate(0, 0, -1.05); geo.rotateY(Math.PI / 2); geo.translate(0, 0, COMP_RAMPA / 2);
  return geo;
})();

