/* Gold Miner Idle - CONFIG
   Every number, name and story text lives here. No hardcoded numbers in code. */
const CONFIG = {
  VERSION: 4,
  SAVE_KEY: 'goldminer_idle_save',
  BACKUP_KEY: 'goldminer_idle_backup',
  SAVE_INTERVAL_MS: 5000,
  BACKUP_INTERVAL_MS: 3600000,
  TITLE: 'Gold Miner Idle: Dərinliyə Yolculuq',

  HERO_NAME: 'Usta Qara',
  START_WORLD: 1,
  WORLD_COUNT: 12,
  LEVELS_PER_WORLD: 10,
  BOSS_LEVEL: 10,
  START_DIAMONDS: 0,

  /* Target hours: 10+15+20+25+30+30+30+35+35+40+45+45 = 360 */
  TARGET_HOURS: [10, 15, 20, 25, 30, 30, 30, 35, 35, 40, 45, 45],
  TOTAL_TARGET_HOURS: 360,
  TARGET_TOLERANCE: 0.10,

  /* Share of a world's hours: level 1-9 and boss preparation */
  LEVEL_TIME_SHARE: 0.8,
  BOSS_PREP_SHARE: 0.2,

  PLAYER: {
    tapsPerSecond: 2,
    activeHoursPerDay: 2.5,
    simSpeed: 1000,
    bossEfficiency: 0.8
  },

  NUMBER_SUFFIXES: ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'],

  MILESTONES: [25, 50, 100, 200, 400, 800],
  MAX_WORKERS_PER_TYPE: 1000,
  BUY_OPTIONS: [1, 10, 100, 'MAX'],

  WORKER_TYPES: [
    { baseCost: 15, baseIncome: 0.1, growth: 1.07 },
    { baseCost: 180, baseIncome: 1, growth: 1.08 },
    { baseCost: 2200, baseIncome: 9, growth: 1.09 },
    { baseCost: 28000, baseIncome: 80, growth: 1.10 },
    { baseCost: 360000, baseIncome: 700, growth: 1.11 },
    { baseCost: 5000000, baseIncome: 6000, growth: 1.12 }
  ],

  TOOL_LINES: [
    { id: 'pickaxe', baseCost: 20 },
    { id: 'lamp', baseCost: 150 },
    { id: 'glove', baseCost: 400 },
    { id: 'cart', baseCost: 900 },
    { id: 'dynamite', baseCost: 2000 },
    { id: 'armor', baseCost: 5000 }
  ],

  TOOL_TIERS: ['Adi', 'Möhkəm', 'Nadir', 'Epik', 'Əfsanəvi', 'Mifik'],
  LEVELS_PER_TIER: 20,
  MAX_TIER: 5,
  TIER_COST_MULT: 8,
  TOOL_LEVEL_GROWTH: 1.12,
  TOOL_DESCENT_BONUS: 0.03,

  TOOL_EFFECT: {
    pickaxe: { basePower: 2, perLevel: 0.12 },
    lamp: { baseChance: 0.01, perLevel: 0.004, maxChance: 0.40, jewelMult: 25 },
    glove: { perLevelChance: 0.005, maxChance: 0.35, baseMult: 1.5, perLevelMult: 0.05, perTierMult: 0.5 },
    cart: { basePct: 0.50, perLevelPct: 0.025, maxPct: 1.0, baseHours: 2, perLevelHours: 0.5, maxHours: 12 },
    dynamite: { baseMult: 10, perLevelMult: 2, baseCooldown: 30, perLevelCooldown: 0.8, minCooldown: 12 },
    armor: { baseTime: 60, perLevelTime: 0.5, perLevelDamage: 0.01 }
  },

  /* Ascension requirement for the tier you move into (index 1..5) */
  ASCENSION: [
    null,
    { resource: 50, goldU: 500, fragments: 0, diamonds: 0 },
    { resource: 150, goldU: 6000, fragments: 0, diamonds: 0 },
    { resource: 400, goldU: 80000, fragments: 1, diamonds: 0 },
    { resource: 1000, goldU: 1000000, fragments: 2, diamonds: 0 },
    { resource: 2500, goldU: 15000000, fragments: 3, diamonds: 10 }
  ],

  BUILDING: { baseCost: 100, growth: 1.15, maxLevel: 50, perLevelBonus: 0.02 },

  ROCK: {
    baseHP: 3000,
    hpGrowth: 2.4,
    /* Boss HP is a share of the level-10 rock HP. Stage 4 calibrates this
       share per world in BALANCE.bossHpMult. This value is the fallback. */
    bossHPMult: 0.005,
    bossBaseTime: 60,
    resourceBase: 1,
    resourcePerLevels: 3,
    bossResourceMult: 5
  },

  /* Stage 4 calibration. The simulator in js/sim.js measures 358.6 h of
     active play for all 12 worlds (target 360 h, tolerance 10%).
     goldRate: gold you get for 1 point of damage. It sets the pace of a world.
     bossHpMult: boss HP as a share of the level-10 rock HP. It keeps the boss
     fight fair when the pace changes. */
  BALANCE: {
    worldHpMult: [1, 4, 5.3, 6.7, 8, 8, 8, 9.3, 9.3, 10.7, 12, 12],
    goldRate: [0.060106, 0.044978, 0.036482, 0.027241, 0.022732, 0.017737,
      0.017774, 0.015261, 0.014925, 0.013206, 0.01087, 0.006398],
    bossHpMult: [0.002504, 0.001865, 0.001268, 0.001053, 0.000882, 0.000991,
      0.000991, 0.000856, 0.000827, 0.00074, 0.000681, 0.000532]
  },

  BOSS: {
    repeatDiamonds: 1,
    firstDiamondsPerWorld: 5,
    firstFragments: 3,
    repeatFragments: 1,
    shield: { interval: 10, duration: 3, damageMult: 0.5 },
    dive: { interval: 8, delayPerLampLevels: 10, delay: 3, healPct: 0.02 },
    /* Stage 2 boss mechanics for worlds 3-6 */
    mechanics: {
      armor: { interval: 12, duration: 6, damageMult: 0.3 },
      gas: { interval: 16, duration: 6, damageMult: 0.6 },
      gold: { interval: 15, duration: 4, damageMult: 0.1 },
      freeze: { interval: 14, duration: 3, damageMult: 0 },
      /* Stage 3 mechanics for worlds 7-12 */
      legs: { interval: 0, duration: 0, damageMult: 0.2, parts: 4, partHpPct: 0.10, brokenTime: 8 },
      wave: { interval: 20, duration: 0, damageMult: 1, timeLoss: 5 },
      tentacle: { interval: 0, duration: 0, damageMult: 0.15, parts: 8, partHpPct: 0.07, regrow: 10, bodyPerPart: 0.09 },
      bird: { interval: 12, duration: 4, damageMult: 1, playerMult: 2, sway: 0.3 },
      gravity: { interval: 0, duration: 0, damageMult: 1, missChance: 0.5, fixDuration: 5, fixCooldown: 14 },
      final: { interval: 0, duration: 0, damageMult: 1, cloneMult: 0.5, timeRush: 1.5, phase2: 0.66, phase3: 0.33, shieldInterval: 12, shieldDuration: 3, shieldMult: 0.5 }
    }
  },

  /* Stage 2: Prestige 1 "Dərinliyə Eniş" */
  PRESTIGE: {
    unlockWorld: 5,
    bossWeight: 2,
    worldWeight: 1,
    bonusPerDepth: 0.10,
    minGain: 1
  },

  /* Stage 3: Prestige 2 "Nüvəyə Qovuşma" */
  PRESTIGE2: {
    unlockWorld: 10,
    depthWeight: 0.5,
    worldWeight: 2,
    bossWeight: 1,
    bonusPerCore: 0.25,
    autoTapPerCore: 0.5,
    minGain: 1
  },

  /* Stage 3: daily quests. Progress is a delta from the start of the day. */
  DAILY: {
    count: 3,
    reward: 3,
    pool: [
      { id: 'qTap300', kind: 'taps', target: 300, name: 'Sürətli Əl', desc: '300 dəfə toxun' },
      { id: 'qTap1000', kind: 'taps', target: 1000, name: 'Qazma Marafonu', desc: '1 000 dəfə toxun' },
      { id: 'qRock10', kind: 'rocks', target: 10, name: 'Daş Qıran', desc: '10 qaya qır' },
      { id: 'qRock40', kind: 'rocks', target: 40, name: 'Karxana Günü', desc: '40 qaya qır' },
      { id: 'qBoss1', kind: 'bossKills', target: 1, name: 'Boss Ovçusu', desc: '1 boss yen' },
      { id: 'qBoss3', kind: 'bossKills', target: 3, name: 'Boss Ustası', desc: '3 boss yen' },
      { id: 'qEvent2', kind: 'events', target: 2, name: 'Hadisə İzləyicisi', desc: '2 hadisə yaşa' },
      { id: 'qAscend1', kind: 'ascensions', target: 1, name: 'Dərəcə Günü', desc: '1 dəfə dərəcə yüksəlt' },
      { id: 'qWorker20', kind: 'workers', target: 20, name: 'Briqada Günü', desc: '20 işçi al' },
      { id: 'qTool10', kind: 'toolLevels', target: 10, name: 'Alət Qulluqçusu', desc: '10 alət səviyyəsi al' },
      { id: 'qDia10', kind: 'diamonds', target: 10, name: 'Almaz Yığan', desc: '10 almaz qazan' },
      { id: 'qTime15', kind: 'playMinutes', target: 15, name: 'Sadiq Qazıcı', desc: '15 dəqiqə oyna' }
    ]
  },

  /* Stage 3: diamond shop. Skin prices come from DIAMONDS.cosmetic*. */
  SHOP: {
    sandCost: 25,
    sandStock: 5,
    fragmentCost: 10,
    dynamiteCost: 5
  },

  /* Stage 2: first 60 achievements */
  ACHIEVEMENTS: [
    { id: 't1', name: 'İlk Zərbə', desc: '100 dəfə qayaya toxun', kind: 'taps', target: 100, reward: 1 },
    { id: 't2', name: 'Əl İşi', desc: '2 500 toxunuş', kind: 'taps', target: 2500, reward: 1 },
    { id: 't3', name: 'Qazma Ustası', desc: '25 000 toxunuş', kind: 'taps', target: 25000, reward: 2 },
    { id: 't4', name: 'Milyon Zərbə', desc: '250 000 toxunuş', kind: 'taps', target: 250000, reward: 3 },
    { id: 't5', name: 'Toxunuş Əfsanəsi', desc: '2 000 000 toxunuş', kind: 'taps', target: 2000000, reward: 5 },

    { id: 'c1', name: 'Kəskin Göz', desc: '50 kritik vuruş', kind: 'crits', target: 50, reward: 1 },
    { id: 'c2', name: 'Kritik Ustadı', desc: '500 kritik vuruş', kind: 'crits', target: 500, reward: 2 },
    { id: 'c3', name: 'Dəqiq Nişan', desc: '5 000 kritik vuruş', kind: 'crits', target: 5000, reward: 3 },
    { id: 'c4', name: 'Kritik Kralı', desc: '50 000 kritik vuruş', kind: 'crits', target: 50000, reward: 6 },

    { id: 'b1', name: 'İlk Boss', desc: 'İlk bossu yen', kind: 'bossKills', target: 1, reward: 2 },
    { id: 'b2', name: 'Beş Qələbə', desc: '5 boss qələbəsi', kind: 'bossKills', target: 5, reward: 3 },
    { id: 'b3', name: 'On Boss', desc: '10 boss qələbəsi', kind: 'bossKills', target: 10, reward: 4 },
    { id: 'b4', name: 'Boss Ovçusu', desc: '25 boss qələbəsi', kind: 'bossKills', target: 25, reward: 6 },
    { id: 'b5', name: 'Məğlubedilməz', desc: '50 boss qələbəsi', kind: 'bossKills', target: 50, reward: 10 },

    { id: 'h1', name: 'İlk Saat', desc: '1 saat oyna', kind: 'playHours', target: 1, reward: 1 },
    { id: 'h2', name: 'Yarı Yol', desc: '10 saat oyna', kind: 'playHours', target: 10, reward: 2 },
    { id: 'h3', name: 'Səbirli', desc: '50 saat oyna', kind: 'playHours', target: 50, reward: 4 },
    { id: 'h4', name: 'Yüz Saat', desc: '100 saat oyna', kind: 'playHours', target: 100, reward: 6 },
    { id: 'h5', name: 'Dərin Səyyah', desc: '200 saat oyna', kind: 'playHours', target: 200, reward: 10 },

    { id: 'g1', name: 'Kiçik Sərvət', desc: '10K qızıl qazan', kind: 'goldU', target: 4, reward: 1 },
    { id: 'g2', name: 'Milyonçu', desc: '1M qızıl qazan', kind: 'goldU', target: 6, reward: 2 },
    { id: 'g3', name: 'Milyarder', desc: '100M qızıl qazan', kind: 'goldU', target: 8, reward: 3 },
    { id: 'g4', name: 'Trilyoner', desc: '10B qızıl qazan', kind: 'goldU', target: 10, reward: 4 },
    { id: 'g5', name: 'Ulduz Sərvəti', desc: '1T qızıl qazan', kind: 'goldU', target: 12, reward: 6 },
    { id: 'g6', name: 'Kosmik Sərvət', desc: '1e15 qızıl qazan', kind: 'goldU', target: 15, reward: 8 },
    { id: 'g7', name: 'Sonsuz Qızıl', desc: '1e20 qızıl qazan', kind: 'goldU', target: 20, reward: 10 },

    { id: 'w1', name: 'İlk Komanda', desc: '10 işçi al', kind: 'workers', target: 10, reward: 1 },
    { id: 'w2', name: 'Böyük Briqada', desc: '50 işçi al', kind: 'workers', target: 50, reward: 2 },
    { id: 'w3', name: 'Sənaye', desc: '150 işçi al', kind: 'workers', target: 150, reward: 4 },
    { id: 'w4', name: 'İmperiya', desc: '300 işçi al', kind: 'workers', target: 300, reward: 7 },

    { id: 'l1', name: 'Alət Ustası', desc: '30 alət səviyyəsi', kind: 'tools', target: 30, reward: 1 },
    { id: 'l2', name: 'Alət Alimi', desc: '100 alət səviyyəsi', kind: 'tools', target: 100, reward: 3 },
    { id: 'l3', name: 'Alət Əfsanəsi', desc: '200 alət səviyyəsi', kind: 'tools', target: 200, reward: 6 },

    { id: 'r1', name: 'Möhkəm', desc: 'Bir aləti 2-ci dərəcəyə çatdır', kind: 'tier', target: 2, reward: 2 },
    { id: 'r2', name: 'Nadir', desc: 'Bir aləti 3-cü dərəcəyə çatdır', kind: 'tier', target: 3, reward: 3 },
    { id: 'r3', name: 'Epik', desc: 'Bir aləti 4-cü dərəcəyə çatdır', kind: 'tier', target: 4, reward: 5 },
    { id: 'r4', name: 'Mifik', desc: 'Bir aləti 5-ci dərəcəyə çatdır', kind: 'tier', target: 5, reward: 8 },

    { id: 'n1', name: 'İlk Bina', desc: 'Binaya 10 səviyyə ver', kind: 'building', target: 10, reward: 1 },
    { id: 'n2', name: 'Bina Ustası', desc: 'Binaya 25 səviyyə ver', kind: 'building', target: 25, reward: 3 },
    { id: 'n3', name: 'Tam Bina', desc: 'Binaya 50 səviyyə ver', kind: 'building', target: 50, reward: 6 },

    { id: 'd1', name: 'Yeni Üfüq', desc: 'Dünya 2-yə keç', kind: 'world', target: 2, reward: 1 },
    { id: 'd2', name: 'Dəmir Yolu', desc: 'Dünya 3-ə keç', kind: 'world', target: 3, reward: 2 },
    { id: 'd3', name: 'Qaranlıq Dərinlik', desc: 'Dünya 4-ə keç', kind: 'world', target: 4, reward: 3 },
    { id: 'd4', name: 'Qızıl Vadi', desc: 'Dünya 5-ə keç', kind: 'world', target: 5, reward: 4 },
    { id: 'd5', name: 'Buz Diyarı', desc: 'Dünya 6-ya keç', kind: 'world', target: 6, reward: 5 },

    { id: 'k1', name: 'Üç Relik', desc: '3 relik topla', kind: 'relics', target: 3, reward: 3 },
    { id: 'k2', name: 'Altı Relik', desc: '6 relik topla', kind: 'relics', target: 6, reward: 6 },

    { id: 'm1', name: 'Almaz Toplayıcı', desc: '25 almaz qazan', kind: 'diamonds', target: 25, reward: 2 },
    { id: 'm2', name: 'Almaz Xəzinəsi', desc: '100 almaz qazan', kind: 'diamonds', target: 100, reward: 4 },
    { id: 'm3', name: 'Almaz Kralı', desc: '500 almaz qazan', kind: 'diamonds', target: 500, reward: 8 },

    { id: 'e1', name: 'İlk Hadisə', desc: '5 hadisə yaşa', kind: 'events', target: 5, reward: 1 },
    { id: 'e2', name: 'Hadisə Ovçusu', desc: '25 hadisə yaşa', kind: 'events', target: 25, reward: 3 },
    { id: 'e3', name: 'Hadisə Ustası', desc: '100 hadisə yaşa', kind: 'events', target: 100, reward: 6 },

    { id: 'q1', name: 'Qaya Qıran', desc: '100 qaya qır', kind: 'rocks', target: 100, reward: 1 },
    { id: 'q2', name: 'Dağ Yıxan', desc: '1 000 qaya qır', kind: 'rocks', target: 1000, reward: 3 },
    { id: 'q3', name: 'Torpaq Hökümdarı', desc: '10 000 qaya qır', kind: 'rocks', target: 10000, reward: 6 },

    { id: 'a1', name: 'İlk Dərəcə', desc: 'Bir aləti yüksəlt', kind: 'ascensions', target: 1, reward: 2 },
    { id: 'a2', name: 'Dərəcə Ustası', desc: '10 alət yüksəltməsi', kind: 'ascensions', target: 10, reward: 5 },

    { id: 'p1', name: 'Dərinliyə Eniş', desc: 'İlk prestiji et', kind: 'prestige', target: 1, reward: 5 },
    { id: 'p2', name: 'Dərinlik Ustası', desc: '5 dərinlik xalı topla', kind: 'depth', target: 5, reward: 10 }
  ],

  /* Stage 2: random events. dur = 0 means the reward is instant. */
  EVENTS: {
    firstDelay: 45,
    minGap: 75,
    maxGap: 140,
    instantGoldSeconds: 60,
    list: [
      { id: 'goldRush', name: 'Qızıl Yağışı', text: 'Qızıl 2x', dur: 30, gold: 2, weight: 12 },
      { id: 'richVein', name: 'Zəngin Damar', text: 'Resurs 3x', dur: 30, resource: 3, weight: 10 },
      { id: 'quake', name: 'Zəlzələ', text: 'Toxunuş zərəri 2.5x', dur: 25, touch: 2.5, weight: 10 },
      { id: 'lucky', name: 'Bəxt Günü', text: 'Kritik şansı +20%', dur: 30, crit: 0.20, weight: 10 },
      { id: 'frenzy', name: 'Qazma Həyəcanı', text: 'Avto-toxunuş +5/san', dur: 20, autoTap: 5, weight: 8 },
      { id: 'treasure', name: 'Xəzinə Sandığı', text: 'Ani qızıl', dur: 0, instant: 'gold', weight: 8 },
      { id: 'geode', name: 'Kristal Geod', text: 'Ani almaz', dur: 0, instant: 'diamonds', amount: 2, weight: 4 },
      { id: 'darkness', name: 'Qaranlıq', text: 'DPS -40%', dur: 20, dps: 0.6, weight: 5 }
    ]
  },

  WORLD_GATE: { costU: 100 },

  DIAMONDS: {
    achievementMin: 1,
    achievementMax: 10,
    dailyMin: 3,
    dailyMax: 5,
    chestMin: 2,
    chestMax: 5,
    cosmeticBase: 20,
    cosmeticPerWorld: 10,
    timeSand: 25,
    timeSandStock: 5,
    ascensionMythic: 10,
    dynamiteReset: 5
  },

  OFFLINE: {
    minSeconds: 60,
    timeSandMult: 2,
    timeSandMinutes: 10
  },

  UI: {
    tapDamage: 6,
    maxParticles: 120,
    particlesByQuality: { low: 40, medium: 80, high: 120 },
    shakePixels: 7,
    panelRefreshMs: 500,
    dpsUpdateMs: 100,
    toastMs: 1800
  },

  HISTORY: {
    world1: 'Kənddəki köhnə karxanadan səs gəlirdi. Qara kürəyini götürüb ilk daşı qırdı. Xəritənin ilk işarəsi göründü. Amma karxananın qapısında daş bir nəhəng dayanıb: Daş Qolem.',
    world2: 'Lalə dərədə azmış turist idi, amma xəritəni oxuya bilirdi. Dərənin ortasında nəhəng bir qurd mis damarlarını yeyirdi.',
    world3: 'Fuad dağın içindəki qədim lövhələri öyrənirdi. Nüvə haqqında ilk dəfə orada yazılmışdı. Amma dağın qapısını Dəmir Cəngavər bağlamışdı.',
    world4: 'Mağaranın dərinliyində bir pişik tapıldı. Mırmır Qaraya xəritədəki yerlə yol göstərdi. Amma mağara boyu qara bir duman yayılırdı.',
    world5: 'Vadi qızıl içində batırdı. Amma Vüqar xəbərdarlıq etdi: bütün bu qızıl bir kralın tələsidir. Gücünüzü sıfırlayıb daha dərinə enə bilərsiniz.',
    world6: 'Göllərin altında zaman donub. Nuray bir vaxt onun da nüvəni axtardığını söylədi.',
    world7: 'R-7 mağaranın dərinliyindəki qədim robotdur. Yaddaşında nüvənin yeri qalıb.',
    world8: 'Tahir vulkanın dilini bilirdi. Lavanın altında kainat nüvəsinin ilk izləri var idi.',
    world9: 'Elçin okean dibindəki batmış şəhəri xatırlayırdı. Orada nüvənin dəniz səviyyəsi xəritəsi var.',
    world10: 'Şahin göydə yaşayan bir quşdur. Nüvənin göy tərəfindən ilk işığını ona görə görürsən.',
    world11: 'Selen Qaraya dedi: nüvə heç yerdə deyil, hər yerdədir. Onu tapmaq üçün sənin özünü dəyişməlisən.',
    world12: 'Nüvə heç bir xəzinə deyildi. O, yeni bir dünyanı yaradan toxum idi.'
  },

  TEXT: {
    gold: 'Qızıl', dps: 'DPS', diamonds: 'Almaz', playTime: 'Oyun vaxtı',
    completion: 'Tamamlanma', hours: 'saat', level: 'Səviyyə',
    tabs: { workers: 'İşçilər', tools: 'Alətlər', building: 'Bina', worlds: 'Dünyalar', menu: 'Menyu' },
    buy: 'Al', max: 'MAX', ascension: 'Dərəcə yüksəlt',
    notEnough: 'Pul çatmır', locked: 'Bağlıdır', play: 'Oyna', go: 'Keç',
    boss: 'BOSS', bossRetry: 'Boss Təkrarı', bossStart: 'Boss döyüşü',
    bossWin: 'Boss məğlub edildi!', bossFail: 'Vaxt bitdi. Yenidən cəhd et.',
    bossLeft: 'qaldı', toMilestone: '-ə', milestone: 'mərhələ',
    building: 'Bina', relic: 'Relik', resource: 'Resurs', fragments: 'Fraqment',
    offlineTitle: 'Xoş gəldin!', offlineBody: 'yoxluğunuzda', offlineGain: 'qazandınız',
    timeSand: 'Vaxt Qumunu istifadə et (2x)', close: 'Bağla',
    stats: 'Statistika', settings: 'Ayarlar', achievements: 'Uğurlar',
    collection: 'Kolleksiya', version: 'Versiya',
    totalTime: 'Ümumi saat', taps: 'Toxunuş', crits: 'Kritik', goldEarned: 'Qazanılan qızıl',
    bossKills: 'Boss qələbəsi', bestDps: 'Ən yüksək DPS', worldProgress: 'Dünya',
    reset: 'Yaddaşı sıfırla', resetConfirm: 'Əminsən? Bütün irəliləyiş silinir.',
    resetConfirm2: 'Son təsdiq: hər şey silinəcək.',
    exportSave: 'İxrac kodu', importSave: 'İdxal', importPlaceholder: 'Kodu buraya yapışdır',
    copy: 'Kopyala', loaded: 'Yükləndi', badCode: 'Kod səhvdir',
    quality: 'Qrafika keyfiyyəti', low: 'Aşağı', medium: 'Orta', high: 'Yüksək',
    vibration: 'Titrəyiş', soundNote: 'Səs yoxdur (plan qaydası)',
    dynamite: 'Dinamit', cooldown: 'soyuma', ready: 'Hazır',
    nextWorld: 'Növbəti dünya', payGate: 'Qapını aç',
    bossDefeated: 'Boss yenildi', unlocked: 'Açıqdır', fragmentsShort: 'fraqment',
    resShort: 'resurs', diamondsShort: 'almaza',
    clickToMine: 'Qayaya toxun', storyTitle: 'Hekayə',
    crit: 'KRİTİK!', jewel: 'Qiymətli daş!', tabsHint: '',
    empty: 'Tezliklə', milestoneNear: 'qaldı',
    coming: 'Mərhələ 3-də açılır',
    prestige: 'Dərinliyə Eniş', prestigeDepth: 'Dərinlik',
    prestigeBonus: 'Daimi bonus', prestigeLocked: 'Dünya 5 bossunu yen ki, açılsın',
    prestigeConfirm: 'Bütün qızıl, işçi, alət və bina sıfırlanır. Almaz, relik, dost və uğurlar qalır.',
    prestigeGain: 'Qazanılacaq dərinlik',
    events: 'Hadisə', eventEnd: 'bitir', eventStart: 'Hadisə başladı!',
    gasClear: 'Qazı təmizlə', freezeBreak: 'Atəş Daşı',
    bossArmor: 'Zireh!', bossFrozen: 'DONDU!',
    achProgress: 'İrəliləyiş', achDone: 'Tamamlandı', achReward: 'Mükafat',
    gravityFix: 'Qravitasiyanı söndür', gravOff: 'Qravitasiya söndü',
    miss: 'BURAX!', waveWarn: 'Lava dalğası! Vaxt -5 san', legsDown: 'Ayaqlar qırıldı!',
    parts: 'hissə', phase: 'Mərhələ', lightning: 'Şimşək!',
    daily: 'Günlük tapşırıqlar', dailyClaim: 'Al', dailyDone: 'Alındı', dailyLeft: 'qalıb',
    shop: 'Almaz mağazası', shopOwned: 'Var', shopUse: 'Seç', shopActive: 'Aktiv',
    sandItem: 'Vaxt Qumu', sandDesc: 'Offline qazancı 2x etmək üçün 1 ədəd',
    fragItem: 'Fraqment', fragDesc: 'Cari dünyaya 1 fraqment',
    dynItem: 'Dinamit soyuması', dynDesc: 'Dinamiti dərhal hazır et',
    stock: 'Qalan', notEnoughDia: 'Almaz çatmır', bought: 'Alındı',
    core: 'Nüvə', coreBonus: 'Nüvə bonusu', coreGain: 'Qazanılacaq nüvə',
    coreLocked: 'Dünya 10 bossunu yen ki, açılsın',
    prestige2: 'Nüvəyə Qovuşma',
    coreConfirm: 'Bütün dərinlik və dünya irəliləyişi sıfırlanır. Nüvə, almaz, relik, dost, skin və uğurlar qalır.',
    collectionHint: 'Hər dünyada 18 element',
    storyRead: 'Hekayə', storyBook: 'Hekayə kitabı'
  },

  WORLDS: [],

  /* filled below to keep the file readable */
};

CONFIG.WORLDS = [
  {
    id: 1,
    name: 'Daş Karxanası',
    colors: { bg1: '#3a2f28', bg2: '#6b5646', rock1: '#9b8a78', rock2: '#453a31', accent: '#d8b98a', sky: '#7a6250' },
    particle: 'toz',
    workers: ['Çırpıcı Uşaq', 'Daşçı', 'Hamal', 'Partlayışçı', 'Karxana Ustası', 'Fəhlə Briqadası'],
    tools: ['Daş Külüng', 'Mamır Lampa', 'Dəri Əlcək', 'Taxta Arabacıq', 'Barıt Dəstəsi', 'Dəri Dəbilqə'],
    building: { name: 'Kəndir Qaldırıcı', perk25: 'İlk qaya qırılanda 2x resurs', perk50: 'Resurs +25%' },
    relic: { name: 'Nənənin Xəritəsi', text: '+10% qızıl', gold: 0.10 },
    skins: ['Mamırlı Qaya', 'Buzlu Qaya', 'Qızılımtıl Qaya'],
    boss: { name: 'DAŞ QOLEM', mechanic: 'shield', text: 'Hər 10 saniyədə "Daş Qalxan" açır: 3 saniyə zərər 50% azalır.' },
    friend: { name: 'Dəmirçi Zəngin', text: 'Alət qiymətləri -3%', toolDiscount: 0.03 }
  },
  {
    id: 2,
    name: 'Mis Dərəsi',
    colors: { bg1: '#26382c', bg2: '#4b6b4a', rock1: '#a8794e', rock2: '#4a3020', accent: '#7ce0a0', sky: '#5d8a63' },
    particle: 'qigilcim',
    workers: ['Dərə Fəhləsi', 'Mis Əridən', 'Çay Yuyucu', 'Qatar Sürücüsü', 'Mis Mühəndisi', 'Dərə Briqadiri'],
    tools: ['Mis Külüng', 'Mis Fənər', 'Mis Əlcək', 'Mis Vaqon', 'Yaşıl Dinamit', 'Mis Dəbilqə'],
    building: { name: 'Əritmə Peçi', perk25: '1 və 2-ci işçi gəliri +30%', perk50: 'Bütün işçilər +15%' },
    relic: { name: 'Mis Kompas', text: '+15% toxunuş gücü', touch: 0.15 },
    skins: ['Pas Qaya', 'Yaşıl Qaya', 'Parlaq Mis Qaya'],
    boss: { name: 'MİS QURDU', mechanic: 'dive', text: 'Hər 8 saniyədə yerin altına dalır və HP-nin 2%-ni bərpa edir. Lampa 10+ olanda dalış 3 saniyə gecikir.' },
    friend: { name: 'Bələdçi Lalə', text: 'Offline qazanc +10%', offline: 0.10 }
  },
  {
    id: 3,
    name: 'Dəmir Dağı',
    colors: { bg1: '#232c38', bg2: '#46556b', rock1: '#8d99a8', rock2: '#37414e', accent: '#8fc4ff', sky: '#40506a' },
    particle: 'qigilcim',
    workers: ['Dağ Qazıcısı', 'Dəmir Döyən', 'Kran Operatoru', 'Zirehli Maşinist', 'Metallurq', 'Dağ Ustası'],
    tools: ['Polad Külüng', 'Dəmir Lampa', 'Polad Əlcək', 'Dəmir Vaqon', 'Həcmli Dinamit', 'Polad Dəbilqə'],
    building: { name: 'Dəmir Zavod', perk25: 'Alət səviyyə qiyməti -10%', perk50: 'Alət effekti +10%' },
    relic: { name: 'Dəmir Yumruq', text: '+20% boss zərəri', boss: 0.20 },
    skins: ['Pas Dağ', 'Parlaq Polad', 'Zəncirli Qaya'],
    boss: { name: 'DƏMİR CƏNGAVƏR', mechanic: 'armor', text: 'Hər 12 saniyədə yeni zireh: zərər 70% azalır. Kritik vuruş zirehi deşir.' },
    friend: { name: 'Alim Fuad', text: 'Alət effektləri +5%', toolEffect: 0.05 }
  },
  {
    id: 4,
    name: 'Kömür Mağaraları',
    colors: { bg1: '#1c1714', bg2: '#3f2320', rock1: '#4a4038', rock2: '#181310', accent: '#ff7a45', sky: '#3a201c' },
    particle: 'kul',
    workers: ['Mağara Fəhləsi', 'Kömür Yandıran', 'Vaqonçu', 'Qaz Mütəxəssisi', 'Mağara Rəhbəri', 'Alov Briqadası'],
    tools: ['Qara Külüng', 'Alov Lampası', 'Közərmə Əlcək', 'Kömür Vaqonu', 'Qaz Bombası', 'Közərmə Dəbilqəsi'],
    building: { name: 'Buxar Maşını', perk25: 'Avtomatik toxunuş +1/san', perk50: 'Avtomatik toxunuş +2/san' },
    relic: { name: 'Əbədi Kömür', text: '+25% avto qazanc', auto: 0.25 },
    skins: ['Közlü Qaya', 'Qara Almaz Qaya', 'Alovlu Qaya'],
    boss: { name: 'KÖMÜR RUHU', mechanic: 'gas', text: 'Qara qaz buludu çıxır. Buludu təmizləməsən zərər 40% düşür.' },
    friend: { name: 'Pişik Mırmır', text: 'Qızıl +8%', gold: 0.08 }
  },
  {
    id: 5,
    name: 'Qızıl Vadisi',
    colors: { bg1: '#4a3a12', bg2: '#a8871f', rock1: '#e8c14a', rock2: '#7a5a12', accent: '#fff3a8', sky: '#c9a83a' },
    particle: 'sikke',
    workers: ['Qızıl Yuyucu', 'Vadi Fəhləsi', 'Külçə Tökən', 'Sərraf Köməkçisi', 'Qızıl Memarı', 'Vadi Zəngini'],
    tools: ['Qızıl Külüng', 'Parıltı Lampası', 'Qızıl Əlcək', 'Kral Vaqonu', 'Qızıl Dinamit', 'Kral Dəbilqəsi'],
    building: { name: 'Qızıl Bank', perk25: 'Hər dəqiqə qızılın 0.1%-i faiz (maks 5%)', perk50: 'Faiz 0.2%' },
    relic: { name: 'Kral Tacı', text: '+30% qızıl', gold: 0.30 },
    skins: ['Qızıl Qaya', 'Sikkə Qaya', 'Kral Qaya'],
    boss: { name: 'QIZIL KRAL', mechanic: 'gold', text: 'Sikkə yağdırır. Hər 15 saniyədə qızıla çevrilir: zərər 90% azalır.' },
    friend: { name: 'Tacir Vüqar', text: 'Bütün alətlər 5% ucuz', toolDiscount: 0.05 }
  },
  {
    id: 6,
    name: 'Gümüş Göllər',
    colors: { bg1: '#1f3346', bg2: '#6d93ad', rock1: '#cfe3ef', rock2: '#5d7b8f', accent: '#e8f6ff', sky: '#8fb4c9' },
    particle: 'qar',
    workers: ['Göl Qazıcısı', 'Buz Kəsən', 'Gümüş Dalğıc', 'Qayıqçı', 'Buz Mühəndisi', 'Göl Ağası'],
    tools: ['Gümüş Külüng', 'Buz Fənəri', 'Gümüş Əlcək', 'Buz Kürək Qayığı', 'Buz Dinamiti', 'Gümüş Dəbilqə'],
    building: { name: 'Dondurucu Anbar', perk25: 'Offline limit +4 saat', perk50: 'Offline qazanc +20%' },
    relic: { name: 'Buz Damlası', text: '+5% kritik şans', crit: 0.05 },
    skins: ['Buzlu Qaya', 'Gümüş Qaya', 'Şəffaf Qaya'],
    boss: { name: 'BUZ CADUGƏRİ', mechanic: 'freeze', text: 'Hər 14 saniyədə ekranı dondurur. Atəş Daşına toxun ki, buz ərisin.' },
    friend: { name: 'Cadugər Nuray', text: 'Hadisələr 20% tez-tez', eventSpeed: 0.20 }
  },
  {
    id: 7,
    name: 'Kristal Mağaralar',
    colors: { bg1: '#2a2144', bg2: '#5b4a9c', rock1: '#b79cff', rock2: '#453077', accent: '#dcd0ff', sky: '#4c3d85' },
    particle: 'parilti',
    workers: ['Kristal Cilalayan', 'Mağara Axtarışçısı', 'Rezonans Ustası', 'Lazer Operatoru', 'Kristal Alimi', 'Parıltı Briqadası'],
    tools: ['Kristal Külüng', 'Prizma Lampası', 'Kristal Əlcək', 'Maqnit Vaqon', 'Lazer Dinamiti', 'Kristal Dəbilqə'],
    building: { name: 'Rezonans Qülləsi', perk25: 'Kritik çarpan +0.5', perk50: 'Kritik şans +5%' },
    relic: { name: 'Prizma Gözü', text: '+20% kritik zərər', critDamage: 0.20 },
    skins: ['Prizma Qaya', 'Gecə Kristal Qaya', 'Göy Qurşağı Qaya'],
    boss: { name: 'KRİSTAL HÖRÜMÇƏK', mechanic: 'legs', text: '4 ayağı var. Ayaqlar qırılmasa gövdəyə zərər 80% azalır.' },
    friend: { name: 'Robot R-7', text: 'Avto-toxunuş +2/san', autoTap: 2 }
  },
  {
    id: 8,
    name: 'Lava Dərinlikləri',
    colors: { bg1: '#3a1208', bg2: '#a63c10', rock1: '#ff8a3d', rock2: '#5c1d08', accent: '#ffd08a', sky: '#7a2a0c' },
    particle: 'qigilcim',
    workers: ['Lava Qazıcısı', 'Odadavamlı Fəhlə', 'Magma Mühəndisi', 'Vulkan Sürücüsü', 'Od Ustası', 'Titan Briqadası'],
    tools: ['Magma Külüng', 'Alov Lampası', 'Odadavamlı Əlcək', 'Lava Qayığı', 'Vulkan Dinamiti', 'Odadavamlı Dəbilqə'],
    building: { name: 'Geotermal Stansiya', perk25: 'Bütün gəlir +15%', perk50: 'Bütün gəlir +30%' },
    relic: { name: 'Vulkan Ürəyi', text: '+35% dinamit zərəri', dynamite: 0.35 },
    skins: ['Lava Qaya', 'Obsidian Qaya', 'Magma Qaya'],
    boss: { name: 'LAVA TİTAN', mechanic: 'wave', text: 'Hər 20 saniyədə lava dalğası. Zireh zəifdirsə vaxtdan 5 saniyə gedir.' },
    friend: { name: 'Vulkanoloq Tahir', text: 'Dinamit soyuması -20%', dynamiteCooldown: 0.20 }
  },
  {
    id: 9,
    name: 'Dəniz Dibi Mədəni',
    colors: { bg1: '#0d2a33', bg2: '#1f6b73', rock1: '#5fc2b8', rock2: '#194b52', accent: '#a8fff2', sky: '#2b7d84' },
    particle: 'baloncuk',
    workers: ['Dalğıc', 'Mirvari Axtaran', 'Sualtı Qazıcı', 'Batisfer Pilotu', 'Dəniz Mühəndisi', 'Dərin Dəniz Briqadası'],
    tools: ['Mərcan Külüng', 'Dəniz Fənəri', 'Dalğıc Əlcəyi', 'Sualtı Vaqon', 'Torpedo Dinamiti', 'Dalğıc Dəbilqəsi'],
    building: { name: 'Sualtı Stansiya', perk25: 'Boss vaxt limiti +15 san', perk50: 'Oksigen: DPS +10%' },
    relic: { name: 'Nəhəng Mirvari', text: '+40% qiymətli daş şansı', jewel: 0.40 },
    skins: ['Mərcan Qaya', 'Mirvari Qaya', 'Batmış Qaya'],
    boss: { name: 'NƏHƏNG KRAKEN', mechanic: 'tentacle', text: '8 qol ayrı-ayrı HP-yə malikdir. Qollar 10 saniyə sonra yenidən böyüyür.' },
    friend: { name: 'Dalğıc Elçin', text: 'Boss vaxt limiti +15 san', bossTime: 15 }
  },
  {
    id: 10,
    name: 'Göy Adaları',
    colors: { bg1: '#2f5b7a', bg2: '#8ec8e8', rock1: '#dff2ff', rock2: '#6d9ab5', accent: '#ffffff', sky: '#a8dcf5' },
    particle: 'bulud',
    workers: ['Bulud Qazıcısı', 'Külək Ustası', 'Dirijabl Pilotu', 'İldırım Toplayıcı', 'Göy Mühəndisi', 'Adalar Briqadası'],
    tools: ['Külək Külüngü', 'Bulud Fənəri', 'İldırım Əlcəyi', 'Dirijabl', 'Şimşək Dinamiti', 'Bulud Dəbilqəsi'],
    building: { name: 'Külək Dəyirmanı', perk25: 'Offline qazanc +25%', perk50: 'Offline limit +4 saat' },
    relic: { name: 'Ulduz Lələyi', text: '+30% hadisə mükafatı', event: 0.30 },
    skins: ['Bulud Qaya', 'Göy Qurşağı Qaya', 'Şimşək Qaya'],
    boss: { name: 'ULDUZ QUŞU', mechanic: 'bird', text: 'Ekranda uçur, qayanın yeri dəyişir. Şimşək hücumu zərəri artırır.' },
    friend: { name: 'Quş Şahin', text: 'Hadisə mükafatı x2', eventMult: 2 }
  },
  {
    id: 11,
    name: 'Ay Mədəni',
    colors: { bg1: '#0b0b12', bg2: '#3a3a4a', rock1: '#c9c9d6', rock2: '#4a4a58', accent: '#e8e8ff', sky: '#1a1a26' },
    particle: 'ulduz',
    workers: ['Ay Qazıcısı', 'Kosmik Fəhlə', 'Qravitasiya Mühəndisi', 'Rover Sürücüsü', 'Ay Alimi', 'Orbital Briqada'],
    tools: ['Ay Külüngü', 'Ulduz Lampası', 'Kosmik Əlcək', 'Rover', 'Plazma Dinamiti', 'Kosmik Dəbilqə'],
    building: { name: 'Ay Bazası', perk25: 'Alətlər 15% ucuz', perk50: 'Bütün gəlir +25%' },
    relic: { name: 'Ay Kristalı', text: '+35% bütün gəlir', all: 0.35 },
    skins: ['Ay Qaya', 'Meteor Qaya', 'Qara Dəlik Qaya'],
    boss: { name: 'AY ROBOTU', mechanic: 'gravity', text: 'Toxunuşların yarısı boşa gedir. Qravitasiya düyməsi 5 saniyə normal rejim verir.' },
    friend: { name: 'Ay Qızı Selen', text: 'Bütün bonuslara +5%', all: 0.05 }
  },
  {
    id: 12,
    name: 'Kainat Nüvəsi',
    colors: { bg1: '#120a1e', bg2: '#3d1f6b', rock1: '#c08cff', rock2: '#2a1240', accent: '#f0d0ff', sky: '#26103f' },
    particle: 'kosmik',
    workers: ['Nüvə Qazıcısı', 'Enerji Toplayıcı', 'Zaman Mühəndisi', 'Kvant Ustası', 'Kainat Memarı', 'Sonsuzluq Briqadası'],
    tools: ['Nüvə Külüngü', 'Sonsuzluq Lampası', 'Kvant Əlcəyi', 'Zaman Vaqonu', 'Kainat Dinamiti', 'Nüvə Dəbilqəsi'],
    building: { name: 'Nüvə Reaktoru', perk25: 'Bütün gəlir x2', perk50: 'Bütün gəlir x4' },
    relic: { name: 'Kainat Nüvəsi', text: '+100% bütün gəlir', all: 1.0 },
    skins: ['Nüvə Qaya', 'Zaman Qaya', 'Sonsuzluq Qaya'],
    boss: { name: 'NÜVƏ KEŞİKÇİSİ', mechanic: 'final', text: '3 mərhələ: qalxan, kopyalar, zaman ləngiməsi.' },
    friend: { name: 'Nüvə Ruhu', text: 'Bütün dost bonusları x2', friendMult: 2 }
  }
];

/* Completion denominator: 216 collection items + 150 achievements + 360 tool tiers */
CONFIG.COMPLETION = {
  collectionTotal: 216,
  achievementTotal: 150,
  toolTierTotal: 360
};
CONFIG.COMPLETION.total = CONFIG.COMPLETION.collectionTotal + CONFIG.COMPLETION.achievementTotal + CONFIG.COMPLETION.toolTierTotal;

if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
