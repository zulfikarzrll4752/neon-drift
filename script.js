/* =========================================================
   NEON DRIFT - v2.7 (Mobil Optimize - Tek Parça)
- Arka plan müziği: Sert Trap Beat (808 Bass + Snare + Hızlı Hi-Hat)
- Efektler: Orb, Sıyırma, Boost, Şok dalgası, Çarpışma, 3-2-1 Geri sayım
- Hız şeridi: Karesiz/çizgisiz 2 ok, 15-20 sn'de bir, 1.5-2.5 sn hız
- Para birimleri sadece menü/mağaza/canlandırma ekranlarında
- Mobil GPU optimizasyonu: shadowBlur, DPR ve yol çizim iyileştirmesi
   ========================================================= */

(() => {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  // DOM
  const hud = document.getElementById("hud");
  const touchLayer = document.getElementById("touch-layer");
  const touchLeft = document.getElementById("touch-left");
  const touchRight = document.getElementById("touch-right");

  const menuScreen = document.getElementById("menu-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const reviveScreen = document.getElementById("revive-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const garageScreen = document.getElementById("garage-screen");
  const mapsScreen = document.getElementById("maps-screen");
  const splashScreen = document.getElementById("splash-screen");
  const tutorialScreen = document.getElementById("tutorial-screen");

  const countdownOverlay = document.getElementById("countdown-overlay");
  const countdownNum = document.getElementById("countdown-num");
  const adOverlay = document.getElementById("ad-overlay");
  const adProgressFill = document.getElementById("adProgressFill");
  const adTimeLeft = document.getElementById("adTimeLeft");

  const startBtn = document.getElementById("startBtn");
  const garageBtn = document.getElementById("garageBtn");
  const mapsBtn = document.getElementById("mapsBtn");
  const closeGarageBtn = document.getElementById("closeGarageBtn");
  const closeMapsBtn = document.getElementById("closeMapsBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseGarageBtn = document.getElementById("pauseGarageBtn");
  const pauseMapsBtn = document.getElementById("pauseMapsBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const restartBtn = document.getElementById("restartBtn");
  const overGarageBtn = document.getElementById("overGarageBtn");
  const overMapsBtn = document.getElementById("overMapsBtn");
  const overMenuBtn = document.getElementById("overMenuBtn");
  const menuHelpBtn = document.getElementById("menuHelpBtn");
  const closeTutorialBtn = document.getElementById("closeTutorialBtn");

  const revivePinkBtn = document.getElementById("revivePinkBtn");
  const reviveAdBtn = document.getElementById("reviveAdBtn");
  const skipReviveBtn = document.getElementById("skipReviveBtn");
  const revivePinkCount = document.getElementById("revivePinkCount");

  const menuSoundBtn = document.getElementById("menuSoundBtn");
  const soundPopover = document.getElementById("soundPopover");
  const menuVolSlider = document.getElementById("menuVolSlider");
  const menuVolText = document.getElementById("menuVolText");
  const pauseVolSlider = document.getElementById("pauseVolSlider");
  const pauseVolText = document.getElementById("pauseVolText");
  const overVolSlider = document.getElementById("overVolSlider");
  const overVolText = document.getElementById("overVolText");

  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const menuBest = document.getElementById("menuBest");
  const comboVal = document.getElementById("comboVal");
  const boostBadge = document.getElementById("boostBadge");
  const energyFill = document.getElementById("energyFill");
  const energyLabel = document.getElementById("energyLabel");
  const activeCarName = document.getElementById("activeCarName");
  const activeMapName = document.getElementById("activeMapName");

  const menuGreenOrbs = document.getElementById("menuGreenOrbs");
  const menuYellowOrbs = document.getElementById("menuYellowOrbs");
  const menuPinkOrbs = document.getElementById("menuPinkOrbs");
  const garageGreenOrbs = document.getElementById("garageGreenOrbs");
  const garagePinkOrbs = document.getElementById("garagePinkOrbs");
  const mapsYellowOrbs = document.getElementById("mapsYellowOrbs");
  const mapsPinkOrbs = document.getElementById("mapsPinkOrbs");

  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalNearMiss = document.getElementById("finalNearMiss");
  const runGreenEarned = document.getElementById("runGreenEarned");
  const runYellowEarned = document.getElementById("runYellowEarned");
  const runPinkEarned = document.getElementById("runPinkEarned");

  const carListEl = document.getElementById("carList");
  const mapListEl = document.getElementById("mapList");
  const toast = document.getElementById("toast");

  // Ses Motoru (Sert Trap Beat + Efektler)
  let savedVolume = localStorage.getItem("neon_drift_volume");
  let masterVolPercent = savedVolume !== null ? Number(savedVolume) : 80;

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.volume = masterVolPercent / 100;
      this.bgmTimer = null;
      this.step = 0;
      this.bgmPlaying = false;
      this.b808 = [55, 0, 0, 0, 0, 0, 55, 0, 49, 0, 0, 0, 65.41, 0, 0, 0];
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    }
    setVolumePercent(pct) {
      this.volume = Math.max(0, Math.min(1, pct / 100));
    }
    playTone(freq, endFreq, duration, type = "sine", volume = 0.08) {
      if (this.volume <= 0.001 || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * this.volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    noiseHit(dur = 0.04, vol = 0.03) {
      if (this.volume <= 0.001 || !this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol * this.volume, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      noise.connect(g);
      g.connect(this.ctx.destination);
      noise.start();
    }
    startBGM() {
      if (this.bgmPlaying) return;
      this.init();
      this.bgmPlaying = true;
      this.step = 0;
      this.bgmTimer = setInterval(() => {
        if (!this.bgmPlaying || this.volume <= 0.001 || !this.ctx) return;

        // Sert Trap Beat (140 BPM yarım zaman)
        const b = this.b808[this.step % 16];
        if (b > 0) this.playTone(b * 2, b, 0.35, "sine", 0.22);

        // Snare
        if (this.step % 8 === 4) this.noiseHit(0.11, 0.08);

        // Hızlı Trap Hi-Hat
        if (this.step % 2 === 0 || this.step === 13 || this.step === 14 || this.step === 15) {
          this.noiseHit(0.022, 0.02);
        }

        this.step = (this.step + 1) % 16;
      }, 107);
    }
    stopBGM() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
    playNearMiss(combo) {
      const base = 360 + Math.min(combo, 8) * 55;
      this.playTone(base, base * 1.45, 0.14, "triangle", 0.09);
    }
    playOrb() {
      this.playTone(520, 880, 0.16, "sine", 0.08);
    }
    playBoost() {
      this.playTone(260, 760, 0.28, "sawtooth", 0.06);
    }
    playShockwave() {
      this.playTone(420, 65, 0.45, "sawtooth", 0.12);
    }
    playCrash() {
      this.playTone(160, 32, 0.35, "sawtooth", 0.14);
    }
    playCountdown(isGo = false) {
      this.playTone(isGo ? 880 : 440, isGo ? 1046 : 440, isGo ? 0.22 : 0.12, "triangle", 0.08);
    }
  }
  const sfx = new SoundEngine();

  function syncVolumeUI(pct) {
    masterVolPercent = pct;
    localStorage.setItem("neon_drift_volume", String(pct));
    sfx.setVolumePercent(pct);
    if (menuVolSlider) menuVolSlider.value = pct;
    if (pauseVolSlider) pauseVolSlider.value = pct;
    if (overVolSlider) overVolSlider.value = pct;
    const label = `${pct}%`;
    if (menuVolText) menuVolText.textContent = label;
    if (pauseVolText) pauseVolText.textContent = label;
    if (overVolText) overVolText.textContent = label;
    if (menuSoundBtn) menuSoundBtn.textContent = pct === 0 ? "🔇" : pct < 45 ? "🔉" : "🔊";
  }
  syncVolumeUI(masterVolPercent);

  [menuVolSlider, pauseVolSlider, overVolSlider].forEach((s) => {
    if (!s) return;
    s.addEventListener("input", (e) => syncVolumeUI(Number(e.target.value)));
  });

  if (menuSoundBtn && soundPopover) {
    menuSoundBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      soundPopover.classList.toggle("hidden");
    });
  }
  if (menuScreen && soundPopover) {
    menuScreen.addEventListener("click", (e) => {
      if (!e.target.closest(".sound-fab-wrap")) soundPopover.classList.add("hidden");
    });
  }

  // 12 Farklı Araba
  const CARS = [
    { id: 0,  name: "PULSE-35",   speedStat: 35,  driftStat: 35,  price: 0,   pinkPrice: 0,  color: "#22d3ee", core: "#e0f9ff", shape: "coupe",    baseSpeed: 245, maxSpeed: 470, handling: 8.5,  energyGain: 18 },
    { id: 1,  name: "SCOUT-42",   speedStat: 42,  driftStat: 44,  price: 15,  pinkPrice: 1,  color: "#38bdf8", core: "#f0f9ff", shape: "compact",  baseSpeed: 260, maxSpeed: 495, handling: 9.2,  energyGain: 19 },
    { id: 2,  name: "VECTOR-50",  speedStat: 50,  driftStat: 48,  price: 30,  pinkPrice: 2,  color: "#34d399", core: "#ecfdf5", shape: "wedge",    baseSpeed: 275, maxSpeed: 520, handling: 9.8,  energyGain: 21 },
    { id: 3,  name: "STRIKER-56", speedStat: 56,  driftStat: 58,  price: 50,  pinkPrice: 3,  color: "#a855f7", core: "#f3e8ff", shape: "muscle",   baseSpeed: 285, maxSpeed: 545, handling: 10.4, energyGain: 22 },
    { id: 4,  name: "DRIFTER-62", speedStat: 62,  driftStat: 66,  price: 75,  pinkPrice: 4,  color: "#f43f5e", core: "#ffe4e6", shape: "widebody", baseSpeed: 295, maxSpeed: 565, handling: 11.2, energyGain: 23 },
    { id: 5,  name: "VIPER-68",   speedStat: 68,  driftStat: 70,  price: 110, pinkPrice: 5,  color: "#fb923c", core: "#ffedd5", shape: "formula",  baseSpeed: 305, maxSpeed: 585, handling: 11.8, energyGain: 24 },
    { id: 6,  name: "CYBER-74",   speedStat: 74,  driftStat: 75,  price: 150, pinkPrice: 7,  color: "#eab308", core: "#fef9c3", shape: "cyber",    baseSpeed: 315, maxSpeed: 605, handling: 12.2, energyGain: 26 },
    { id: 7,  name: "PHANTOM-80", speedStat: 80,  driftStat: 82,  price: 200, pinkPrice: 9,  color: "#2dd4bf", core: "#ccfbf1", shape: "delta",    baseSpeed: 325, maxSpeed: 630, handling: 12.8, energyGain: 27 },
    { id: 8,  name: "TITAN-86",   speedStat: 86,  driftStat: 84,  price: 260, pinkPrice: 12, color: "#60a5fa", core: "#dbeafe", shape: "heavy",    baseSpeed: 335, maxSpeed: 650, handling: 13.4, energyGain: 28 },
    { id: 9,  name: "NOVA-91",    speedStat: 91,  driftStat: 92,  price: 330, pinkPrice: 15, color: "#e879f9", core: "#fae8ff", shape: "twinjet",  baseSpeed: 345, maxSpeed: 675, handling: 14.2, energyGain: 30 },
    { id: 10, name: "APEX-96",    speedStat: 96,  driftStat: 95,  price: 420, pinkPrice: 18, color: "#4ade80", core: "#dcfce7", shape: "hyper",    baseSpeed: 360, maxSpeed: 700, handling: 14.8, energyGain: 32 },
    { id: 11, name: "OMEGA-100",  speedStat: 100, driftStat: 100, price: 550, pinkPrice: 24, color: "#f8fafc", core: "#22d3ee", shape: "omega",    baseSpeed: 375, maxSpeed: 730, handling: 15.6, energyGain: 35 }
  ];

  // 5 Farklı Harita
  const MAPS = [
    {
      id: 0, name: "GECE OTOBANI", desc: "Klasik koyu asfalt ve cyan kenarlar", price: 0, pinkPrice: 0,
      swatch: "linear-gradient(135deg, #0f1420 40%, #22d3ee 100%)",
      bg: "#0f1420", roadFill: "#141b2d", laneLine: "rgba(148, 163, 184, 0.16)",
      edgeColor: "#22d3ee", rgbRoad: false, obstacleColor: "#fb7185", obstacleGlow: "rgba(251, 113, 133, 0.45)"
    },
    {
      id: 1, name: "RGB SPEKTRUM", desc: "Yol kenarları canlı RGB renk değiştirir", price: 25, pinkPrice: 2,
      swatch: "linear-gradient(90deg, #ff3b3b, #34d399, #3b82f6, #d946ef)",
      bg: "#0d0d16", roadFill: "#151526", laneLine: "rgba(255, 255, 255, 0.18)",
      edgeColor: "#22d3ee", rgbRoad: true, obstacleColor: "#f43f5e", obstacleGlow: "rgba(244, 63, 94, 0.5)"
    },
    {
      id: 2, name: "KIZIL ÇÖL", desc: "Kızıl ve amber gece sürüşü", price: 55, pinkPrice: 4,
      swatch: "linear-gradient(135deg, #2b1116 40%, #f59e0b 100%)",
      bg: "#1c0e11", roadFill: "#2a161b", laneLine: "rgba(251, 191, 36, 0.22)",
      edgeColor: "#f59e0b", rgbRoad: false, obstacleColor: "#fb923c", obstacleGlow: "rgba(251, 146, 60, 0.45)"
    },
    {
      id: 3, name: "BUZUL PROTOKOL", desc: "Buz mavisi minimal palet", price: 90, pinkPrice: 6,
      swatch: "linear-gradient(135deg, #10202e 40%, #93c5fd 100%)",
      bg: "#0c1824", roadFill: "#152638", laneLine: "rgba(186, 230, 253, 0.25)",
      edgeColor: "#7dd3fc", rgbRoad: false, obstacleColor: "#e2e8f0", obstacleGlow: "rgba(125, 211, 252, 0.45)"
    },
    {
      id: 4, name: "ZÜMRÜT MATRİS", desc: "Sadece yeşil ve siyah siber tema", price: 140, pinkPrice: 8,
      swatch: "linear-gradient(135deg, #06140d 40%, #10b981 100%)",
      bg: "#06100b", roadFill: "#0b1e15", laneLine: "rgba(52, 211, 153, 0.22)",
      edgeColor: "#34d399", rgbRoad: false, obstacleColor: "#10b981", obstacleGlow: "rgba(16, 185, 129, 0.5)"
    }
  ];

  // Kalıcı Ekonomi
  let greenOrbs = Number(localStorage.getItem("neon_drift_green_orbs") || 0);
  let yellowOrbs = Number(localStorage.getItem("neon_drift_yellow_orbs") || 0);
  let pinkOrbs = localStorage.getItem("neon_drift_pink_orbs") !== null
    ? Number(localStorage.getItem("neon_drift_pink_orbs"))
    : 3;

  let ownedCars = JSON.parse(localStorage.getItem("neon_drift_owned_cars") || "[0]");
  let ownedMaps = JSON.parse(localStorage.getItem("neon_drift_owned_maps") || "[0]");
  let selectedCarIndex = Number(localStorage.getItem("neon_drift_selected_car") || 0);
  let selectedMapIndex = Number(localStorage.getItem("neon_drift_selected_map") || 0);

  if (!CARS[selectedCarIndex] || !ownedCars.includes(selectedCarIndex)) selectedCarIndex = 0;
  if (!MAPS[selectedMapIndex] || !ownedMaps.includes(selectedMapIndex)) selectedMapIndex = 0;

  let activeCar = CARS[selectedCarIndex];
  let activeMap = MAPS[selectedMapIndex];

  function saveEconomy() {
    localStorage.setItem("neon_drift_green_orbs", String(greenOrbs));
    localStorage.setItem("neon_drift_yellow_orbs", String(yellowOrbs));
    localStorage.setItem("neon_drift_pink_orbs", String(pinkOrbs));
    localStorage.setItem("neon_drift_owned_cars", JSON.stringify(ownedCars));
    localStorage.setItem("neon_drift_owned_maps", JSON.stringify(ownedMaps));
    localStorage.setItem("neon_drift_selected_car", String(selectedCarIndex));
    localStorage.setItem("neon_drift_selected_map", String(selectedMapIndex));
  }

  function updateEconomyUI() {
    [menuGreenOrbs, garageGreenOrbs].forEach((el) => { if (el) el.textContent = greenOrbs; });
    [menuYellowOrbs, mapsYellowOrbs].forEach((el) => { if (el) el.textContent = yellowOrbs; });
    [menuPinkOrbs, garagePinkOrbs, mapsPinkOrbs, revivePinkCount].forEach((el) => { if (el) el.textContent = pinkOrbs; });
    if (activeCarName) activeCarName.textContent = activeCar.name;
    if (activeMapName) activeMapName.textContent = activeMap.name;
  }

  // Araba Kasa Modelleri
  function drawCarShape(targetCtx, car, isInvuln = false) {
    const col = car.color;
    const core = car.core;
    if (!isMobile) {
      targetCtx.shadowColor = isInvuln ? "#facc15" : col;
      targetCtx.shadowBlur = isInvuln ? 24 : 12;
    } else if (isInvuln) {
      targetCtx.fillStyle = "rgba(250, 204, 21, 0.28)";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 24, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.fillStyle = "#0a0d14";
    targetCtx.fillRect(-14, -11, 4, 7);
    targetCtx.fillRect(10, -11, 4, 7);
    targetCtx.fillRect(-14, 5, 4, 7);
    targetCtx.fillRect(10, 5, 4, 7);

    targetCtx.fillStyle = col;
    switch (car.shape) {
      case "compact":
        targetCtx.fillRect(-10, -13, 20, 25);
        targetCtx.fillStyle = core; targetCtx.fillRect(-6, -4, 12, 8);
        break;
      case "wedge":
        targetCtx.beginPath();
        targetCtx.moveTo(0, -19); targetCtx.lineTo(12, 12); targetCtx.lineTo(-12, 12);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillStyle = core; targetCtx.fillRect(-4, -3, 8, 7);
        break;
      case "muscle":
        targetCtx.fillRect(-11, -16, 22, 30);
        targetCtx.fillStyle = "#090b10"; targetCtx.fillRect(-3, -16, 6, 30);
        targetCtx.fillStyle = core; targetCtx.fillRect(-7, -3, 14, 7);
        break;
      case "widebody":
        targetCtx.fillRect(-13, -14, 26, 26);
        targetCtx.fillRect(-15, 11, 30, 4);
        targetCtx.fillStyle = core; targetCtx.fillRect(-6, -5, 12, 9);
        break;
      case "formula":
        targetCtx.fillRect(-14, -15, 28, 3);
        targetCtx.fillRect(-5, -15, 10, 27);
        targetCtx.fillRect(-14, 10, 28, 4);
        targetCtx.fillStyle = core; targetCtx.fillRect(-3, -3, 6, 6);
        break;
      case "cyber":
        targetCtx.beginPath();
        targetCtx.moveTo(-9, -17); targetCtx.lineTo(9, -17); targetCtx.lineTo(12, 12); targetCtx.lineTo(-12, 12);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillStyle = core; targetCtx.fillRect(-8, -15, 16, 2); targetCtx.fillRect(-7, -4, 14, 6);
        break;
      case "delta":
        targetCtx.beginPath();
        targetCtx.moveTo(0, -20); targetCtx.lineTo(14, 9); targetCtx.lineTo(5, 13); targetCtx.lineTo(-5, 13); targetCtx.lineTo(-14, 9);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillStyle = core; targetCtx.fillRect(-3, -6, 6, 9);
        break;
      case "heavy":
        targetCtx.fillRect(-12, -16, 24, 30);
        targetCtx.fillRect(-14, -8, 28, 16);
        targetCtx.fillStyle = core; targetCtx.fillRect(-8, -10, 16, 6);
        break;
      case "twinjet":
        targetCtx.fillRect(-11, -16, 7, 28);
        targetCtx.fillRect(4, -16, 7, 28);
        targetCtx.fillRect(-6, -4, 12, 10);
        targetCtx.fillStyle = core; targetCtx.fillRect(-3, -2, 6, 6);
        break;
      case "hyper":
        targetCtx.beginPath();
        targetCtx.moveTo(0, -20); targetCtx.lineTo(10, -8); targetCtx.lineTo(13, 10); targetCtx.lineTo(0, 14); targetCtx.lineTo(-13, 10); targetCtx.lineTo(-10, -8);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillRect(-15, 11, 30, 3);
        targetCtx.fillStyle = core; targetCtx.fillRect(-4, -8, 8, 10);
        break;
      case "omega":
        targetCtx.beginPath();
        targetCtx.moveTo(0, -21); targetCtx.lineTo(15, 0); targetCtx.lineTo(11, 13); targetCtx.lineTo(0, 9); targetCtx.lineTo(-11, 13); targetCtx.lineTo(-15, 0);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillStyle = core; targetCtx.beginPath();
        targetCtx.moveTo(0, -13); targetCtx.lineTo(5, 2); targetCtx.lineTo(-5, 2);
        targetCtx.closePath(); targetCtx.fill();
        break;
      default:
        targetCtx.beginPath();
        targetCtx.moveTo(0, -17); targetCtx.lineTo(9, -9); targetCtx.lineTo(11, 10); targetCtx.lineTo(-11, 10); targetCtx.lineTo(-9, -9);
        targetCtx.closePath(); targetCtx.fill();
        targetCtx.fillRect(-13, 10, 26, 3);
        targetCtx.fillStyle = core; targetCtx.fillRect(-5, -4, 10, 7);
        break;
    }
    targetCtx.fillStyle = "#ffffff";
    targetCtx.fillRect(-6, -15, 3, 2);
    targetCtx.fillRect(3, -15, 3, 2);
    if (!isMobile) targetCtx.shadowBlur = 0;
  }

  function renderGarageList() {
    if (!carListEl) return;
    carListEl.innerHTML = "";
    CARS.forEach((car, idx) => {
      const owned = ownedCars.includes(idx);
      const selected = idx === selectedCarIndex;
      const row = document.createElement("div");
      row.className = `shop-item ${selected ? "selected" : ""}`;

      const pCanvas = document.createElement("canvas");
      pCanvas.width = 44; pCanvas.height = 44; pCanvas.className = "preview-canvas";
      const pCtx = pCanvas.getContext("2d");
      pCtx.translate(22, 23); pCtx.scale(0.85, 0.85);
      drawCarShape(pCtx, car, false);

      const info = document.createElement("div");
      info.className = "item-info";
      info.innerHTML = `<span class="item-title">${car.name}</span><span class="item-stat">Hız: ${car.speedStat} | Drift: ${car.driftStat}</span>`;

      const actions = document.createElement("div");
      actions.className = "item-actions";

      if (selected) {
        actions.innerHTML = `<span class="item-action selected">SEÇİLDİ</span>`;
      } else if (owned) {
        actions.innerHTML = `<span class="item-action">SEÇ</span>`;
      } else {
        const buyG = document.createElement("span");
        buyG.className = "item-action buy-green";
        buyG.textContent = `${car.price} G`;
        buyG.addEventListener("click", (e) => {
          e.stopPropagation();
          if (greenOrbs >= car.price) {
            greenOrbs -= car.price; ownedCars.push(idx); selectedCarIndex = idx; activeCar = car;
            saveEconomy(); updateEconomyUI(); showToast(`${car.name} AÇILDI!`); renderGarageList();
          } else showToast("Yetersiz Yeşil Orb");
        });

        const buyP = document.createElement("span");
        buyP.className = "item-action buy-pink";
        buyP.textContent = `${car.pinkPrice} P`;
        buyP.addEventListener("click", (e) => {
          e.stopPropagation();
          if (pinkOrbs >= car.pinkPrice) {
            pinkOrbs -= car.pinkPrice; ownedCars.push(idx); selectedCarIndex = idx; activeCar = car;
            saveEconomy(); updateEconomyUI(); showToast(`${car.name} AÇILDI!`); renderGarageList();
          } else showToast("Yetersiz Pembe Orb");
        });

        actions.appendChild(buyG);
        actions.appendChild(buyP);
      }

      row.appendChild(pCanvas);
      row.appendChild(info);
      row.appendChild(actions);

      row.addEventListener("click", () => {
        if (owned) {
          selectedCarIndex = idx; activeCar = car;
          saveEconomy(); updateEconomyUI(); renderGarageList();
        }
      });

      carListEl.appendChild(row);
    });
  }

  function renderMapList() {
    if (!mapListEl) return;
    mapListEl.innerHTML = "";
    MAPS.forEach((m, idx) => {
      const owned = ownedMaps.includes(idx);
      const selected = idx === selectedMapIndex;
      const row = document.createElement("div");
      row.className = `shop-item ${selected ? "selected" : ""}`;

      const swatch = document.createElement("div");
      swatch.className = "map-swatch";
      swatch.style.background = m.swatch;

      const info = document.createElement("div");
      info.className = "item-info";
      info.innerHTML = `<span class="item-title">${m.name}</span><span class="item-stat">${m.desc}</span>`;

      const actions = document.createElement("div");
      actions.className = "item-actions";

      if (selected) {
        actions.innerHTML = `<span class="item-action selected">SEÇİLDİ</span>`;
      } else if (owned) {
        actions.innerHTML = `<span class="item-action">SEÇ</span>`;
      } else {
        const buyY = document.createElement("span");
        buyY.className = "item-action buy-yellow";
        buyY.textContent = `${m.price} Y`;
        buyY.addEventListener("click", (e) => {
          e.stopPropagation();
          if (yellowOrbs >= m.price) {
            yellowOrbs -= m.price; ownedMaps.push(idx); selectedMapIndex = idx; activeMap = m;
            saveEconomy(); updateEconomyUI(); showToast(`${m.name} AÇILDI!`); renderMapList();
          } else showToast("Yetersiz Sarı Orb");
        });

        const buyP = document.createElement("span");
        buyP.className = "item-action buy-pink";
        buyP.textContent = `${m.pinkPrice} P`;
        buyP.addEventListener("click", (e) => {
          e.stopPropagation();
          if (pinkOrbs >= m.pinkPrice) {
            pinkOrbs -= m.pinkPrice; ownedMaps.push(idx); selectedMapIndex = idx; activeMap = m;
            saveEconomy(); updateEconomyUI(); showToast(`${m.name} AÇILDI!`); renderMapList();
          } else showToast("Yetersiz Pembe Orb");
        });

        actions.appendChild(buyY);
        actions.appendChild(buyP);
      }

      row.appendChild(swatch);
      row.appendChild(info);
      row.appendChild(actions);

      row.addEventListener("click", () => {
        if (owned) {
          selectedMapIndex = idx; activeMap = m;
          saveEconomy(); updateEconomyUI(); renderMapList();
        }
      });

      mapListEl.appendChild(row);
    });
  }

  // Ekran boyutlandırma (Mobilde DPR sınırı)
  let W = 400, H = 720;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
  function resize() {
    const rect = document.getElementById("game-shell").getBoundingClientRect();
    W = Math.max(300, rect.width); H = Math.max(480, rect.height);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  let bestScore = Number(localStorage.getItem("neon_drift_best") || 0);
  if (bestVal) bestVal.textContent = bestScore;
  if (menuBest) menuBest.textContent = bestScore;
  updateEconomyUI();

  // Kontroller
  const input = { left: false, right: false };
  function updateTouchUI() {
    if (touchLeft) touchLeft.classList.toggle("active", input.left);
    if (touchRight) touchRight.classList.toggle("active", input.right);
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") input.right = true;
    if (e.code === "Escape" || e.code === "KeyP") {
      if (state === "playing") pauseGame();
      else if (state === "paused" && garageScreen.classList.contains("hidden") && mapsScreen.classList.contains("hidden")) resumeGame();
    }
    if ((e.code === "Space" || e.code === "Enter") && state === "menu" && garageScreen.classList.contains("hidden") && mapsScreen.classList.contains("hidden")) {
      startGame();
    }
    updateTouchUI();
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") input.right = false;
    updateTouchUI();
  });

  function bindHold(el, side) {
    if (!el) return;
    const on = (e) => { e.preventDefault(); input[side] = true; updateTouchUI(); };
    const off = (e) => { e.preventDefault(); input[side] = false; updateTouchUI(); };
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointerup", off);
    el.addEventListener("pointerleave", off);
    el.addEventListener("pointercancel", off);
  }
  bindHold(touchLeft, "left");
  bindHold(touchRight, "right");

  // Oyun Değişkenleri
  let state = "menu";
  let shopReturnTo = "menu";
  let lastTime = 0;
  let score = 0, distance = 0, speed = 290, shake = 0, energy = 0;
  let combo = 1, comboTimer = 0, nearMissCount = 0, runGreen = 0;
  let reviveCount = 0;
  let roadTime = 0, rgbHue = 0, boostTime = 0;

  let introTimer = 0;
  const INTRO_DURATION = 0.6;
  let wreckPieces = [], obstacles = [], orbs = [], boostPads = [], particles = [], floatTexts = [], shockwaves = [], trail = [];
  let player = null, spawnTimer = 0, orbTimer = 0, boostSpawnTimer = 15;
  let countdownInterval = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 950);
  }

  function startCountdown(onDone) {
    state = "countdown";
    pauseScreen.classList.add("hidden");
    reviveScreen.classList.add("hidden");
    adOverlay.classList.add("hidden");
    countdownOverlay.classList.remove("hidden");

    let count = 3;
    countdownNum.textContent = count;
    sfx.playCountdown(false);
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      count--;
      if (count > 0) {
        countdownNum.textContent = count;
        sfx.playCountdown(false);
      } else {
        clearInterval(countdownInterval);
        countdownOverlay.classList.add("hidden");
        lastTime = 0;
        state = "playing";
        sfx.playCountdown(true);
        sfx.startBGM();
        touchLayer.classList.remove("hidden");
        if (onDone) onDone();
      }
    }, 850);
  }

  function getReviveCost() {
    return 1 + reviveCount * 2;
  }

  function getRoadCenter(yOffset) {
    const wave1 = Math.sin((roadTime - yOffset * 0.0022) * 0.85) * (W * 0.11);
    const wave2 = Math.cos((roadTime - yOffset * 0.0011) * 0.42) * (W * 0.06);
    return W / 2 + wave1 + wave2;
  }

  function getRoadHalfWidth() { return Math.min(W * 0.36, 155); }

  function resetGame() {
    score = 0; distance = 0; speed = activeCar.baseSpeed;
    shake = 0; energy = 0; combo = 1; comboTimer = 0;
    nearMissCount = 0; runGreen = 0; reviveCount = 0;
    roadTime = 0; boostTime = 0;
    spawnTimer = 0.85; orbTimer = 1.2;
    boostSpawnTimer = 15 + Math.random() * 5;
    introTimer = INTRO_DURATION;

    obstacles = []; orbs = []; boostPads = []; particles = [];
    floatTexts = []; shockwaves = []; trail = []; wreckPieces = [];

    player = { x: getRoadCenter(H * 0.78), y: H * 0.78, vx: 0, angle: 0, radius: 14, invuln: INTRO_DURATION + 0.25 };

    if (scoreVal) scoreVal.textContent = "0";
    if (energyFill) energyFill.style.width = "0%";
    if (energyLabel) energyLabel.textContent = "DRİFT ENERJİSİ";
    if (comboVal) comboVal.classList.add("hidden");
    if (boostBadge) boostBadge.classList.add("hidden");
    updateEconomyUI();
  }

  function startGame() {
    sfx.init();
    sfx.startBGM();
    resetGame();
    state = "playing";
    menuScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    reviveScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    garageScreen.classList.add("hidden");
    mapsScreen.classList.add("hidden");
    if (tutorialScreen) tutorialScreen.classList.add("hidden");
    if (soundPopover) soundPopover.classList.add("hidden");
    hud.classList.remove("hidden");
    touchLayer.classList.remove("hidden");
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    sfx.stopBGM();
    input.left = false; input.right = false; updateTouchUI();
    touchLayer.classList.add("hidden");
    pauseScreen.classList.remove("hidden");
  }

  function resumeGame() {
    if (state !== "paused") return;
    startCountdown();
  }

  function goToMainMenu() {
    if (countdownInterval) clearInterval(countdownInterval);
    sfx.stopBGM();
    state = "menu";
    input.left = false; input.right = false; updateTouchUI();
    countdownOverlay.classList.add("hidden");
    adOverlay.classList.add("hidden");
    hud.classList.add("hidden");
    touchLayer.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    reviveScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    garageScreen.classList.add("hidden");
    mapsScreen.classList.add("hidden");
    menuScreen.classList.remove("hidden");
    updateEconomyUI();
  }

  function openGarage(fromWhere) {
    shopReturnTo = fromWhere;
    if (soundPopover) soundPopover.classList.add("hidden");
    if (fromWhere === "pause") pauseScreen.classList.add("hidden");
    if (fromWhere === "gameover") gameoverScreen.classList.add("hidden");
    renderGarageList();
    garageScreen.classList.remove("hidden");
  }

  function openMaps(fromWhere) {
    shopReturnTo = fromWhere;
    if (soundPopover) soundPopover.classList.add("hidden");
    if (fromWhere === "pause") pauseScreen.classList.add("hidden");
    if (fromWhere === "gameover") gameoverScreen.classList.add("hidden");
    renderMapList();
    mapsScreen.classList.remove("hidden");
  }

  function closeShops() {
    garageScreen.classList.add("hidden");
    mapsScreen.classList.add("hidden");
    if (shopReturnTo === "pause") pauseScreen.classList.remove("hidden");
    if (shopReturnTo === "gameover") gameoverScreen.classList.remove("hidden");
  }

  function spawnCarWreck(x, y, car) {
    const pieces = [
      { w: 20, h: 14, ox: 0, oy: -4, color: car.color },
      { w: 24, h: 5, ox: 0, oy: 12, color: car.color },
      { w: 10, h: 8, ox: 0, oy: 0, color: car.core },
      { w: 5, h: 8, ox: -13, oy: -8, color: "#0a0d14" },
      { w: 5, h: 8, ox: 13, oy: -8, color: "#0a0d14" },
      { w: 5, h: 8, ox: -13, oy: 7, color: "#0a0d14" },
      { w: 5, h: 8, ox: 13, oy: 7, color: "#0a0d14" }
    ];
    pieces.forEach((p, idx) => {
      const angle = (Math.PI * 2 * idx) / pieces.length + (Math.random() - 0.5) * 0.6;
      const force = 120 + Math.random() * 140;
      wreckPieces.push({
        x: x + p.ox, y: y + p.oy,
        vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 40,
        w: p.w, h: p.h, rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 14,
        color: p.color, life: 1.0, maxLife: 1.0
      });
    });
    spawnParticles(x, y, car.color, isMobile ? 10 : 16, 200);
    spawnParticles(x, y, activeMap.obstacleColor, isMobile ? 8 : 12, 160);
  }

  function handleCrash() {
    state = "revive";
    sfx.stopBGM();
    sfx.playCrash();
    shake = 16;
    boostTime = 0;
    if (boostBadge) boostBadge.classList.add("hidden");
    spawnCarWreck(player.x, player.y, activeCar);
    touchLayer.classList.add("hidden");
    input.left = false; input.right = false; updateTouchUI();

    const cost = getReviveCost();
    revivePinkCount.textContent = pinkOrbs;
    revivePinkBtn.textContent = `${cost} PEMBE ORB İLE DEVAM ET`;

    setTimeout(() => {
      if (state === "revive") reviveScreen.classList.remove("hidden");
    }, 520);
  }

  function doRevive() {
    reviveCount++;
    obstacles = [];
    wreckPieces = [];
    boostTime = 0;
    player.x = getRoadCenter(H * 0.78);
    player.vx = 0;
    player.angle = 0;
    player.invuln = 2.0;
    startCountdown(() => showToast("DEVAM!"));
  }

  function finalizeGameOver() {
    state = "gameover";
    reviveScreen.classList.add("hidden");

    const roundedScore = Math.floor(score);
    if (roundedScore > bestScore) {
      bestScore = roundedScore;
      localStorage.setItem("neon_drift_best", String(bestScore));
    }

    const yellowEarned = Math.max(2, Math.floor(roundedScore / 120) + Math.floor(nearMissCount / 2));
    const pinkEarned = (roundedScore >= 300 || nearMissCount >= 3) ? 1 : 0;

    yellowOrbs += yellowEarned;
    pinkOrbs += pinkEarned;
    saveEconomy();
    updateEconomyUI();

    if (bestVal) bestVal.textContent = bestScore;
    if (menuBest) menuBest.textContent = bestScore;
    if (finalScore) finalScore.textContent = roundedScore;
    if (finalBest) finalBest.textContent = bestScore;
    if (finalNearMiss) finalNearMiss.textContent = nearMissCount;
    if (runGreenEarned) runGreenEarned.textContent = runGreen;
    if (runYellowEarned) runYellowEarned.textContent = yellowEarned;
    if (runPinkEarned) runPinkEarned.textContent = pinkEarned;

    gameoverScreen.classList.remove("hidden");
  }

  function playSimulatedAd(onComplete) {
    state = "ad";
    reviveScreen.classList.add("hidden");
    adOverlay.classList.remove("hidden");
    let left = 5;
    adTimeLeft.textContent = left;
    adProgressFill.style.width = "0%";

    const t = setInterval(() => {
      left--;
      const pct = ((5 - left) / 5) * 100;
      adProgressFill.style.width = `${pct}%`;
      adTimeLeft.textContent = Math.max(0, left);
      if (left <= 0) {
        clearInterval(t);
        adOverlay.classList.add("hidden");
        onComplete();
      }
    }, 1000);
  }

  revivePinkBtn.addEventListener("click", () => {
    const cost = getReviveCost();
    if (pinkOrbs >= cost) {
      pinkOrbs -= cost;
      saveEconomy();
      updateEconomyUI();
      doRevive();
    } else {
      showToast("Yetersiz Pembe Orb!");
    }
  });

  reviveAdBtn.addEventListener("click", () => {
    playSimulatedAd(() => doRevive());
  });

  skipReviveBtn.addEventListener("click", finalizeGameOver);

  function triggerShockwave() {
    energy = 0; shake = 9; player.invuln = 0.65; showToast("ŞOK DALGASI!");
    sfx.playShockwave();
    shockwaves.push({ x: player.x, y: player.y, r: 16, maxR: Math.max(W, H) * 0.62, alpha: 1, color: "#facc15" });
    let cleared = 0;
    obstacles = obstacles.filter((o) => {
      if (Math.hypot(o.x - player.x, o.y - player.y) < H * 0.55) {
        spawnParticles(o.x, o.y, "#facc15", isMobile ? 5 : 10, 170);
        cleared++; return false;
      }
      return true;
    });
    if (cleared > 0) {
      const bonus = cleared * 40 * combo;
      score += bonus;
      floatTexts.push({ x: player.x, y: player.y - 34, text: `+${bonus}`, color: "#facc15", life: 0.9 });
    }
  }

  function spawnParticles(x, y, color, count, power = 140) {
    const maxP = isMobile ? 35 : 100;
    for (let i = 0; i < count; i++) {
      if (particles.length >= maxP) particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * power;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 2 + Math.random() * 3, color, life: 0.35 + Math.random() * 0.3, maxLife: 0.65 });
    }
  }

  function spawnObstacle() {
    const center = getRoadCenter(-40), half = getRoadHalfWidth();
    const types = ["block", "bar", "diamond"];
    const type = types[Math.floor(Math.random() * types.length)];
    if (type === "bar") {
      const barW = half * (0.65 + Math.random() * 0.25);
      const onLeft = Math.random() < 0.5;
      const obsX = onLeft ? center - half + barW / 2 + 6 : center + half - barW / 2 - 6;
      obstacles.push({ type: "bar", x: obsX, y: -40, w: barW, h: 22, nearMissed: false });
    } else if (type === "diamond") {
      obstacles.push({ type: "diamond", x: center + (Math.random() - 0.5) * (half * 1.35), y: -36, w: 30, h: 30, rot: 0, nearMissed: false });
    } else {
      obstacles.push({ type: "block", x: center + (Math.random() - 0.5) * (half * 1.35), y: -36, w: 38 + Math.random() * 14, h: 28, nearMissed: false });
    }
  }

  function spawnBoostPad() {
    const center = getRoadCenter(-50), half = getRoadHalfWidth();
    boostPads.push({
      x: center + (Math.random() - 0.5) * (half * 1.2),
      y: -50,
      w: 28,
      h: 44,
      used: false,
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnOrb() {
    const center = getRoadCenter(-30), half = getRoadHalfWidth();
    orbs.push({ x: center + (Math.random() - 0.5) * (half * 1.3), y: -25, r: 9.5, pulse: Math.random() * Math.PI * 2 });
  }

  function updateEffectsOnly(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 38);
    for (let i = wreckPieces.length - 1; i >= 0; i--) {
      const wp = wreckPieces[i];
      wp.x += wp.vx * dt; wp.y += wp.vy * dt; wp.vx *= 0.96; wp.vy *= 0.96;
      wp.rot += wp.vRot * dt; wp.life -= dt;
      if (wp.life <= 0) wreckPieces.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += dt * 760; sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
      if (sw.r >= sw.maxR) shockwaves.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.y -= dt * 52; t.life -= dt;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }
  }

  function update(dt) {
    rgbHue = (rgbHue + dt * 95) % 360;
    if (state === "paused" || state === "countdown" || state === "ad") return;

    if (state !== "playing") {
      roadTime += dt * 0.7;
      updateEffectsOnly(dt);
      return;
    }

    if (introTimer > 0) introTimer = Math.max(0, introTimer - dt);
    speed = Math.min(activeCar.maxSpeed, speed + dt * 7.2);

    if (boostTime > 0) {
      boostTime = Math.max(0, boostTime - dt);
      if (boostBadge) {
        boostBadge.textContent = `BOOST ${boostTime.toFixed(1)}s`;
        boostBadge.classList.remove("hidden");
      }
    } else if (boostBadge) {
      boostBadge.classList.add("hidden");
    }

    const currentSpeed = boostTime > 0 ? speed * 1.48 : speed;
    distance += currentSpeed * dt;
    roadTime += dt * (currentSpeed / 260);
    score += dt * (boostTime > 0 ? 18 : 12) * combo;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) { combo = 1; if (comboVal) comboVal.classList.add("hidden"); }
    }
    if (player.invuln > 0) player.invuln -= dt;

    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.vx += (steer * 380 - player.vx) * Math.min(1, (steer !== 0 ? activeCar.handling : 8.2) * dt);
    player.x += player.vx * dt;
    player.angle += ((player.vx / 380) * 0.42 - player.angle) * Math.min(1, 14 * dt);

    const roadCenter = getRoadCenter(player.y), half = getRoadHalfWidth();
    const leftEdge = roadCenter - half + player.radius, rightEdge = roadCenter + half - player.radius;
    if (player.x < leftEdge) { player.x = leftEdge; player.vx = Math.abs(player.vx) * 0.35; }
    else if (player.x > rightEdge) { player.x = rightEdge; player.vx = -Math.abs(player.vx) * 0.35; }

    trail.push({ x: player.x, y: player.y + 8, drifting: Math.abs(player.vx) > 130, boost: boostTime > 0, life: 0.38 });
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].y += currentSpeed * dt; trail[i].life -= dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = Math.max(0.45, 1.05 - (speed - 250) / 600) + Math.random() * 0.2;
    }

    // Hız Şeridi: Her 15 - 20 saniyede bir
    boostSpawnTimer -= dt;
    if (boostSpawnTimer <= 0) {
      spawnBoostPad();
      boostSpawnTimer = 15 + Math.random() * 5;
    }

    orbTimer -= dt;
    if (orbTimer <= 0) { spawnOrb(); orbTimer = 1.4 + Math.random() * 0.9; }

    // Hız Şeritleri kontrolü
    for (let i = boostPads.length - 1; i >= 0; i--) {
      const bp = boostPads[i];
      bp.y += currentSpeed * dt;
      bp.phase += dt * 10;

      if (!bp.used &&
          Math.abs(player.x - bp.x) < bp.w * 0.75 + player.radius * 0.5 &&
          Math.abs(player.y - bp.y) < bp.h * 0.65 + player.radius * 0.5) {
        bp.used = true;
        const dur = 1.5 + Math.random() * 1.0;
        boostTime = Math.max(boostTime, dur);
        shake = 5;
        sfx.playBoost();
        spawnParticles(player.x, player.y, "#38bdf8", isMobile ? 6 : 12, 170);
        floatTexts.push({ x: player.x, y: player.y - 28, text: `HIZ +${dur.toFixed(1)}s`, color: "#38bdf8", life: 0.85 });
      }
      if (bp.y > H + 100) boostPads.splice(i, 1);
    }

    // Engeller
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.y += currentSpeed * dt;
      if (o.type === "diamond") o.rot += dt * 2.8;

      const dx = Math.abs(player.x - o.x), dy = Math.abs(player.y - o.y);
      const hitW = o.w * 0.44 + player.radius * 0.72, hitH = o.h * 0.44 + player.radius * 0.72;

      if (dx < hitW && dy < hitH) {
        if (player.invuln <= 0) { handleCrash(); return; }
      } else if (!o.nearMissed && o.y > player.y && dy < 46 && dx < hitW + 34) {
        o.nearMissed = true; nearMissCount++; combo = Math.min(8, combo + 1); comboTimer = 3.2;
        const pts = 25 * combo; score += pts; energy = Math.min(100, energy + activeCar.energyGain);
        sfx.playNearMiss(combo); spawnParticles(player.x, player.y, "#facc15", isMobile ? 5 : 8, 120);
        floatTexts.push({ x: player.x, y: player.y - 26, text: `SIYIRMA +${pts}`, color: "#facc15", life: 0.75 });
        if (comboVal) { comboVal.textContent = `x${combo}`; comboVal.classList.remove("hidden"); }
        if (energy >= 100) triggerShockwave();
      }
      if (o.y > H + 80) obstacles.splice(i, 1);
    }

    // Orblar (Yeşil)
    for (let i = orbs.length - 1; i >= 0; i--) {
      const orb = orbs[i];
      orb.y += currentSpeed * dt; orb.pulse += dt * 6;
      if (Math.hypot(player.x - orb.x, player.y - orb.y) < player.radius + orb.r + 6) {
        greenOrbs += 1; runGreen += 1; energy = Math.min(100, energy + 20);
        sfx.playOrb(); saveEconomy(); updateEconomyUI();
        spawnParticles(orb.x, orb.y, "#34d399", isMobile ? 5 : 9, 110);
        floatTexts.push({ x: orb.x, y: orb.y - 18, text: `+1 G`, color: "#34d399", life: 0.65 });
        orbs.splice(i, 1);
        if (energy >= 100) triggerShockwave();
        continue;
      }
      if (orb.y > H + 50) orbs.splice(i, 1);
    }

    updateEffectsOnly(dt);
    if (scoreVal) scoreVal.textContent = Math.floor(score);
    if (energyFill) energyFill.style.width = `${energy}%`;
    if (energyLabel) energyLabel.textContent = energy >= 75 ? "ŞOK DALGASI HAZIR!" : "DRİFT ENERJİSİ";
  }

  function drawRoad() {
    ctx.fillStyle = activeMap.bg;
    ctx.fillRect(0, 0, W, H);
    const half = getRoadHalfWidth();
    const step = isMobile ? 36 : 20;

    ctx.beginPath();
    for (let y = -step; y <= H + step; y += step) {
      const cx = getRoadCenter(y);
      if (y === -step) ctx.moveTo(cx - half, y); else ctx.lineTo(cx - half, y);
    }
    for (let y = H + step; y >= -step; y -= step) ctx.lineTo(getRoadCenter(y) + half, y);
    ctx.closePath();
    ctx.fillStyle = activeMap.roadFill;
    ctx.fill();

    const edgeColor = activeMap.rgbRoad ? `hsl(${rgbHue}, 90%, 60%)` : activeMap.edgeColor;
    ctx.strokeStyle = activeMap.rgbRoad ? `hsla(${(rgbHue + 180) % 360}, 85%, 65%, 0.35)` : activeMap.laneLine;
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 32]);
    ctx.lineDashOffset = -(distance % 60);
    ctx.beginPath();
    for (let y = -step; y <= H + step; y += step) {
      const cx = getRoadCenter(y);
      if (y === -step) ctx.moveTo(cx, y); else ctx.lineTo(cx, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    if (!isMobile) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = edgeColor;
      ctx.shadowColor = edgeColor;
      ctx.shadowBlur = 12;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        for (let y = -step; y <= H + step; y += step) {
          const cx = getRoadCenter(y) + side * half;
          if (y === -step) ctx.moveTo(cx, y); else ctx.lineTo(cx, y);
        }
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
    } else {
      // Mobilde shadowBlur yerine çift katmanlı hafif neon çizgi
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        for (let y = -step; y <= H + step; y += step) {
          const cx = getRoadCenter(y) + side * half;
          if (y === -step) ctx.moveTo(cx, y); else ctx.lineTo(cx, y);
        }
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 8.5;
        ctx.strokeStyle = edgeColor;
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      });
    }
  }

  // Karesiz, dış çizgisiz sade 2 ok şeridi
  function drawBoostPads() {
    boostPads.forEach((bp) => {
      ctx.save();
      ctx.translate(bp.x, bp.y);

      for (let i = 0; i < 2; i++) {
        const yOff = 8 - i * 14;
        const glow = 0.5 + 0.5 * Math.abs(Math.sin(bp.phase - i * 1.1));
        ctx.strokeStyle = `rgba(253, 224, 71, ${glow})`;
        if (!isMobile) {
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 12 * glow;
        }
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-10, yOff + 6);
        ctx.lineTo(0, yOff - 4);
        ctx.lineTo(10, yOff + 6);
        ctx.stroke();
      }
      ctx.restore();
    });
    if (!isMobile) ctx.shadowBlur = 0;
  }

  function drawTrail() {
    if (trail.length < 2) return;
    ctx.lineCap = "round";
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], alpha = Math.max(0, b.life / 0.38);
      if (b.boost) {
        ctx.strokeStyle = "#fde047";
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 9 * alpha;
      } else {
        ctx.strokeStyle = b.drifting ? activeCar.color : "rgba(255,255,255,0.22)";
        ctx.globalAlpha = b.drifting ? alpha * 0.78 : alpha * 0.35;
        ctx.lineWidth = b.drifting ? 6.5 * alpha : 3.5 * alpha;
      }
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (!player) return;
    let drawY = player.y, scale = 1;
    if (introTimer > 0) {
      const ease = 1 - Math.pow(1 - (1 - introTimer / INTRO_DURATION), 3);
      drawY += (1 - ease) * 120; scale = 0.85 + 0.15 * ease;
    }
    ctx.save();
    ctx.translate(player.x, drawY); ctx.rotate(player.angle); ctx.scale(scale, scale);
    drawCarShape(ctx, activeCar, player.invuln > 0 || boostTime > 0);
    ctx.restore();
  }

  function drawObstacles() {
    obstacles.forEach((o) => {
      ctx.save();
      ctx.translate(o.x, o.y);
      if (!isMobile) {
        ctx.shadowColor = activeMap.obstacleGlow;
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = activeMap.obstacleColor;

      if (o.type === "diamond") {
        ctx.rotate(o.rot);
        ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
      } else {
        ctx.beginPath();
        ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 7);
        ctx.fill();
      }
      ctx.restore();
    });
    if (!isMobile) ctx.shadowBlur = 0;
  }

  function drawOrbs() {
    orbs.forEach((orb) => {
      const pr = orb.r + Math.sin(orb.pulse) * 2.2;
      ctx.save();
      if (!isMobile) {
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 15;
      } else {
        ctx.fillStyle = "rgba(52, 211, 153, 0.25)";
        ctx.beginPath(); ctx.arc(orb.x, orb.y, pr + 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#34d399";
      ctx.beginPath(); ctx.arc(orb.x, orb.y, pr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ecfdf5";
      ctx.beginPath(); ctx.arc(orb.x, orb.y, pr * 0.44, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function drawEffects() {
    wreckPieces.forEach((wp) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, wp.life / wp.maxLife);
      ctx.translate(wp.x, wp.y); ctx.rotate(wp.rot); ctx.fillStyle = wp.color;
      ctx.fillRect(-wp.w / 2, -wp.h / 2, wp.w, wp.h); ctx.restore();
    });
    shockwaves.forEach((sw) => {
      ctx.save(); ctx.globalAlpha = sw.alpha; ctx.strokeStyle = sw.color;
      ctx.lineWidth = 6 * sw.alpha + 2;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    });
    particles.forEach((p) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
    floatTexts.forEach((t) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, t.life);
      ctx.font = "800 14px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y); ctx.restore();
    });
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawRoad(); drawBoostPads(); drawTrail(); drawOrbs(); drawObstacles();
    if (state === "playing" || state === "paused" || state === "countdown") drawPlayer();
    drawEffects();
    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt); render();
    requestAnimationFrame(loop);
  }

  // Buton Olayları
  if (startBtn) startBtn.addEventListener("click", startGame);
  if (restartBtn) restartBtn.addEventListener("click", startGame);
  if (pauseBtn) pauseBtn.addEventListener("click", pauseGame);
  if (resumeBtn) resumeBtn.addEventListener("click", resumeGame);

  if (garageBtn) garageBtn.addEventListener("click", () => openGarage("menu"));
  if (pauseGarageBtn) pauseGarageBtn.addEventListener("click", () => openGarage("pause"));
  if (overGarageBtn) overGarageBtn.addEventListener("click", () => openGarage("gameover"));
  if (closeGarageBtn) closeGarageBtn.addEventListener("click", closeShops);

  if (mapsBtn) mapsBtn.addEventListener("click", () => openMaps("menu"));
  if (pauseMapsBtn) pauseMapsBtn.addEventListener("click", () => openMaps("pause"));
  if (overMapsBtn) overMapsBtn.addEventListener("click", () => openMaps("gameover"));
  if (closeMapsBtn) closeMapsBtn.addEventListener("click", closeShops);

  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", goToMainMenu);
  if (overMenuBtn) overMenuBtn.addEventListener("click", goToMainMenu);

  if (splashScreen) setTimeout(() => splashScreen.classList.add("fade-out"), 1800);

  if (menuHelpBtn && tutorialScreen) {
    menuHelpBtn.addEventListener("click", () => {
      if (soundPopover) soundPopover.classList.add("hidden");
      tutorialScreen.classList.remove("hidden");
    });
  }
  if (closeTutorialBtn && tutorialScreen) {
    closeTutorialBtn.addEventListener("click", () => {
      tutorialScreen.classList.add("hidden");
      localStorage.setItem("neon_drift_tutorial_seen", "1");
    });
  }
  if (!localStorage.getItem("neon_drift_tutorial_seen") && tutorialScreen) {
    setTimeout(() => { if (state === "menu") tutorialScreen.classList.remove("hidden"); }, 1950);
  }

  requestAnimationFrame(loop);
})();