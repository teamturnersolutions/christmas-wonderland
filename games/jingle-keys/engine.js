/**
 * Pure deterministic rhythm & scoring engine for Jingle Keys.
 * Independent of rendering FPS and DOM so it can be unit-tested cleanly.
 */
import { MODES } from './songs.js';

export const RATINGS = {
  perfect: { label: 'PERFECT!', points: 100, baseMs: 80, color: '#facc15' },
  great: { label: 'GREAT!', points: 75, baseMs: 150, color: '#4ade80' },
  good: { label: 'GOOD!', points: 50, baseMs: 230, color: '#38bdf8' },
  miss: { label: 'OOPS!', points: 0, baseMs: Infinity, color: '#fb7185' },
};

export function createSession(song, modeId) {
  const mode = MODES[modeId] ?? MODES.jam;
  const secPerBeat = 60 / (song.bpm * mode.speed);
  const notes = song.notes.map((n, i) => ({
    id: i,
    lane: n.lane,
    time: n.beat * secPerBeat,
    status: 'pending', // 'pending' | 'hit' | 'missed'
    rating: null,
  }));
  const lastTime = notes.length ? notes[notes.length - 1].time : 0;

  return {
    song,
    mode,
    notes,
    duration: lastTime + 2.0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
  };
}

export function judgeTap(session, lane, songTime) {
  const maxWin = (RATINGS.good.baseMs * session.mode.windowScale) / 1000;
  let best = null;
  let bestDiff = Infinity;

  for (const n of session.notes) {
    if (n.status !== 'pending' || n.lane !== lane) continue;
    const diff = Math.abs(n.time - songTime);
    if (diff <= maxWin && diff < bestDiff) {
      best = n;
      bestDiff = diff;
    }
  }
  if (!best) return null;

  const diffMs = bestDiff * 1000;
  const scale = session.mode.windowScale;
  let key = 'good';
  if (diffMs <= RATINGS.perfect.baseMs * scale) key = 'perfect';
  else if (diffMs <= RATINGS.great.baseMs * scale) key = 'great';

  const r = RATINGS[key];
  best.status = 'hit';
  best.rating = key;
  session.combo += 1;
  session.bestCombo = Math.max(session.bestCombo, session.combo);
  const comboBonus = Math.min(50, Math.floor(session.combo / 5) * 10);
  session.score += r.points + comboBonus;
  session.counts[key] += 1;

  return { note: best, rating: key, label: r.label, color: r.color, points: r.points + comboBonus };
}

export function sweepMissed(session, songTime) {
  const missAfter = (RATINGS.good.baseMs * session.mode.windowScale) / 1000;
  const missed = [];
  for (const n of session.notes) {
    if (n.status === 'pending' && songTime - n.time > missAfter) {
      n.status = 'missed';
      n.rating = 'miss';
      session.counts.miss += 1;
      if (!session.mode.noPenalty) session.combo = 0;
      missed.push(n);
    }
  }
  return missed;
}

export function summarize(session) {
  const total = session.notes.length || 1;
  const hit = session.counts.perfect + session.counts.great + session.counts.good;
  const accuracy = Math.round((hit / total) * 100);
  const stars = accuracy >= 90 ? 3 : accuracy >= 65 ? 2 : 1;
  return {
    score: session.score,
    accuracy,
    bestCombo: session.bestCombo,
    counts: { ...session.counts },
    stars,
  };
}
