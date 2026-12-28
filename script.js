/* =========================================================
   NEON DRIFT - Özgün Arcade Motoru v1.2
   - Sadece Yeşil Küre (Orb) ve Sıyırma (Near Miss) sesi eklendi
   - Motor uğultusu / arka plan ritmi yok
   - Öğretici (? butonu + ilk açılış rehberi)
   - Garaj, Özel Giriş & Alaşağı (Parçalanma) Animasyonları
   ========================================================= */

(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // Arayüz elemanları
  const hud = document.getElementById("hud");
  const touchLayer = document.getElementById("touch-layer");
  const touchLeft = document.getElementById("touch-left");
  const touchRight = document.getElementById("touch-right");

  const menuScreen = document.getElementById("menu-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const garageScreen = document.getElementById("garage-screen");
  const splashScreen = document.getElementById("splash-screen");
  const tutorialScreen = document.getElementById("tutorial-screen");

  const startBtn = document.getElementById("startBtn");
  const garageBtn = document.getElementById("garageBtn");
  const closeGarageBtn = document.getElementById("closeGarageBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseGarageBtn = document.getElementById("pauseGarageBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const restartBtn = document.getElementById("restartBtn");
  const overGarageBtn = document.getElementById("overGarageBtn");
  const overMenuBtn = document.getElementById("overMenuBtn");
  const menuHelpBtn = document.getElementById("menuHelpBtn");
  const closeTutorialBtn = document.getElementById("closeTutorialBtn");

  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const menuBest = document.getElementById("menuBest");
  const comboVal = document.getElementById("comboVal");
  const energyFill = document.getElementById("energyFill");
  const energyLabel = document.getElementById("energyLabel");
  const activeCarName = document.getElementById("activeCarName");

  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalNearMiss = document.getElementById("finalNearMiss");
  const toast = document.getElementById("toast");

  // Sadece Yeşil Küre (Orb) ve Sıyırma (Near Miss) Sesleri
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.volume = 0.8;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    playTone(freq, endFreq, duration, type = "sine", volume = 0.08) {
      if (this.volume <= 0.001 || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const finalVol = volume * this.volume;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(finalVol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNearMiss(combo) {
      const base = 360 + Math.min(combo, 8) * 55;
      this.playTone(base, base * 1.45, 0.14, "triangle", 0.09);
    }

    playOrb() {
      this.playTone(520, 880, 0.16, "sine", 0.08);
    }
  }

  const sfx = new SoundEngine();

  // Arabalar (Her birinin özel giriş ve alaşağı stili var)
  const CARS = [
    {
      id: 0,
      name: "NEON PULSE",
      color: "#22d3ee",
      coreColor: "#e0f9ff",
      trailColor: "#22d3ee",
      baseSpeed: 295,
      maxSpeed: 620,
      handling: 11.5,
      energyGain: 24,
      introStyle: "boost",   // Turbo fırlayarak giriş
      crashStyle: "shatter"  // Parçaların dönerek dağılması
    },
    {
      id: 1,
      name: "VIPER DRIFT",
      color: "#a855f7",
      coreColor: "#f3e8ff",
      trailColor: "#d946ef",
      baseSpeed: 315,
      maxSpeed: 650,
      handling: 13.5,
      energyGain: 22,
      introStyle: "drift",   // Savrularak giriş
      crashStyle: "spin"     // Sert savrulma + spiral parçalanma
    },
    {
      id: 2,
      name: "APEX CYBER",
      color: "#34d399",
      coreColor: "#ecfdf5",
      trailColor: "#10b981",
      baseSpeed: 285,
      maxSpeed: 600,
      handling: 11.0,
      energyGain: 32,
      introStyle: "cyber",   // Hologram belirme
      crashStyle: "digitize" // Dijital enerji parçalanması
    }
  ];

  let selectedCarIndex = Number(localStorage.getItem("neon_drift_selected_car") || 0);
  if (!CARS[selectedCarIndex]) selectedCarIndex = 0;
  let activeCar = CARS[selectedCarIndex];
  if (activeCarName) activeCarName.textContent = activeCar.name;

  const COLORS = {
    bg: "#0f1420",
    roadFill: "#141b2d",
    laneLine: "rgba(148, 163, 184, 0.16)",
    edgeGlow: "#22d3ee",
    obstacle: "#fb7185",
    obstacleGlow: "rgba(251, 113, 133, 0.45)",
    orb: "#34d399",
    shockwave: "#34d399",
    spark: "#fbbf24"
  };

  // Ekran boyutlandırma
  let W = 400;
  let H = 720;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    const shell = document.getElementById("game-shell");
    const rect = shell.getBoundingClientRect();
    W = Math.max(300, rect.width);
    H = Math.max(480, rect.height);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  let bestScore = Number(localStorage.getItem("neon_drift_best") || 0);
  if (bestVal) bestVal.textContent = bestScore;
  if (menuBest) menuBest.textContent = bestScore;

  // Kontrol durumu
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
      else if (state === "paused" && garageScreen.classList.contains("hidden")) resumeGame();
    }
    if ((e.code === "Space" || e.code === "Enter") && state === "menu" && garageScreen.classList.contains("hidden")) {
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
    const on = (e) => {
      e.preventDefault();
      input[side] = true;
      updateTouchUI();
    };
    const off = (e) => {
      e.preventDefault();
      input[side] = false;
      updateTouchUI();
    };
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointerup", off);
    el.addEventListener("pointerleave", off);
    el.addEventListener("pointercancel", off);
  }
  bindHold(touchLeft, "left");
  bindHold(touchRight, "right");

  // Oyun Değişkenleri
  let state = "menu"; // menu | playing | paused | gameover
  let garageReturnTo = "menu";
  let lastTime = 0;
  let score = 0;
  let distance = 0;
  let speed = 290;
  let shake = 0;
  let energy = 0;
  let combo = 1;
  let comboTimer = 0;
  let nearMissCount = 0;
  let roadTime = 0;

  // Özel animasyon değişkenleri
  let introTimer = 0;
  const INTRO_DURATION = 0.72;
  let wreckPieces = [];

  let player = null;
  let obstacles = [];
  let orbs = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];
  let trail = [];

  let spawnTimer = 0;
  let orbTimer = 0;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    toast.style.animation = "none";
    void toast.offsetWidth;
    toast.style.animation = "";
    setTimeout(() => toast.classList.add("hidden"), 920);
  }

  function getRoadCenter(yOffset) {
    const wave1 = Math.sin((roadTime - yOffset * 0.0022) * 0.85) * (W * 0.11);
    const wave2 = Math.cos((roadTime - yOffset * 0.0011) * 0.42) * (W * 0.06);
    return W / 2 + wave1 + wave2;
  }

  function getRoadHalfWidth() {
    return Math.min(W * 0.36, 155);
  }

  function resetGame() {
    score = 0;
    distance = 0;
    speed = activeCar.baseSpeed;
    shake = 0;
    energy = 0;
    combo = 1;
    comboTimer = 0;
    nearMissCount = 0;
    roadTime = 0;
    spawnTimer = 0.85;
    orbTimer = 1.4;
    introTimer = INTRO_DURATION;

    obstacles = [];
    orbs = [];
    particles = [];
    floatTexts = [];
    shockwaves = [];
    trail = [];
    wreckPieces = [];

    player = {
      x: getRoadCenter(H * 0.78),
      y: H * 0.78,
      vx: 0,
      angle: 0,
      radius: 14,
      invuln: INTRO_DURATION + 0.25
    };

    if (scoreVal) scoreVal.textContent = "0";
    if (energyFill) energyFill.style.width = "0%";
    if (energyLabel) energyLabel.textContent = "DRİFT ENERJİSİ";
    if (comboVal) comboVal.classList.add("hidden");
  }

  function startGame() {
    sfx.init();
    resetGame();
    state = "playing";
    menuScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    garageScreen.classList.add("hidden");
    if (tutorialScreen) tutorialScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    touchLayer.classList.remove("hidden");

    // Arabaya özel giriş halkası
    if (activeCar.introStyle === "cyber") {
      shockwaves.push({
        x: player.x,
        y: player.y,
        r: 10,
        maxR: 130,
        alpha: 0.9,
        color: activeCar.color
      });
    }
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    input.left = false;
    input.right = false;
    updateTouchUI();
    touchLayer.classList.add("hidden");
    pauseScreen.classList.remove("hidden");
  }

  function resumeGame() {
    if (state !== "paused") return;
    state = "playing";
    lastTime = 0;
    pauseScreen.classList.add("hidden");
    garageScreen.classList.add("hidden");
    touchLayer.classList.remove("hidden");
  }

  function goToMainMenu() {
    state = "menu";
    input.left = false;
    input.right = false;
    updateTouchUI();
    hud.classList.add("hidden");
    touchLayer.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    garageScreen.classList.add("hidden");
    menuScreen.classList.remove("hidden");
  }

  function openGarage(fromWhere) {
    garageReturnTo = fromWhere;
    if (fromWhere === "pause") pauseScreen.classList.add("hidden");
    if (fromWhere === "gameover") gameoverScreen.classList.add("hidden");
    garageScreen.classList.remove("hidden");
  }

  function closeGarage() {
    garageScreen.classList.add("hidden");
    if (garageReturnTo === "pause") pauseScreen.classList.remove("hidden");
    if (garageReturnTo === "gameover") gameoverScreen.classList.remove("hidden");
  }

  // Arabaya özel alaşağı / parçalanma animasyonu üret
  function spawnCarWreck(x, y, car) {
    const pieces = [
      { w: 22, h: 16, ox: 0, oy: -4, color: car.color },
      { w: 26, h: 5, ox: 0, oy: 12, color: car.color },
      { w: 10, h: 9, ox: 0, oy: 0, color: car.coreColor },
      { w: 5, h: 8, ox: -13, oy: -8, color: "#0c0f16" },
      { w: 5, h: 8, ox: 13, oy: -8, color: "#0c0f16" },
      { w: 5, h: 8, ox: -13, oy: 7, color: "#0c0f16" },
      { w: 5, h: 8, ox: 13, oy: 7, color: "#0c0f16" }
    ];

    pieces.forEach((p, idx) => {
      const angle = (Math.PI * 2 * idx) / pieces.length + (Math.random() - 0.5) * 0.6;
      const force = car.crashStyle === "spin" ? 180 + Math.random() * 140 : 120 + Math.random() * 130;
      wreckPieces.push({
        x: x + p.ox,
        y: y + p.oy,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force - 40,
        w: p.w,
        h: p.h,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (car.crashStyle === "spin" ? 18 : 10),
        color: p.color,
        life: 0.95 + Math.random() * 0.25,
        maxLife: 1.2,
        shrink: car.crashStyle === "digitize"
      });
    });

    shockwaves.push({
      x,
      y,
      r: 12,
      maxR: car.crashStyle === "digitize" ? 160 : 110,
      alpha: 0.95,
      color: car.crashStyle === "digitize" ? car.color : COLORS.obstacle
    });

    spawnParticles(x, y, car.color, 20, 210);
    spawnParticles(x, y, COLORS.obstacle, 14, 170);
  }

  function triggerGameOver() {
    state = "gameover";
    shake = 20;

    spawnCarWreck(player.x, player.y, activeCar);

    const roundedScore = Math.floor(score);
    if (roundedScore > bestScore) {
      bestScore = roundedScore;
      localStorage.setItem("neon_drift_best", String(bestScore));
    }

    if (bestVal) bestVal.textContent = bestScore;
    if (menuBest) menuBest.textContent = bestScore;
    if (finalScore) finalScore.textContent = roundedScore;
    if (finalBest) finalBest.textContent = bestScore;
    if (finalNearMiss) finalNearMiss.textContent = nearMissCount;

    touchLayer.classList.add("hidden");
    input.left = false;
    input.right = false;
    updateTouchUI();

    setTimeout(() => {
      if (state === "gameover") {
        gameoverScreen.classList.remove("hidden");
      }
    }, 680);
  }

  function triggerShockwave() {
    energy = 0;
    shake = 10;
    player.invuln = 0.65;
    showToast("ŞOK DALGASI!");

    shockwaves.push({
      x: player.x,
      y: player.y,
      r: 18,
      maxR: Math.max(W, H) * 0.65,
      alpha: 1,
      color: COLORS.shockwave
    });

    let cleared = 0;
    obstacles = obstacles.filter((o) => {
      const dist = Math.hypot(o.x - player.x, o.y - player.y);
      if (dist < H * 0.55) {
        spawnParticles(o.x, o.y, COLORS.shockwave, 12, 180);
        cleared++;
        return false;
      }
      return true;
    });

    if (cleared > 0) {
      const bonus = cleared * 40 * combo;
      score += bonus;
      floatTexts.push({
        x: player.x,
        y: player.y - 36,
        text: `+${bonus}`,
        color: COLORS.shockwave,
        life: 0.9
      });
    }
  }

  function spawnParticles(x, y, color, count, power = 140) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * power;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  function spawnObstacle() {
    const center = getRoadCenter(-40);
    const half = getRoadHalfWidth();
    const types = ["block", "bar", "diamond"];
    const type = types[Math.floor(Math.random() * types.length)];

    if (type === "bar") {
      const barW = half * (0.65 + Math.random() * 0.28);
      const onLeft = Math.random() < 0.5;
      const x = onLeft ? center - half + barW / 2 + 6 : center + half - barW / 2 - 6;
      obstacles.push({
        type: "bar",
        x,
        y: -40,
        w: barW,
        h: 22,
        nearMissed: false
      });
    } else if (type === "diamond") {
      const laneOffset = (Math.random() - 0.5) * (half * 1.35);
      obstacles.push({
        type: "diamond",
        x: center + laneOffset,
        y: -36,
        w: 30,
        h: 30,
        rot: 0,
        nearMissed: false
      });
    } else {
      const laneOffset = (Math.random() - 0.5) * (half * 1.35);
      obstacles.push({
        type: "block",
        x: center + laneOffset,
        y: -36,
        w: 38 + Math.random() * 16,
        h: 28,
        nearMissed: false
      });
    }
  }

  function spawnOrb() {
    const center = getRoadCenter(-30);
    const half = getRoadHalfWidth();
    const offset = (Math.random() - 0.5) * (half * 1.3);
    orbs.push({
      x: center + offset,
      y: -25,
      r: 10,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function updateEffectsOnly(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 38);

    for (let i = wreckPieces.length - 1; i >= 0; i--) {
      const wp = wreckPieces[i];
      wp.x += wp.vx * dt;
      wp.y += wp.vy * dt;
      wp.vx *= 0.96;
      wp.vy *= 0.96;
      wp.rot += wp.vRot * dt;
      wp.life -= dt;
      if (wp.life <= 0) wreckPieces.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += dt * 780;
      sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
      if (sw.r >= sw.maxR) shockwaves.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.y -= dt * 52;
      t.life -= dt;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }
  }

  function update(dt) {
    if (state === "paused") return;

    if (state !== "playing") {
      roadTime += dt * 0.7;
      updateEffectsOnly(dt);
      return;
    }

    if (introTimer > 0) introTimer = Math.max(0, introTimer - dt);

    speed = Math.min(activeCar.maxSpeed, speed + dt * 7.5);
    distance += speed * dt;
    roadTime += dt * (speed / 260);
    score += dt * 12 * combo;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        if (comboVal) comboVal.classList.add("hidden");
      }
    }

    if (player.invuln > 0) player.invuln -= dt;

    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const targetVx = steer * 380;
    const grip = steer !== 0 ? activeCar.handling : 8.2;
    player.vx += (targetVx - player.vx) * Math.min(1, grip * dt);
    player.x += player.vx * dt;

    const targetAngle = (player.vx / 380) * 0.42;
    player.angle += (targetAngle - player.angle) * Math.min(1, 14 * dt);

    const roadCenter = getRoadCenter(player.y);
    const half = getRoadHalfWidth();
    const leftEdge = roadCenter - half + player.radius;
    const rightEdge = roadCenter + half - player.radius;

    if (player.x < leftEdge) {
      player.x = leftEdge;
      player.vx = Math.abs(player.vx) * 0.35;
      spawnParticles(leftEdge - 6, player.y, activeCar.color, 2, 70);
    } else if (player.x > rightEdge) {
      player.x = rightEdge;
      player.vx = -Math.abs(player.vx) * 0.35;
      spawnParticles(rightEdge + 6, player.y, activeCar.color, 2, 70);
    }

    trail.push({
      x: player.x,
      y: player.y + 8,
      drifting: Math.abs(player.vx) > 130,
      life: 0.42
    });
    if (Math.abs(player.vx) > 190 && Math.random() < 0.65) {
      spawnParticles(player.x, player.y + 12, activeCar.trailColor, 1, 65);
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].y += speed * dt;
      trail[i].life -= dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      const rate = Math.max(0.46, 1.08 - (speed - 295) / 560);
      spawnTimer = rate + Math.random() * 0.22;
    }

    orbTimer -= dt;
    if (orbTimer <= 0) {
      spawnOrb();
      orbTimer = 1.6 + Math.random() * 1.1;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.y += speed * dt;
      if (o.type === "diamond") o.rot += dt * 2.8;

      const dx = Math.abs(player.x - o.x);
      const dy = Math.abs(player.y - o.y);
      const hitW = o.w * 0.44 + player.radius * 0.72;
      const hitH = o.h * 0.44 + player.radius * 0.72;

      if (dx < hitW && dy < hitH) {
        if (player.invuln <= 0) {
          triggerGameOver();
          return;
        }
      } else if (!o.nearMissed && o.y > player.y && dy < 46 && dx < hitW + 34) {
        o.nearMissed = true;
        nearMissCount++;
        combo = Math.min(8, combo + 1);
        comboTimer = 3.2;
        const pts = 25 * combo;
        score += pts;
        energy = Math.min(100, energy + activeCar.energyGain);
        sfx.playNearMiss(combo);
        spawnParticles(player.x, player.y, COLORS.spark, 8, 120);
        floatTexts.push({
          x: player.x,
          y: player.y - 26,
          text: `SIYIRMA +${pts}`,
          color: COLORS.spark,
          life: 0.75
        });

        if (comboVal) {
          comboVal.textContent = `x${combo}`;
          comboVal.classList.remove("hidden");
        }

        if (energy >= 100) triggerShockwave();
      }

      if (o.y > H + 80) obstacles.splice(i, 1);
    }

    for (let i = orbs.length - 1; i >= 0; i--) {
      const orb = orbs[i];
      orb.y += speed * dt;
      orb.pulse += dt * 6;

      if (Math.hypot(player.x - orb.x, player.y - orb.y) < player.radius + orb.r + 6) {
        score += 30 * combo;
        energy = Math.min(100, energy + 20);
        sfx.playOrb();
        spawnParticles(orb.x, orb.y, COLORS.orb, 10, 110);
        floatTexts.push({
          x: orb.x,
          y: orb.y - 18,
          text: `+${30 * combo}`,
          color: COLORS.orb,
          life: 0.65
        });
        orbs.splice(i, 1);
        if (energy >= 100) triggerShockwave();
        continue;
      }
      if (orb.y > H + 50) orbs.splice(i, 1);
    }

    updateEffectsOnly(dt);

    if (scoreVal) scoreVal.textContent = Math.floor(score);
    if (energyFill) energyFill.style.width = `${energy}%`;
    if (energyLabel) energyLabel.textContent = energy >= 75 ? "ŞOK DALGASI HAZIRLANIYOR!" : "DRİFT ENERJİSİ";
  }

  function drawRoad() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    const half = getRoadHalfWidth();

    ctx.beginPath();
    for (let y = -20; y <= H + 20; y += 20) {
      const cx = getRoadCenter(y);
      if (y === -20) ctx.moveTo(cx - half, y);
      else ctx.lineTo(cx - half, y);
    }
    for (let y = H + 20; y >= -20; y -= 20) {
      const cx = getRoadCenter(y);
      ctx.lineTo(cx + half, y);
    }
    ctx.closePath();
    ctx.fillStyle = COLORS.roadFill;
    ctx.fill();

    const dashOffset = distance % 60;
    ctx.strokeStyle = COLORS.laneLine;
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 32]);
    ctx.lineDashOffset = -dashOffset;
    ctx.beginPath();
    for (let y = -20; y <= H + 20; y += 20) {
      const cx = getRoadCenter(y);
      if (y === -20) ctx.moveTo(cx, y);
      else ctx.lineTo(cx, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.edgeGlow;
    ctx.shadowColor = COLORS.edgeGlow;
    ctx.shadowBlur = 12;

    [-1, 1].forEach((side) => {
      ctx.beginPath();
      for (let y = -20; y <= H + 20; y += 20) {
        const cx = getRoadCenter(y) + side * half;
        if (y === -20) ctx.moveTo(cx, y);
        else ctx.lineTo(cx, y);
      }
      ctx.stroke();
    });
    ctx.shadowBlur = 0;
  }

  function drawTrail() {
    if (trail.length < 2) return;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const alpha = Math.max(0, b.life / 0.42);
      ctx.strokeStyle = b.drifting
        ? `rgba(168, 85, 247, ${alpha * 0.85})`
        : `rgba(34, 211, 238, ${alpha * 0.45})`;
      ctx.lineWidth = b.drifting ? 7 * alpha : 4 * alpha;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  function drawPlayer() {
    if (!player) return;

    let drawX = player.x;
    let drawY = player.y;
    let extraAngle = 0;
    let scale = 1;
    let alpha = 1;

    if (introTimer > 0) {
      const p = 1 - introTimer / INTRO_DURATION;
      const ease = 1 - Math.pow(1 - p, 3);
      if (activeCar.introStyle === "boost") {
        drawY += (1 - ease) * 140;
        scale = 0.85 + 0.15 * ease;
      } else if (activeCar.introStyle === "drift") {
        drawX += Math.sin((1 - ease) * Math.PI * 2) * 34 * (1 - ease);
        extraAngle = Math.sin((1 - ease) * Math.PI * 2) * 0.55 * (1 - ease);
      } else if (activeCar.introStyle === "cyber") {
        scale = 0.3 + 0.7 * ease;
        alpha = ease;
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(drawX, drawY);
    ctx.rotate(player.angle + extraAngle);
    ctx.scale(scale, scale);

    ctx.shadowColor = player.invuln > 0 ? COLORS.shockwave : activeCar.color;
    ctx.shadowBlur = player.invuln > 0 ? 24 : 16;

    // Arka kanat/spoiler
    ctx.fillStyle = activeCar.color;
    ctx.fillRect(-14, 11, 28, 4);
    ctx.fillRect(-14, 8, 3, 5);
    ctx.fillRect(11, 8, 3, 5);

    // Tekerlekler
    ctx.fillStyle = "#0c0f16";
    ctx.fillRect(-15, -12, 4, 7);
    ctx.fillRect(11, -12, 4, 7);
    ctx.fillRect(-15, 6, 4, 7);
    ctx.fillRect(11, 6, 4, 7);

    // Tekerlek neon çizgileri
    ctx.fillStyle = activeCar.color;
    ctx.fillRect(-15, -10, 1, 3);
    ctx.fillRect(14, -10, 1, 3);
    ctx.fillRect(-15, 8, 1, 3);
    ctx.fillRect(14, 8, 1, 3);

    // Araba gövdesi
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(9, -10);
    ctx.lineTo(11, 8);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-9, -10);
    ctx.closePath();
    ctx.fill();

    // Ön farlar
    ctx.fillStyle = activeCar.coreColor;
    ctx.fillRect(-6, -15, 3, 2);
    ctx.fillRect(3, -15, 3, 2);

    // Kokpit
    ctx.fillStyle = activeCar.coreColor;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5, 1);
    ctx.lineTo(5, 5);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-5, 1);
    ctx.closePath();
    ctx.fill();

    // Kaput çizgisi
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, -6);
    ctx.stroke();

    ctx.restore();
    ctx.shadowBlur = 0;
  }

  function drawObstacles() {
    obstacles.forEach((o) => {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.shadowColor = COLORS.obstacleGlow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = COLORS.obstacle;

      if (o.type === "diamond") {
        ctx.rotate(o.rot);
        ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
      } else {
        const r = 7;
        const x = -o.w / 2;
        const y = -o.h / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, o.w, o.h, r);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.shadowBlur = 0;
  }

  function drawOrbs() {
    orbs.forEach((orb) => {
      const pr = orb.r + Math.sin(orb.pulse) * 2.5;
      ctx.save();
      ctx.shadowColor = COLORS.orb;
      ctx.shadowBlur = 16;
      ctx.fillStyle = COLORS.orb;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, pr, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ecfdf5";
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, pr * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawEffects() {
    wreckPieces.forEach((wp) => {
      const alpha = Math.max(0, wp.life / wp.maxLife);
      const sc = wp.shrink ? alpha : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(wp.x, wp.y);
      ctx.rotate(wp.rot);
      ctx.scale(sc, sc);
      ctx.shadowColor = wp.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = wp.color;
      ctx.fillRect(-wp.w / 2, -wp.h / 2, wp.w, wp.h);
      ctx.restore();
    });

    shockwaves.forEach((sw) => {
      ctx.save();
      const baseColor = sw.color || COLORS.shockwave;
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 6 * sw.alpha + 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    particles.forEach((p) => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    floatTexts.forEach((t) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.font = "800 14px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    });
  }

  function render() {
    ctx.save();
    if (shake > 0) {
      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;
      ctx.translate(sx, sy);
    }

    drawRoad();
    drawTrail();
    drawOrbs();
    drawObstacles();
    if (state === "playing" || state === "paused") drawPlayer();
    drawEffects();

    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Garaj seçim kartlarını güncelle
  const carItems = document.querySelectorAll(".car-item");
  function refreshGarageCards() {
    carItems.forEach((ci) => {
      const idx = Number(ci.getAttribute("data-car"));
      const isSelected = idx === selectedCarIndex;
      ci.classList.toggle("active", isSelected);
      const badge = ci.querySelector(".select-badge");
      if (badge) badge.textContent = isSelected ? "SEÇİLDİ" : "SEÇ";
    });
  }
  refreshGarageCards();

  carItems.forEach((item) => {
    item.addEventListener("click", () => {
      const idx = Number(item.getAttribute("data-car"));
      selectedCarIndex = idx;
      activeCar = CARS[idx];
      localStorage.setItem("neon_drift_selected_car", String(idx));
      if (activeCarName) activeCarName.textContent = activeCar.name;
      refreshGarageCards();
    });
  });

  // Buton olayları
  if (startBtn) startBtn.addEventListener("click", startGame);
  if (restartBtn) restartBtn.addEventListener("click", startGame);

  if (pauseBtn) pauseBtn.addEventListener("click", pauseGame);
  if (resumeBtn) resumeBtn.addEventListener("click", resumeGame);

  if (garageBtn) garageBtn.addEventListener("click", () => openGarage("menu"));
  if (pauseGarageBtn) pauseGarageBtn.addEventListener("click", () => openGarage("pause"));
  if (overGarageBtn) overGarageBtn.addEventListener("click", () => openGarage("gameover"));
  if (closeGarageBtn) closeGarageBtn.addEventListener("click", closeGarage);

  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", goToMainMenu);
  if (overMenuBtn) overMenuBtn.addEventListener("click", goToMainMenu);

  // Splash Screen Kapatma
  if (splashScreen) {
    setTimeout(() => {
      splashScreen.classList.add("fade-out");
    }, 2100);
  }

  // Öğretici (Nasıl Oynanır) Kontrolleri
  if (menuHelpBtn && tutorialScreen) {
    menuHelpBtn.addEventListener("click", () => {
      tutorialScreen.classList.remove("hidden");
    });
  }

  if (closeTutorialBtn && tutorialScreen) {
    closeTutorialBtn.addEventListener("click", () => {
      tutorialScreen.classList.add("hidden");
      localStorage.setItem("neon_drift_tutorial_seen", "1");
    });
  }

  // İlk kez oynayanlara açılış ekranı bitince öğreticiyi otomatik göster
  if (!localStorage.getItem("neon_drift_tutorial_seen") && tutorialScreen) {
    setTimeout(() => {
      if (state === "menu") {
        tutorialScreen.classList.remove("hidden");
      }
    }, 2250);
  }

  requestAnimationFrame(loop);
})();