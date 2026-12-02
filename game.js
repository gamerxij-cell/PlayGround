(() => {
  "use strict";

  // ── Utilities ───────────────────────────────────────────────────────────
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeIn = (t) => Math.pow(clamp(t), 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const roman = ["I", "II", "III", "IV", "V"];
  const money = (n) => Math.max(0, Math.round(n)).toLocaleString("en-US");
  const TAU = Math.PI * 2;

  const canvas = $("#world");
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;

  let W = 480;
  let H = 300;
  let PIXEL_SCALE = 3;
  let bgCanvas = null;
  let layout = {
    mobile: false,
    heroX: 180,
    heroY: 222,
    heroScale: 1.15,
    enemyX: 325,
    enemyY: 226,
    enemyScale: 1.05,
    groundY: 226,
  };

  // ── Story & character data ──────────────────────────────────────────────
  const STAGES = [
    {
      numeral: "I",
      name: "Ember Squire",
      epithet: "THE FIRST VOW",
      weapon: "Kindled Longsword",
      element: "Dawnfire",
      style: "Processional Bladework",
      personality: "Defiant, tender",
      quote: "I will not let the dark inherit her.",
      description:
        "A hearthwarden's daughter who took up a blade when the sun guttered out. Her oath is simple: carry the last light, and leave no soul to the dark.",
      maxHp: 110,
      atk: 13,
      power: 13,
      cost: 0,
    },
    {
      numeral: "II",
      name: "Cinder Knight",
      epithet: "THE SECOND VOW",
      weapon: "Cinder Greatsword",
      element: "Dawnfire",
      style: "Processional Bladework",
      personality: "Steadfast, merciful",
      quote: "A crown is only worth the hands it shelters.",
      description:
        "Steel replaces the scrap of the old watch. Seraphine learns that a knight is not made by the blade she carries, but by the line she refuses to cross.",
      maxHp: 140,
      atk: 20,
      power: 20,
      cost: 60,
    },
    {
      numeral: "III",
      name: "Flame Templar",
      epithet: "THE THIRD VOW",
      weapon: "Dawnbrand Greatsword",
      element: "Dawnfire",
      style: "Processional Bladework",
      personality: "Resolute, quietly warm",
      quote: "Let the bells ring. I am still here.",
      description:
        "The last templar of the Ember Choir. Gold and cinder bind her plate, and the broken halo above her brow answers to a prayer the kingdom forgot.",
      maxHp: 175,
      atk: 30,
      power: 30,
      cost: 140,
    },
    {
      numeral: "IV",
      name: "Dawn Seraph",
      epithet: "THE FOURTH VOW",
      weapon: "Sunwake Greatsword",
      element: "Dawnfire",
      style: "Seraphic Bladework",
      personality: "Serene, unyielding",
      quote: "The dawn does not ask permission of the night.",
      description:
        "Wings of votive light unfurl from the ashes of the old cathedral. She is no longer merely keeping the flame — she has become the hearth that calls the sun home.",
      maxHp: 215,
      atk: 44,
      power: 44,
      cost: 240,
    },
    {
      numeral: "V",
      name: "Eclipse Sovereign",
      epithet: "THE FINAL VOW",
      weapon: "Mourningstar, the Last Dawn",
      element: "Eclipsefire",
      style: "Sovereign Bladework",
      personality: "Immovable, compassionate",
      quote: "I have buried the dark. Now I shall teach it to kneel.",
      description:
        "The throne of cinders recognizes its true heir. An eclipse crowns her, six ember wings keep the void at bay, and the legendary greatsword Mourningstar burns with the memory of every dawn.",
      maxHp: 265,
      atk: 62,
      power: 62,
      cost: 360,
    },
  ];

  const BOSSES = [
    {
      name: "Mournhusk",
      epithet: "the Bellbound",
      type: "bell",
      hp: 250,
      dmg: 9,
      interval: 4.2,
      attackName: "BELL TOLL",
      reward: 150,
      scale: 1.12,
      caption: "The last light moves through the ruined nave.",
      intro: "MOURNHUSK · THE BELLBOUND",
    },
    {
      name: "The Pale Choir",
      epithet: "the Unmourned",
      type: "choir",
      hp: 410,
      dmg: 13,
      interval: 3.8,
      attackName: "REQUIEM",
      reward: 230,
      scale: 1.02,
      caption: "Three voices sing the kingdom's funeral march.",
      intro: "THE PALE CHOIR · THE UNMOURNED",
    },
    {
      name: "Aldric",
      epithet: "the Hollow King",
      type: "king",
      hp: 660,
      dmg: 17,
      interval: 3.5,
      attackName: "HOLLOW EDICT",
      reward: 360,
      scale: 1.2,
      caption: "The throne remembers a king. The kingdom remembers a wound.",
      intro: "ALDRIC · THE HOLLOW KING",
    },
  ];

  const PALETTES = [
    {
      outline: "#161119",
      hair: "#e9e0cc",
      hairShade: "#b7a78e",
      hairLight: "#fff4d7",
      skin: "#dca58c",
      skinShade: "#aa7062",
      cape: "#7c2d33",
      capeDark: "#431621",
      capeLight: "#a94a46",
      armor: "#696568",
      armorDark: "#444147",
      armorLight: "#969094",
      leather: "#4a342b",
      leatherLight: "#6d4b37",
      gold: "#a3804d",
      goldLight: "#d6b072",
      steel: "#adb3b2",
      steelLight: "#e7ece3",
      gem: "#f0a14c",
      glow: "#ff9a46",
      aura: "rgba(214, 131, 67, 0.14)",
    },
    {
      outline: "#141018",
      hair: "#ece3d0",
      hairShade: "#bcac92",
      hairLight: "#fff7df",
      skin: "#dda68b",
      skinShade: "#aa7164",
      cape: "#8e3038",
      capeDark: "#4d1821",
      capeLight: "#bd5450",
      armor: "#85888d",
      armorDark: "#55565d",
      armorLight: "#b2b4b4",
      leather: "#493329",
      leatherLight: "#6c4b35",
      gold: "#b38a4e",
      goldLight: "#e2bd7b",
      steel: "#bec4c3",
      steelLight: "#f2f4e9",
      gem: "#f7a84d",
      glow: "#ff9a43",
      aura: "rgba(221, 141, 70, 0.17)",
    },
    {
      outline: "#17121b",
      hair: "#efe6d3",
      hairShade: "#c0b096",
      hairLight: "#fff9e5",
      skin: "#e0aa8f",
      skinShade: "#af7465",
      cape: "#a2343f",
      capeDark: "#591923",
      capeLight: "#d05a52",
      armor: "#c7c7c1",
      armorDark: "#858681",
      armorLight: "#f0eee3",
      leather: "#50362c",
      leatherLight: "#7b5338",
      gold: "#d0a254",
      goldLight: "#f1d28e",
      steel: "#d9ded6",
      steelLight: "#fffdf0",
      gem: "#ffae4e",
      glow: "#ffac4f",
      aura: "rgba(240, 178, 84, 0.24)",
    },
    {
      outline: "#17121b",
      hair: "#f2e8d4",
      hairShade: "#c9b99c",
      hairLight: "#fffbe8",
      skin: "#e2ad91",
      skinShade: "#b27768",
      cape: "#a8343d",
      capeDark: "#5d1b24",
      capeLight: "#dc6157",
      armor: "#dedbd0",
      armorDark: "#96958e",
      armorLight: "#fffdf1",
      leather: "#5a3a2d",
      leatherLight: "#87603e",
      gold: "#e0b15f",
      goldLight: "#ffe3a1",
      steel: "#ebeee3",
      steelLight: "#ffffff",
      gem: "#ffc35e",
      glow: "#ffc25d",
      aura: "rgba(255, 202, 108, 0.3)",
    },
    {
      outline: "#100d15",
      hair: "#f4ead5",
      hairShade: "#cbb99a",
      hairLight: "#fff9e4",
      skin: "#e3ad92",
      skinShade: "#b27768",
      cape: "#741c30",
      capeDark: "#360d1b",
      capeLight: "#be2d42",
      armor: "#312d3d",
      armorDark: "#18141f",
      armorLight: "#5c5670",
      leather: "#3f272a",
      leatherLight: "#6f403a",
      gold: "#d9a84d",
      goldLight: "#ffd981",
      steel: "#e6e2d2",
      steelLight: "#fffae8",
      gem: "#ff6b3f",
      glow: "#ff7f45",
      aura: "rgba(231, 78, 53, 0.24)",
    },
  ];

  // ── State ───────────────────────────────────────────────────────────────
  const state = {
    stage: 0,
    essence: 0,
    hp: STAGES[0].maxHp,
    maxHp: STAGES[0].maxHp,
    resolve: 0,
    bossIndex: 0,
    bossHp: BOSSES[0].hp,
    bossMaxHp: BOSSES[0].hp,
    bossCycle: 0,
    phase: "battle",
    cooldowns: { basic: 0, special: 0 },
    actionLock: 0,
    enemyTimer: BOSSES[0].interval,
    anim: { type: "idle", t: 0, dur: 0 },
    enemyAnim: { type: "idle", t: 0, dur: 0 },
    enemyFlash: 0,
    playerFlash: 0,
    shake: 0,
    flash: 0,
    flashColor: "255, 220, 160",
    combo: 0,
    comboTimer: 0,
    pending: [],
    effects: [],
    particles: [],
    floats: [],
    ash: [],
    candles: [],
    time: 0,
    lastFrame: 0,
    codexOpen: false,
    codexStage: 0,
    codexMotion: "idle",
    codexAnim: { type: "idle", t: 0, dur: 0 },
    toastTimer: 0,
    defeatTimer: 0,
    victoryTimer: 0,
    finalVictory: false,
    muted: false,
    audio: null,
    evolveGlow: 0,
  };

  // ── Canvas sizing & fixed layout ───────────────────────────────────────
  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    PIXEL_SCALE = vw <= 720 ? 2 : vw <= 1020 ? 2.4 : 3;
    const realW = Math.round(vw / PIXEL_SCALE);
    const realH = Math.round(vh / PIXEL_SCALE);
    if (canvas.width !== realW || canvas.height !== realH) {
      canvas.width = realW;
      canvas.height = realH;
      W = realW;
      H = realH;
      ctx.imageSmoothingEnabled = false;
      buildBackground();
      buildAsh();
      buildThumbs();
    }

    const mobile = vw <= 720;
    const tablet = vw <= 1020;
    const groundY = mobile ? Math.round(H * 0.615) : Math.round(H * 0.735);
    const heroScale = mobile ? 0.91 : tablet ? 1.08 : 1.3;
    const enemyScale = mobile ? 0.78 : tablet ? 0.95 : 1.06;

    layout = {
      mobile,
      groundY,
      heroX: Math.round(W * (mobile ? 0.31 : tablet ? 0.38 : 0.395)),
      heroY: groundY,
      heroScale,
      enemyX: Math.round(W * (mobile ? 0.73 : tablet ? 0.68 : 0.665)),
      enemyY: groundY + (mobile ? 1 : 2),
      enemyScale,
    };
    canvas.style.width = vw + "px";
    canvas.style.height = vh + "px";
  }

  // ── Background painting ────────────────────────────────────────────────
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildBackground() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const b = c.getContext("2d");
    b.imageSmoothingEnabled = false;
    const rng = seeded(271828);

    const horizon = Math.round(H * 0.735);
    const sky = b.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#07070d");
    sky.addColorStop(0.35, "#0e0d18");
    sky.addColorStop(0.67, "#1d1420");
    sky.addColorStop(0.86, "#321c26");
    sky.addColorStop(1, "#17121a");
    b.fillStyle = sky;
    b.fillRect(0, 0, W, horizon + 2);

    // subtle banding keeps the gradient feeling hand-painted
    for (let y = 0; y < horizon; y += 5) {
      b.fillStyle = y % 15 === 0 ? "rgba(255, 185, 130, 0.013)" : "rgba(0, 0, 0, 0.055)";
      b.fillRect(0, y, W, 1);
    }

    // deep red glow behind the ruined altar
    const haze = b.createRadialGradient(W * 0.51, H * 0.56, 2, W * 0.51, H * 0.56, W * 0.37);
    haze.addColorStop(0, "rgba(103, 42, 46, 0.2)");
    haze.addColorStop(0.55, "rgba(71, 31, 43, 0.08)");
    haze.addColorStop(1, "transparent");
    b.fillStyle = haze;
    b.fillRect(0, 0, W, horizon);

    // stars
    const starColors = ["#c9c7d2", "#f2dfb4", "#9aabc2", "#e8d9c4"];
    for (let i = 0; i < Math.max(46, Math.round(W * 0.2)); i++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * horizon * 0.72);
      const size = rng() > 0.89 ? 2 : 1;
      b.globalAlpha = rand(0.15, 0.72);
      b.fillStyle = starColors[Math.floor(rng() * starColors.length)];
      b.fillRect(x, y, size, size);
      if (size === 2 && rng() > 0.5) {
        b.globalAlpha *= 0.4;
        b.fillRect(x - 1, y, 4, 1);
        b.fillRect(x, y - 1, 1, 4);
      }
    }
    b.globalAlpha = 1;

    // moon & corona
    const mx = W * 0.55;
    const my = H * 0.275;
    const mr = Math.max(12, W * 0.097);
    const corona = b.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.2);
    corona.addColorStop(0, "rgba(250, 226, 173, 0.25)");
    corona.addColorStop(0.2, "rgba(225, 185, 133, 0.11)");
    corona.addColorStop(0.56, "rgba(172, 115, 86, 0.045)");
    corona.addColorStop(1, "transparent");
    b.fillStyle = corona;
    b.fillRect(mx - mr * 4.2, my - mr * 4.2, mr * 8.4, mr * 8.4);

    b.save();
    b.beginPath();
    b.arc(mx, my, mr, 0, TAU);
    b.clip();
    b.fillStyle = "#ddd1b4";
    b.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    b.fillStyle = "#c9bca0";
    b.fillRect(mx + mr * 0.25, my - mr, mr, mr * 2);
    b.fillStyle = "#b7a88d";
    b.globalAlpha = 0.55;
    const craters = [
      [-0.32, -0.25, 0.23, 0.18],
      [0.22, 0.1, 0.31, 0.22],
      [-0.08, 0.38, 0.18, 0.12],
      [0.38, -0.35, 0.12, 0.14],
      [-0.52, 0.29, 0.1, 0.15],
    ];
    craters.forEach(([x, y, w, h]) => {
      b.fillRect(mx + x * mr, my + y * mr, w * mr, h * mr);
    });
    b.globalAlpha = 1;
    b.restore();

    // torn cloud bands across the moon
    for (let i = 0; i < 7; i++) {
      const cy = my - mr * 1.6 + i * mr * 0.52 + rng() * 5;
      const cw = mr * rand(2.2, 4.8);
      const cx = mx - cw * rand(0.35, 0.66);
      b.globalAlpha = rand(0.1, 0.24);
      b.fillStyle = i % 2 ? "#160f1b" : "#38212c";
      b.fillRect(cx, cy, cw, rand(1, 2.6));
      b.fillRect(cx + cw * 0.18, cy - 1, cw * 0.4, 1);
    }
    b.globalAlpha = 1;

    // far mountain ridge
    b.fillStyle = "#0c0a12";
    b.beginPath();
    b.moveTo(0, horizon);
    const ridge = [
      [0, 0.68],
      [0.08, 0.5],
      [0.13, 0.6],
      [0.22, 0.42],
      [0.3, 0.59],
      [0.38, 0.48],
      [0.47, 0.61],
      [0.55, 0.45],
      [0.64, 0.61],
      [0.72, 0.4],
      [0.83, 0.57],
      [0.92, 0.47],
      [1, 0.67],
    ];
    ridge.forEach(([x, y]) => b.lineTo(x * W, H * y));
    b.lineTo(W, horizon);
    b.closePath();
    b.fill();

    // distant city spires
    b.fillStyle = "#100d17";
    const spires = [
      [0.12, 34],
      [0.18, 22],
      [0.23, 40],
      [0.31, 18],
      [0.62, 31],
      [0.69, 20],
      [0.75, 38],
      [0.88, 25],
      [0.93, 36],
    ];
    spires.forEach(([x, h], i) => {
      const sx = x * W;
      const base = horizon - 5;
      b.fillRect(sx, base - h, 3, h);
      b.fillRect(sx - 2, base - h + 4, 7, 2);
      if (i % 2) b.fillRect(sx + 1, base - h * 1.22, 1, h * 0.25);
      b.globalAlpha = 0.38;
      b.fillStyle = "#c47b57";
      b.fillRect(sx + 1, base - h + 7, 1, 2);
      b.fillStyle = "#100d17";
      b.globalAlpha = 1;
    });

    // grand ruined cathedral, far centre
    drawCathedral(b, W * 0.52, horizon + 2, W * 0.21, H * 0.37);
    // broken abbey walls framing the arena
    drawRuinedArch(b, W * 0.075, horizon + 2, W * 0.18, H * 0.38, rng);
    drawRuinedArch(b, W * 0.945, horizon + 2, W * 0.19, H * 0.34, rng, true);

    // banners / candle pylons
    drawBanner(b, W * 0.095, horizon * 0.38, W * 0.052, H * 0.22, 0);
    drawBanner(b, W * 0.898, horizon * 0.43, W * 0.045, H * 0.18, 1);

    // ground
    const groundTop = horizon - 3;
    const floor = b.createLinearGradient(0, groundTop, 0, H);
    floor.addColorStop(0, "#1b151d");
    floor.addColorStop(0.35, "#151117");
    floor.addColorStop(1, "#0b090e");
    b.fillStyle = floor;
    b.fillRect(0, groundTop, W, H - groundTop);

    // pale rim where moonlight touches the ruin floor
    b.fillStyle = "rgba(208, 175, 133, 0.18)";
    b.fillRect(0, groundTop, W, 1);
    b.fillStyle = "rgba(208, 175, 133, 0.055)";
    b.fillRect(0, groundTop + 1, W, 1);

    // stone slabs & perspective tiles
    for (let row = 0; row < 8; row++) {
      const y = groundTop + 4 + row * (H - groundTop) * 0.15;
      const gap = (H - groundTop) * 0.15;
      b.fillStyle = "rgba(110, 87, 82, 0.13)";
      b.fillRect(0, Math.round(y), W, 1);
      const count = 8 + row * 5;
      const off = row % 2 ? 0.5 : 0;
      for (let i = 0; i < count; i++) {
        const x = ((i + off) / count) * W;
        b.fillStyle = "rgba(5, 4, 8, 0.32)";
        b.fillRect(Math.round(x), Math.round(y - gap * 0.75), 1, Math.round(gap));
      }
      if (row < 4) {
        for (let i = 0; i < 3; i++) {
          const x = rng() * W;
          b.fillStyle = "rgba(183, 145, 112, 0.08)";
          b.fillRect(x, y, rand(5, 17), 1);
        }
      }
    }

    // rubble / cracks
    b.strokeStyle = "rgba(3, 3, 6, 0.6)";
    b.lineWidth = 1;
    for (let i = 0; i < 11; i++) {
      let x = rng() * W;
      let y = groundTop + rng() * (H - groundTop);
      b.beginPath();
      b.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += rand(-6, 6);
        y += rand(1, 4);
        b.lineTo(x, y);
      }
      b.stroke();
    }

    // foreground columns / gravestones framing the hero
    drawForeground(b, rng, horizon);

    bgCanvas = c;
  }

  function drawCathedral(b, cx, base, width, height) {
    const left = cx - width / 2;
    b.fillStyle = "#11101a";
    b.fillRect(left + width * 0.19, base - height * 0.63, width * 0.62, height * 0.63);
    b.fillRect(left + width * 0.1, base - height * 0.48, width * 0.8, height * 0.48);
    // central spire
    b.beginPath();
    b.moveTo(cx - width * 0.14, base - height * 0.55);
    b.lineTo(cx, base - height * 1.02);
    b.lineTo(cx + width * 0.14, base - height * 0.55);
    b.closePath();
    b.fill();
    b.fillRect(cx - 2, base - height * 1.12, 4, height * 0.18);
    // broken top
    b.clearRect(cx - 1, base - height * 1.12, 2, 8);
    // side towers
    b.fillRect(left + width * 0.04, base - height * 0.7, width * 0.16, height * 0.7);
    b.fillRect(left + width * 0.8, base - height * 0.66, width * 0.14, height * 0.66);
    b.beginPath();
    b.moveTo(left + width * 0.02, base - height * 0.7);
    b.lineTo(left + width * 0.12, base - height * 0.94);
    b.lineTo(left + width * 0.22, base - height * 0.7);
    b.closePath();
    b.fill();
    // buttresses
    for (let i = 0; i < 4; i++) {
      const x = left + width * (0.2 + i * 0.2);
      b.fillRect(x, base - height * 0.48, 3, height * 0.48);
      b.fillStyle = "#1b1721";
      b.fillRect(x - 1, base - height * 0.48, 1, height * 0.48);
      b.fillStyle = "#11101a";
    }
    // rose window
    b.fillStyle = "#2b1b29";
    b.fillRect(cx - width * 0.075, base - height * 0.53, width * 0.15, width * 0.15);
    b.fillStyle = "#7f4038";
    b.globalAlpha = 0.4;
    b.fillRect(cx - width * 0.045, base - height * 0.505, width * 0.09, width * 0.09);
    b.globalAlpha = 1;
    b.fillStyle = "#0d0c14";
    b.fillRect(cx - 1, base - height * 0.51, 2, width * 0.12);
    b.fillRect(cx - width * 0.06, base - height * 0.465, width * 0.12, 2);
  }

  function drawRuinedArch(b, x, base, width, height, rng, flip = false) {
    const dir = flip ? -1 : 1;
    b.fillStyle = "#17131c";
    // outer piers
    const pierW = width * 0.17;
    b.fillRect(x, base - height * 0.72, pierW, height * 0.72);
    b.fillRect(x + dir * width * 0.72, base - height * 0.62, pierW, height * 0.62);
    // pointed arch remains
    b.beginPath();
    b.moveTo(x + pierW * 0.5, base - height * 0.66);
    b.quadraticCurveTo(x + width * 0.25, base - height * 1.04, x + width * 0.52, base - height * 0.65);
    b.lineTo(x + width * 0.52, base - height * 0.58);
    b.quadraticCurveTo(x + width * 0.24, base - height * 0.94, x + pierW * 0.5, base - height * 0.58);
    b.closePath();
    b.fill();
    // ragged crown
    b.fillStyle = "#211a24";
    b.fillRect(x, base - height * 0.73, pierW, 2);
    b.fillRect(x + dir * width * 0.72, base - height * 0.63, pierW, 2);
    // brick courses
    for (let i = 0; i < 9; i++) {
      const y = base - height * (0.08 + i * 0.073);
      b.fillStyle = i % 2 ? "rgba(73, 54, 61, 0.22)" : "rgba(4, 4, 8, 0.25)";
      b.fillRect(x, Math.round(y), pierW, 1);
      b.fillRect(x + dir * width * 0.72, Math.round(y), pierW, 1);
    }
    // hanging vines
    b.fillStyle = "rgba(42, 57, 46, 0.41)";
    for (let i = 0; i < 7; i++) {
      const vx = x + rng() * width;
      b.fillRect(vx, base - height * rand(0.42, 0.73), 1, rand(5, 22));
    }
    // crenellations / broken teeth
    b.fillStyle = "#0e0c13";
    for (let i = 0; i < 5; i++) {
      if (rng() > 0.42) b.fillRect(x + dir * width * 0.74 + i * 3, base - height * 0.68, 2, 8);
    }
  }

  function drawBanner(b, x, y, width, height, variant) {
    b.fillStyle = "#0c0a10";
    b.fillRect(x - 2, y - 3, width + 4, 4);
    b.fillRect(x + width * 0.45, y, 2, height + 7);
    b.fillStyle = variant ? "#5f2029" : "#74252d";
    b.beginPath();
    b.moveTo(x, y + 2);
    b.lineTo(x + width, y + 2);
    b.lineTo(x + width, y + height * 0.82);
    b.lineTo(x + width * 0.75, y + height);
    b.lineTo(x + width * 0.5, y + height * 0.85);
    b.lineTo(x + width * 0.25, y + height);
    b.lineTo(x, y + height * 0.82);
    b.closePath();
    b.fill();
    b.fillStyle = "rgba(222, 173, 101, 0.35)";
    b.fillRect(x + width * 0.47, y + height * 0.28, width * 0.06, height * 0.24);
    b.fillRect(x + width * 0.37, y + height * 0.35, width * 0.26, height * 0.04);
    b.fillStyle = "rgba(43, 13, 20, 0.48)";
    b.fillRect(x + width * 0.12, y + height * 0.4, 1, height * 0.4);
  }

  function drawForeground(b, rng, horizon) {
    // left ruined plinth and spear-like railing
    b.fillStyle = "#0b090f";
    b.fillRect(W * 0.008, horizon - H * 0.15, W * 0.048, H * 0.15);
    b.fillRect(W * 0.014, horizon - H * 0.18, W * 0.036, H * 0.035);
    b.fillStyle = "#19131b";
    b.fillRect(W * 0.008, horizon - H * 0.15, W * 0.048, 1);
    b.fillStyle = "#0d0b11";
    b.fillRect(W * 0.034, horizon - H * 0.25, 2, H * 0.1);
    b.beginPath();
    b.moveTo(W * 0.035, horizon - H * 0.25);
    b.lineTo(W * 0.029, horizon - H * 0.21);
    b.lineTo(W * 0.041, horizon - H * 0.21);
    b.closePath();
    b.fill();

    // gravestones at the edges
    const stones = [
      [W * 0.065, 7, 13],
      [W * 0.13, 5, 8],
      [W * 0.855, 8, 14],
      [W * 0.95, 5, 9],
    ];
    stones.forEach(([sx, sw, sh], i) => {
      b.fillStyle = "#0c0a10";
      b.fillRect(sx, horizon - sh / 2, sw, sh);
      b.fillStyle = "#221b22";
      b.fillRect(sx, horizon - sh / 2, sw, 1);
      b.fillStyle = "rgba(126, 96, 78, 0.17)";
      b.fillRect(sx + 2, horizon - sh / 2 + 3, 1, sh - 4);
      if (i % 2 === 0) {
        b.fillRect(sx + sw / 2 - 1, horizon - sh / 2 - 2, 1, 3);
        b.fillRect(sx + sw / 2 - 2, horizon - sh / 2 - 1, 3, 1);
      }
    });

    // grass tufts
    b.fillStyle = "rgba(49, 48, 42, 0.55)";
    for (let i = 0; i < 30; i++) {
      const x = rng() * W;
      const y = horizon + rng() * (H - horizon);
      b.fillRect(x, y, 1, rand(2, 6));
    }

    // broken foreground sword in the ground (far left)
    b.strokeStyle = "#18131b";
    b.lineWidth = 2;
    b.beginPath();
    b.moveTo(W * 0.052, horizon + 7);
    b.lineTo(W * 0.037, horizon - 11);
    b.stroke();
    b.fillStyle = "#2d242a";
    b.fillRect(W * 0.033, horizon - 13, 4, 2);
    b.fillRect(W * 0.034, horizon - 15, 2, 3);
  }

  function buildAsh() {
    state.ash = Array.from({ length: Math.max(28, Math.round(W * 0.16)) }, () => ({
      x: rand(0, W),
      y: rand(0, H),
      vx: rand(-2.5, 2.5),
      vy: rand(-8, -2),
      size: Math.random() > 0.86 ? 2 : 1,
      alpha: rand(0.15, 0.55),
      phase: rand(0, TAU),
    }));
  }

  // ── Pixel primitives ────────────────────────────────────────────────────
  function P(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function linePixels(c, x0, y0, x1, y1, width, color) {
    x0 = Math.round(x0);
    x1 = Math.round(x1);
    y0 = Math.round(y0);
    y1 = Math.round(y1);
    width = Math.max(1, Math.round(width));
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    const half = Math.floor(width / 2);
    c.fillStyle = color;
    for (let guard = 0; guard < 400; guard++) {
      c.fillRect(x0 - half, y0 - half, width, width);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  function ellipsePixels(c, color, cx, cy, rx, ry, alpha = 1) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    const steps = Math.max(16, Math.round(rx * 8));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU;
      const x = Math.round(cx + Math.cos(a) * rx);
      const y = Math.round(cy + Math.sin(a) * ry);
      c.fillRect(x, y, 1, 1);
    }
    c.restore();
  }

  // ── Hero posing ────────────────────────────────────────────────────────
  const SWORD_LENGTHS = [36, 41, 47, 54, 61];

  function getHeroPose(stage, time, anim) {
    const swordLength = SWORD_LENGTHS[stage];
    const pose = {
      bob: Math.sin(time * 2.15) * 0.7,
      lift: 0,
      lean: 0,
      handX: 14,
      handY: -35,
      swordAngle: -0.92,
      capeSwing: Math.sin(time * 1.7) * 1.4,
      glow: 0.35 + Math.sin(time * 2.4) * 0.1,
      crouch: 0,
      headTilt: 0,
      spread: 1,
    };
    if (stage >= 3) pose.spread = 1 + Math.sin(time * 1.25) * 0.045;
    if (stage === 4) pose.glow = 0.58 + Math.sin(time * 2.7) * 0.14;
    const a = anim || { type: "idle", t: 0, dur: 0 };
    const p = clamp(a.t / Math.max(0.001, a.dur || 1));

    if (a.type === "basic") {
      if (p < 0.28) {
        const k = easeOut(p / 0.28);
        pose.handX = lerp(14, 7, k);
        pose.handY = lerp(-35, -50, k);
        pose.swordAngle = lerp(-0.92, -2.38, k);
        pose.lean = lerp(0, -1.7, k);
        pose.bob = lerp(0, 1.2, k);
        pose.capeSwing = lerp(0, -3, k);
      } else if (p < 0.53) {
        const k = easeIn((p - 0.28) / 0.25);
        pose.handX = lerp(7, 21, k);
        pose.handY = lerp(-50, -36, k);
        pose.swordAngle = lerp(-2.38, 0.62, k);
        pose.lean = lerp(-1.7, 3.3, k);
        pose.capeSwing = lerp(-3, 5, k);
      } else if (p < 0.7) {
        pose.handX = 21;
        pose.handY = -36;
        pose.swordAngle = 0.62;
        pose.lean = 3.3;
        pose.capeSwing = 5;
      } else {
        const k = easeInOut((p - 0.7) / 0.3);
        pose.handX = lerp(21, 14, k);
        pose.handY = lerp(-36, -35, k);
        pose.swordAngle = lerp(0.62, -0.92, k);
        pose.lean = lerp(3.3, 0, k);
        pose.capeSwing = lerp(5, 0, k);
      }
    } else if (a.type === "special") {
      if (p < 0.26) {
        const k = easeOut(p / 0.26);
        pose.handX = lerp(14, 11, k);
        pose.handY = lerp(-35, -51, k);
        pose.swordAngle = lerp(-0.92, -1.57, k);
        pose.lift = lerp(0, -3.8, k);
        pose.lean = lerp(0, -1.2, k);
        pose.capeSwing = lerp(0, -4, k);
        pose.glow = lerp(0.35, 1, k);
      } else if (p < 0.7) {
        pose.handX = 11;
        pose.handY = -53;
        pose.swordAngle = -1.57;
        pose.lift = -5.5 + Math.sin(time * 7) * 0.6;
        pose.lean = -1.2;
        pose.capeSwing = -5;
        pose.glow = 1;
      } else {
        const k = easeInOut((p - 0.7) / 0.3);
        pose.handX = lerp(11, 14, k);
        pose.handY = lerp(-53, -35, k);
        pose.swordAngle = lerp(-1.57, -0.92, k);
        pose.lift = lerp(-5.5, 0, k);
        pose.lean = lerp(-1.2, 0, k);
        pose.capeSwing = lerp(-5, 0, k);
        pose.glow = lerp(1, 0.35, k);
      }
    } else if (a.type === "ultimate") {
      if (p < 0.14) {
        const k = easeIn(p / 0.14);
        pose.handX = lerp(14, 16, k);
        pose.handY = lerp(-35, -28, k);
        pose.swordAngle = lerp(-0.92, 1.08, k);
        pose.crouch = 2 * k;
        pose.lean = lerp(0, -2.2, k);
        pose.bob = 2 * k;
        pose.glow = lerp(0.35, 0.8, k);
      } else if (p < 0.37) {
        const k = easeOut((p - 0.14) / 0.23);
        pose.handX = lerp(16, 6, k);
        pose.handY = lerp(-28, -51, k);
        pose.swordAngle = lerp(1.08, -2.42, k);
        pose.lift = lerp(0, 13, k);
        pose.lean = lerp(-2.2, -2.8, k);
        pose.capeSwing = lerp(0, -7, k);
        pose.glow = 1;
      } else if (p < 0.54) {
        const k = easeIn((p - 0.37) / 0.17);
        pose.handX = lerp(6, 23, k);
        pose.handY = lerp(-51, -35, k);
        pose.swordAngle = lerp(-2.42, 0.72, k);
        pose.lift = 13;
        pose.lean = lerp(-2.8, 4.2, k);
        pose.capeSwing = lerp(-7, 8, k);
        pose.glow = 1;
      } else if (p < 0.7) {
        pose.handX = 23;
        pose.handY = -35;
        pose.swordAngle = 0.72;
        pose.lift = 13;
        pose.lean = 4.2;
        pose.capeSwing = 8;
        pose.glow = 1;
      } else if (p < 0.87) {
        const k = easeInOut((p - 0.7) / 0.17);
        pose.handX = lerp(23, 10, k);
        pose.handY = lerp(-35, -54, k);
        pose.swordAngle = lerp(0.72, -1.62, k);
        pose.lift = lerp(13, 2, k);
        pose.lean = lerp(4.2, -1, k);
        pose.capeSwing = lerp(8, -4, k);
        pose.glow = 1;
      } else {
        const k = easeInOut((p - 0.87) / 0.13);
        pose.handX = lerp(10, 15, k);
        pose.handY = lerp(-54, -43, k);
        pose.swordAngle = lerp(-1.62, 1.25, k);
        pose.lift = lerp(2, 0, k);
        pose.lean = lerp(-1, 0, k);
        pose.capeSwing = lerp(-4, 0, k);
        pose.glow = lerp(1, 0.45, k);
      }
    } else if (a.type === "victory") {
      if (p < 0.28) {
        const k = easeOut(p / 0.28);
        pose.handX = lerp(14, 17, k);
        pose.handY = lerp(-35, -swordLength * 0.93, k);
        pose.swordAngle = lerp(-0.92, 1.49, k);
        pose.lean = lerp(0, 1.2, k);
        pose.glow = lerp(0.35, 0.8, k);
      } else if (p < 0.62) {
        const k = easeInOut((p - 0.28) / 0.34);
        pose.handX = lerp(17, 11, k);
        pose.handY = lerp(-swordLength * 0.93, -54, k);
        pose.swordAngle = lerp(1.49, -1.57, k);
        pose.lean = lerp(1.2, -1.8, k);
        pose.lift = lerp(0, -2.2, k);
        pose.capeSwing = lerp(0, -4, k);
        pose.glow = 1;
        pose.headTilt = -1;
      } else {
        pose.handX = 11 + Math.sin(time * 1.4) * 0.5;
        pose.handY = -54;
        pose.swordAngle = -1.57;
        pose.lean = -1.8;
        pose.lift = -2.2 + Math.sin(time * 2.1) * 0.5;
        pose.capeSwing = -4 + Math.sin(time * 2.2) * 1.5;
        pose.glow = 1;
        pose.headTilt = -1;
      }
    } else if (a.type === "evolve") {
      const pulse = Math.sin(clamp(p) * Math.PI);
      pose.handX = lerp(14, 10, pulse);
      pose.handY = lerp(-35, -56, pulse);
      pose.swordAngle = lerp(-0.92, -1.57, pulse);
      pose.lift = -5 * pulse + Math.sin(time * 8) * 0.5;
      pose.glow = 1;
      pose.capeSwing = -5 * pulse;
      pose.spread = 1 + pulse * 0.3;
    } else if (a.type === "defeat") {
      pose.handX = 19;
      pose.handY = -24;
      pose.swordAngle = 1.35;
      pose.lean = -2;
      pose.bob = 4;
      pose.headTilt = 2;
      pose.glow = 0.12;
      pose.capeSwing = 3;
    } else {
      // idle
      pose.bob = Math.sin(time * 2.15) * 0.7;
    }
    return pose;
  }

  function drawHero(c, x, y, scale, stage, time, anim, opts = {}) {
    const pose = getHeroPose(stage, time, anim);
    const pal = PALETTES[stage];

    // grounded shadow
    c.save();
    c.globalAlpha = 0.34;
    c.fillStyle = "#020205";
    c.beginPath();
    c.ellipse(
      x + 2 * scale,
      y + 1,
      (22 - Math.max(0, -pose.lift) * 0.55) * scale,
      (4.2 + Math.max(0, -pose.lift) * 0.2) * scale,
      0,
      0,
      TAU
    );
    c.fill();
    c.restore();

    if (opts.aura !== false) {
      const auraY = y - 40 * scale - pose.lift * scale;
      const radius = (36 + stage * 7) * scale * pose.spread;
      const aura = c.createRadialGradient(x, auraY, 2, x, auraY, radius);
      const strength = 0.3 + stage * 0.1;
      aura.addColorStop(0, `rgba(255, 190, 109, ${0.13 * strength})`);
      aura.addColorStop(0.45, pal.aura);
      aura.addColorStop(1, "transparent");
      c.fillStyle = aura;
      c.fillRect(x - radius, auraY - radius, radius * 2, radius * 2);
    }

    c.save();
    c.translate(Math.round(x + pose.lean * scale), Math.round(y - pose.lift * scale + pose.bob * scale));
    c.scale(scale, scale);
    c.imageSmoothingEnabled = false;

    if (stage >= 3) drawWings(c, pal, stage, time, pose);
    drawCape(c, pal, stage, time, pose);
    drawBackArm(c, pal, stage, pose);
    drawLegs(c, pal, stage, pose);
    drawTorso(c, pal, stage, time, pose);
    drawHead(c, pal, stage, time, pose);
    drawHalo(c, pal, stage, time, pose);
    drawFrontArm(c, pal, stage, pose);
    drawSword(c, pal, stage, time, pose);

    if (stage >= 1 && pose.glow > 0.4) {
      const glowSize = (stage + 1) * 4;
      const gx = pose.handX + Math.cos(pose.swordAngle) * SWORD_LENGTHS[stage] * 0.58;
      const gy = pose.handY + Math.sin(pose.swordAngle) * SWORD_LENGTHS[stage] * 0.58;
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, glowSize);
      g.addColorStop(0, `rgba(255, 205, 112, ${0.1 + pose.glow * 0.11})`);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(gx - glowSize, gy - glowSize, glowSize * 2, glowSize * 2);
      c.restore();
    }

    c.restore();
  }

  function drawCape(c, pal, stage, time, pose) {
    const bottom = stage >= 4 ? -2 : stage >= 2 ? -7 : -11;
    const sway = pose.capeSwing;
    for (let y = -56; y <= bottom; y++) {
      const q = (y + 56) / (bottom + 56);
      const flutter = Math.sin(time * 2.25 + q * 4.4) * q * 2.7;
      const left = Math.round(-10 - q * (14 + stage * 2.6) + flutter + sway * q * 0.95);
      const right = Math.round(1 + q * 3);
      P(c, pal.outline, left - 1, y, right - left + 2, 1);
      P(c, q > 0.73 ? pal.capeDark : pal.cape, left, y, right - left, 1);
      // moonlit edge and inner fold
      P(c, q > 0.52 ? pal.capeLight : pal.capeDark, left + 1, y, 1, 1);
      if (y % 9 < 2 && y > -49) {
        P(c, pal.capeLight, left + 3, y, Math.max(2, right - left - 5), 1);
      }
    }

    // ragged tails at the hem, caught in the updraft
    const tails = stage >= 3 ? 5 : 4;
    for (let i = 0; i < tails; i++) {
      const tx = -17 - i * 3.2 + Math.sin(time * 2 + i) * 1.8;
      const th = 5 + i * 2.4;
      P(c, pal.outline, tx - 1, bottom, 4, th);
      P(c, pal.capeDark, tx, bottom, 3, th - 1);
      P(c, pal.capeLight, tx, bottom, 1, 2);
    }

    // long silver ponytail, tied with the same crimson ribbon
    const tailSway = Math.sin(time * 1.75 + 1.2) * 2.2 + pose.capeSwing * 0.3;
    for (let y = -61; y <= -34; y++) {
      const q = (y + 61) / 27;
      const tx = Math.round(-14 - q * 5 + Math.sin(time * 2 + q * 4) * q * 2 + tailSway * q);
      const tw = Math.round(5 - q * 2);
      P(c, pal.outline, tx - 1, y, tw + 2, 1);
      P(c, q > 0.55 ? pal.hairShade : pal.hair, tx, y, tw, 1);
      if (y % 6 === 0) P(c, pal.hairLight, tx + 1, y, 1, 1);
    }
    P(c, pal.cape, -17, -62, 7, 2);
    P(c, pal.capeLight, -16, -61, 5, 1);
    P(c, pal.goldLight, -16, -59, 3, 1);

    // shoulder mantle
    P(c, pal.outline, -14, -59, 28, 7);
    P(c, stage >= 3 ? pal.armorLight : pal.armorDark, -13, -58, 26, 5);
    P(c, pal.gold, -13, -54, 25, 1);
    if (stage >= 3) {
      P(c, pal.armorLight, -12, -57, 22, 1);
      P(c, pal.cape, -13, -53, 5, 3);
    }

    // the crimson scarf that survives every evolution
    P(c, pal.outline, -8, -58, 9, 4);
    P(c, pal.capeLight, -7, -57, 7, 2);
    const scarfSway = Math.sin(time * 2.1) * 1.5;
    linePixels(c, -8, -57, -20 + scarfSway, -48, 4, pal.outline);
    linePixels(c, -8, -57, -20 + scarfSway, -48, 2, pal.cape);
    linePixels(c, -20 + scarfSway, -48, -26 + scarfSway * 1.3, -36, 4, pal.outline);
    linePixels(c, -20 + scarfSway, -48, -26 + scarfSway * 1.3, -36, 2, pal.capeLight);
    P(c, pal.cape, -27 + scarfSway * 1.3, -35, 3, 3);
  }

  function drawWings(c, pal, stage, time, pose) {
    const sets = stage === 3 ? 2 : stage === 4 ? 4 : 6;
    const baseX = -1;
    const baseY = -54;
    const light = stage === 4 || stage === 3;
    for (let i = 0; i < sets; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const flap = Math.sin(time * 1.55 + i * 0.85) * 0.05 + pose.spread * 0.03;
      const len = (stage === 3 ? 13 : 16 + tier * 7) * pose.spread;
      const angle =
        side < 0
          ? Math.PI - 0.42 + tier * 0.27 + flap
          : -0.42 - tier * 0.25 - flap;
      c.save();
      c.translate(baseX, baseY - tier * 3);
      c.rotate(angle);
      c.globalAlpha = light ? 0.72 : 0.78;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(len * 0.35, -6, len, -3 - tier);
      c.lineTo(len * 0.83, 2);
      c.lineTo(len * 0.5, 1);
      c.quadraticCurveTo(len * 0.22, 5, 0, 4);
      c.closePath();
      c.fillStyle = light
        ? stage === 4
          ? "rgba(255, 228, 163, 0.34)"
          : "rgba(255, 219, 161, 0.24)"
        : "rgba(150, 31, 47, 0.42)";
      c.fill();
      c.strokeStyle = light ? "rgba(255, 238, 188, 0.62)" : "rgba(234, 166, 83, 0.54)";
      c.lineWidth = 0.8;
      c.stroke();
      // feather ribs
      c.strokeStyle = light ? "rgba(255, 245, 205, 0.48)" : "rgba(255, 140, 66, 0.34)";
      c.beginPath();
      c.moveTo(3, 1);
      c.lineTo(len * 0.8, -2);
      c.stroke();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function drawBackArm(c, pal, stage, pose) {
    P(c, pal.outline, -15, -53, 8, 8);
    P(c, pal.armorDark, -14, -52, 6, 6);
    P(c, pal.armorLight, -14, -51, 3, 1);
    // lower arm rests near the hip
    linePixels(c, -12, -47, -10, -35, 5, pal.outline);
    linePixels(c, -12, -47, -10, -35, 3, pal.armorDark);
    P(c, pal.skinShade, -12, -35, 3, 3);
  }

  function drawLegs(c, pal, stage, pose) {
    // back leg
    P(c, pal.outline, -10, -24, 9, 24);
    P(c, pal.armorDark, -9, -23, 7, 17);
    P(c, pal.armor, -9, -22, 5, 12);
    P(c, pal.armorLight, -8, -22, 2, 7);
    P(c, pal.outline, -11, -9, 10, 9);
    P(c, pal.leather, -10, -8, 8, 6);
    P(c, pal.gold, -10, -3, 8, 1);
    // front leg
    P(c, pal.outline, 2, -24, 9, 24);
    P(c, pal.armorDark, 3, -23, 7, 17);
    P(c, pal.armor, 3, -22, 6, 12);
    P(c, pal.armorLight, 6, -22, 2, 7);
    P(c, pal.outline, 2, -9, 11, 9);
    P(c, pal.leather, 3, -8, 9, 6);
    P(c, pal.gold, 3, -3, 9, 1);
    P(c, pal.armorLight, 4, -8, 7, 1);
    if (stage >= 1) {
      P(c, pal.steel, -9, -17, 5, 2);
      P(c, pal.steel, 3, -17, 6, 2);
      P(c, pal.gold, -2, -15, 4, 1);
    }
    if (stage >= 3) {
      P(c, pal.gold, -10, -10, 8, 1);
      P(c, pal.gold, 3, -10, 9, 1);
      P(c, pal.armorLight, 4, -7, 7, 1);
    }

    // hip plates
    P(c, pal.outline, -13, -34, 8, 12);
    P(c, pal.armorDark, -12, -33, 7, 10);
    P(c, pal.armorLight, -12, -33, 6, 2);
    P(c, pal.outline, 6, -34, 8, 12);
    P(c, pal.armor, 7, -33, 6, 10);
    P(c, pal.gold, 7, -24, 6, 1);

    // central tabard
    P(c, pal.outline, -6, -35, 12, stage >= 3 ? 25 : 22);
    P(c, pal.capeDark, -5, -34, 10, stage >= 3 ? 23 : 20);
    P(c, pal.cape, -4, -34, 8, stage >= 3 ? 21 : 18);
    P(c, pal.gold, -4, -15, 8, 1);
    P(c, pal.goldLight, -1, -33, 2, 5);
    if (stage >= 3) {
      P(c, pal.gold, -4, -12, 8, 1);
      P(c, pal.capeLight, -2, -10, 4, 4);
    }
  }

  function drawTorso(c, pal, stage, time, pose) {
    // tapered cuirass silhouette — broad at the shoulders, narrow at the waist
    P(c, pal.outline, -10, -58, 21, 6);
    P(c, pal.outline, -9, -53, 19, 14);
    P(c, pal.outline, -7, -40, 15, 8);
    P(c, pal.outline, -6, -33, 13, 4);
    P(c, pal.armorDark, -9, -57, 19, 5);
    P(c, pal.armor, -8, -53, 17, 13);
    P(c, pal.armor, -6, -40, 13, 8);
    P(c, pal.armorDark, -6, -33, 13, 3);
    // sculpted breastplate
    P(c, pal.armorLight, -7, -52, 13, 2);
    P(c, pal.armorLight, -8, -48, 3, 7);
    P(c, pal.armorDark, -5, -42, 11, 1);
    P(c, pal.armorDark, -6, -36, 13, 1);
    P(c, pal.armorLight, 5, -40, 2, 6);

    // collar & gorget
    P(c, pal.outline, -6, -60, 14, 5);
    P(c, stage >= 3 ? pal.goldLight : pal.armorLight, -5, -59, 12, 2);
    P(c, pal.gold, -5, -57, 12, 1);
    P(c, pal.cape, -3, -56, 8, 2);

    // belt
    P(c, pal.outline, -8, -34, 16, 5);
    P(c, pal.leather, -7, -33, 14, 3);
    P(c, pal.gold, -7, -33, 14, 1);
    P(c, pal.steel, -2, -32, 4, 2);
    P(c, pal.gem, -1, -32, 1, 1);

    // chest sigil — the same eclipse mark in every form
    P(c, pal.outline, -3, -51, 7, 7);
    P(c, pal.gold, -2, -50, 5, 5);
    P(c, pal.gem, -1, -49, 3, 3);
    P(c, pal.goldLight, 0, -48, 1, 1);
    if (stage >= 2) {
      P(c, pal.gold, -7, -48, 2, 1);
      P(c, pal.gold, 6, -48, 2, 1);
      P(c, pal.gold, 0, -53, 1, 1);
    }

    if (stage >= 2) {
      P(c, pal.armorLight, -7, -45, 5, 1);
      P(c, pal.armorLight, 2, -45, 5, 1);
      P(c, pal.gold, -7, -31, 14, 1);
    }
    if (stage >= 3) {
      P(c, pal.armorLight, -9, -54, 2, 8);
      P(c, pal.armorLight, 8, -54, 2, 8);
      P(c, pal.goldLight, -8, -55, 17, 1);
      P(c, pal.gold, -5, -30, 10, 1);
    }
    if (stage === 4) {
      P(c, pal.armorDark, -8, -57, 17, 2);
      P(c, pal.goldLight, -1, -48, 2, 5);
      P(c, pal.gold, -10, -50, 2, 7);
      P(c, pal.gold, 9, -50, 2, 7);
      P(c, pal.gem, -9, -45, 1, 2);
      P(c, pal.gem, 10, -45, 1, 2);
    }

    // front pauldron, layered
    P(c, pal.outline, 8, -59, 12, 13);
    P(c, pal.armorDark, 9, -58, 10, 11);
    P(c, pal.armor, 9, -57, 9, 6);
    P(c, pal.armorLight, 9, -57, 7, 2);
    P(c, pal.gold, 9, -50, 10, 1);
    P(c, pal.outline, 18, -62, 3, 8);
    P(c, pal.goldLight, 18, -61, 2, 5);
    if (stage >= 2) {
      P(c, pal.outline, 19, -66, 2, 6);
      P(c, pal.gold, 19, -65, 1, 4);
      P(c, pal.outline, 22, -61, 2, 5);
      P(c, pal.gold, 22, -60, 1, 3);
    }
    if (stage >= 3) {
      P(c, pal.outline, 15, -56, 4, 4);
      P(c, pal.gem, 15, -55, 3, 2);
      P(c, pal.goldLight, 15, -55, 1, 1);
    }
    if (stage === 4) {
      P(c, pal.outline, 17, -64, 2, 9);
      P(c, pal.goldLight, 17, -63, 1, 7);
      P(c, pal.cape, 10, -49, 8, 2);
      P(c, pal.gold, 9, -46, 8, 1);
    }

    // back pauldron glimpse
    P(c, pal.outline, -16, -58, 6, 9);
    P(c, pal.armorDark, -15, -57, 4, 7);
    P(c, pal.gold, -15, -52, 4, 1);
    if (stage >= 3) P(c, pal.goldLight, -15, -57, 3, 1);
  }

  function drawHead(c, pal, stage, time, pose) {
    const hx = Math.round(pose.headTilt || 0);
    const strand = Math.sin(time * 1.9) * 0.8;

    // hair mass and long side lock, drawn behind the face
    P(c, pal.outline, -7 + hx, -83, 15, 4);
    P(c, pal.outline, -10 + hx, -81, 21, 4);
    P(c, pal.outline, -13 + hx, -78, 27, 7);
    P(c, pal.outline, -15 + hx, -72, 30, 16);
    P(c, pal.outline, -14 + hx, -57, 28, 3);
    P(c, pal.hairShade, -6 + hx, -82, 13, 3);
    P(c, pal.hairShade, -9 + hx, -80, 19, 4);
    P(c, pal.hairShade, -12 + hx, -77, 25, 7);
    P(c, pal.hairShade, -14 + hx, -71, 28, 16);
    P(c, pal.hairShade, -13 + hx, -57, 26, 2);
    P(c, pal.hair, -10 + hx, -78, 23, 10);
    P(c, pal.hair, -13 + hx, -70, 27, 15);
    P(c, pal.hairLight, -9 + hx, -79, 15, 2);
    P(c, pal.hairLight, -12 + hx, -71, 2, 11);
    P(c, pal.hairShade, -16 + hx, -69, 6, 16);
    P(c, pal.hair, -15 + hx, -69, 4, 13);
    P(c, pal.hairLight, -15 + hx, -68, 1, 10);
    P(c, pal.hairShade, -15 + hx, -55, 4, 4);
    P(c, pal.hair, -15 + hx, -56, 3, 2);
    // braid tip
    P(c, pal.hairShade, -14 + hx, -52, 3, 10 + Math.round(strand));
    P(c, pal.hair, -13 + hx, -51, 2, 8);
    P(c, pal.gold, -14 + hx, -45, 3, 2);
    P(c, pal.goldLight, -13 + hx, -44, 1, 1);

    // neck
    P(c, pal.skinShade, -3, -61, 7, 6);
    P(c, pal.outline, -4, -59, 9, 2);

    // face silhouette
    P(c, pal.outline, -10 + hx, -78, 22, 21);
    P(c, pal.skin, -9 + hx, -76, 20, 16);
    P(c, pal.skinShade, -9 + hx, -61, 20, 2);
    P(c, pal.skinShade, -10 + hx, -66, 2, 4);
    P(c, pal.skin, -9 + hx, -67, 1, 2);
    // tapered jaw
    P(c, pal.outline, -10 + hx, -61, 2, 4);
    P(c, pal.outline, 10 + hx, -61, 1, 4);
    P(c, pal.skin, 8 + hx, -60, 2, 1);
    P(c, pal.skinShade, 5 + hx, -59, 3, 1);

    // fringe & sharp bangs
    P(c, pal.hair, -13 + hx, -80, 25, 7);
    P(c, pal.hairLight, -10 + hx, -79, 15, 2);
    P(c, pal.hairShade, -14 + hx, -75, 7, 9);
    P(c, pal.hair, -13 + hx, -75, 5, 8);
    P(c, pal.hair, -9 + hx, -77, 5, 7);
    P(c, pal.hairShade, -8 + hx, -71, 3, 2);
    P(c, pal.hair, -4 + hx, -77, 4, 5);
    P(c, pal.hair, 1 + hx, -77, 7, 4);
    P(c, pal.hairShade, 4 + hx, -74, 3, 2);
    P(c, pal.hair, 8 + hx, -76, 4, 7);
    P(c, pal.hairShade, 10 + hx, -70, 2, 2);
    P(c, pal.hairLight, 2 + hx, -76, 5, 1);
    // stray wisps
    P(c, pal.hair, -12 + hx, -82, 2, 3);
    P(c, pal.hair, -6 + hx, -83, 2, 4);
    P(c, pal.hair, 2 + hx, -81, 2, 3);

    // face details
    P(c, "#221a26", 3 + hx, -68, 5, 3);
    P(c, "#e9c47a", 5 + hx, -68, 2, 2);
    P(c, "#1e1722", 5 + hx, -67, 1, 1);
    P(c, "#fff2c8", 4 + hx, -68, 1, 1);
    P(c, pal.hairShade, 3 + hx, -70, 5, 1);
    P(c, "#b8796b", 12 + hx, -65, 1, 2);
    P(c, pal.skinShade, 11 + hx, -65, 1, 1);
    P(c, "#7f4646", 7 + hx, -60, 4, 1);
    P(c, "#d49480", 7 + hx, -61, 3, 1);
    P(c, "#c78a79", 2 + hx, -62, 2, 1);
    P(c, pal.hairShade, -2 + hx, -67, 2, 1);
    P(c, stage >= 4 ? pal.gold : pal.goldLight, -10 + hx, -62, 2, 2);
    P(c, pal.goldLight, -10 + hx, -62, 1, 1);

    if (stage >= 3) {
      // circlet / crown
      P(c, pal.outline, -10 + hx, -82, 20, 4);
      P(c, pal.gold, -9 + hx, -81, 18, 2);
      P(c, pal.goldLight, -7 + hx, -82, 3, 2);
      P(c, pal.goldLight, 0 + hx, -84, 2, 4);
      P(c, pal.goldLight, 6 + hx, -82, 3, 2);
      P(c, pal.gem, 0 + hx, -81, 1, 1);
      if (stage >= 4) {
        P(c, pal.outline, -13 + hx, -84, 3, 6);
        P(c, pal.outline, 10 + hx, -84, 3, 6);
        P(c, pal.gold, -12 + hx, -83, 2, 4);
        P(c, pal.gold, 10 + hx, -83, 2, 4);
        P(c, pal.goldLight, -12 + hx, -85, 1, 2);
        P(c, pal.goldLight, 11 + hx, -85, 1, 2);
        P(c, pal.gem, -12 + hx, -82, 1, 1);
      }
    }
  }

  function drawHalo(c, pal, stage, time, pose) {
    const cx = 0;
    const cy = -91;
    c.save();
    c.globalCompositeOperation = "lighter";
    if (stage === 0) {
      // the first vow: only an ember, no halo yet
      const a = time * 1.4;
      P(c, pal.goldLight, 14 + Math.sin(a) * 2, -84 + Math.cos(a) * 2, 2, 2);
      c.globalAlpha = 0.45;
      P(c, pal.glow, 12, -86, 1, 1);
    } else if (stage === 1) {
      for (let i = 0; i < 3; i++) {
        const a = time * 0.7 + (i / 3) * TAU;
        const x = Math.round(cx + Math.cos(a) * 15);
        const y = Math.round(cy + 3 + Math.sin(a) * 4);
        P(c, pal.goldLight, x, y, 2, 2);
      }
    } else if (stage === 2) {
      c.strokeStyle = pal.goldLight;
      c.lineWidth = 0.8;
      c.globalAlpha = 0.8 + Math.sin(time * 2.6) * 0.12;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(cx, cy, 14, i * 1.57 + 0.18, i * 1.57 + 1.28);
        c.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = time * 0.65 + (i / 6) * TAU;
        P(c, i % 2 ? pal.glow : pal.goldLight, cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 1, 1);
      }
    } else if (stage === 3) {
      c.strokeStyle = pal.goldLight;
      c.lineWidth = 0.9;
      c.globalAlpha = 0.84 + Math.sin(time * 2.2) * 0.12;
      c.beginPath();
      c.arc(cx, cy, 16, 0, TAU);
      c.stroke();
      c.lineWidth = 0.55;
      c.globalAlpha *= 0.7;
      c.beginPath();
      c.arc(cx, cy, 20, 0.3, Math.PI * 1.3);
      c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = time * 0.6 + (i / 6) * TAU;
        P(c, pal.goldLight, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 1, 1);
      }
    } else {
      // eclipse: dark disc, gold rim, red corona
      c.globalAlpha = 0.88;
      c.fillStyle = "#08060b";
      c.beginPath();
      c.arc(cx, cy, 13, 0, TAU);
      c.fill();
      c.strokeStyle = pal.goldLight;
      c.lineWidth = 1.1;
      c.globalAlpha = 0.92;
      c.beginPath();
      c.arc(cx, cy, 14, 0, TAU);
      c.stroke();
      c.strokeStyle = "rgba(255, 88, 51, 0.72)";
      c.lineWidth = 1.4;
      c.globalAlpha = 0.65 + Math.sin(time * 3.1) * 0.16;
      c.beginPath();
      c.arc(cx, cy, 17.5, 0.25, Math.PI * 1.68);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = time * 0.45 + (i / 8) * TAU;
        P(c, i % 2 ? pal.glow : pal.goldLight, cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 1, 1);
      }
      P(c, "#ff5d3d", cx - 1, cy - 1, 2, 2);
    }
    c.restore();
  }

  function drawFrontArm(c, pal, stage, pose) {
    const sx = 13;
    const sy = -51;
    const hx = pose.handX;
    const hy = pose.handY;
    linePixels(c, sx, sy, hx, hy, 5, pal.outline);
    linePixels(c, sx, sy, hx, hy, 3, pal.armor);
    linePixels(c, sx + 1, sy + 1, hx + 1, hy + 1, 1, pal.armorLight);
    // elbow / vambrace
    const mx = Math.round((sx + hx) / 2);
    const my = Math.round((sy + hy) / 2);
    P(c, pal.outline, mx - 2, my - 2, 4, 4);
    P(c, pal.gold, mx - 1, my - 1, 2, 2);
    if (stage >= 3) {
      P(c, pal.steel, Math.round(hx) - 2, Math.round(hy) - 3, 5, 3);
      P(c, pal.gold, Math.round(hx) - 2, Math.round(hy) - 1, 5, 1);
    }
    P(c, pal.skinShade, hx - 1, hy - 1, 4, 4);
    P(c, pal.skin, hx, hy, 2, 2);
  }

  function drawSword(c, pal, stage, time, pose) {
    const hx = pose.handX;
    const hy = pose.handY;
    const len = SWORD_LENGTHS[stage];
    const angle = pose.swordAngle;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const px = -dy;
    const py = dx;

    // pommel & grip behind the hand
    linePixels(c, hx - dx * 7, hy - dy * 7, hx + dx * 3, hy + dy * 3, 3, pal.outline);
    linePixels(c, hx - dx * 6, hy - dy * 5, hx + dx * 2, hy + dy * 2, 2, pal.leather);
    P(c, pal.gold, hx - dx * 8 - 1, hy - dy * 8 - 1, 3, 3);
    P(c, pal.gem, hx - dx * 8, hy - dy * 8, 1, 1);

    // crossguard
    const gx = hx + dx * 4;
    const gy = hy + dy * 4;
    linePixels(c, gx - px * 7, gy - py * 7, gx + px * 7, gy + py * 7, 4, pal.outline);
    linePixels(c, gx - px * 6, gy - py * 6, gx + px * 6, gy + py * 6, 2, pal.gold);
    P(c, pal.goldLight, gx - px * 6, gy - py * 6, 2, 2);
    P(c, pal.goldLight, gx + px * 5, gy + py * 5, 1, 1);
    P(c, pal.goldLight, gx - 1, gy - 1, 3, 3);
    P(c, pal.gem, gx, gy, 1, 1);

    // blade
    const sx = hx + dx * 5;
    const sy = hy + dy * 5;
    const ex = hx + dx * len;
    const ey = hy + dy * len;
    linePixels(c, sx, sy, ex, ey, 6, pal.outline);
    linePixels(c, sx, sy, ex, ey, 4, pal.steel);
    linePixels(c, sx + px, sy + py, ex + px, ey + py, 1, pal.steelLight);
    linePixels(c, sx - px, sy - py, ex - px, ey - py, 1, pal.armorLight);
    // fuller
    linePixels(c, sx + dx * 2, sy + dy * 2, ex - dx * 5, ey - dy * 5, 1, pal.armorDark);
    // runes
    const runeCount = Math.min(6, 1 + stage * 2);
    for (let i = 0; i < runeCount; i++) {
      const r = 0.33 + (i / runeCount) * 0.54;
      const rx = hx + dx * len * r + px * 1;
      const ry = hy + dy * len * r + py * 1;
      P(c, i % 2 ? pal.glow : pal.goldLight, rx - 1, ry - 1, 2, 2);
    }

    // hilt wrap accents
    P(c, pal.goldLight, hx - dx * 4, hy - dy * 4, 2, 2);

    // flame wisps for high evolutions
    if (stage >= 2) {
      const flameCount = stage * 2;
      for (let i = 0; i < flameCount; i++) {
        const r = 0.18 + i / (flameCount + 1);
        const f = Math.sin(time * 7 + i * 1.8) * 1.4;
        const fx = hx + dx * len * r + px * (2 + f);
        const fy = hy + dy * len * r + py * (2 + f);
        c.globalAlpha = 0.45 + (i % 2) * 0.2;
        P(c, i % 2 ? pal.glow : pal.gem, fx, fy, 2, 2);
      }
      c.globalAlpha = 1;
    }
    if (stage === 4) {
      const bx = hx + dx * len * 0.55;
      const by = hy + dy * len * 0.55;
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(bx, by, 0, bx, by, 11);
      g.addColorStop(0, "rgba(255, 227, 154, 0.26)");
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(bx - 11, by - 11, 22, 22);
      c.restore();
    }
  }

  // ── Enemies ─────────────────────────────────────────────────────────────
  function drawEnemy(c, x, y, scale, type, time, anim, alpha = 1) {
    const hitPulse = Math.sin(time * 1.8) * 0.06;
    const attack = anim && anim.type === "attack" ? clamp(anim.t / anim.dur) : 0;
    const lunge = attack > 0 ? Math.sin(Math.min(1, attack * 1.5) * Math.PI) * 4.5 : 0;
    const bob = Math.sin(time * 1.33 + 1) * 1.6;

    c.save();
    c.globalAlpha = alpha;

    // shadow
    c.save();
    c.globalAlpha = 0.38 * alpha;
    c.fillStyle = "#020205";
    c.beginPath();
    c.ellipse(x, y + 1, 26 * scale, 4.5 * scale, 0, 0, TAU);
    c.fill();
    c.restore();

    if (type === "bell") {
      const aura = c.createRadialGradient(x, y - 42 * scale, 4, x, y - 42 * scale, 55 * scale);
      aura.addColorStop(0, "rgba(173, 49, 61, 0.18)");
      aura.addColorStop(0.52, "rgba(85, 35, 93, 0.11)");
      aura.addColorStop(1, "transparent");
      c.fillStyle = aura;
      c.fillRect(x - 56 * scale, y - 100 * scale, 112 * scale, 108 * scale);

      c.save();
      c.translate(Math.round(x - lunge * scale), Math.round(y - bob));
      c.scale(scale, scale);
      c.globalAlpha = alpha;
      drawBellWraith(c, time, attack, hitPulse);
      c.restore();
    } else if (type === "choir") {
      c.save();
      c.translate(Math.round(x), Math.round(y - bob));
      c.scale(scale, scale);
      c.globalAlpha = alpha;
      drawPaleChoir(c, time, attack, hitPulse);
      c.restore();
    } else {
      c.save();
      c.translate(Math.round(x - lunge * scale), Math.round(y - bob * 0.4));
      c.scale(scale, scale);
      c.globalAlpha = alpha;
      drawHollowKing(c, time, attack, hitPulse);
      c.restore();
    }
    c.restore();
  }

  function drawBellWraith(c, time, attack, hitPulse) {
    const sway = Math.sin(time * 1.9) * 1.6;
    const lift = Math.sin(time * 1.4) * 1.3;
    c.translate(sway, lift);

    // ragged outer robe
    for (let y = -76; y <= 0; y++) {
      const q = (y + 76) / 76;
      const width = Math.round(10 + q * 24 + Math.sin(time * 1.8 + q * 5) * q * 2);
      const left = -Math.round(width / 2) - 2;
      P(c, "#0e0a13", left - 1, y, width + 2, 1);
      P(c, q > 0.65 ? "#3a1b30" : "#291528", left, y, width, 1);
      if (y % 9 < 2 && q > 0.28) P(c, "#5a2e48", left + 3, y, Math.max(2, width - 6), 1);
      if (q > 0.35) P(c, "rgba(115, 62, 88, 0.35)", left + 1, y, 1, 1);
    }

    // torn strips
    for (let i = 0; i < 7; i++) {
      const sx = -16 + i * 5;
      const h = 7 + (i % 3) * 4 + Math.sin(time * 1.6 + i) * 2;
      P(c, "#0e0a12", sx, -2, 4, h);
      P(c, "#241424", sx + 1, -2, 2, h - 1);
    }

    // ribcage hints & chains
    for (let i = 0; i < 4; i++) {
      P(c, "#3b2032", -9, -54 + i * 7, 17, 1);
      P(c, "#5d3442", 8, -53 + i * 7, 1, 4);
    }
    linePixels(c, -10, -60, 12, -15, 1, "#56304a");
    linePixels(c, 13, -60, -7, -8, 1, "#4a293f");

    // arms
    const handRaise = attack > 0 ? Math.sin(attack * Math.PI) * 15 : 0;
    linePixels(c, -11, -55, -22, -36 - handRaise * 0.3, 5, "#0d0911");
    linePixels(c, -11, -55, -22, -36 - handRaise * 0.3, 3, "#332034");
    P(c, "#a08369", -24, -37 - handRaise * 0.3, 4, 3);
    P(c, "#21121f", -24, -35 - handRaise * 0.3, 4, 2);

    linePixels(c, 12, -54, 19, -31 - handRaise, 5, "#0d0911");
    linePixels(c, 12, -54, 19, -31 - handRaise, 3, "#3a2235");
    P(c, "#b39477", 19, -32 - handRaise, 4, 4);
    P(c, "#ff9a48", 21, -33 - handRaise, 1, 1);

    // pointed cowl / head
    P(c, "#08060c", -7, -96, 15, 8);
    P(c, "#0d0913", -12, -92, 25, 10);
    P(c, "#171020", -15, -84, 31, 18);
    P(c, "#29172b", -14, -83, 29, 15);
    P(c, "#3b2239", -11, -82, 23, 4);
    P(c, "#0a0710", -10, -79, 21, 10);
    P(c, "#08060b", -8, -78, 17, 8);
    // horn tips & antlers
    linePixels(c, -9, -92, -19, -106, 2, "#0b0810");
    linePixels(c, -15, -99, -23, -100, 1, "#0b0810");
    linePixels(c, -18, -104, -16, -110, 1, "#0b0810");
    linePixels(c, -21, -101, -25, -105, 1, "#0b0810");
    linePixels(c, 8, -92, 18, -106, 2, "#0b0810");
    linePixels(c, 14, -99, 22, -99, 1, "#0b0810");
    linePixels(c, 17, -104, 15, -110, 1, "#0b0810");
    linePixels(c, 21, -101, 24, -105, 1, "#0b0810");
    // pale rim from the moon
    P(c, "rgba(200, 159, 178, 0.32)", -15, -84, 2, 13);
    P(c, "rgba(200, 159, 178, 0.18)", -11, -92, 2, 8);
    // eyes
    const eyeGlow = 0.65 + Math.sin(time * 4.2) * 0.25 + (attack > 0 ? 0.2 : 0);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = eyeGlow;
    P(c, "#ff6e32", -6, -75, 4, 3);
    P(c, "#ffd27b", -5, -75, 2, 1);
    P(c, "#ff6e32", 3, -75, 4, 3);
    P(c, "#ffd27b", 4, -75, 2, 1);
    c.restore();

    // bell torso
    P(c, "#0e0a10", 4, -69, 18, 21);
    P(c, "#6c4b2b", 5, -68, 16, 18);
    P(c, "#b0894a", 6, -67, 14, 14);
    P(c, "#e0b965", 7, -66, 10, 3);
    P(c, "#e0b965", 5, -55, 17, 3);
    P(c, "#3c2530", 10, -54, 6, 3);
    P(c, "#ffb45e", 12, -70, 2, 2);
    P(c, "#7c5330", 7, -62, 1, 5);
    linePixels(c, 12, -73, 6, -60, 1, "#6d4a30");

    // belt chain & censer
    linePixels(c, 1, -43, -2, -24, 1, "#725338");
    P(c, "#1a1018", -6, -24, 8, 6);
    P(c, "#9e7436", -5, -23, 6, 4);
    P(c, "#ff9a46", -3, -22, 2, 2);

    // bell hammer on the right hand, swinging on attack
    const hammer = attack > 0 ? Math.sin(attack * Math.PI) : Math.sin(time * 1.5) * 0.18;
    c.save();
    c.translate(21, -30 - handRaise);
    c.rotate(0.2 - hammer * 0.9);
    linePixels(c, 0, 0, 6, 22, 3, "#16101a");
    linePixels(c, 0, 0, 5, 19, 1, "#745433");
    P(c, "#66452a", -1, 21, 12, 8);
    P(c, "#a67d43", 0, 22, 10, 5);
    P(c, "#dfb762", 1, 23, 5, 1);
    c.restore();

    // emanation
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(0, -58, 0, 0, -58, 32);
    g.addColorStop(0, "rgba(180, 57, 84, 0.13)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-34, -92, 68, 68);
    c.restore();

    if (attack > 0) {
      c.save();
      c.globalAlpha = Math.sin(attack * Math.PI) * 0.55;
      c.strokeStyle = "#e2764d";
      c.lineWidth = 1;
      c.beginPath();
      c.arc(5, -58, 24 + attack * 12, -0.7, 1.2);
      c.stroke();
      c.restore();
    }
  }

  function drawGhost(c, x, y, s, time, phase, central = false) {
    c.save();
    c.translate(x, y + Math.sin(time * 1.5 + phase) * 2);
    c.scale(s, s);
    const sway = Math.sin(time * 1.2 + phase) * 1.2;
    // lower wispy robe
    for (let yy = -58; yy <= 4; yy++) {
      const q = (yy + 58) / 62;
      const width = Math.round(8 + q * 13 + Math.sin(time * 1.6 + q * 5 + phase) * q * 2);
      const left = -Math.round(width / 2) + sway * q;
      c.fillStyle = "#090810";
      c.globalAlpha = 0.3 + q * 0.38;
      c.fillRect(left - 1, yy, width + 2, 1);
      c.fillStyle = central ? "#202539" : "#17182a";
      c.fillRect(left, yy, width, 1);
      if (yy % 8 < 2) {
        c.fillStyle = "rgba(132, 157, 172, 0.16)";
        c.fillRect(left + 2, yy, Math.max(2, width - 4), 1);
      }
    }
    c.globalAlpha = 1;
    // hood
    P(c, "#08070d", -10, -72, 21, 20);
    P(c, "#141525", -9, -71, 19, 17);
    P(c, "#252a3b", -8, -70, 17, 13);
    // pale mask
    P(c, "#0a090f", -7, -68, 14, 13);
    P(c, "#d3cec0", -6, -67, 12, 10);
    P(c, "#b4b0a5", -6, -61, 12, 3);
    P(c, "#2a2730", -4, -64, 2, 2);
    P(c, "#2a2730", 3, -64, 2, 2);
    P(c, "#15131b", -2, -59, 5, 3);
    P(c, "#8d8885", 0, -60, 2, 1);
    // tears
    P(c, "#5e5c68", -4, -60, 1, 4);
    P(c, "#5e5c68", 4, -60, 1, 3);
    // hands
    linePixels(c, -8, -51, -14, -38, 3, "#090810");
    linePixels(c, -8, -51, -14, -38, 1, "#9a9389");
    P(c, "#c9c1b4", -15, -39, 3, 2);
    linePixels(c, 8, -51, 13, -38, 3, "#090810");
    linePixels(c, 8, -51, 13, -38, 1, "#9a9389");
    P(c, "#c9c1b4", 12, -39, 3, 2);
    if (central) {
      P(c, "#0c0a11", 7, -57, 12, 12);
      P(c, "#7e633a", 8, -56, 10, 9);
      P(c, "#c59d54", 9, -55, 8, 5);
      P(c, "#e4be72", 10, -54, 4, 1);
      P(c, "#3b2b2a", 10, -47, 6, 3);
      P(c, "#ff9c4c", 11, -58, 1, 1);
    }
    // candle / soul light
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(0, -60, 0, 0, -60, 18);
    g.addColorStop(0, "rgba(181, 205, 199, 0.15)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-18, -78, 36, 36);
    c.restore();
    c.restore();
  }

  function drawPaleChoir(c, time, attack, hitPulse) {
    const bloom = attack > 0 ? Math.sin(attack * Math.PI) * 3 : 0;
    // spectral threads connecting the choir
    c.save();
    c.globalAlpha = 0.28;
    c.strokeStyle = "#8b9b9e";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-19, -54);
    c.quadraticCurveTo(0, -66 - bloom, 19, -54);
    c.stroke();
    c.restore();

    drawGhost(c, -20, -2 + bloom, 0.68, time, 1.3, false);
    drawGhost(c, 19, -4 + bloom, 0.72, time, 3.8, false);
    drawGhost(c, 0, -7 - bloom, 0.97, time, 0, true);

    // shared halo of pale fire
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.42 + attack * 0.2;
    c.strokeStyle = "#b8c5c0";
    c.lineWidth = 0.8;
    c.beginPath();
    c.arc(0, -75, 23, 0.15, Math.PI * 1.75);
    c.stroke();
    c.restore();

    if (attack > 0) {
      c.save();
      c.globalAlpha = Math.sin(attack * Math.PI) * 0.5;
      c.strokeStyle = "#cfddd2";
      c.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(0, -52, 25 + i * 5 + attack * 13, 0.35 + i, 2.1 + i);
        c.stroke();
      }
      c.restore();
    }
  }

  function drawHollowKing(c, time, attack, hitPulse) {
    const breathe = Math.sin(time * 1.35) * 0.8;
    c.translate(0, breathe);

    // enormous ragged mantle
    for (let y = -88; y <= 6; y++) {
      const q = (y + 88) / 94;
      const width = Math.round(13 + q * 29 + Math.sin(time * 1.2 + q * 4) * q * 2.2);
      const left = -Math.round(width / 2) - 2;
      P(c, "#0c0910", left - 1, y, width + 2, 1);
      P(c, q > 0.55 ? "#241524" : "#1a101b", left, y, width, 1);
      if (y % 10 < 2 && q > 0.3) P(c, "#4a2634", left + 4, y, Math.max(2, width - 8), 1);
    }
    for (let i = 0; i < 8; i++) {
      const sx = -20 + i * 6;
      const h = 8 + (i % 4) * 4 + Math.sin(time * 1.5 + i) * 2;
      P(c, "#0a080e", sx, 2, 4, h);
      P(c, "#281624", sx + 1, 2, 2, h - 1);
    }

    // legs & boots
    P(c, "#0b0810", -13, -25, 11, 27);
    P(c, "#211721", -12, -24, 9, 23);
    P(c, "#0b0810", 3, -25, 12, 27);
    P(c, "#2a1c28", 4, -24, 10, 23);
    P(c, "#886946", 4, -11, 10, 1);
    P(c, "#886946", -12, -11, 9, 1);

    // chest armor
    P(c, "#0c0910", -18, -73, 36, 45);
    P(c, "#2a1d2a", -17, -72, 34, 41);
    P(c, "#3c2934", -16, -71, 30, 17);
    P(c, "#6a4b44", -14, -70, 25, 2);
    P(c, "#141019", -14, -53, 28, 16);
    P(c, "#8e6840", -17, -55, 34, 2);
    // rib cage
    for (let i = 0; i < 4; i++) {
      P(c, "#0c0910", -11, -49 + i * 5, 22, 2);
      P(c, "#79604f", -10, -49 + i * 5, 19, 1);
    }
    // sigil
    P(c, "#1a1018", -4, -66, 9, 9);
    P(c, "#d0a451", -3, -65, 7, 7);
    P(c, "#5a1d29", -2, -64, 5, 5);
    P(c, "#ff8c4b", -1, -64, 2, 2);

    // arms
    const raise = attack > 0 ? Math.sin(attack * Math.PI) * 16 : 0;
    linePixels(c, -16, -68, -29, -44 - raise * 0.25, 7, "#0b0810");
    linePixels(c, -16, -68, -29, -44 - raise * 0.25, 5, "#342332");
    P(c, "#5e4b41", -32, -45 - raise * 0.25, 6, 5);
    P(c, "#c7b295", -31, -44 - raise * 0.25, 3, 1);

    linePixels(c, 16, -68, 24, -42 - raise, 7, "#0b0810");
    linePixels(c, 16, -68, 24, -42 - raise, 5, "#3d2a37");
    P(c, "#d2c0a1", 23, -44 - raise, 5, 5);

    // skull head
    P(c, "#0b0810", -13, -89, 27, 21);
    P(c, "#3b2b2a", -12, -88, 25, 19);
    P(c, "#c4b297", -10, -87, 21, 15);
    P(c, "#a08d75", -10, -75, 21, 3);
    P(c, "#d8c8ad", -8, -86, 15, 2);
    P(c, "#16111a", -7, -82, 6, 5);
    P(c, "#16111a", 3, -82, 6, 5);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.62 + Math.sin(time * 4.2) * 0.22 + (attack > 0 ? 0.2 : 0);
    P(c, "#e6514d", -6, -81, 4, 3);
    P(c, "#e6514d", 4, -81, 4, 3);
    P(c, "#ffcf85", -5, -80, 1, 1);
    P(c, "#ffcf85", 5, -80, 1, 1);
    c.restore();
    P(c, "#4f3a35", -2, -76, 5, 2);
    P(c, "#1b1219", -4, -72, 9, 2);
    // jaw
    P(c, "#b7a48a", -7, -71, 15, 5);
    P(c, "#6f5b4e", -5, -68, 2, 1);
    P(c, "#6f5b4e", 3, -68, 2, 1);

    // crown
    P(c, "#0a080d", -12, -95, 25, 7);
    P(c, "#b48948", -11, -94, 23, 5);
    P(c, "#e2be6e", -10, -94, 21, 1);
    P(c, "#b48948", -10, -97, 3, 4);
    P(c, "#b48948", -2, -101, 4, 8);
    P(c, "#b48948", 7, -97, 3, 4);
    P(c, "#ff6f48", -2, -95, 4, 2);

    // huge sword held point-down at rest
    const swing = attack > 0 ? Math.sin(attack * Math.PI) : 0;
    const angle = 1.34 - swing * 2.4;
    const hx = 27 + swing * 3;
    const hy = -37 - raise;
    const len = 58;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    linePixels(c, hx, hy, hx + dx * len, hy + dy * len, 7, "#0a080d");
    linePixels(c, hx, hy, hx + dx * len, hy + dy * len, 4, "#716b66");
    linePixels(c, hx + -dy, hy + dx, hx + dx * len - dy, hy + dy * len + dx, 1, "#c8c4b2");
    linePixels(c, hx - -dy * 7, hy - dx * 7, hx + -dy * 7, hy + dx * 7, 3, "#0a080d");
    linePixels(c, hx - -dy * 6, hy - dx * 6, hx + -dy * 6, hy + dx * 6, 2, "#b98c4b");
    P(c, "#ff6d42", hx - 1, hy - 1, 3, 3);
    if (swing > 0.05) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = swing * 0.5;
      c.strokeStyle = "#d04d4c";
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(4, -48, 34 + swing * 17, -2.6, 0.9);
      c.stroke();
      c.restore();
    }

    // ambient dark fire
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(0, -60, 0, 0, -60, 48);
    g.addColorStop(0, "rgba(126, 40, 57, 0.12)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-50, -110, 100, 115);
    c.restore();
  }

  // ── Effects & particles ─────────────────────────────────────────────────
  function pushEffect(type, x, y, dur, stage, extra = {}) {
    state.effects.push({ type, x, y, dur, stage, t: 0, ...extra });
  }

  function spawnSparks(x, y, color, count, power = 40, size = 1) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(power * 0.25, power);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(0, power * 0.35),
        life: rand(0.35, 0.9),
        maxLife: 1,
        color,
        size: Math.random() > 0.82 ? size + 1 : size,
        gravity: rand(28, 65),
        glow: Math.random() > 0.35,
      });
      state.particles[state.particles.length - 1].maxLife = state.particles[state.particles.length - 1].life;
    }
  }

  function addFloat(x, y, text, color, crit = false) {
    state.floats.push({
      x: x + rand(-3, 3),
      y,
      text,
      color,
      crit,
      life: 1,
      maxLife: 1,
      vy: -25,
    });
  }

  function updateEffects(dt) {
    state.effects = state.effects.filter((fx) => {
      fx.t += dt;
      return fx.t < fx.dur;
    });
    state.particles = state.particles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return true;
    });
    state.floats = state.floats.filter((f) => {
      f.life -= dt;
      if (f.life <= 0) return false;
      f.y += f.vy * dt;
      f.vy *= 0.965;
      return true;
    });
    state.ash.forEach((a) => {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (a.y < -4) {
        a.y = H + rand(2, 20);
        a.x = rand(0, W);
      }
      if (a.x < -4) a.x = W + 3;
      if (a.x > W + 4) a.x = -3;
    });
  }

  function drawEffects(c, layer = "front") {
    c.save();
    state.effects.forEach((fx) => {
      const p = clamp(fx.t / fx.dur);
      if (layer === "back" && !["ultimate", "victory", "evolve"].includes(fx.type)) return;
      if (layer === "front" && ["ultimate", "victory", "evolve"].includes(fx.type)) return;
      c.save();
      c.globalCompositeOperation = "lighter";
      if (fx.type === "slash") {
        const a = Math.sin(p * Math.PI);
        const stage = fx.stage;
        const hues = stage >= 4 ? ["#ffe2a0", "#ffad55", "#ff7344"] : ["#ffd18a", "#f0924c", "#b84f3f"];
        c.globalAlpha = a;
        for (let i = 0; i <= stage; i++) {
          c.strokeStyle = hues[Math.min(hues.length - 1, i % hues.length)];
          c.lineWidth = 2.8 - i * 0.35;
          const radius = (22 + i * 5.5) * (fx.scale || 1);
          const start = -2.2 + i * 0.14;
          const end = start + 1.85;
          c.beginPath();
          c.arc(fx.x, fx.y, radius, start, end);
          c.stroke();
        }
        // trailing petals / sparks
        c.globalAlpha = a * 0.55;
        c.strokeStyle = "#ffe5af";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(fx.x, fx.y, 31 * (fx.scale || 1), -2.0, -0.2);
        c.stroke();
      } else if (fx.type === "impact") {
        const radius = (4 + easeOut(p) * 18) * (fx.scale || 1);
        c.globalAlpha = (1 - p) * 0.9;
        c.strokeStyle = fx.stage >= 4 ? "#ffe4a8" : "#ef945b";
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(fx.x, fx.y, radius, 0, TAU);
        c.stroke();
        c.strokeStyle = fx.stage >= 4 ? "#ff7b46" : "#c35342";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(fx.x, fx.y, radius * 1.55, 0, TAU);
        c.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + p * 0.4;
          const r0 = radius * 0.6;
          const r1 = radius * (1.5 + (i % 3) * 0.3);
          c.globalAlpha = (1 - p) * 0.65;
          c.strokeStyle = i % 2 ? "#ffcb78" : "#e06c4b";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(fx.x + Math.cos(a) * r0, fx.y + Math.sin(a) * r0);
          c.lineTo(fx.x + Math.cos(a) * r1, fx.y + Math.sin(a) * r1);
          c.stroke();
        }
      } else if (fx.type === "heal") {
        const a = Math.sin(p * Math.PI);
        const radius = (24 + p * 18) * (fx.scale || 1);
        c.globalAlpha = a * 0.8;
        c.strokeStyle = "#ffd68e";
        c.lineWidth = 1.4;
        c.beginPath();
        c.ellipse(fx.x, fx.y + 2, radius, radius * 0.3, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = "#fff0be";
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(fx.x, fx.y + 2, radius * 1.45, radius * 0.44, 0, 0, TAU);
        c.stroke();
        // rising motes
        for (let i = 0; i < 12; i++) {
          const q = (p + i * 0.073) % 1;
          const px = fx.x + Math.sin(i * 2.2 + fx.t * 2) * radius * 0.65;
          const py = fx.y - q * 55 * (fx.scale || 1);
          c.globalAlpha = (1 - q) * a * 0.9;
          P(c, i % 3 ? "#ffd17f" : "#fff3cf", px, py, i % 2 ? 2 : 1, i % 2 ? 2 : 1);
        }
      } else if (fx.type === "ultimate") {
        const stage = fx.stage;
        const a = p < 0.2 ? p / 0.2 : p > 0.85 ? (1 - p) / 0.15 : 1;
        c.globalAlpha = a * 0.75;
        // rotating rays
        c.translate(fx.x, fx.y);
        c.rotate(fx.t * 0.9);
        const rays = 10 + stage * 2;
        for (let i = 0; i < rays; i++) {
          const ang = (i / rays) * TAU;
          const inner = 12 + p * 8;
          const outer = 150 + stage * 25;
          c.fillStyle = i % 2 ? "rgba(255, 210, 120, 0.16)" : "rgba(255, 122, 69, 0.13)";
          c.beginPath();
          c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
          c.lineTo(Math.cos(ang - 0.035) * outer, Math.sin(ang - 0.035) * outer);
          c.lineTo(Math.cos(ang + 0.035) * outer, Math.sin(ang + 0.035) * outer);
          c.closePath();
          c.fill();
        }
        c.rotate(-fx.t * 0.9);
        // eclipse disc
        if (stage >= 4) {
          c.globalAlpha = a * 0.9;
          c.fillStyle = "#07050a";
          c.beginPath();
          c.arc(0, -36, 18 + p * 10, 0, TAU);
          c.fill();
          c.strokeStyle = "#ffb85c";
          c.lineWidth = 1.4;
          c.beginPath();
          c.arc(0, -36, 20 + p * 10, 0, TAU);
          c.stroke();
        }
      } else if (fx.type === "victory") {
        c.globalAlpha = Math.sin(p * Math.PI) * 0.75;
        c.translate(fx.x, fx.y);
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * TAU + fx.t * 0.09;
          c.fillStyle = i % 2 ? "rgba(255, 215, 140, 0.12)" : "rgba(255, 152, 80, 0.08)";
          c.beginPath();
          c.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
          c.lineTo(Math.cos(ang - 0.04) * 120, Math.sin(ang - 0.04) * 120);
          c.lineTo(Math.cos(ang + 0.04) * 120, Math.sin(ang + 0.04) * 120);
          c.closePath();
          c.fill();
        }
        c.globalAlpha = Math.sin(p * Math.PI) * 0.65;
        c.strokeStyle = "#ffe7ae";
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(0, 0, 24 + p * 35, 8 + p * 8, 0, 0, TAU);
        c.stroke();
      } else if (fx.type === "evolve") {
        const a = Math.sin(p * Math.PI);
        c.globalAlpha = a * 0.92;
        c.strokeStyle = "#ffe5a5";
        c.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.ellipse(fx.x, fx.y, 18 + i * 8 + p * 24, 5 + i * 2 + p * 4, 0, 0, TAU);
          c.stroke();
        }
        c.fillStyle = "rgba(255, 220, 140, 0.16)";
        c.fillRect(fx.x - 14 - p * 12, 0, 28 + p * 24, fx.y);
        c.globalCompositeOperation = "screen";
        c.globalAlpha = a * 0.22;
        c.fillStyle = "#ffd17c";
        c.fillRect(0, 0, W, H);
      } else if (fx.type === "enemyAttack") {
        const a = Math.sin(p * Math.PI);
        c.globalAlpha = a * 0.8;
        c.strokeStyle = "#b44a5d";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(fx.x, fx.y, 16 + p * 24, -2.4, -0.25);
        c.stroke();
        c.strokeStyle = "#ff7668";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(fx.x, fx.y, 22 + p * 30, -2.2, -0.3);
        c.stroke();
      }
      c.restore();
    });
    c.restore();
  }

  function drawParticles(c) {
    c.save();
    state.particles.forEach((p) => {
      const a = clamp(p.life / p.maxLife);
      c.globalAlpha = a;
      if (p.glow) c.globalCompositeOperation = "lighter";
      else c.globalCompositeOperation = "source-over";
      P(c, p.color, p.x, p.y, p.size, p.size);
    });
    c.restore();
  }

  function drawFloats(c) {
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    state.floats.forEach((f) => {
      const a = clamp(f.life / f.maxLife);
      c.globalAlpha = a;
      c.font = f.crit ? "700 10px Cinzel, serif" : "700 8px Cinzel, serif";
      c.lineWidth = 2;
      c.strokeStyle = "rgba(8, 6, 10, 0.8)";
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
      if (f.crit) {
        c.font = "600 4px Inter, sans-serif";
        c.fillStyle = "#f4d99b";
        c.fillText("CRITICAL", f.x, f.y - 7);
      }
    });
    c.restore();
  }

  function drawAmbient(c, time) {
    // drifting fog
    c.save();
    c.globalCompositeOperation = "screen";
    for (let layer = 0; layer < 3; layer++) {
      const y = H * (0.73 + layer * 0.035);
      const offset = ((time * (2.2 + layer * 1.3)) % (W + 160)) - 80;
      for (let i = -1; i < 5; i++) {
        const x = offset + i * 130 - layer * 30;
        c.globalAlpha = 0.022 + layer * 0.009;
        c.fillStyle = layer === 1 ? "#94706d" : "#6a5f78";
        c.fillRect(x, y + Math.sin(time * 0.35 + i) * 2, 120, 3);
        c.fillRect(x + 20, y + 4 + Math.sin(time * 0.4 + i) * 2, 70, 2);
      }
    }
    c.restore();

    // candle / brazier flickers anchored to ruins
    const horizon = H * 0.735;
    const braziers = [
      [W * 0.17, horizon - 5, 1],
      [W * 0.84, horizon - 3, 0.8],
      [W * 0.06, horizon + 11, 0.7],
    ];
    c.save();
    c.globalCompositeOperation = "lighter";
    braziers.forEach(([x, y, s], i) => {
      const fl = 0.65 + Math.sin(time * 7 + i * 3.2) * 0.22 + Math.sin(time * 13 + i) * 0.13;
      const radius = 11 * s * (0.8 + fl * 0.4);
      const g = c.createRadialGradient(x, y - 9 * s, 0, x, y - 9 * s, radius * 2.4);
      g.addColorStop(0, `rgba(255, 166, 79, ${0.17 * fl})`);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(x - radius * 2.4, y - 9 * s - radius * 2.4, radius * 4.8, radius * 4.8);
      P(c, "#ffb255", x - 1, y - 10 * s + Math.sin(time * 9 + i) * 1.5, 2, 3);
      P(c, "#ffe2a0", x, y - 11 * s + Math.sin(time * 8 + i) * 1.2, 1, 2);
    });
    c.restore();

    // ambient ash & embers
    c.save();
    c.globalCompositeOperation = "lighter";
    state.ash.forEach((a) => {
      const flicker = 0.55 + Math.sin(time * 2 + a.phase) * 0.35;
      c.globalAlpha = a.alpha * flicker;
      P(c, a.size === 2 ? "#ffb05d" : "#e7c496", a.x, a.y, a.size, a.size);
    });
    c.restore();

    // hero floor glow
    if (state.stage >= 2) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const hx = layout.heroX;
      const hy = layout.heroY;
      const g = c.createRadialGradient(hx, hy, 0, hx, hy, 34 * layout.heroScale);
      g.addColorStop(0, `rgba(238, 141, 72, ${0.055 + state.stage * 0.013})`);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(hx - 45 * layout.heroScale, hy - 15, 90 * layout.heroScale, 30);
      c.restore();
    }
  }

  // ── Rendering the world ────────────────────────────────────────────────
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#07060a";
    ctx.fillRect(0, 0, W, H);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);

    const shake = state.shake;
    const sx = shake > 0 ? Math.round(rand(-shake, shake)) : 0;
    const sy = shake > 0 ? Math.round(rand(-shake, shake)) : 0;
    ctx.save();
    ctx.translate(sx, sy);

    drawAmbient(ctx, state.time);
    drawEffects(ctx, "back");

    const boss = getBoss();
    const enemyAlpha = state.enemyDeath > 0 ? clamp(state.enemyDeath / 0.7) : 1;
    drawEnemy(
      ctx,
      layout.enemyX,
      layout.enemyY,
      layout.enemyScale * boss.scale,
      boss.type,
      state.time,
      state.enemyAnim,
      enemyAlpha
    );

    const heroAnim = state.phase === "defeat" ? { type: "defeat", t: 1, dur: 1 } : state.anim;
    drawHero(ctx, layout.heroX, layout.heroY, layout.heroScale, state.stage, state.time, heroAnim, {
      aura: true,
    });

    drawEffects(ctx, "front");
    drawParticles(ctx);
    drawFloats(ctx);
    ctx.restore();

    if (state.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(${state.flashColor}, ${clamp(state.flash) * 0.62})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (state.stage === 4) {
      // subtle eclipse vignette at the highest evolution
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const g = ctx.createRadialGradient(W * 0.39, H * 0.5, W * 0.1, W * 0.39, H * 0.5, W * 0.55);
      g.addColorStop(0, "rgba(190, 46, 39, 0.02)");
      g.addColorStop(1, "rgba(80, 8, 22, 0.07)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ── HUD & identity ──────────────────────────────────────────────────────
  const ui = {
    essence: $("#essence"),
    stageLabel: $("#nameplateStage"),
    stageTitle: $("#nameplateTitle"),
    stageElement: $("#nameplateElement"),
    heroEpithet: $("#heroEpithet"),
    heroQuote: $("#heroQuote"),
    traitWeapon: $("#traitWeapon"),
    traitElement: $("#traitElement"),
    traitStyle: $("#traitStyle"),
    traitPersonality: $("#traitPersonality"),
    heroClass: $("#heroClass"),
    vitalStage: $("#vitalStage"),
    hpText: $("#hpText"),
    hpBar: $("#hpBar"),
    resolveBar: $("#resolveBar"),
    resolveText: $("#resolveText"),
    resolveOrb: $("#resolveOrb"),
    bossName: $("#bossName"),
    bossEpithet: $("#bossEpithet"),
    bossBar: $("#bossBar"),
    bossHpText: $("#bossHpText"),
    bossCount: $("#bossCount"),
    trialLabel: $("#trialLabel"),
    telegraph: $("#telegraph"),
    telegraphBar: $("#telegraphBar"),
    telegraphLabel: $("#telegraphLabel"),
    chapterName: $("#chapterName"),
    worldCaption: $("#worldCaption"),
    combo: $("#comboReadout"),
    comboNumber: $("#comboNumber"),
    toast: $("#toast"),
    evoCost: $("#evolveCost"),
    nextLabel: $("#nextLabel"),
    nextName: $("#nextName"),
    nextHint: $("#nextHint"),
    evolveShortStage: $("#evolveShortStage"),
    evolveShortCost: $("#evolveShortCost"),
    btnEvolve: $("#btnEvolve"),
    btnEvolveMobile: $("#btnEvolveMobile"),
    btnBasic: $("#btnBasic"),
    btnSpecial: $("#btnSpecial"),
    btnUltimate: $("#btnUltimate"),
    cdBasic: $("#cdBasic"),
    cdSpecial: $("#cdSpecial"),
    cdUltimate: $("#cdUltimate"),
    chapterName2: $("#chapterName"),
    victoryOverlay: $("#victoryOverlay"),
    defeatOverlay: $("#defeatOverlay"),
    victoryKicker: $("#victoryKicker"),
    victoryTitle: $("#victoryTitle"),
    victoryCopy: $("#victoryCopy"),
    victoryEssence: $("#victoryEssence"),
    btnNextTrial: $("#btnNextTrial"),
    btnRise: $("#btnRise"),
  };

  function getBoss() {
    const base = BOSSES[state.bossIndex];
    const cycle = state.bossCycle;
    return {
      ...base,
      hp: Math.round(base.hp * (1 + cycle * 0.34)),
      dmg: Math.round(base.dmg * (1 + cycle * 0.17)),
      reward: Math.round(base.reward * (1 + cycle * 0.2)),
      name: cycle > 0 ? base.name + " Reborn" : base.name,
    };
  }

  function syncIdentity() {
    const s = STAGES[state.stage];
    ui.stageLabel.textContent = `EVOLUTION ${s.numeral}`;
    ui.stageTitle.textContent = s.name;
    ui.stageElement.textContent = s.element;
    ui.heroEpithet.textContent = s.epithet;
    ui.heroQuote.textContent = `“${s.quote}”`;
    ui.traitWeapon.textContent = s.weapon;
    ui.traitElement.textContent = s.element;
    ui.traitStyle.textContent = s.style;
    ui.traitPersonality.textContent = s.personality;
    ui.vitalStage.textContent = s.numeral;
    ui.evolveShortStage.textContent = `EVOLUTION ${s.numeral}`;
    $("#vigilRank").textContent = s.numeral;
    $$(".evo-row").forEach((row, i) => {
      row.classList.toggle("is-current", i === state.stage);
      row.classList.toggle("is-unbound", i > state.stage);
      const st = row.querySelector(".evo-state");
      st.textContent = i < state.stage ? "BOUND" : i === state.stage ? "BOUND" : "UNBOUND";
    });
    $$(".mobile-forms button").forEach((b, i) => {
      b.classList.toggle("is-current", i === state.stage);
      b.classList.toggle("is-bound", i <= state.stage);
    });

    const next = state.stage < 4 ? STAGES[state.stage + 1] : null;
    if (next) {
      ui.nextLabel.textContent = "NEXT VOW";
      ui.nextName.textContent = next.name;
      ui.nextHint.textContent = `Gather ${next.cost} Dawn Essence`;
      ui.evoCost.textContent = `${next.cost} ESSENCE`;
      ui.evolveShortCost.textContent = next.cost;
      ui.btnEvolve.disabled = false;
      ui.btnEvolveMobile.disabled = false;
    } else {
      ui.nextLabel.textContent = "APOTHEOSIS";
      ui.nextName.textContent = "The vow is complete";
      ui.nextHint.textContent = "All five forms have answered.";
      ui.evoCost.textContent = "COMPLETE";
      ui.evolveShortCost.textContent = "✦";
      ui.btnEvolve.disabled = true;
      ui.btnEvolveMobile.disabled = true;
    }
    updateBossCopy();
  }

  function updateBossCopy() {
    const boss = getBoss();
    ui.bossName.textContent = boss.name;
    ui.bossEpithet.textContent = boss.epithet;
    ui.bossCount.textContent = `0${state.bossIndex + 1} / 0${BOSSES.length}`;
    ui.trialLabel.textContent = `TRIAL ${roman[state.bossIndex] || state.bossIndex + 1}`;
    ui.chapterName.textContent =
      state.bossIndex === 0 ? "The Bell Tower" : state.bossIndex === 1 ? "The Pale Nave" : "The Hollow Throne";
    ui.worldCaption.textContent = boss.caption;
    ui.telegraphLabel.textContent = boss.attackName;
    ui.bossHpText.textContent = `${Math.ceil(state.bossHp)} / ${state.bossMaxHp}`;
    ui.bossBar.style.width = `${clamp(state.bossHp / state.bossMaxHp) * 100}%`;
  }

  function updateHUD() {
    ui.hpText.textContent = `${Math.ceil(state.hp)} / ${state.maxHp}`;
    ui.hpBar.style.width = `${clamp(state.hp / state.maxHp) * 100}%`;
    ui.resolveBar.style.width = `${clamp(state.resolve / 100) * 100}%`;
    ui.resolveText.textContent = `${Math.floor(state.resolve)} / 100`;
    ui.resolveOrb.classList.toggle("is-full", state.resolve >= 100);
    ui.essence.textContent = money(state.essence);
    ui.bossHpText.textContent = `${Math.max(0, Math.ceil(state.bossHp))} / ${state.bossMaxHp}`;
    ui.bossBar.style.width = `${clamp(state.bossHp / state.bossMaxHp) * 100}%`;

    const boss = getBoss();
    const enemyTimer = state.enemyTimer;
    const warning = state.phase === "battle" && !state.codexOpen && enemyTimer <= 1.25;
    ui.telegraph.classList.toggle("is-charging", warning);
    if (warning) {
      ui.telegraphBar.style.width = `${clamp(1 - enemyTimer / 1.25) * 100}%`;
    } else {
      ui.telegraphBar.style.width = "0%";
    }

    const battleReady = state.phase === "battle" && !state.codexOpen && state.transformTimer <= 0;
    const cds = state.cooldowns;
    setAbility(ui.btnBasic, ui.cdBasic, cds.basic, false, battleReady && cds.basic <= 0);
    setAbility(ui.btnSpecial, ui.cdSpecial, cds.special, false, battleReady && cds.special <= 0);
    const ultLocked = state.resolve < 100;
    setAbility(ui.btnUltimate, ui.cdUltimate, 0, ultLocked, battleReady && !ultLocked);
    ui.btnUltimate.classList.toggle("is-ready", state.resolve >= 100 && battleReady);
    ui.btnBasic.setAttribute("aria-disabled", String(!battleReady));
    ui.btnSpecial.setAttribute("aria-disabled", String(!battleReady));
    ui.btnUltimate.setAttribute("aria-disabled", String(!battleReady || ultLocked));

    const canAfford = state.stage < 4 && state.essence >= STAGES[state.stage + 1]?.cost;
    ui.btnEvolve.classList.toggle("is-affordable", canAfford);
    ui.btnEvolveMobile.classList.toggle("is-affordable", canAfford);
  }

  function setAbility(button, cdLabel, cooldown, locked, ready) {
    const cooling = cooldown > 0;
    button.classList.toggle("is-cooling", cooling);
    button.classList.toggle("is-locked", locked);
    button.classList.toggle("is-disabled", !ready && !cooling);
    if (cooling) {
      cdLabel.innerHTML = `${Math.ceil(cooldown)}<em>s</em>`;
    } else {
      cdLabel.innerHTML = "";
    }
  }

  function showToast(message, duration = 2500) {
    clearTimeout(state.toastTimer);
    ui.toast.textContent = message;
    ui.toast.classList.add("is-visible");
    state.toastTimer = setTimeout(() => ui.toast.classList.remove("is-visible"), duration);
  }

  function flashEssence() {
    ui.essence.classList.remove("pulse");
    void ui.essence.offsetWidth;
    ui.essence.classList.add("pulse");
  }

  // ── Combat ──────────────────────────────────────────────────────────────
  function canAct() {
    return (
      state.phase === "battle" &&
      !state.codexOpen &&
      state.transformTimer <= 0 &&
      state.actionLock <= 0 &&
      ui.victoryOverlay.hidden &&
      ui.defeatOverlay.hidden
    );
  }

  function ability(kind) {
    if (state.codexOpen) return;
    if (state.phase !== "battle") return;
    if (state.transformTimer > 0) {
      showToast("The vow is still taking shape.");
      return;
    }
    if (state.actionLock > 0) return;
    if (kind === "basic" && state.cooldowns.basic > 0) return;
    if (kind === "special" && state.cooldowns.special > 0) {
      showToast("Cinder Halo is still gathering.");
      return;
    }
    if (kind === "ultimate" && state.resolve < 100) {
      showToast("Resolve is not yet full. Strike the enemy to gather it.");
      return;
    }

    const stage = STAGES[state.stage];
    const hx = layout.heroX;
    const hy = layout.heroY - 43 * layout.heroScale;
    const ex = layout.enemyX;
    const ey = layout.enemyY - 47 * layout.enemyScale;

    if (kind === "basic") {
      state.cooldowns.basic = 0.78;
      state.actionLock = 0.42;
      state.anim = { type: "basic", t: 0, dur: 0.72 };
      state.resolve = clamp(state.resolve + 18, 0, 100);
      pushEffect("slash", hx, hy, 0.5, state.stage, { scale: layout.heroScale });
      state.pending.push({
        t: 0.24,
        fn: () => {
          if (state.phase !== "battle") return;
          hitBoss(1, ex, ey, false);
          pushEffect("impact", ex, ey, 0.42, state.stage, { scale: layout.enemyScale });
          state.shake = Math.max(state.shake, 1.8 + state.stage * 0.4);
          sfx("hit");
        },
      });
      sfx("swing");
    } else if (kind === "special") {
      state.cooldowns.special = 6;
      state.actionLock = 0.9;
      state.anim = { type: "special", t: 0, dur: 1.1 };
      state.resolve = clamp(state.resolve + 14, 0, 100);
      pushEffect("heal", hx, layout.heroY, 1.9, state.stage, { scale: layout.heroScale });
      state.pending.push({
        t: 0.43,
        fn: () => {
          if (state.phase !== "battle") return;
          healPlayer(Math.round(state.maxHp * 0.14 + 4));
          hitBoss(1.75, ex, ey, false);
          pushEffect("impact", ex, ey, 0.55, state.stage, { scale: layout.enemyScale * 1.15 });
          state.shake = Math.max(state.shake, 2.4 + state.stage * 0.4);
          sfx("special");
        },
      });
      state.flash = Math.max(state.flash, 0.12);
      state.flashColor = "255, 200, 117";
    } else {
      // LAST LIGHT
      state.resolve = 0;
      state.actionLock = 2.05;
      state.anim = { type: "ultimate", t: 0, dur: 2.2 };
      state.flash = 0.32;
      state.flashColor = state.stage >= 4 ? "255, 164, 82" : "255, 219, 151";
      pushEffect("ultimate", hx, hy - 5, 2.3, state.stage, { scale: layout.heroScale });
      state.shake = Math.max(state.shake, 2.8 + state.stage * 0.5);
      sfx("ultimate");

      const hits = [
        { t: 0.62, m: 0.88 },
        { t: 0.83, m: 0.88 },
        { t: 1.03, m: 0.88 },
        { t: 1.32, m: 1.86, final: true },
      ];
      hits.forEach((hit) => {
        state.pending.push({
          t: hit.t,
          fn: () => {
            if (state.phase !== "battle") return;
            hitBoss(hit.m, ex, ey, true);
            pushEffect("impact", ex + rand(-3, 3), ey + rand(-8, 8), hit.final ? 0.8 : 0.4, state.stage, {
              scale: layout.enemyScale * (hit.final ? 1.7 : 1.1),
            });
            state.shake = Math.max(state.shake, hit.final ? 4.5 + state.stage : 2.6 + state.stage * 0.35);
            spawnSparks(ex, ey, state.stage >= 4 ? "#ffb663" : "#ffd08a", hit.final ? 32 : 12, hit.final ? 85 : 50, 1);
            if (hit.final) {
              state.flash = 0.28;
              healPlayer(Math.round(state.maxHp * 0.2));
              sfx("bigHit");
            } else {
              sfx("hit");
            }
          },
        });
      });
    }
    updateHUD();
  }

  function hitBoss(mult, x, y, isUltimate) {
    if (state.phase !== "battle") return;
    const stage = STAGES[state.stage];
    const crit = Math.random() < (isUltimate ? 0.18 : 0.1);
    let dmg = stage.atk * mult * rand(0.92, 1.08);
    if (crit) dmg *= 1.55;
    dmg = Math.max(1, Math.round(dmg));
    state.bossHp = Math.max(0, state.bossHp - dmg);
    state.enemyFlash = 0.13;
    state.combo += 1;
    state.comboTimer = 1.7;
    addFloat(x + rand(-7, 7), y - 13, `-${dmg}`, crit ? "#ffe4a3" : "#ffc083", crit);
    spawnSparks(
      x,
      y,
      state.stage >= 4 ? (crit ? "#ffe9b2" : "#ffad5b") : crit ? "#ffd88e" : "#ed9a5a",
      crit ? 15 : 8,
      crit ? 65 : 38,
      1
    );
    if (state.combo >= 2) {
      ui.comboNumber.textContent = state.combo;
      ui.combo.classList.remove("is-live");
      void ui.combo.offsetWidth;
      ui.combo.classList.add("is-live");
    }
    if (state.bossHp <= 0) {
      beginVictory();
    }
  }

  function healPlayer(amount) {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + amount);
    const healed = Math.round(state.hp - before);
    if (healed > 0) {
      addFloat(layout.heroX - 8, layout.heroY - 48 * layout.heroScale, `+${healed}`, "#b6e0b0", false);
      spawnSparks(layout.heroX, layout.heroY - 24 * layout.heroScale, "#b9dda9", 8, 28, 1);
    }
  }

  function enemyAttack() {
    if (state.phase !== "battle" || state.codexOpen) return;
    const boss = getBoss();
    state.enemyAnim = { type: "attack", t: 0, dur: 0.95 };
    state.enemyTimer = boss.interval + 0.55;
    pushEffect("enemyAttack", layout.heroX, layout.heroY - 44 * layout.heroScale, 0.8, state.stage, {
      scale: layout.heroScale,
    });
    sfx("enemyCast");
    state.pending.push({
      t: 0.4,
      fn: () => {
        if (state.phase !== "battle") return;
        const dmg = Math.round(boss.dmg * rand(0.88, 1.12));
        state.hp = Math.max(0, state.hp - dmg);
        state.playerFlash = 0.2;
        state.flash = 0.16;
        state.flashColor = "180, 45, 62";
        state.shake = Math.max(state.shake, 3 + state.bossIndex * 0.6);
        addFloat(layout.heroX + rand(-4, 4), layout.heroY - 54 * layout.heroScale, `-${dmg}`, "#ff8e86", false);
        spawnSparks(layout.heroX, layout.heroY - 42 * layout.heroScale, "#d9555d", 12, 45, 1);
        sfx("hurt");
        if (state.hp <= 0) beginDefeat();
      },
    });
  }

  function beginVictory() {
    if (state.phase !== "battle") return;
    state.phase = "victory";
    state.anim = { type: "victory", t: 0, dur: 2.2 };
    state.enemyAnim = { type: "idle", t: 0, dur: 0 };
    state.enemyDeath = 0.8;
    state.actionLock = 0;
    state.victoryTimer = 1.55;
    state.victoryShown = false;
    pushEffect("victory", layout.heroX, layout.heroY - 30, 2.6, state.stage, { scale: layout.heroScale });
    state.flash = 0.2;
    state.flashColor = "255, 224, 165";
    sfx("victory");
  }

  function showVictoryOverlay() {
    if (state.victoryShown) return;
    state.victoryShown = true;
    const final = state.bossIndex >= BOSSES.length - 1;
    state.finalVictory = final;
    const boss = getBoss();
    const reward = boss.reward + state.stage * 28;
    state.essence += reward;
    flashEssence();
    ui.victoryKicker.textContent = final ? "THE HOLLOW COURT IS UNMADE" : `TRIAL ${roman[state.bossIndex]} COMPLETE`;
    ui.victoryTitle.textContent = final ? "THE DAWN ENDURES" : boss.name === "Mournhusk" ? "THE BELL IS SILENT" : "THE CHOIR IS STILL";
    ui.victoryCopy.textContent = final
      ? "The last king falls, and dawn pours through the shattered throne. Seraphine has kept her vow. The kingdom remembers how to breathe."
      : state.bossIndex === 0
        ? "The Hollow Court withdraws into the dark. A thread of dawn remains."
        : "The pale hymn ends mid-note. Somewhere beneath the ruins, a hearth begins to catch.";
    ui.victoryEssence.textContent = `+${reward}`;
    ui.btnNextTrial.innerHTML = final ? `BEGIN A NEW VIGIL <span>✦</span>` : `DESCEND DEEPER <span>→</span>`;
    ui.victoryOverlay.hidden = false;
    syncIdentity();
    updateHUD();
  }

  function beginDefeat() {
    if (state.phase !== "battle") return;
    state.phase = "defeat";
    state.anim = { type: "defeat", t: 0, dur: 1 };
    state.defeatTimer = 1.15;
    state.actionLock = 0;
    sfx("defeat");
  }

  function showDefeatOverlay() {
    if (state.phase !== "defeat") return;
    ui.defeatOverlay.hidden = false;
    updateHUD();
  }

  function nextTrial() {
    ui.victoryOverlay.hidden = true;
    if (state.finalVictory) {
      state.bossCycle += 1;
      state.bossIndex = 0;
      state.finalVictory = false;
    } else {
      state.bossIndex += 1;
    }
    const boss = getBoss();
    state.bossMaxHp = boss.hp;
    state.bossHp = boss.hp;
    state.enemyTimer = boss.interval;
    state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.18));
    state.resolve = Math.min(100, state.resolve + 20);
    state.phase = "battle";
    state.anim = { type: "idle", t: 0, dur: 0 };
    state.enemyAnim = { type: "idle", t: 0, dur: 0 };
    state.enemyDeath = 0;
    state.pending = [];
    state.effects = [];
    state.enemyTimer = boss.interval;
    state.victoryShown = false;
    updateBossCopy();
    syncIdentity();
    updateHUD();
    showToast(`${boss.name}, ${boss.epithet}.`, 2800);
  }

  function riseAgain() {
    ui.defeatOverlay.hidden = true;
    state.phase = "battle";
    state.hp = state.maxHp;
    state.resolve = 25;
    state.bossHp = Math.max(Math.ceil(state.bossMaxHp * 0.55), state.bossHp);
    state.enemyTimer = getBoss().interval + 1.2;
    state.anim = { type: "idle", t: 0, dur: 0 };
    state.enemyAnim = { type: "idle", t: 0, dur: 0 };
    state.pending = [];
    state.actionLock = 0;
    state.defeatTimer = 0;
    updateHUD();
    showToast("The hearth remembers your name.", 2600);
  }

  function evolve() {
    if (state.phase !== "battle" || state.codexOpen) return;
    if (state.stage >= 4) {
      showToast("Seraphine has already answered the final vow.");
      return;
    }
    const next = STAGES[state.stage + 1];
    if (state.essence < next.cost) {
      showToast(`The ${next.name} vow requires ${next.cost} Dawn Essence. You have ${state.essence}.`);
      return;
    }
    state.essence -= next.cost;
    state.stage += 1;
    state.maxHp = next.maxHp;
    state.hp = state.maxHp;
    state.resolve = Math.min(100, state.resolve + 25);
    state.transformTimer = 1.65;
    state.actionLock = 1.65;
    state.anim = { type: "evolve", t: 0, dur: 1.65 };
    state.flash = 0.58;
    state.flashColor = "255, 233, 180";
    state.shake = 4.6;
    pushEffect("evolve", layout.heroX, layout.heroY, 1.7, state.stage, { scale: layout.heroScale });
    spawnSparks(layout.heroX, layout.heroY - 42 * layout.heroScale, "#ffe3a0", 38, 80, 2);
    state.enemyTimer = Math.max(state.enemyTimer, 1.2);
    state.pending = [];
    sfx("evolve");
    syncIdentity();
    updateHUD();
    showToast(`${next.name} awakened. The vow takes root.`, 3000);
  }

  // ── Codex ───────────────────────────────────────────────────────────────
  const codex = $("#codex");
  const codexCanvas = $("#codexCanvas");
  const codexCtx = codexCanvas.getContext("2d");
  codexCtx.imageSmoothingEnabled = false;

  function buildThumbs() {
    $$(".evo-thumb").forEach((thumb) => {
      const stage = Number(thumb.dataset.thumb);
      const c = thumb.getContext("2d");
      c.clearRect(0, 0, thumb.width, thumb.height);
      c.imageSmoothingEnabled = false;
      drawHero(c, 15, 45, 0.43, stage, 0.5, { type: "idle", t: 0, dur: 0 }, { aura: false });
    });
  }

  function openCodex(stageIndex = state.stage) {
    state.codexOpen = true;
    state.codexStage = clamp(Number(stageIndex), 0, 4);
    state.codexMotion = "idle";
    state.codexAnim = { type: "idle", t: 0, dur: 0 };
    codex.hidden = false;
    document.body.style.overflow = "hidden";
    updateCodexUI();
    sfx("open");
  }

  function closeCodex() {
    state.codexOpen = false;
    codex.hidden = true;
    document.body.style.overflow = "";
    sfx("close");
  }

  function updateCodexUI() {
    const stage = STAGES[state.codexStage];
    $("#codexFormNumeral").textContent = `EVOLUTION ${stage.numeral}`;
    $("#codexFormName").textContent = stage.name.toUpperCase();
    $("#codexQuote").textContent = `“${stage.quote}”`;
    $("#codexWeapon").textContent = stage.weapon;
    $("#codexDescription").textContent = stage.description;
    $("#codexPower").textContent = stage.atk;
    $("#codexVitality").textContent = stage.maxHp;
    $("#codexAscension").textContent = `${stage.numeral} / V`;
    $("#codexFormState").textContent =
      state.codexStage === state.stage
        ? "BOUND TO THE VIGIL"
        : state.codexStage < state.stage
          ? "ECHO OF AN OLD VOW"
          : "ECHO OF A VOW UNBOUND";
    $$("[data-codex-stage]").forEach((b, i) => {
      b.classList.toggle("is-active", i === state.codexStage);
      b.classList.toggle("is-locked", i > state.stage);
    });
    $$("#motionButtons button").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.motion === state.codexMotion);
    });
  }

  function setCodexMotion(motion) {
    state.codexMotion = motion;
    const durations = { idle: 0, basic: 0.72, special: 1.1, ultimate: 2.2, victory: 2.2 };
    state.codexAnim = { type: motion, t: 0, dur: durations[motion] || 0 };
    if (motion !== "idle") {
      sfx(motion === "ultimate" ? "ultimate" : motion === "special" ? "special" : motion === "victory" ? "victory" : "swing");
    }
    updateCodexUI();
  }

  function drawCodexPreview() {
    if (!state.codexOpen) return;
    const c = codexCtx;
    const cw = codexCanvas.width;
    const ch = codexCanvas.height;
    c.clearRect(0, 0, cw, ch);
    c.imageSmoothingEnabled = false;

    // moonlight halo
    const g = c.createRadialGradient(140, 175, 8, 140, 175, 155);
    g.addColorStop(0, "rgba(219, 166, 92, 0.16)");
    g.addColorStop(0.45, "rgba(124, 70, 50, 0.07)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);

    // ritual circle
    c.save();
    c.strokeStyle = "rgba(209, 173, 109, 0.2)";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(132, 342, 70, 14, 0, 0, TAU);
    c.stroke();
    c.globalAlpha = 0.55;
    c.beginPath();
    c.ellipse(132, 342, 105, 21, 0, 0, TAU);
    c.stroke();
    c.restore();

    const anim = state.codexAnim;
    drawHero(c, 136, 340, 3.05, state.codexStage, state.time, anim, { aura: true });

    // simple preview flourishes
    c.save();
    c.globalCompositeOperation = "lighter";
    const p = anim.dur ? clamp(anim.t / anim.dur) : 0;
    if (anim.type === "basic" || anim.type === "ultimate") {
      const a = Math.sin(p * Math.PI);
      c.globalAlpha = a * 0.7;
      c.strokeStyle = "#ffe0a0";
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(136, 210, 92 + p * 22, -2.2, 0.3);
      c.stroke();
      c.strokeStyle = "#ef874d";
      c.lineWidth = 1;
      c.beginPath();
      c.arc(136, 210, 112 + p * 26, -2.0, 0.1);
      c.stroke();
    }
    if (anim.type === "heal" || anim.type === "special") {
      const a = Math.sin(p * Math.PI);
      c.globalAlpha = a * 0.7;
      c.strokeStyle = "#ffd58b";
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(132, 345, 84 + p * 22, 20 + p * 5, 0, 0, TAU);
      c.stroke();
    }
    if (anim.type === "victory") {
      c.globalAlpha = Math.sin(p * Math.PI) * 0.65;
      for (let i = 0; i < 11; i++) {
        const ang = (i / 11) * TAU;
        c.fillStyle = i % 2 ? "rgba(255, 220, 150, 0.1)" : "rgba(255, 150, 80, 0.07)";
        c.beginPath();
        c.moveTo(136 + Math.cos(ang) * 10, 260 + Math.sin(ang) * 10);
        c.lineTo(136 + Math.cos(ang - 0.04) * 190, 260 + Math.sin(ang - 0.04) * 190);
        c.lineTo(136 + Math.cos(ang + 0.04) * 190, 260 + Math.sin(ang + 0.04) * 190);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
  }

  // ── Audio ───────────────────────────────────────────────────────────────
  function ensureAudio() {
    if (state.audio) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    state.audio = new AudioCtor();
  }

  function tone(freq, dur, type = "sine", vol = 0.03, slide = 0) {
    if (state.muted) return;
    ensureAudio();
    if (!state.audio) return;
    const now = state.audio.currentTime;
    const osc = state.audio.createOscillator();
    const gain = state.audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(state.audio.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function sfx(name) {
    if (state.muted) return;
    ensureAudio();
    if (!state.audio) return;
    switch (name) {
      case "swing":
        tone(180, 0.13, "sawtooth", 0.018, -100);
        break;
      case "hit":
        tone(92, 0.14, "square", 0.04, -50);
        tone(240, 0.08, "triangle", 0.018, -90);
        break;
      case "bigHit":
        tone(64, 0.42, "sawtooth", 0.06, -28);
        tone(150, 0.3, "square", 0.03, -90);
        break;
      case "special":
        tone(392, 0.28, "sine", 0.03, 40);
        tone(523, 0.36, "sine", 0.026, 20);
        tone(784, 0.6, "triangle", 0.018, -30);
        break;
      case "ultimate":
        tone(110, 0.7, "sawtooth", 0.05, 160);
        tone(55, 0.9, "sine", 0.055, -10);
        tone(440, 0.8, "triangle", 0.02, -200);
        break;
      case "enemyCast":
        tone(82, 0.33, "sawtooth", 0.022, -25);
        tone(132, 0.42, "sine", 0.02, -48);
        break;
      case "hurt":
        tone(116, 0.2, "square", 0.035, -60);
        break;
      case "victory":
        [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.42, "triangle", 0.024, 12), i * 120));
        break;
      case "evolve":
        [220, 330, 440, 660, 880].forEach((f, i) => setTimeout(() => tone(f, 0.55, "sine", 0.026, 30), i * 110));
        break;
      case "defeat":
        tone(164, 0.9, "sine", 0.025, -110);
        tone(82, 1.2, "triangle", 0.03, -38);
        break;
      case "open":
        tone(330, 0.25, "sine", 0.018, 30);
        break;
      case "close":
        tone(220, 0.18, "sine", 0.012, -20);
        break;
      default:
        break;
    }
  }

  // ── Main loop ───────────────────────────────────────────────────────────
  function update(dt) {
    state.time += dt;
    updateEffects(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 23);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.3);
    if (state.enemyFlash > 0) state.enemyFlash = Math.max(0, state.enemyFlash - dt);
    if (state.playerFlash > 0) state.playerFlash = Math.max(0, state.playerFlash - dt);
    if (state.enemyDeath > 0) state.enemyDeath = Math.max(0, state.enemyDeath - dt);

    state.anim.t += dt;
    if (state.anim.type !== "idle" && state.anim.t > state.anim.dur && state.phase === "battle") {
      state.anim = { type: "idle", t: 0, dur: 0 };
    }
    state.enemyAnim.t += dt;
    if (state.enemyAnim.type === "attack" && state.enemyAnim.t > state.enemyAnim.dur) {
      state.enemyAnim = { type: "idle", t: 0, dur: 0 };
    }

    state.cooldowns.basic = Math.max(0, state.cooldowns.basic - dt);
    state.cooldowns.special = Math.max(0, state.cooldowns.special - dt);
    state.actionLock = Math.max(0, state.actionLock - dt);
    state.transformTimer = Math.max(0, state.transformTimer - dt);
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer <= 0) state.combo = 0;

    state.pending = state.pending.filter((p) => {
      p.t -= dt;
      if (p.t <= 0) {
        p.fn();
        return false;
      }
      return true;
    });

    if (state.phase === "battle" && !state.codexOpen && ui.victoryOverlay.hidden && ui.defeatOverlay.hidden) {
      if (state.transformTimer <= 0) {
        state.enemyTimer -= dt;
        if (state.enemyTimer <= 0) {
          enemyAttack();
        }
      }
    }

    if (state.phase === "victory") {
      state.victoryTimer -= dt;
      if (state.victoryTimer <= 0 && !state.victoryShown) showVictoryOverlay();
    }
    if (state.phase === "defeat") {
      state.defeatTimer -= dt;
      if (state.defeatTimer <= 0) showDefeatOverlay();
    }

    if (state.codexOpen) {
      state.codexAnim.t += dt;
      if (state.codexAnim.type !== "idle" && state.codexAnim.t > state.codexAnim.dur) {
        state.codexAnim = { type: "idle", t: 0, dur: 0 };
        state.codexMotion = "idle";
        updateCodexUI();
      }
    }

    updateHUD();
  }

  function frame(now) {
    const dt = state.lastFrame ? Math.min(0.05, (now - state.lastFrame) / 1000) : 0.016;
    state.lastFrame = now;
    update(dt);
    render();
    if (state.codexOpen) drawCodexPreview();
    requestAnimationFrame(frame);
  }

  // ── Events ──────────────────────────────────────────────────────────────
  function bindEvents() {
    $$("[data-ability]").forEach((btn) => {
      btn.addEventListener("click", () => ability(btn.dataset.ability));
    });
    [ui.btnEvolve, ui.btnEvolveMobile].forEach((btn) => btn.addEventListener("click", evolve));
    ui.btnNextTrial.addEventListener("click", nextTrial);
    ui.btnRise.addEventListener("click", riseAgain);
    $("#btnCodex").addEventListener("click", () => openCodex(state.stage));
    $("#btnForms").addEventListener("click", () => openCodex(state.stage));
    $$(".evo-row").forEach((row) => {
      row.addEventListener("click", () => openCodex(Number(row.dataset.stage)));
    });
    $$(".mobile-forms button").forEach((btn) => {
      btn.addEventListener("click", () => openCodex(Number(btn.dataset.preview)));
    });
    $$("[data-close-codex]").forEach((el) => el.addEventListener("click", closeCodex));
    $$("[data-codex-stage]").forEach((btn, i) => {
      btn.addEventListener("click", () => {
        state.codexStage = i;
        state.codexMotion = "idle";
        state.codexAnim = { type: "idle", t: 0, dur: 0 };
        updateCodexUI();
      });
    });
    $$("#motionButtons button").forEach((btn) => {
      btn.addEventListener("click", () => setCodexMotion(btn.dataset.motion));
    });
    $("#btnSound").addEventListener("click", () => {
      state.muted = !state.muted;
      $("#btnSound").classList.toggle("is-muted", state.muted);
      if (!state.muted) {
        ensureAudio();
        tone(520, 0.15, "sine", 0.025, 40);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.codexOpen) closeCodex();
        return;
      }
      if (state.codexOpen) return;
      if (e.repeat) return;
      if (e.key === "1") ability("basic");
      else if (e.key === "2") ability("special");
      else if (e.key === "3") ability("ultimate");
      else if (e.key.toLowerCase() === "e") evolve();
      else if (e.key.toLowerCase() === "c") openCodex(state.stage);
    });

    window.addEventListener("resize", () => resize());
    window.addEventListener("orientationchange", () => setTimeout(resize, 120));
    window.addEventListener("pointerdown", ensureAudio, { once: true });
  }

  // ── Boot ────────────────────────────────────────────────────────────────
  function boot() {
    resize();
    syncIdentity();
    const boss = getBoss();
    state.bossMaxHp = boss.hp;
    state.bossHp = boss.hp;
    state.enemyTimer = boss.interval;
    state.enemyDeath = 0;
    state.transformTimer = 0;
    state.victoryShown = false;
    buildThumbs();
    updateBossCopy();
    updateHUD();
    bindEvents();
    if (document.fonts) document.fonts.ready.then(buildThumbs);
    requestAnimationFrame((t) => {
      state.lastFrame = t;
      requestAnimationFrame(frame);
    });
  }

  boot();
})();
