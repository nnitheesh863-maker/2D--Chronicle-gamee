/* =========================================================
   CHRONICLE — Fantasy Adventure Game
   ========================================================= */

const SAVE_KEY = 'chronicle_save_v1';
const PLAYER_NAME_KEY = 'chronicle_player_name';
const SELECTED_CLASS_KEY = 'chronicle_selected_class';
const UNLOCKED_LEVEL_KEY = 'chronicle_unlocked_level';
const MUSIC_MUTED_KEY = 'chronicle_music_muted';
const SFX_MUTED_KEY = 'chronicle_sfx_muted';
const DIFFICULTY_KEY = 'chronicle_difficulty';
const LANGUAGE_KEY = 'chronicle_language';
const GRAPHICS_KEY = 'chronicle_graphics';
const BADGES_KEY = 'chronicle_badges';
const SCOREBOARD_KEY = 'chronicle_scoreboard';

const BADGES_CATALOG = [
  { id: 'key_seeker', name: '🔑 Key Seeker', rewardScore: 50, rewardGold: 20 },
  { id: 'puzzle_master', name: '🧩 Puzzle Master', rewardScore: 75, rewardGold: 25 },
  { id: 'dragon_slayer', name: '🐉 Dragon Slayer', rewardScore: 150, rewardGold: 50 },
  { id: 'legend', name: '👑 Legend of Aethelgard', rewardScore: 200, rewardGold: 100 }
];

const TRANSLATIONS = {
  en: {
    play: '⚔️ Play',
    continue: '📜 Continue',
    settings: '⚙️ Settings',
    settingsTitle: 'Settings',
    music: '🎵 Background Music',
    sfx: '🔊 Sound Effects',
    difficulty: '⚔️ Difficulty',
    language: '🌐 Language',
    back: '← Back'
  },
  ta: {
    play: '⚔️ விளையாடு',
    continue: '📜 தொடரவும்',
    settings: '⚙️ அமைப்புகள்',
    settingsTitle: 'அமைப்புகள்',
    music: '🎵 பின்னணி இசை',
    sfx: '🔊 ஒலி விளைவுகள்',
    difficulty: '⚔️ கடினத்தன்மை',
    language: '🌐 மொழி',
    back: '← பின்செல்'
  }
};

/* ================= WEB AUDIO (MUSIC & SFX) ================= */
const SoundManager = {
  ctx: null,
  musicTimer: null,
  musicMuted: localStorage.getItem(MUSIC_MUTED_KEY) === 'true',
  sfxMuted: localStorage.getItem(SFX_MUTED_KEY) === 'true',
  noteIdx: 0,
  melody: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0], // D4, F4, A4, C5, A4, F4, E4, G4

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.musicMuted && !this.musicTimer) {
      this.startMusic();
    }
  },

  startMusic() {
    if (this.musicMuted || this.musicTimer || !this.ctx) return;
    this.musicTimer = setInterval(() => {
      if (this.musicMuted || !this.ctx) return;
      const freq = this.melody[this.noteIdx % this.melody.length];
      this.noteIdx += 1;
      this.playTone(freq, 'triangle', 0.45, 0.035);
    }, 520);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  },

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    localStorage.setItem(MUSIC_MUTED_KEY, String(this.musicMuted));
    if (this.musicMuted) this.stopMusic();
    else { this.init(); this.startMusic(); }
    return !this.musicMuted;
  },

  toggleSfx() {
    this.sfxMuted = !this.sfxMuted;
    localStorage.setItem(SFX_MUTED_KEY, String(this.sfxMuted));
    return !this.sfxMuted;
  },

  playTone(freq, type = 'sine', duration = 0.15, vol = 0.08) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },

  playClick() {
    if (this.sfxMuted) return;
    this.init();
    this.playTone(620, 'sine', 0.08, 0.06);
  },

  playReward() {
    if (this.sfxMuted) return;
    this.init();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.22, 0.09), i * 85);
    });
  }
};

const WORLD_LEVELS = [
  { level: 1, name: 'Mysterious Forest', icon: '🌲', lockSymbol: '🔒', nodeId: 'start' },
  { level: 2, name: 'Whispering Oak', icon: '🔥', lockSymbol: '🗝️', nodeId: 'oak_ember' },
  { level: 3, name: 'Sunken Well', icon: '💧', lockSymbol: '⛓️', nodeId: 'woods_shrine' },
  { level: 4, name: 'Sunken Sanctum', icon: '⚔️', lockSymbol: '🛡️', nodeId: 'sanctum_gate' },
  { level: 5, name: 'Obsidian Spire', icon: '✨', lockSymbol: '🔮', nodeId: 'spire_ascent' },
  { level: 6, name: 'Ash-Veil Pass', icon: '🌫️', lockSymbol: '🕯️', nodeId: 'woods_ambush' },
  { level: 7, name: 'Ruined Watchtower', icon: '🏰', lockSymbol: '⚡', nodeId: 'watchtower_loot' },
  { level: 8, name: 'Codex Sanctum', icon: '📜', lockSymbol: '🧿', nodeId: 'gate_runes' },
  { level: 9, name: 'Crown of Ashes', icon: '🐉', lockSymbol: '💀', nodeId: 'boss_threshold' },
  { level: 10, name: 'Dawn of Oakhaven', icon: '🌅', lockSymbol: '👑', nodeId: 'victory' }
];

const CLASSES = {
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    icon: '⚔️',
    desc: 'Sworn shield-bearer of the fallen citadel. High vitality and crushing melee strikes.',
    hp: 120,
    mp: 35,
    atk: 14,
    def: 8,
    arcana: 4,
    stealth: 5,
    skill: { name: 'Sunfire Cleave', cost: 12, mult: 1.75, desc: 'A blazing strike that pierces armor.' },
    weapon: { name: 'Iron Broadsword', atk: 4 },
    armor: { name: 'Citadel Mail', def: 3 }
  },
  arcanist: {
    id: 'arcanist',
    name: 'Arcanist',
    icon: '🔮',
    desc: 'Scholar of the Astral Veil. Commands devastating eldritch fire and ancient lore.',
    hp: 85,
    mp: 75,
    atk: 9,
    def: 4,
    arcana: 14,
    stealth: 6,
    skill: { name: 'Astral Lance', cost: 15, mult: 2.2, useArcana: true, desc: 'Hurls condensed starlight.' },
    weapon: { name: 'Runed Oak Staff', atk: 3, arcana: 3 },
    armor: { name: 'Starweaver Robes', def: 2 }
  },
  shadowblade: {
    id: 'shadowblade',
    name: 'Shadowblade',
    icon: '🗡️',
    desc: 'Phantom of the Ashen alleys. Strikes swiftly from the dark with lethal precision.',
    hp: 95,
    mp: 50,
    atk: 13,
    def: 5,
    arcana: 7,
    stealth: 14,
    skill: { name: 'Phantom Edge', cost: 10, mult: 1.85, desc: 'A swift, critical-seeking strike.' },
    weapon: { name: 'Obsidian Dagger', atk: 5 },
    armor: { name: 'Nightshade Cloak', def: 2 }
  }
};

const ENEMIES = {
  gloomwolf: {
    name: 'Gloomfang Wolf',
    type: 'Beast • Lv. 1',
    sprite: '🐺',
    hp: 48,
    atk: 10,
    xp: 45,
    gold: 18,
    loot: { name: 'Crimson Potion', type: 'potion', heal: 35 }
  },
  blightknight: {
    name: 'Blighted Knight',
    type: 'Undead • Lv. 2',
    sprite: '💀',
    hp: 75,
    atk: 14,
    xp: 75,
    gold: 35,
    loot: { name: 'Knight’s Halberd', type: 'weapon', atk: 8 }
  },
  cinderwraith: {
    name: 'Cinder Wraith',
    type: 'Specter • Lv. 3',
    sprite: '👻',
    hp: 88,
    atk: 16,
    xp: 95,
    gold: 45,
    loot: { name: 'Aetherial Ward', type: 'armor', def: 6 }
  },
  veilwarden: {
    name: 'Ash-Veil Warden',
    type: 'Construct • Lv. 5',
    sprite: '🗿',
    hp: 110,
    atk: 18,
    xp: 120,
    gold: 60,
    loot: { name: 'Runed Greatsword', type: 'weapon', atk: 11 }
  },
  voidstalker: {
    name: 'Void Stalker',
    type: 'Shadow • Lv. 7',
    sprite: '🦇',
    hp: 125,
    atk: 20,
    xp: 150,
    gold: 75,
    loot: { name: 'Eclipse Cloak', type: 'armor', def: 9 }
  },
  malakor: {
    name: 'Malakor, The Ash-Born',
    type: 'Dragonkin Lord • Boss',
    sprite: '🐉',
    hp: 165,
    atk: 24,
    xp: 300,
    gold: 200,
    isBoss: true
  }
};

function unlockNextLevel(nextLvl) {
  if (state && state.levelProgress) {
    if (state.levelProgress.keys < state.levelProgress.keysReq || !state.levelProgress.puzzle) {
      addChronicle('⚠️ Complete all level objectives (3 Hidden Keys + 1 Puzzle) to unlock the next level!');
      return false;
    }
  }
  const current = parseInt(localStorage.getItem(UNLOCKED_LEVEL_KEY) || '1', 10);
  if (nextLvl > current && nextLvl <= 10) {
    localStorage.setItem(UNLOCKED_LEVEL_KEY, String(nextLvl));
  }
  if (state) {
    state.score = (state.score || 0) + 100;
  }
  SoundManager.playReward();
  const lvlModal = document.getElementById('level-complete-modal');
  const lvlDesc = document.getElementById('lvl-comp-desc');
  const nextObj = WORLD_LEVELS.find((l) => l.level === nextLvl);
  if (lvlModal && lvlDesc) {
    lvlDesc.textContent = nextObj
      ? `Realm conquered! Level ${nextLvl}: ${nextObj.name} is now unlocked.`
      : 'You have conquered this realm and unlocked the next chapter!';
    lvlModal.classList.remove('hidden');
    document.getElementById('btn-lvl-comp-continue').onclick = () => {
      lvlModal.classList.add('hidden');
    };
  }
  return true;
}

const STORY_NODES = {
  start: {
    chapter: 'Level 1',
    title: 'The Mysterious Forest',
    text: [
      'You step into the Mysterious Forest, where silver mist curls around ancient pines. The Ancient Book hums in your satchel, its pages revealing your first trial:',
      '"Find and collect the three Magical Keys hidden among the trees to unlock the path to Level 2." (Use WASD / Arrow Keys or the Touch D-Pad above to move your hero!)'
    ],
    choices: [
      { text: 'Inspect the ruined watchtower for supplies first', tag: 'Stealth Check', req: { stat: 'stealth', val: 8 }, next: 'watchtower_loot', failNext: 'woods_ambush' },
      { text: 'Channel your inner sense to read the book’s hidden runes', tag: 'Arcana Check', req: { stat: 'arcana', val: 8 }, next: 'gate_runes', failNext: 'oak_ember' }
    ]
  },
  watchtower_loot: {
    chapter: 'Chapter I',
    title: 'The Ruined Watchtower',
    text: [
      'Moving silently past loose rubble, you slip into the collapsed watchtower. Beneath a fallen banner, you uncover a Crimson Potion and a pouch of gold.'
    ],
    choices: [
      { text: 'Pocket the supplies and head toward the Whispering Oak', next: 'oak_ember', effect: (s) => { s.gold += 25; addItem({ name: 'Crimson Potion', type: 'potion', heal: 35 }); addChronicle('Looted a Crimson Potion and 25 Gold from the watchtower.'); } }
    ]
  },
  gate_runes: {
    chapter: 'Chapter I',
    title: 'Echoes of the Codex',
    text: [
      'Your fingertips trace the glowing sigils on the ancient book. Warmth surges through your veins, restoring your spirit and sharpening your blade.'
    ],
    choices: [
      { text: 'Follow the book’s compass toward the Whispering Oak', next: 'oak_ember', effect: (s) => { s.hero.mp = s.hero.maxMp; s.hero.atk += 2; addChronicle('Awakened the Codex’s first rune (+2 ATK, MP restored).'); } }
    ]
  },
  woods_ambush: {
    chapter: 'Chapter I',
    title: 'Ambush in the Brush',
    text: [
      'A loose stone clatters beneath your boot! From the twisted roots, a Gloomfang Wolf lunges from the mist, drawn by the ancient book’s glow!'
    ],
    combat: 'gloomwolf',
    winNext: 'oak_ember'
  },
  oak_ember: {
    chapter: 'Level 2 • Ember Woods',
    title: 'The Whispering Oak',
    text: [
      'At the heart of the Whispering Oak, a hollow trunk pulses with warm, amber light. Nestled inside is the Fragment of Ember.',
      'As you claim it, a Gloomfang Wolf lunges from the shadows!'
    ],
    choices: [
      { text: 'Fight the Gloomfang Wolf', tag: 'Combat', combat: 'gloomwolf', winNext: 'woods_shrine', effect: () => { unlockNextLevel(3); addChronicle('Level 2 Complete! Unlocked Level 3.'); } },
      { text: 'Distract it with gold-wrapped rations (15 Gold)', tag: 'Costs 15 Gold', reqGold: 15, next: 'woods_shrine', effect: (s) => { s.gold -= 15; unlockNextLevel(3); addChronicle('Level 2 Complete! Unlocked Level 3.'); } }
    ]
  },
  woods_shrine: {
    chapter: 'Level 3 • Moonlit Waters',
    title: 'The Sunken Well',
    text: [
      'Silver mist rises from an ancient moon-shrine beside a sunken well. A hooded merchant offers supplies while the Fragment of Mist shimmers above the water.'
    ],
    choices: [
      { text: 'Buy a Crimson Potion (20 Gold)', tag: '20 Gold', reqGold: 20, next: 'woods_shrine', effect: (s) => { s.gold -= 20; addItem({ name: 'Crimson Potion', type: 'potion', heal: 35 }); } },
      { text: 'Buy a Runed Steel Blade (+7 ATK, 45 Gold)', tag: '45 Gold', reqGold: 45, next: 'woods_shrine', effect: (s) => { s.gold -= 45; equipItem({ name: 'Runed Steel Blade', type: 'weapon', atk: 7 }); } },
      { text: 'Claim the Fragment of Mist & Rest (Unlock Level 4)', tag: 'Complete Level 3', next: 'sanctum_gate', effect: (s) => { s.hero.hp = s.hero.maxHp; s.hero.mp = s.hero.maxMp; unlockNextLevel(4); addChronicle('Level 3 Complete! Unlocked Level 4.'); } }
    ]
  },
  sanctum_gate: {
    chapter: 'Level 4 • Flooded Ruins',
    title: 'The Sunken Sanctum',
    text: [
      'Stone steps descend into a flooded cathedral of obsidian. Guarding the central bridge stands a towering Blighted Knight, its rusted greatsword humming with dark resonance.'
    ],
    choices: [
      { text: 'Challenge the Blighted Knight', tag: 'Combat', combat: 'blightknight', winNext: 'spire_ascent', effect: () => { unlockNextLevel(5); addChronicle('Level 4 Complete! Unlocked Level 5.'); } }
    ]
  },
  spire_ascent: {
    chapter: 'Level 5 • Starlit Heights',
    title: 'The Obsidian Spire',
    text: [
      'At the top of the Obsidian Spire, the Fragment of Starlight floats above a shattered altar. A Cinder Wraith rises from the braziers to stop you!'
    ],
    choices: [
      { text: 'Banish the Cinder Wraith', tag: 'Combat', combat: 'cinderwraith', winNext: 'woods_ambush', effect: () => { unlockNextLevel(6); addChronicle('Level 5 Complete! Unlocked Level 6.'); } }
    ]
  },
  woods_ambush: {
    chapter: 'Level 6 • Shifting Fog',
    title: 'Ash-Veil Pass',
    text: [
      'Thick volcanic fog blankets Ash-Veil Pass. A towering Ash-Veil Warden—a stone-and-ember construct—blocks the narrow ridge!'
    ],
    choices: [
      { text: 'Battle the Ash-Veil Warden', tag: 'Hard Combat', combat: 'veilwarden', winNext: 'watchtower_loot', effect: () => { unlockNextLevel(7); addChronicle('Level 6 Complete! Unlocked Level 7.'); } }
    ]
  },
  watchtower_loot: {
    chapter: 'Level 7 • Stormy Crags',
    title: 'The Ruined Watchtower',
    text: [
      'Lightning cracks above the ruined watchtower. A Void Stalker swoops down from the battlements, guarding a hidden royal cache!'
    ],
    choices: [
      { text: 'Slay the Void Stalker', tag: 'Hard Combat', combat: 'voidstalker', winNext: 'gate_runes', effect: (s) => { s.gold += 50; unlockNextLevel(8); addChronicle('Level 7 Complete! Unlocked Level 8.'); } }
    ]
  },
  gate_runes: {
    chapter: 'Level 8 • Arcane Vault',
    title: 'Codex Sanctum',
    text: [
      'You enter the Codex Sanctum, where floating runes test your mastery. Your Ancient Book resonates with full power, restoring your spirit for the final battle.'
    ],
    choices: [
      { text: 'Absorb the Sanctum’s Blessing (Full Heal & +4 ATK)', tag: 'Unlock Level 9', next: 'boss_threshold', effect: (s) => { s.hero.hp = s.hero.maxHp; s.hero.mp = s.hero.maxMp; s.hero.atk += 4; unlockNextLevel(9); addChronicle('Level 8 Complete! Unlocked Level 9.'); } }
    ]
  },
  boss_threshold: {
    chapter: 'Level 9 • Final Confrontation',
    title: 'Crown of Ashes',
    text: [
      'Seated upon a throne of fused blades is Malakor, The Ash-Born. He rises, wings unfurling like burning banners. "Let us see if your chronicle ends in ash!"'
    ],
    choices: [
      { text: 'Face Malakor, The Ash-Born', tag: 'Final Boss', combat: 'malakor', winNext: 'victory', effect: () => { unlockNextLevel(10); addChronicle('Level 9 Complete! Unlocked Level 10.'); } }
    ]
  },
  victory: {
    chapter: 'Level 10 • Final Mystery',
    title: 'Dawn of Oakhaven',
    text: [
      'With Malakor defeated, the Ancient Codex hovers above the altar, locked by one final Mystery Seal: "Speak the three elements you gathered to awaken the Dawn—Ember, Mist, and..."',
      'Solve the Final Mystery Puzzle to break the seal and claim your ultimate victory!'
    ],
    choices: [
      { text: '🔮 Solve the Final Mystery Seal (Starlight)', tag: 'Final Puzzle', next: 'victory_complete', effect: (s) => { s.score = (s.score || 0) + 250; s.gold += 100; SoundManager.playReward(); } },
      { text: 'Return to World Map', next: 'open_map' }
    ]
  }
};

/* ================= GAME STATE ================= */
let state = null;
let combatState = null;

function createInitialState(classId) {
  const cls = CLASSES[classId];
  const playerName = localStorage.getItem(PLAYER_NAME_KEY) || cls.name;
  return {
    classId,
    nodeId: 'start',
    score: 0,
    gold: 25,
    keys: 0,
    fragments: 0,
    levelProgress: { keys: 0, keysReq: 3, puzzle: false },
    xp: 0,
    xpNext: 100,
    level: 1,
    hero: {
      name: playerName,
      className: cls.name,
      icon: cls.icon,
      hp: cls.hp,
      maxHp: cls.hp,
      mp: cls.mp,
      maxMp: cls.mp,
      atk: cls.atk,
      def: cls.def,
      arcana: cls.arcana,
      stealth: cls.stealth,
      skill: cls.skill
    },
    equipment: {
      weapon: { ...cls.weapon },
      armor: { ...cls.armor }
    },
    inventory: [
      { name: 'Crimson Potion', type: 'potion', heal: 35 },
      { name: 'Crimson Potion', type: 'potion', heal: 35 }
    ],
    chronicle: ['Embarked on a new Chronicle as a ' + cls.name + '.']
  };
}

/* ================= INITIALIZATION ================= */
document.addEventListener('DOMContentLoaded', () => {
  initEmbers();
  renderClassSelection();
  checkSavedGame();
  bindUIEvents();
  applyLanguage(localStorage.getItem(LANGUAGE_KEY) || 'en');
});

function renderClassSelection() {
  const grid = document.getElementById('class-grid');
  const confirmBtn = document.getElementById('btn-confirm-class');
  let selectedId = localStorage.getItem(SELECTED_CLASS_KEY) || null;
  grid.innerHTML = '';

  const updateSelectionUI = () => {
    grid.querySelectorAll('.class-card').forEach((c) => {
      c.classList.toggle('selected', c.dataset.classId === selectedId);
    });
    confirmBtn.disabled = !selectedId;
  };

  Object.values(CLASSES).forEach((cls) => {
    const card = document.createElement('button');
    card.className = 'class-card';
    card.dataset.classId = cls.id;
    card.innerHTML = `
      <div class="class-icon">${cls.icon}</div>
      <div class="class-name">${cls.name}</div>
      <p class="class-desc">${cls.desc}</p>
      <div class="class-skill-tag">✨ ${cls.skill.name}</div>
      <div class="class-stats">
        <span class="stat-tag">HP ${cls.hp}</span>
        <span class="stat-tag">MP ${cls.mp}</span>
        <span class="stat-tag">ATK ${cls.atk}</span>
        <span class="stat-tag">DEF ${cls.def}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedId = cls.id;
      localStorage.setItem(SELECTED_CLASS_KEY, selectedId);
      updateSelectionUI();
    });
    grid.appendChild(card);
  });

  confirmBtn.onclick = () => {
    if (selectedId) {
      state = createInitialState(selectedId);
      saveGame();
      openWorldMap();
    }
  };

  updateSelectionUI();
}

function openWorldMap() {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById('map-screen').classList.add('active');
  renderWorldMap();
}

function renderWorldMap() {
  const grid = document.getElementById('world-map-grid');
  const unlocked = parseInt(localStorage.getItem(UNLOCKED_LEVEL_KEY) || '1', 10);
  grid.innerHTML = '';

  WORLD_LEVELS.forEach((lvl) => {
    const isUnlocked = lvl.level <= unlocked;
    const btn = document.createElement('button');
    btn.className = `map-node ${isUnlocked ? '' : 'locked'}`;
    btn.disabled = !isUnlocked;
    btn.innerHTML = `
      <span class="map-node-num">Level ${lvl.level}</span>
      <span class="map-node-icon">${isUnlocked ? lvl.icon : lvl.lockSymbol}</span>
      <span class="map-node-name">${lvl.name}</span>
      <span class="map-node-status">${isUnlocked ? 'Unlocked' : 'Locked'}</span>
    `;
    if (isUnlocked) {
      btn.addEventListener('click', () => {
        state.nodeId = lvl.nodeId;
        saveGame();
        document.getElementById('map-screen').classList.remove('active');
        enterGameScreen();
      });
    }
    grid.appendChild(btn);
  });
}

function checkSavedGame() {
  const btnContinue = document.getElementById('btn-continue');
  const summary = document.getElementById('continue-summary');
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) {
    btnContinue.disabled = true;
    summary.textContent = 'No saved journey';
    return;
  }
  try {
    const saved = JSON.parse(raw);
    const node = STORY_NODES[saved.nodeId] || STORY_NODES.start;
    summary.textContent = `${saved.hero.name} (Lv. ${saved.level} • Score: ${saved.score || 0}) — ${node.title}`;
    btnContinue.disabled = false;
    btnContinue.onclick = () => {
      state = saved;
      enterGameScreen();
    };
  } catch {
    localStorage.removeItem(SAVE_KEY);
  }
}

function startNewGame(classId) {
  state = createInitialState(classId);
  saveGame();
  enterGameScreen();
}

function saveGame() {
  if (state) {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }
}

function enterGameScreen() {
  document.getElementById('title-screen').classList.remove('active');
  document.getElementById('game-screen').classList.add('active');
  initExploreArena();
  renderAll();
  renderNode(state.nodeId);
}

/* ================= RENDERING ================= */
function getTotalAtk() {
  return state.hero.atk + (state.equipment.weapon?.atk || 0);
}

function getTotalDef() {
  return state.hero.def + (state.equipment.armor?.def || 0);
}

function renderAll() {
  const h = state.hero;
  document.getElementById('hud-avatar').textContent = h.icon;
  document.getElementById('hud-name').textContent = h.name;
  document.getElementById('hud-level').textContent = `Lv. ${state.level}`;
  document.getElementById('hud-hp-text').textContent = `${h.hp} / ${h.maxHp}`;
  document.getElementById('hud-hp-bar').style.width = `${Math.max(0, (h.hp / h.maxHp) * 100)}%`;
  document.getElementById('hud-mp-text').textContent = `${h.mp} / ${h.maxMp}`;
  document.getElementById('hud-mp-bar').style.width = `${Math.max(0, (h.mp / h.maxMp) * 100)}%`;
  document.getElementById('hud-score').textContent = state.score || 0;
  document.getElementById('hud-gold').textContent = state.gold;
  document.getElementById('hud-xp').textContent = `${state.xp}/${state.xpNext}`;

  // Magical Objects Inventory
  const invCoins = document.getElementById('inv-coins');
  const invKeys = document.getElementById('inv-keys');
  const invFragments = document.getElementById('inv-fragments');
  if (invCoins) invCoins.textContent = state.gold;
  if (invKeys) invKeys.textContent = `${state.keys || 0} / 3`;
  if (invFragments) invFragments.textContent = `${state.fragments || 0} / 3`;

  // Equipment
  document.getElementById('equip-weapon').textContent = `${state.equipment.weapon.name} (+${state.equipment.weapon.atk} ATK)`;
  document.getElementById('equip-armor').textContent = `${state.equipment.armor.name} (+${state.equipment.armor.def} DEF)`;

  // Inventory
  const invList = document.getElementById('inventory-list');
  invList.innerHTML = '';
  if (state.inventory.length === 0) {
    invList.innerHTML = '<li class="inv-item" style="color:var(--text-muted)">Your satchel is empty.</li>';
  } else {
    state.inventory.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'inv-item';
      const detail = item.type === 'potion' ? `+${item.heal} HP` : item.type === 'weapon' ? `+${item.atk} ATK` : `+${item.def} DEF`;
      li.innerHTML = `<span>${item.name} <small style="color:var(--text-muted)">(${detail})</small></span>`;
      const btn = document.createElement('button');
      btn.className = 'inv-use-btn';
      btn.textContent = item.type === 'potion' ? 'Use' : 'Equip';
      btn.onclick = () => useInventoryItem(idx);
      li.appendChild(btn);
      invList.appendChild(li);
    });
  }

  // Stats
  const statsGrid = document.getElementById('stats-grid');
  statsGrid.innerHTML = `
    <div class="stat-box"><div class="stat-box-val">${getTotalAtk()}</div><div class="stat-box-lbl">Attack</div></div>
    <div class="stat-box"><div class="stat-box-val">${getTotalDef()}</div><div class="stat-box-lbl">Defense</div></div>
    <div class="stat-box"><div class="stat-box-val">${h.arcana}</div><div class="stat-box-lbl">Arcana</div></div>
    <div class="stat-box"><div class="stat-box-val">${h.stealth}</div><div class="stat-box-lbl">Stealth</div></div>
  `;

  // Chronicle
  const chronList = document.getElementById('chronicle-list');
  chronList.innerHTML = '';
  [...state.chronicle].reverse().forEach((entry) => {
    const li = document.createElement('li');
    li.className = 'chronicle-entry';
    li.textContent = entry;
    chronList.appendChild(li);
  });
}

function updateMissionProgressUI() {
  if (!state || !state.levelProgress) return;
  const lvlObj = WORLD_LEVELS.find((l) => l.nodeId === state.nodeId);
  const lvlNum = lvlObj ? lvlObj.level : 1;
  const lp = state.levelProgress;
  const missionEl = document.getElementById('mission-progress');
  if (missionEl) {
    const allDone = lp.keys >= lp.keysReq && lp.puzzle;
    missionEl.textContent = allDone
      ? `Level ${lvlNum} / 10 • ✅ All Objectives Complete! Proceed below`
      : `Level ${lvlNum} / 10 • 🗝️ Keys: ${lp.keys}/${lp.keysReq} | 🧩 Puzzle: ${lp.puzzle ? '✅' : '❌'}`;
  }
}

function renderNode(nodeId) {
  if (nodeId === 'victory_complete') {
    showVictoryScreen();
    return;
  }
  if (nodeId === 'open_map') {
    openWorldMap();
    return;
  }
  if (nodeId === 'restart') {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
    return;
  }

  state.nodeId = nodeId;
  if (!state.levelProgress || state.levelProgress.nodeId !== nodeId) {
    state.levelProgress = { nodeId, keys: 0, keysReq: 3, puzzle: false };
    if (typeof window.resetArenaKeys === 'function') window.resetArenaKeys();
  }
  const node = STORY_NODES[nodeId];
  document.getElementById('hud-location').textContent = node.title;
  document.getElementById('scene-chapter').textContent = node.chapter;
  document.getElementById('scene-title').textContent = node.title;

  updateMissionProgressUI();

  if (node.combat) {
    startCombat(node.combat, node.winNext);
    return;
  }

  document.getElementById('combat-view').classList.add('hidden');
  document.getElementById('narrative-view').classList.remove('hidden');

  const storyEl = document.getElementById('story-text');
  animateStoryText(storyEl, node.text);

  const choicesEl = document.getElementById('choices-container');
  choicesEl.innerHTML = '';

  node.choices.forEach((choice) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';

    let disabled = false;
    if (choice.reqGold && state.gold < choice.reqGold) {
      disabled = true;
    }

    btn.disabled = disabled;
    btn.innerHTML = `<span>${choice.text}</span>${choice.tag ? `<span class="choice-tag">${choice.tag}</span>` : ''}`;
    btn.onclick = () => {
      if (choice.effect) choice.effect(state);
      if (choice.combat) {
        startCombat(choice.combat, choice.winNext);
      } else if (choice.req) {
        const passed = state.hero[choice.req.stat] >= choice.req.val;
        renderNode(passed ? choice.next : choice.failNext);
      } else {
        renderNode(choice.next);
      }
      renderAll();
      saveGame();
    };
    choicesEl.appendChild(btn);
  });
}

let storyTimer = null;

function animateStoryText(container, paragraphs) {
  if (storyTimer) clearInterval(storyTimer);
  container.innerHTML = '';

  const fullParagraphs = paragraphs.map(() => document.createElement('p'));
  fullParagraphs.forEach((p) => container.appendChild(p));

  let pIdx = 0;
  let cIdx = 0;

  const finishImmediately = () => {
    if (storyTimer) {
      clearInterval(storyTimer);
      storyTimer = null;
    }
    paragraphs.forEach((text, i) => {
      fullParagraphs[i].textContent = text;
    });
  };

  container.onclick = finishImmediately;

  storyTimer = setInterval(() => {
    if (pIdx >= paragraphs.length) {
      clearInterval(storyTimer);
      storyTimer = null;
      return;
    }
    const targetText = paragraphs[pIdx];
    cIdx += 2;
    fullParagraphs[pIdx].textContent = targetText.slice(0, cIdx);
    if (cIdx >= targetText.length) {
      pIdx += 1;
      cIdx = 0;
    }
  }, 18);
}

/* ================= INVENTORY & ITEMS ================= */
function addItem(item) {
  state.inventory.push(item);
}

function equipItem(item) {
  if (item.type === 'weapon') state.equipment.weapon = item;
  if (item.type === 'armor') state.equipment.armor = item;
}

function useInventoryItem(idx) {
  const item = state.inventory[idx];
  if (!item) return;

  if (item.type === 'potion') {
    if (state.hero.hp >= state.hero.maxHp) return;
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + item.heal);
    state.inventory.splice(idx, 1);
    addChronicle(`Drank ${item.name} (+${item.heal} HP).`);
  } else if (item.type === 'weapon') {
    const old = state.equipment.weapon;
    state.equipment.weapon = item;
    state.inventory.splice(idx, 1, old);
  } else if (item.type === 'armor') {
    const old = state.equipment.armor;
    state.equipment.armor = item;
    state.inventory.splice(idx, 1, old);
  }
  renderAll();
  saveGame();
}

function addChronicle(text) {
  state.chronicle.push(text);
}

/* ================= COMBAT ENGINE ================= */
function startCombat(enemyKey, winNext) {
  const template = ENEMIES[enemyKey];
  const diff = localStorage.getItem(DIFFICULTY_KEY) || 'normal';
  const diffMult = diff === 'easy' ? 0.75 : diff === 'hard' ? 1.35 : 1;
  const lvlObj = WORLD_LEVELS.find((l) => l.nodeId === (state && state.nodeId));
  const currentLvl = lvlObj ? lvlObj.level : 1;
  const levelMult = 1 + (currentLvl - 1) * 0.08;
  const mult = diffMult * levelMult;
  const scaledHp = Math.round(template.hp * mult);
  const scaledAtk = Math.round(template.atk * mult);
  combatState = {
    enemy: { ...template, hp: scaledHp, maxHp: scaledHp, atk: scaledAtk },
    winNext,
    guarding: false,
    busy: false
  };

  document.getElementById('narrative-view').classList.add('hidden');
  document.getElementById('combat-view').classList.remove('hidden');
  document.getElementById('combat-log').innerHTML = '';

  logCombat(`A ${template.name} blocks your path!`, 'system');
  updateCombatUI();
}

function updateCombatUI() {
  const e = combatState.enemy;
  document.getElementById('enemy-sprite').textContent = e.sprite;
  document.getElementById('enemy-name').textContent = e.name;
  document.getElementById('enemy-type').textContent = e.type;
  document.getElementById('enemy-hp-text').textContent = `${Math.max(0, e.hp)} / ${e.maxHp}`;
  document.getElementById('enemy-hp-bar').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;

  const skill = state.hero.skill;
  document.getElementById('skill-name').textContent = skill.name;
  document.getElementById('skill-cost').textContent = `${skill.cost} MP`;
  document.getElementById('btn-combat-skill').disabled = state.hero.mp < skill.cost || combatState.busy;

  const potions = state.inventory.filter((i) => i.type === 'potion').length;
  document.getElementById('potion-count').textContent = `x${potions}`;
  document.getElementById('btn-combat-potion').disabled = potions === 0 || combatState.busy;
}

function logCombat(msg, cls = '') {
  const log = document.getElementById('combat-log');
  const div = document.createElement('div');
  div.className = `log-entry ${cls}`;
  div.textContent = msg;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function handleCombatAction(action) {
  if (!combatState || combatState.busy) return;
  combatState.busy = true;
  combatState.guarding = false;

  const e = combatState.enemy;
  if (action === 'attack') {
    const dmg = Math.max(4, getTotalAtk() + Math.floor(Math.random() * 5) - 2);
    e.hp -= dmg;
    logCombat(`You strike ${e.name} for ${dmg} damage!`, 'player');
    shakeElement('enemy-card');
  } else if (action === 'skill') {
    const sk = state.hero.skill;
    state.hero.mp -= sk.cost;
    const base = sk.useArcana ? state.hero.arcana + 4 : getTotalAtk();
    const dmg = Math.round(base * sk.mult);
    e.hp -= dmg;
    logCombat(`You cast ${sk.name}, dealing ${dmg} damage!`, 'player');
    shakeElement('enemy-card');
  } else if (action === 'guard') {
    combatState.guarding = true;
    state.hero.mp = Math.min(state.hero.maxMp, state.hero.mp + 8);
    logCombat('You raise your guard (+8 MP, -50% incoming damage).', 'player');
  } else if (action === 'potion') {
    const idx = state.inventory.findIndex((i) => i.type === 'potion');
    if (idx !== -1) {
      const pot = state.inventory[idx];
      state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + pot.heal);
      state.inventory.splice(idx, 1);
      logCombat(`You drink ${pot.name} and recover ${pot.heal} HP.`, 'system');
    }
  }

  renderAll();
  updateCombatUI();

  if (e.hp <= 0) {
    setTimeout(handleVictory, 600);
    return;
  }

  setTimeout(enemyTurn, 650);
}

function enemyTurn() {
  const e = combatState.enemy;
  let rawDmg = e.atk + Math.floor(Math.random() * 4) - 1;
  let dmg = Math.max(2, rawDmg - Math.floor(getTotalDef() * 0.6));
  if (combatState.guarding) dmg = Math.max(1, Math.floor(dmg * 0.5));

  state.hero.hp = Math.max(0, state.hero.hp - dmg);
  logCombat(`${e.name} attacks you for ${dmg} damage!`, 'enemy');

  renderAll();

  if (state.hero.hp <= 0) {
    showGameOver();
    return;
  }

  combatState.busy = false;
  updateCombatUI();
}

function handleVictory() {
  const e = combatState.enemy;
  state.gold += e.gold;
  state.xp += e.xp;
  addChronicle(`Defeated ${e.name} (+${e.xp} XP, +${e.gold} Gold).`);

  if (e.loot) {
    addItem(e.loot);
    addChronicle(`Found ${e.loot.name}!`);
  }

  if (state.xp >= state.xpNext) {
    state.xp -= state.xpNext;
    state.level += 1;
    state.xpNext = Math.round(state.xpNext * 1.4);
    state.hero.maxHp += 15;
    state.hero.hp = state.hero.maxHp;
    state.hero.maxMp += 8;
    state.hero.mp = state.hero.maxMp;
    state.hero.atk += 3;
    state.hero.def += 2;
    addChronicle(`Reached Level ${state.level}! Stats increased.`);
  }

  const nextNode = combatState.winNext;
  combatState = null;
  renderAll();
  saveGame();
  renderNode(nextNode);
}

function showVictoryScreen() {
  awardBadge('legend');
  recordScore();
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById('victory-screen').classList.add('active');
  document.getElementById('vic-name').textContent = state.hero.name;
  document.getElementById('vic-score').textContent = state.score || 0;
  document.getElementById('vic-rewards').textContent = `🪙 ${state.gold} Coins • 🗝️ ${state.keys || 0}/3 Keys • 💎 ${state.fragments || 0}/3 Fragments`;

  document.getElementById('btn-vic-map').onclick = () => openWorldMap();
  document.getElementById('btn-vic-restart').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };
}

function showGameOver() {
  const modal = document.getElementById('game-modal');
  document.getElementById('modal-title').textContent = 'Fallen in Battle';
  document.getElementById('modal-desc').textContent = 'Your chronicle ends here—but the tale may yet be rewritten.';
  const actions = document.getElementById('modal-actions');
  actions.innerHTML = '';

  const btnRestart = document.createElement('button');
  btnRestart.className = 'btn btn-gold';
  btnRestart.textContent = 'Begin Anew';
  btnRestart.onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };
  actions.appendChild(btnRestart);
  modal.classList.remove('hidden');
}

function shakeElement(id) {
  const el = document.getElementById(id);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function updateWelcomeMessage(name) {
  const clean = name.trim();
  const msgEl = document.getElementById('welcome-message');
  if (clean) {
    msgEl.textContent = `Welcome, ${clean}! Your chronicle awaits...`;
  } else {
    msgEl.textContent = 'Welcome, Traveler! Enter your name to begin your chronicle.';
  }
}

/* ================= UI EVENTS ================= */
function bindUIEvents() {
  // Global button click sound & music auto-start
  document.addEventListener('click', (e) => {
    if (e.target.closest('button')) {
      SoundManager.playClick();
    }
  });

  // Home Screen Buttons
  document.getElementById('btn-play').addEventListener('click', () => {
    const savedName = localStorage.getItem(PLAYER_NAME_KEY) || '';
    const input = document.getElementById('player-name-input');
    input.value = savedName;
    updateWelcomeMessage(savedName);
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('name-screen').classList.add('active');
    input.focus();
  });

  document.getElementById('player-name-input').addEventListener('input', (e) => {
    updateWelcomeMessage(e.target.value);
  });

  document.getElementById('btn-start-game').addEventListener('click', () => {
    const rawName = document.getElementById('player-name-input').value.trim();
    const finalName = rawName || 'Traveler';
    localStorage.setItem(PLAYER_NAME_KEY, finalName);
    document.getElementById('name-screen').classList.remove('active');
    document.getElementById('title-screen').classList.add('active');
    document.getElementById('home-menu').classList.add('hidden');
    document.getElementById('class-select-section').classList.remove('hidden');
  });

  document.getElementById('btn-name-back').addEventListener('click', () => {
    document.getElementById('name-screen').classList.remove('active');
    document.getElementById('title-screen').classList.add('active');
  });

  document.getElementById('btn-map-home').addEventListener('click', () => {
    document.getElementById('map-screen').classList.remove('active');
    document.getElementById('title-screen').classList.add('active');
    document.getElementById('class-select-section').classList.add('hidden');
    document.getElementById('home-menu').classList.remove('hidden');
  });

  document.getElementById('btn-back-home').addEventListener('click', () => {
    document.getElementById('class-select-section').classList.add('hidden');
    document.getElementById('home-menu').classList.remove('hidden');
  });

  document.getElementById('btn-howto').addEventListener('click', () => {
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('howto-screen').classList.add('active');
  });

  document.getElementById('btn-howto-back').addEventListener('click', () => {
    document.getElementById('howto-screen').classList.remove('active');
    document.getElementById('title-screen').classList.add('active');
  });

  document.getElementById('btn-howto-play').addEventListener('click', () => {
    document.getElementById('howto-screen').classList.remove('active');
    document.getElementById('btn-play').click();
  });

  document.getElementById('btn-settings').addEventListener('click', openSettingsPage);

  document.getElementById('btn-settings-back').addEventListener('click', () => {
    document.getElementById('settings-screen').classList.remove('active');
    document.getElementById('title-screen').classList.add('active');
  });

  document.getElementById('toggle-music').addEventListener('click', (e) => {
    const on = SoundManager.toggleMusic();
    e.target.textContent = on ? 'ON' : 'OFF';
  });

  document.getElementById('toggle-sfx').addEventListener('click', (e) => {
    const on = SoundManager.toggleSfx();
    e.target.textContent = on ? 'ON' : 'OFF';
  });

  document.getElementById('select-difficulty').addEventListener('change', (e) => {
    localStorage.setItem(DIFFICULTY_KEY, e.target.value);
  });

  document.getElementById('select-language').addEventListener('change', (e) => {
    localStorage.setItem(LANGUAGE_KEY, e.target.value);
    applyLanguage(e.target.value);
  });

  document.getElementById('select-graphics').addEventListener('change', (e) => {
    localStorage.setItem(GRAPHICS_KEY, e.target.value);
    if (typeof window.applyGraphicsQuality === 'function') {
      window.applyGraphicsQuality(e.target.value);
    }
  });

  document.getElementById('toggle-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Combat buttons
  document.querySelectorAll('.action-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleCombatAction(btn.dataset.action));
  });

  // Desktop Sidebar Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Mobile Bottom Nav
  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mobile-nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.mobileTarget;
      const stage = document.getElementById('panel-adventure');
      const sidebar = document.getElementById('panel-sidebar');

      if (target === 'adventure') {
        stage.classList.add('active-mobile-panel');
        sidebar.classList.remove('active-mobile-panel');
      } else {
        stage.classList.remove('active-mobile-panel');
        sidebar.classList.add('active-mobile-panel');
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        document.getElementById(`tab-${target}`).classList.add('active');
      }
    });
  });

  // Special Power Button
  document.getElementById('btn-special-power').addEventListener('click', activateSpecialPower);

  // Puzzles Modal
  document.getElementById('btn-puzzles').addEventListener('click', openPuzzleMenu);

  // Scoreboard & Badges Modal
  document.getElementById('btn-scoreboard').addEventListener('click', openScoreboardModal);
  document.getElementById('btn-close-scoreboard').addEventListener('click', () => {
    document.getElementById('scoreboard-modal').classList.add('hidden');
  });

  // Menu Modal
  document.getElementById('btn-menu').addEventListener('click', () => {
    const modal = document.getElementById('game-modal');
    document.getElementById('modal-title').textContent = 'Chronicle Paused';
    document.getElementById('modal-desc').textContent = 'Your progress is automatically inscribed.';
    const actions = document.getElementById('modal-actions');
    actions.innerHTML = '';

    const resume = document.createElement('button');
    resume.className = 'btn btn-gold';
    resume.textContent = 'Resume Journey';
    resume.onclick = () => modal.classList.add('hidden');

    const newGame = document.createElement('button');
    newGame.className = 'btn btn-outline';
    newGame.textContent = '💾 Save & Exit to Home';
    newGame.onclick = () => {
      saveGame();
      location.reload();
    };

    actions.append(resume, newGame);
    modal.classList.remove('hidden');
  });
}

function openSettingsPage() {
  document.getElementById('title-screen').classList.remove('active');
  document.getElementById('settings-screen').classList.add('active');
  document.getElementById('toggle-music').textContent = SoundManager.musicMuted ? 'OFF' : 'ON';
  document.getElementById('toggle-sfx').textContent = SoundManager.sfxMuted ? 'OFF' : 'ON';
  document.getElementById('select-difficulty').value = localStorage.getItem(DIFFICULTY_KEY) || 'normal';
  document.getElementById('select-language').value = localStorage.getItem(LANGUAGE_KEY) || 'en';
  document.getElementById('select-graphics').value = localStorage.getItem(GRAPHICS_KEY) || 'medium';
}

function applyLanguage(lang) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const playSpan = document.querySelector('#btn-play .menu-btn-text');
  const contSpan = document.querySelector('#btn-continue .menu-btn-text');
  const setSpan = document.querySelector('#btn-settings .menu-btn-text');
  if (playSpan) playSpan.textContent = t.play;
  if (contSpan) contSpan.textContent = t.continue;
  if (setSpan) setSpan.textContent = t.settings;

  const setHeading = document.getElementById('settings-heading');
  const lblMusic = document.getElementById('lbl-music');
  const lblSfx = document.getElementById('lbl-sfx');
  const lblDiff = document.getElementById('lbl-difficulty');
  const lblLang = document.getElementById('lbl-language');
  const btnBack = document.getElementById('btn-settings-back');

  if (setHeading) setHeading.textContent = t.settingsTitle;
  if (lblMusic) lblMusic.textContent = t.music;
  if (lblSfx) lblSfx.textContent = t.sfx;
  if (lblDiff) lblDiff.textContent = t.difficulty;
  if (lblLang) lblLang.textContent = t.language;
  if (btnBack) btnBack.textContent = t.back;
}

function openSettingsModal() {
  const modal = document.getElementById('game-modal');
  const canvas = document.getElementById('ember-canvas');
  const embersOn = canvas.style.display !== 'none';

  document.getElementById('modal-title').textContent = 'Settings';
  document.getElementById('modal-desc').textContent = 'Customize your Chronicle experience.';
  const actions = document.getElementById('modal-actions');
  actions.innerHTML = '';

  const btnMusic = document.createElement('button');
  btnMusic.className = 'btn btn-outline';
  btnMusic.textContent = `🎵 Background Music: ${SoundManager.musicMuted ? 'OFF' : 'ON'}`;
  btnMusic.onclick = () => {
    const on = SoundManager.toggleMusic();
    btnMusic.textContent = `🎵 Background Music: ${on ? 'ON' : 'OFF'}`;
  };

  const btnSfx = document.createElement('button');
  btnSfx.className = 'btn btn-outline';
  btnSfx.textContent = `🔊 Sound Effects: ${SoundManager.sfxMuted ? 'OFF' : 'ON'}`;
  btnSfx.onclick = () => {
    const on = SoundManager.toggleSfx();
    btnSfx.textContent = `🔊 Sound Effects: ${on ? 'ON' : 'OFF'}`;
  };

  const btnEmbers = document.createElement('button');
  btnEmbers.className = 'btn btn-outline';
  btnEmbers.textContent = `Ember Particles: ${embersOn ? 'ON' : 'OFF'}`;
  btnEmbers.onclick = () => {
    const next = canvas.style.display === 'none';
    canvas.style.display = next ? 'block' : 'none';
    btnEmbers.textContent = `Ember Particles: ${next ? 'ON' : 'OFF'}`;
  };

  const btnClear = document.createElement('button');
  btnClear.className = 'btn btn-outline';
  btnClear.textContent = 'Clear Saved Journey';
  btnClear.onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    checkSavedGame();
    modal.classList.add('hidden');
  };

  const btnClose = document.createElement('button');
  btnClose.className = 'btn btn-gold';
  btnClose.textContent = 'Close';
  btnClose.onclick = () => modal.classList.add('hidden');

  actions.append(btnMusic, btnSfx, btnEmbers, btnClear, btnClose);
  modal.classList.remove('hidden');
}

function activateSpecialPower() {
  if (!state) return;
  const clsId = state.classId || 'vanguard';
  let label = '';
  let color = '#f6e27a';

  if (clsId === 'vanguard') {
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + 25);
    label = '⚔️ Aegis Surge! (+25 HP)';
    color = '#f6e27a';
  } else if (clsId === 'arcanist') {
    state.hero.mp = Math.min(state.hero.maxMp, state.hero.mp + 25);
    label = '🔮 Astral Nova! (+25 MP)';
    color = '#60a5fa';
  } else {
    state.gold += 10;
    state.score = (state.score || 0) + 25;
    label = '🗡️ Shadow Step! (+10 Coins, +25 Score)';
    color = '#c084fc';
  }

  addChronicle(`Activated ${label}`);
  renderAll();
  saveGame();

  const overlay = document.getElementById('power-fx-overlay');
  const ring = document.getElementById('power-fx-ring');
  const text = document.getElementById('power-fx-text');

  ring.style.borderColor = color;
  ring.style.boxShadow = `0 0 40px ${color}, inset 0 0 30px ${color}`;
  text.textContent = label;
  text.style.textShadow = `0 0 24px ${color}, 0 0 48px ${color}`;

  overlay.classList.remove('hidden');
  ring.style.animation = 'none';
  text.style.animation = 'none';
  void ring.offsetWidth;
  ring.style.animation = '';
  text.style.animation = '';

  setTimeout(() => overlay.classList.add('hidden'), 900);
}

/* ================= BADGES & SCOREBOARD ================= */
function awardBadge(badgeId) {
  const earned = JSON.parse(localStorage.getItem(BADGES_KEY) || '[]');
  if (earned.includes(badgeId)) return;
  const badge = BADGES_CATALOG.find((b) => b.id === badgeId);
  if (!badge) return;

  earned.push(badgeId);
  localStorage.setItem(BADGES_KEY, JSON.stringify(earned));
  if (state) {
    state.score = (state.score || 0) + badge.rewardScore;
    state.gold += badge.rewardGold;
    addChronicle(`Achievement Unlocked: ${badge.name} (+${badge.rewardScore} Score, +${badge.rewardGold} Coins)!`);
    renderAll();
    saveGame();
  }
  SoundManager.playReward();
}

function recordScore() {
  if (!state) return;
  const board = JSON.parse(localStorage.getItem(SCOREBOARD_KEY) || '[]');
  board.push({
    name: state.hero.name,
    score: state.score || 0,
    level: state.level
  });
  board.sort((a, b) => b.score - a.score);
  localStorage.setItem(SCOREBOARD_KEY, JSON.stringify(board.slice(0, 5)));
}

function openScoreboardModal() {
  const earned = JSON.parse(localStorage.getItem(BADGES_KEY) || '[]');
  const badgesEl = document.getElementById('badges-section');
  badgesEl.innerHTML = '';
  BADGES_CATALOG.forEach((b) => {
    const has = earned.includes(b.id);
    const div = document.createElement('div');
    div.className = `badge-pill ${has ? '' : 'locked'}`;
    div.textContent = b.name;
    badgesEl.appendChild(div);
  });

  const board = JSON.parse(localStorage.getItem(SCOREBOARD_KEY) || '[]');
  const listEl = document.getElementById('scoreboard-list');
  listEl.innerHTML = '';
  if (board.length === 0) {
    listEl.innerHTML = '<li class="score-row" style="color:var(--text-muted)">Complete a chronicle to record your score!</li>';
  } else {
    board.forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'score-row';
      li.innerHTML = `<span>#${idx + 1} ${entry.name} (Lv. ${entry.level})</span><strong>${entry.score} pts</strong>`;
      listEl.appendChild(li);
    });
  }

  document.getElementById('scoreboard-modal').classList.remove('hidden');
}
function openPuzzleMenu() {
  const modal = document.getElementById('puzzle-modal');
  document.getElementById('puzzle-title').textContent = 'Ancient Puzzles';
  document.getElementById('puzzle-desc').textContent = 'Select a trial to earn Gold, XP, and magical rewards.';
  document.getElementById('puzzle-body').innerHTML = '';
  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';

  const puzzles = [
    {
      name: '🔮 Memory Puzzle — Runic Sequence',
      instructions: 'Watch the 4 elemental runes light up in order, then repeat the exact sequence.',
      rewardText: '+35 Gold, +25 XP',
      start: startMemoryPuzzle
    },
    {
      name: '🔢 Number Puzzle — Arcane Cipher',
      instructions: 'Study the ancient number sequence and enter the missing number to break the seal.',
      rewardText: '+40 Gold, +30 XP',
      start: startNumberPuzzle
    },
    {
      name: '🃏 Matching Puzzle — Relic Pairs',
      instructions: 'Flip cards to match all 3 pairs of magical relics.',
      rewardText: '+30 Gold & Crimson Potion',
      start: startMatchingPuzzle
    }
  ];

  puzzles.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-outline';
    btn.textContent = p.name;
    btn.onclick = () => showPuzzleIntro(p);
    actions.appendChild(btn);
  });

  const close = document.createElement('button');
  close.className = 'btn btn-gold';
  close.textContent = 'Close';
  close.onclick = () => modal.classList.add('hidden');
  actions.appendChild(close);

  modal.classList.remove('hidden');
}

function showPuzzleIntro(puzzle) {
  document.getElementById('puzzle-title').textContent = puzzle.name;
  document.getElementById('puzzle-desc').textContent = `${puzzle.instructions} Reward: ${puzzle.rewardText}.`;
  document.getElementById('puzzle-body').innerHTML = '';
  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';

  const startBtn = document.createElement('button');
  startBtn.className = 'btn btn-gold';
  startBtn.textContent = 'Start Puzzle';
  startBtn.onclick = () => puzzle.start();

  const backBtn = document.createElement('button');
  backBtn.className = 'btn btn-outline';
  backBtn.textContent = '← Back';
  backBtn.onclick = openPuzzleMenu;

  actions.append(startBtn, backBtn);
}

function grantPuzzleReward(title, gold, xp, givePotion = false) {
  SoundManager.playReward();
  if (state) {
    state.gold += gold;
    state.xp += xp;
    if (state.levelProgress) {
      state.levelProgress.puzzle = true;
    }
    if (givePotion) addItem({ name: 'Crimson Potion', type: 'potion', heal: 35 });
    addChronicle(`Solved ${title}! Earned +${gold} Gold${xp ? `, +${xp} XP` : ''}${givePotion ? ' & Crimson Potion' : ''}.`);
    updateMissionProgressUI();
    renderAll();
    saveGame();
  }
  document.getElementById('puzzle-title').textContent = '🎉 Puzzle Solved!';
  document.getElementById('puzzle-desc').textContent = `You earned +${gold} Gold${xp ? `, +${xp} XP` : ''}${givePotion ? ' and a Crimson Potion' : ''}!`;
  document.getElementById('puzzle-body').innerHTML = '';
  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';
  const doneBtn = document.createElement('button');
  doneBtn.className = 'btn btn-gold';
  doneBtn.textContent = 'Claim Reward & Continue';
  doneBtn.onclick = () => document.getElementById('puzzle-modal').classList.add('hidden');
  actions.appendChild(doneBtn);
}

function startMemoryPuzzle() {
  const runes = ['🔥', '💧', '✨', '🌿'];
  const seq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
  let step = 0;
  let canClick = false;

  document.getElementById('puzzle-desc').textContent = 'Watch the runes carefully...';
  const body = document.getElementById('puzzle-body');
  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'rune-grid';
  const btns = runes.map((r, idx) => {
    const b = document.createElement('button');
    b.className = 'rune-btn';
    b.textContent = r;
    b.onclick = () => {
      if (!canClick) return;
      b.classList.add('lit');
      setTimeout(() => b.classList.remove('lit'), 220);
      if (idx === seq[step]) {
        step += 1;
        if (step === seq.length) {
          canClick = false;
          setTimeout(() => grantPuzzleReward('Memory Puzzle', 35, 25), 300);
        }
      } else {
        canClick = false;
        document.getElementById('puzzle-desc').textContent = 'Wrong rune! Try again.';
        setTimeout(startMemoryPuzzle, 900);
      }
    };
    grid.appendChild(b);
    return b;
  });
  body.innerHTML = '';
  body.appendChild(grid);

  seq.forEach((rIdx, i) => {
    setTimeout(() => {
      btns[rIdx].classList.add('lit');
      setTimeout(() => btns[rIdx].classList.remove('lit'), 380);
      if (i === seq.length - 1) {
        setTimeout(() => {
          canClick = true;
          document.getElementById('puzzle-desc').textContent = 'Now repeat the sequence!';
        }, 450);
      }
    }, (i + 1) * 600);
  });
}

function startNumberPuzzle() {
  const ciphers = [
    { seq: '2  •  4  •  8  •  16  •  ?', ans: '32' },
    { seq: '3  •  6  •  12  •  24  •  ?', ans: '48' },
    { seq: '5  •  10  •  20  •  40  •  ?', ans: '80' }
  ];
  const pick = ciphers[Math.floor(Math.random() * ciphers.length)];

  document.getElementById('puzzle-desc').textContent = 'What number completes the arcane sequence?';
  const body = document.getElementById('puzzle-body');
  body.innerHTML = `
    <div class="cipher-seq">${pick.seq}</div>
    <input type="number" id="cipher-input" class="name-input" placeholder="Enter number..." />
  `;

  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';
  const submit = document.createElement('button');
  submit.className = 'btn btn-gold';
  submit.textContent = 'Submit Answer';
  submit.onclick = () => {
    const val = document.getElementById('cipher-input').value.trim();
    if (val === pick.ans) {
      grantPuzzleReward('Number Puzzle', 40, 30);
    } else {
      document.getElementById('puzzle-desc').textContent = 'Incorrect! Look closely at the pattern and try again.';
    }
  };
  actions.appendChild(submit);
}

function startMatchingPuzzle() {
  const icons = ['🗝️', '🔮', '⚔️', '🗝️', '🔮', '⚔️'].sort(() => Math.random() - 0.5);
  let flipped = [];
  let matched = 0;

  document.getElementById('puzzle-desc').textContent = 'Match all 3 pairs of magical relics.';
  const body = document.getElementById('puzzle-body');
  const actions = document.getElementById('puzzle-actions');
  actions.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'match-grid';
  icons.forEach((icon) => {
    const card = document.createElement('button');
    card.className = 'match-card';
    card.textContent = '?';
    card.onclick = () => {
      if (card.classList.contains('flipped') || card.classList.contains('matched') || flipped.length === 2) return;
      card.classList.add('flipped');
      card.textContent = icon;
      flipped.push({ card, icon });

      if (flipped.length === 2) {
        const [a, b] = flipped;
        if (a.icon === b.icon) {
          a.card.classList.add('matched');
          b.card.classList.add('matched');
          matched += 1;
          flipped = [];
          if (matched === 3) {
            setTimeout(() => grantPuzzleReward('Matching Puzzle', 30, 20, true), 350);
          }
        } else {
          setTimeout(() => {
            a.card.classList.remove('flipped');
            b.card.classList.remove('flipped');
            a.card.textContent = '?';
            b.card.textContent = '?';
            flipped = [];
          }, 650);
        }
      }
    };
    grid.appendChild(card);
  });
  body.innerHTML = '';
  body.appendChild(grid);
}
let arenaInitialized = false;

function initExploreArena() {
  if (arenaInitialized) return;
  arenaInitialized = true;

  const canvas = document.getElementById('explore-canvas');
  const keys = { up: false, down: false, left: false, right: false };

  // Keyboard Controls (WASD / Arrows + Space for Special Power)
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = true;
    if (k === 'arrowdown' || k === 's') keys.down = true;
    if (k === 'arrowleft' || k === 'a') keys.left = true;
    if (k === 'arrowright' || k === 'd') keys.right = true;
    if (e.code === 'Space' && document.getElementById('game-screen').classList.contains('active')) {
      e.preventDefault();
      activateSpecialPower();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') keys.up = false;
    if (k === 'arrowdown' || k === 's') keys.down = false;
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
  });

  // Touch / Pointer D-Pad Controls
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const start = (e) => { e.preventDefault(); keys[dir] = true; };
    const stop = (e) => { e.preventDefault(); keys[dir] = false; };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
  });

  if (typeof window.THREE === 'undefined') return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090b14);
  scene.fog = new THREE.FogExp2(0x090b14, 0.045);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 9, 11);

  window.applyGraphicsQuality = (q) => {
    const dpr = q === 'high' ? Math.min(window.devicePixelRatio, 2) : q === 'medium' ? 1.25 : 0.85;
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = q !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  };
  window.applyGraphicsQuality(localStorage.getItem(GRAPHICS_KEY) || 'medium');

  function resize3D() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 600;
    const h = parent.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize3D);
  resize3D();

  // Lighting
  scene.add(new THREE.AmbientLight(0x8a94b8, 0.65));
  const dirLight = new THREE.DirectionalLight(0xf6e27a, 1.1);
  dirLight.position.set(8, 14, 8);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const heroLight = new THREE.PointLight(0xd4af37, 1.5, 10);
  scene.add(heroLight);

  // Ground Plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.85, metalness: 0.15 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const gridHelper = new THREE.GridHelper(32, 16, 0x3b3322, 0x1e2230);
  gridHelper.position.y = 0.01;
  scene.add(gridHelper);

  // 3D Hero Character
  const heroGroup = new THREE.Group();
  const bodyMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 1.3, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0x332200, roughness: 0.4 })
  );
  bodyMesh.position.y = 0.7;
  bodyMesh.castShadow = true;
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf6e27a, emissive: 0x443300 })
  );
  headMesh.position.y = 1.55;
  headMesh.castShadow = true;
  heroGroup.add(bodyMesh, headMesh);
  scene.add(heroGroup);

  const envGroup = new THREE.Group();
  scene.add(envGroup);

  let keyMeshes = [];
  window.resetArenaKeys = function () {
    keyMeshes.forEach((m) => scene.remove(m));
    keyMeshes = [];
    [[-5, -4], [5, -3], [0, 5]].forEach(([kx, kz]) => {
      const km = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({ color: 0xf6e27a, emissive: 0xd4af37, emissiveIntensity: 0.7 })
      );
      km.position.set(kx, 0.85, kz);
      km.userData = { collected: false };
      scene.add(km);
      keyMeshes.push(km);
    });

    while (envGroup.children.length) envGroup.remove(envGroup.children[0]);
    const lvlObj = WORLD_LEVELS.find((l) => l.nodeId === (state && state.nodeId));
    const lvl = lvlObj ? lvlObj.level : 1;
    const badge = document.getElementById('world3d-theme-badge');
    if (badge && lvlObj) badge.textContent = `${lvlObj.icon} ${lvlObj.name}`;

    const propColor = lvl <= 2 ? 0x1e4d3b : lvl <= 4 ? 0x2a3b5c : lvl <= 7 ? 0x3d2645 : 0x5c1d1d;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist = 8.5 + (i % 2) * 2;
      const prop = new THREE.Mesh(
        lvl <= 2 ? new THREE.ConeGeometry(0.9, 2.8, 6) : new THREE.BoxGeometry(1.1, 3.2, 1.1),
        new THREE.MeshStandardMaterial({ color: propColor, roughness: 0.8 })
      );
      prop.position.set(Math.cos(angle) * dist, 1.4, Math.sin(angle) * dist);
      prop.castShadow = true;
      envGroup.add(prop);
    }
  };
  window.resetArenaKeys();

  const orbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x2563eb, emissiveIntensity: 0.9 })
  );
  orbMesh.position.set(3, 0.7, 2);
  scene.add(orbMesh);

  let vx = 0, vz = 0, t = 0;

  function animate3D() {
    requestAnimationFrame(animate3D);
    t += 0.04;

    const accel = 0.035;
    if (keys.up) vz -= accel;
    if (keys.down) vz += accel;
    if (keys.left) vx -= accel;
    if (keys.right) vx += accel;

    vx *= 0.85;
    vz *= 0.85;

    heroGroup.position.x = Math.max(-10, Math.min(10, heroGroup.position.x + vx));
    heroGroup.position.z = Math.max(-10, Math.min(10, heroGroup.position.z + vz));
    heroGroup.position.y = Math.sin(t * 2) * 0.06;
    heroLight.position.set(heroGroup.position.x, 2.2, heroGroup.position.z);

    camera.position.x += (heroGroup.position.x * 0.55 - camera.position.x) * 0.06;
    camera.position.z += (heroGroup.position.z * 0.55 + 10.5 - camera.position.z) * 0.06;
    camera.lookAt(heroGroup.position.x, 0.6, heroGroup.position.z);

    orbMesh.position.y = 0.7 + Math.sin(t * 2.5) * 0.18;
    if (heroGroup.position.distanceTo(orbMesh.position) < 1.1) {
      if (state) {
        state.gold += 2;
        state.hero.mp = Math.min(state.hero.maxMp, state.hero.mp + 2);
        renderAll();
      }
      orbMesh.position.set((Math.random() - 0.5) * 14, 0.7, (Math.random() - 0.5) * 14);
    }

    keyMeshes.forEach((km) => {
      if (!km.userData.collected) {
        km.rotation.y += 0.04;
        km.position.y = 0.85 + Math.sin(t * 2) * 0.15;
        if (heroGroup.position.distanceTo(km.position) < 1.15 && state && state.levelProgress) {
          km.userData.collected = true;
          km.visible = false;
          const count = keyMeshes.filter((m) => m.userData.collected).length;
          state.levelProgress.keys = count;
          state.keys = count;
          state.score = (state.score || 0) + 50;
          SoundManager.playReward();
          updateMissionProgressUI();
          addChronicle(`Found Hidden Key (${count}/3)! (+50 Score)`);
          renderAll();
          saveGame();
        }
      }
    });

    renderer.render(scene, camera);
  }
  animate3D();
}
function initEmbers() {
  const canvas = document.getElementById('ember-canvas');
  const ctx = canvas.getContext('2d');
  let w, h;
  const embers = [];

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  for (let i = 0; i < 36; i++) {
    embers.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.8,
      vy: -(Math.random() * 0.45 + 0.15),
      vx: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.6 + 0.2
    });
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    embers.forEach((e) => {
      e.y += e.vy;
      e.x += e.vx;
      if (e.y < -10) {
        e.y = h + 10;
        e.x = Math.random() * w;
      }
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(246, 200, 100, ${e.alpha})`;
      ctx.fill();
    });
    requestAnimationFrame(loop);
  }
  loop();
}
