import { createWonderlandBridge } from '../sdk/wonderland-bridge.js';
import { createGameAudio } from './audio.js';
import { createSession, judgeTap, summarize, sweepMissed } from './engine.js';
import { LANES, MODES, SONGS } from './songs.js';

const bridge = createWonderlandBridge('jingle-keys');
const audio = createGameAudio(bridge);

const $ = (id) => document.getElementById(id);
const screens = { menu: $('screen-menu'), play: $('screen-play'), results: $('screen-results') };
const canvas = $('stage');
const ctx = canvas.getContext('2d');

let selectedSong = SONGS[0].id;
let selectedMode = 'practice';
let session = null;
let freePlay = false;
let running = false;
let paused = false;
let startClock = 0;
let pauseAt = 0;
let raf = 0;
let bestScores = {};
const particles = [];
const laneFlash = [0, 0, 0, 0, 0];
const snow = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.5, s: 0.04 + Math.random() * 0.08 }));

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
}

function renderMenus() {
  const songBox = $('song-list');
  songBox.innerHTML = '';
  SONGS.forEach((s) => {
    const b = document.createElement('button');
    b.className = `choice ${s.id === selectedSong ? 'selected' : ''}`;
    b.innerHTML = `<strong>🎵 ${s.title}</strong><span>${s.subtitle} · ${s.bpm} BPM</span>`;
    b.onclick = () => { selectedSong = s.id; renderMenus(); };
    songBox.appendChild(b);
  });

  const modeBox = $('mode-list');
  modeBox.innerHTML = '';
  Object.values(MODES).forEach((m) => {
    const b = document.createElement('button');
    b.className = `choice ${m.id === selectedMode ? 'selected' : ''}`;
    b.innerHTML = `<strong>${m.emoji} ${m.name}</strong><span>${m.desc}</span>`;
    b.onclick = () => { selectedMode = m.id; renderMenus(); };
    modeBox.appendChild(b);
  });

  const best = bestScores[`${selectedSong}:${selectedMode}`];
  $('best-banner').textContent = best ? `🏆 Best on this mode: ${best.score} pts (${best.accuracy}%)` : '';
}

function buildPiano() {
  const piano = $('piano');
  piano.innerHTML = '';
  LANES.forEach((l) => {
    const btn = document.createElement('button');
    btn.className = 'key-btn';
    btn.dataset.lane = String(l.lane);
    btn.style.setProperty('--kcolor', l.color);
    btn.style.setProperty('--kbg', l.bg);
    btn.innerHTML = `<span class="key-emoji">${l.emoji}</span><span class="key-note">${l.note}</span><span class="key-hint">${l.keys[0].toUpperCase()}</span>`;
    const down = (e) => { e.preventDefault(); triggerLane(l.lane); };
    btn.addEventListener('pointerdown', down);
    piano.appendChild(btn);
  });
}

function flashKey(lane) {
  const btn = $('piano').querySelector(`[data-lane="${lane}"]`);
  if (!btn) return;
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 130);
}

function spawnBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 60 + Math.random() * 140;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 1, color });
  }
}

function showFeedback(text, color) {
  const el = $('hud-feedback');
  el.textContent = text;
  el.style.color = color;
}

function triggerLane(lane) {
  void audio.unlock();
  flashKey(lane);
  laneFlash[lane] = 1;
  const info = LANES[lane];
  audio.playNote(info.freq);

  if (!running || paused) return;
  if (freePlay) {
    const w = canvas.clientWidth / 5;
    spawnBurst(w * (lane + 0.5), canvas.clientHeight * 0.82, info.color, 10);
    showFeedback(`${info.emoji} ${info.note}!`, info.color);
    return;
  }

  const songTime = audio.now() - startClock;
  const hit = judgeTap(session, lane, songTime);
  if (hit) {
    const w = canvas.clientWidth / 5;
    spawnBurst(w * (lane + 0.5), canvas.clientHeight * 0.82, hit.color, 14);
    showFeedback(`${hit.label} +${hit.points}`, hit.color);
    if (session.combo > 0 && session.combo % 5 === 0) audio.playCombo();
    updateHud();
  }
}

function updateHud() {
  if (freePlay) {
    $('hud-score').textContent = '✨';
    $('hud-combo').textContent = 'Free';
    return;
  }
  $('hud-score').textContent = String(session.score);
  $('hud-combo').textContent = `${session.combo}x`;
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

async function startGame(isFree) {
  await audio.unlock();
  freePlay = isFree;
  paused = false;
  particles.length = 0;
  $('pause-overlay').classList.add('hidden');
  showScreen('play');
  resizeCanvas();

  if (freePlay) {
    session = null;
    $('hud-title').textContent = 'Free Play — Tap any friend!';
    showFeedback('Play your own tune!', '#facc15');
  } else {
    const song = SONGS.find((s) => s.id === selectedSong) ?? SONGS[0];
    session = createSession(song, selectedMode);
    $('hud-title').textContent = `${song.title} · ${session.mode.name}`;
    showFeedback('Get ready!', '#f8f6f0');
  }
  updateHud();
  startClock = audio.now();
  running = true;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}

function finishSong() {
  running = false;
  cancelAnimationFrame(raf);
  const res = summarize(session);
  audio.playFanfare();

  const key = `${session.song.id}:${session.mode.id}`;
  const prev = bestScores[key];
  if (!prev || res.score > prev.score) {
    bestScores[key] = { score: res.score, accuracy: res.accuracy, bestCombo: res.bestCombo };
    bridge.saveProgress({ bestScores });
  }

  $('res-stars').textContent = '⭐'.repeat(res.stars);
  $('res-heading').textContent = res.stars === 3 ? 'Magical Performance!' : res.stars === 2 ? 'Great Playing!' : 'Nice Try!';
  $('res-cheer').textContent = session.combo >= 5 || res.stars >= 2
    ? 'Frosty & Rudy are cheering for you!'
    : 'Jingle says: keep practicing, you’ve got this!';
  $('res-score').textContent = String(res.score);
  $('res-acc').textContent = `${res.accuracy}%`;
  $('res-combo').textContent = `${res.bestCombo}x`;
  showScreen('results');
}

function loop() {
  if (!running) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const laneW = w / 5;
  const targetY = h * 0.82;
  const songTime = paused ? pauseAt : audio.now() - startClock;

  ctx.clearRect(0, 0, w, h);

  // Subtle snowfall backdrop
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (const f of snow) {
    if (!paused) f.y = (f.y + f.s * 0.016) % 1;
    ctx.beginPath();
    ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5 color-coded character lanes
  LANES.forEach((l, i) => {
    const x = i * laneW;
    ctx.fillStyle = laneFlash[i] > 0 ? `${l.color}28` : i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 0, laneW, h);
    if (laneFlash[i] > 0) laneFlash[i] = Math.max(0, laneFlash[i] - 0.08);

    ctx.strokeStyle = 'rgba(242,193,78,0.16)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    // Target ring
    ctx.strokeStyle = l.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + laneW / 2, targetY, Math.min(28, laneW * 0.34), 0, Math.PI * 2);
    ctx.stroke();
  });

  // Golden target bar
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, targetY);
  ctx.lineTo(w, targetY);
  ctx.stroke();

  if (!freePlay && session && !paused) {
    const missed = sweepMissed(session, songTime);
    if (missed.length) {
      showFeedback(session.mode.noPenalty ? 'Keep going! ✨' : 'Oops!', '#fb7185');
      if (!session.mode.noPenalty) audio.playMiss();
      updateHud();
    }

    const lead = session.mode.leadSeconds;
    for (const n of session.notes) {
      if (n.status === 'hit') continue;
      const dt = n.time - songTime;
      if (dt > lead || dt < -0.5) continue;
      const progress = 1 - dt / lead;
      const y = progress * targetY;
      const l = LANES[n.lane];
      const cx = n.lane * laneW + laneW / 2;
      const r = Math.min(26, laneW * 0.32);

      // Character note token
      ctx.globalAlpha = n.status === 'missed' ? 0.35 : 1;
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = `${Math.round(r * 1.15)}px system-ui, Apple Color Emoji, Segoe UI Emoji`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(l.emoji, cx, y + 1);
      ctx.globalAlpha = 1;
    }

    if (songTime >= session.duration) {
      finishSong();
      return;
    }
  }

  // Hit particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * 0.016;
    p.y += p.vy * 0.016;
    p.vy += 260 * 0.016;
    p.life -= 0.04;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  raf = requestAnimationFrame(loop);
}

// Keyboard support (A S D F G, 1-5, or C D E F G)
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  const hit = LANES.find((l) => l.keys.includes(k));
  if (hit && screens.play.classList.contains('active')) triggerLane(hit.lane);
});

window.addEventListener('resize', () => {
  if (screens.play.classList.contains('active')) resizeCanvas();
});

// Host lifecycle (pause when tab/app is backgrounded)
bridge.onLifecycle((ev) => {
  if (!running) return;
  if (ev === 'pause' && !paused) {
    paused = true;
    pauseAt = audio.now() - startClock;
    audio.suspend();
    $('pause-overlay').classList.remove('hidden');
  } else if (ev === 'resume' && paused) {
    audio.resume();
  }
});

$('btn-play').onclick = () => void startGame(false);
$('btn-free').onclick = () => void startGame(true);
$('btn-resume').onclick = async () => {
  await audio.resume();
  startClock = audio.now() - pauseAt;
  paused = false;
  $('pause-overlay').classList.add('hidden');
};
$('btn-quit').onclick = () => { running = false; cancelAnimationFrame(raf); showScreen('menu'); renderMenus(); };
$('btn-replay').onclick = () => void startGame(false);
$('btn-menu').onclick = () => { showScreen('menu'); renderMenus(); };
$('btn-exit').onclick = () => bridge.exit();

buildPiano();
bridge.loadProgress({ bestScores: {} }).then((p) => {
  bestScores = p.bestScores ?? {};
  renderMenus();
  bridge.ready();
});
