'use strict';
// =====================================================================
//  SOM — efeitos e trilha do jogo sintetizados na hora (Web Audio).
//  Música do menu: audio/menu.mp3 ("Vem Pro After", feita com Suno, enviada pelo Opepi),
//  em loop sem emenda (o fim já tem o começo do loop misturado).
// =====================================================================
const Som = {
  ctx: null, mestre: null, efeitos: null, trilha: null, ligado: true, musicaLigada: true,
  passo: 0, proximaNota: 0, intervalo: null, intensidade: 0.5,
  iniciar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.mestre = this.ctx.createGain(); this.mestre.gain.value = this.ligado ? 0.8 : 0; this.mestre.connect(this.ctx.destination);
    this.efeitos = this.ctx.createGain(); this.efeitos.gain.value = 0.9; this.efeitos.connect(this.mestre);
    this.trilha = this.ctx.createGain(); this.trilha.gain.value = this.musicaLigada ? 0.22 : 0; this.trilha.connect(this.mestre);
    this.proximaNota = this.ctx.currentTime + 0.1;
    this.intervalo = setInterval(() => this.agendar(), 25);
  },
  // ----- música do menu -----
  MENU: { bpm: 130, offset: 1.3859, loopStart: 3.2321, loopEnd: 102.9244, vol: 0.55 },
  menuBuf: null, menuFonte: null, menuGanho: null, menuT0: 0, menuQuer: false, menuCarregando: false,
  carregarMenu() {
    if (this.menuBuf || this.menuCarregando || !this.ctx) return Promise.resolve();
    this.menuCarregando = true;
    return fetch('audio/menu.mp3').then(r => r.arrayBuffer())
      .then(ab => new Promise((ok, erro) => this.ctx.decodeAudioData(ab, ok, erro)))
      .then(buf => { this.menuBuf = buf; }).catch(() => {}).then(() => { this.menuCarregando = false; });
  },
  menuTocar() {                                        // entrar no menu (o som só começa depois do 1º toque)
    this.menuQuer = true;
    if (!this.ctx || this.menuFonte) return;
    if (!this.menuBuf) { this.carregarMenu().then(() => { if (this.menuQuer && !this.menuFonte && this.menuBuf) this.menuTocar(); }); return; }
    const ctx = this.ctx, t = ctx.currentTime, M = this.MENU;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(this.musicaLigada ? M.vol : 0.0001, t + 0.8); g.connect(this.mestre);
    const s = ctx.createBufferSource(); s.buffer = this.menuBuf; s.loop = true; s.loopStart = M.loopStart; s.loopEnd = M.loopEnd;
    s.connect(g); s.start(t);
    this.menuFonte = s; this.menuGanho = g; this.menuT0 = t;
    if (this.trilha) this.trilha.gain.setTargetAtTime(0, t, 0.15);     // a trilha do jogo espera a corrida
  },
  menuParar() {                                        // começou a corrida: a música do menu sai suave
    this.menuQuer = false;
    if (!this.menuFonte) return;
    const t = this.ctx.currentTime, s = this.menuFonte, g = this.menuGanho; this.menuFonte = this.menuGanho = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.stop(t + 0.55);
    if (this.trilha) this.trilha.gain.setTargetAtTime(this.musicaLigada ? 0.22 : 0, t, 0.15);
  },
  menuBatida() {                                       // posição (em batidas) da música do menu, para a dança
    if (!this.menuFonte || this.ctx.state !== 'running') return null;
    const M = this.MENU; let p = this.ctx.currentTime - this.menuT0;
    if (p >= M.loopEnd) p = M.loopStart + (p - M.loopStart) % (M.loopEnd - M.loopStart);
    return (p - M.offset) * M.bpm / 60;
  },
  alternar() {
    this.ligado = !this.ligado;
    if (this.mestre) this.mestre.gain.setTargetAtTime(this.ligado ? 0.8 : 0, this.ctx.currentTime, 0.05);
    return this.ligado;
  },
  // ----- efeitos -----
  tom(freq, dur, tipo = 'square', vol = 0.2, freqFim = null, atraso = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + atraso, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.efeitos); o.start(t); o.stop(t + dur + 0.02);
  },
  ruido(dur, vol = 0.2, filtro = 1200, tipo = 'lowpass', atraso = 0, destino) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + atraso, n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = filtro;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(destino || this.efeitos); s.start(t);
  },
  pulo() { this.tom(260, 0.18, 'square', 0.09, 620); this.ruido(0.12, 0.05, 3000, 'highpass'); },
  rolar() { this.ruido(0.25, 0.12, 900); this.tom(300, 0.2, 'triangle', 0.06, 120); },
  troca() { this.ruido(0.08, 0.05, 2500, 'bandpass'); },
  bigode(n = 0) { const f = 988 * Math.pow(1.06, n % 6); this.tom(f, 0.08, 'square', 0.06); this.tom(f * 1.5, 0.12, 'square', 0.05, null, 0.05); },
  pouso() { this.ruido(0.08, 0.1, 400); },
  tropeco() { this.tom(180, 0.25, 'sawtooth', 0.12, 70); this.ruido(0.18, 0.18, 600); },
  batida() { this.ruido(0.5, 0.35, 700); this.tom(120, 0.4, 'sawtooth', 0.15, 40); },
  apito() {                                            // apito de sargento: trinado agudo
    if (!this.ctx) return;
    for (const [atr, dur] of [[0, 0.22], [0.28, 0.5]]) {
      const t = this.ctx.currentTime + atr, o = this.ctx.createOscillator(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(), g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.value = 2650; lfo.frequency.value = 38; lg.gain.value = 140;
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.02); g.gain.setValueAtTime(0.11, t + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.efeitos); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    }
  },
  poder() { [523, 659, 784, 1047].forEach((f, i) => this.tom(f, 0.15, 'square', 0.07, null, i * 0.07)); },
  fimPoder() { [784, 523].forEach((f, i) => this.tom(f, 0.15, 'triangle', 0.07, null, i * 0.08)); },
  clique() { this.tom(660, 0.06, 'square', 0.06); },
  recorde() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tom(f, 0.2, 'square', 0.07, null, i * 0.09)); },

  // ----- trilha original (loop de 32 passos, 118 bpm) -----
  agendar() {
    if (!this.ctx) return;
    const dur = 60 / 118 / 4;
    while (this.proximaNota < this.ctx.currentTime + 0.12) { this.tocarPasso(this.passo, this.proximaNota, dur); this.passo = (this.passo + 1) % 64; this.proximaNota += dur; }
  },
  tocarPasso(p, t, dur) {
    const ctx = this.ctx, I = this.intensidade;
    const nota = (f, d, tipo, vol, dest = this.trilha) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
    };
    const baixo = [110, 110, 0, 110, 131, 0, 147, 0, 110, 110, 0, 165, 147, 0, 131, 0];
    const acordes = [[0, 1], [0, 1], [5, 1.335], [7, 1.5]];          // Lá menor → Ré → Mi
    const comp = Math.floor(p / 16) % 4, raiz = 110 * Math.pow(2, acordes[comp][0] / 12);
    const b = baixo[p % 16]; if (b) nota(b * Math.pow(2, acordes[comp][0] / 12), dur * 1.6, 'triangle', 0.5);
    if (p % 8 === 0) { nota(150, 0.18, 'sine', 0.9); }                 // bumbo
    if (p % 8 === 4 && I > 0.3) this.ruido(0.12, 0.25, 1800, 'highpass', t - ctx.currentTime, this.trilha); // caixa
    if (p % 2 === 1 && I > 0.3) this.ruido(0.03, 0.08, 7000, 'highpass', t - ctx.currentTime, this.trilha); // chimbal
    const melodia = [0, 3, 7, 10, 7, 3, 12, 10, 7, 5, 3, 0, 3, 5, 7, 3];
    if (I > 0.6 && p % 2 === 0) nota(raiz * 4 * Math.pow(2, melodia[(p / 2) % 16] / 12), dur * 1.8, 'square', 0.12);
  },
};
