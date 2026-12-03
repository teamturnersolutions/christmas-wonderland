/**
 * Data-driven characters, difficulty modes, and songs for Jingle Keys.
 * Add new songs by appending to SONGS; each note only needs { beat, lane } (0..4).
 */
export const LANES = [
  { lane: 0, note: 'C', freq: 261.63, keys: ['a', '1', 'c'], name: 'Jingle', role: 'Elf', emoji: '🧝', color: '#22c55e', bg: '#14532d' },
  { lane: 1, note: 'D', freq: 293.66, keys: ['s', '2', 'd'], name: 'Crumb', role: 'Gingerbread', emoji: '🍪', color: '#f59e0b', bg: '#78350f' },
  { lane: 2, note: 'E', freq: 329.63, keys: ['d', '3', 'e'], name: 'Rudy', role: 'Reindeer', emoji: '🦌', color: '#ef4444', bg: '#7f1d1d' },
  { lane: 3, note: 'F', freq: 349.23, keys: ['f', '4', 'f'], name: 'Frosty', role: 'Snowman', emoji: '⛄', color: '#38bdf8', bg: '#0c4a6e' },
  { lane: 4, note: 'G', freq: 392.00, keys: ['g', '5', 'g'], name: 'Santa', role: 'Santa Claus', emoji: '🎅', color: '#facc15', bg: '#713f12' },
];

export const MODES = {
  practice: {
    id: 'practice',
    name: "Santa's Practice",
    emoji: '🎅',
    desc: 'Slow & gentle — no missed-note penalty!',
    speed: 0.72,
    windowScale: 1.6,
    noPenalty: true,
    leadSeconds: 2.8,
  },
  jam: {
    id: 'jam',
    name: 'Jingle Jam',
    emoji: '🎶',
    desc: 'Classic rhythm fun with combos!',
    speed: 1.0,
    windowScale: 1.0,
    noPenalty: false,
    leadSeconds: 2.2,
  },
  challenge: {
    id: 'challenge',
    name: 'North Pole Challenge',
    emoji: '⚡',
    desc: 'Fast & crisp for North Pole pros!',
    speed: 1.35,
    windowScale: 0.75,
    noPenalty: false,
    leadSeconds: 1.75,
  },
};

/**
 * Original practice melody ("Snowflake Hop") using C-D-E-F-G.
 * Beats start at 2 so the player sees the first character walk down the lane.
 */
export const SONGS = [
  {
    id: 'snowflake-hop',
    title: 'Snowflake Hop',
    subtitle: 'Original North Pole Practice Melody',
    bpm: 96,
    difficulty: 'Beginner',
    notes: [
      // Phrase 1: gentle climb
      { beat: 2, lane: 0 }, { beat: 3, lane: 1 }, { beat: 4, lane: 2 }, { beat: 5, lane: 0 },
      { beat: 6, lane: 2 }, { beat: 7, lane: 3 }, { beat: 8, lane: 4 },
      // Phrase 2: hop back down
      { beat: 10, lane: 4 }, { beat: 11, lane: 3 }, { beat: 12, lane: 2 }, { beat: 13, lane: 1 },
      { beat: 14, lane: 0 }, { beat: 15, lane: 2 }, { beat: 16, lane: 0 },
      // Phrase 3: festive bounce
      { beat: 18, lane: 0 }, { beat: 19, lane: 0 }, { beat: 20, lane: 4 }, { beat: 21, lane: 4 },
      { beat: 22, lane: 3 }, { beat: 23, lane: 2 }, { beat: 24, lane: 1 },
      // Finale
      { beat: 26, lane: 2 }, { beat: 27, lane: 3 }, { beat: 28, lane: 4 }, { beat: 29, lane: 2 },
      { beat: 30, lane: 0 },
    ],
  },
];
