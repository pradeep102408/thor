import { SoundManager } from "./audio.js";
import { FoundryBackground } from "./background.js";
import { Bellows } from "./bellows.js";
import { Player } from "./player.js";
import { SlagCrust } from "./slag.js";

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export class Game {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;

    this.width = LOGICAL_WIDTH;
    this.height = LOGICAL_HEIGHT;
    this.state = "title"; // "title" | "playing" | "paused"
    this.score = 0;
    this.level = 1;
    this.progress = 0; // 0..100 toward next level
    this.actionCount = 0;
    this.gravityDir = 0; // 0=Down, 1=Left, 2=Up, 3=Right
    this.rotationFlash = 0;

    this.keys = new Set();
    this.pointer = { x: this.width * 0.5, y: this.height * 0.5, down: false };

    this.background = new FoundryBackground(this.width, this.height);
    this.sound = new SoundManager();
    this.player = new Player(this.width * 0.5, this.height * 0.88, {
      minX: 72,
      maxX: this.width - 72,
      minY: this.height * 0.78,
      maxY: this.height - 20,
    });
    this.tutorialStep = 0; // 0: pump B1, 1: pump B2, 2: balance both
    this.activatedBellows = new Set();
    this.setupLevel(1);

    this.lastTimestamp = 0;
    this.rafId = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.loop = this.loop.bind(this);

    this.bindEvents();
    this.resize();
    this.syncUI();
  }

  setupLevel(level) {
    this.level = level;
    this.progress = 0;
    this.background.configureLevel(level);
    const floorY = this.height * 0.76;

    if (level === 1) {
      // Guided tutorial level: 2 connected furnaces, 2 bellows, 1 manageable slag crust
      this.tutorialStep = 0;
      this.activatedBellows = new Set();
      this.bellows = [
        new Bellows(1, this.width * 0.3 - 125, floorY + 26, 1),
        new Bellows(2, this.width * 0.7 + 125, floorY + 26, -1),
      ];
      this.slagCrusts = [
        new SlagCrust(this.width * 0.5, this.height * 0.88 + 4, 80),
      ];
      this.platforms = [
        { x: this.width * 0.5 - 76, y: this.height * 0.72, width: 152, height: 16 },
      ];
    } else {
      // Level 2+: 4 connected furnace nodes, 4 bellows, 3 active slag crust obstacles, 3 platforms
      this.tutorialStep = 2;
      this.activatedBellows = new Set();
      this.bellows = [
        new Bellows(1, this.width * 0.17 - 95, floorY + 26, 1),
        new Bellows(2, this.width * 0.39 - 98, floorY + 26, 1),
        new Bellows(3, this.width * 0.61 + 98, floorY + 26, -1),
        new Bellows(4, this.width * 0.83 + 95, floorY + 26, -1),
      ];
      this.slagCrusts = [
        new SlagCrust(this.width * 0.28, this.height * 0.88 + 4, 82, {
          patrolRange: 48,
          patrolSpeed: 1.35,
          phaseOffset: 0,
        }),
        new SlagCrust(this.width * 0.5, this.height * 0.88 + 4, 90, {
          patrolRange: 58,
          patrolSpeed: 1.15,
          phaseOffset: 2.1,
        }),
        new SlagCrust(this.width * 0.72, this.height * 0.88 + 4, 82, {
          patrolRange: 48,
          patrolSpeed: 1.35,
          phaseOffset: 4.2,
        }),
      ];
      this.platforms = [
        { x: this.width * 0.28 - 64, y: this.height * 0.72, width: 128, height: 16 },
        { x: this.width * 0.5 - 68, y: this.height * 0.69, width: 136, height: 16 },
        { x: this.width * 0.72 - 64, y: this.height * 0.72, width: 128, height: 16 },
      ];
    }

    this.player.x = this.width * 0.5;
    this.player.y = this.player.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.actionCount = 0;
    this.gravityDir = 0;
    this.rotationFlash = 0;
    this.player.setGravityDir(0);
    this.entities = [...this.bellows, ...this.slagCrusts, this.player];
  }

  bindEvents() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("resize", () => this.resize());

    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * this.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * this.height;
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * this.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * this.height;
      this.pointer.down = true;

      if (this.state === "playing") {
        this.activateBellowsAt(this.pointer.x, this.pointer.y);
      }
    });

    window.addEventListener("pointerup", () => {
      this.pointer.down = false;
    });

    this.ui.startBtn?.addEventListener("click", () => this.start());
    this.ui.howtoBtn?.addEventListener("click", () => this.openHowTo());
    this.ui.howtoStartBtn?.addEventListener("click", () => this.start());
    this.ui.howtoBackBtn?.addEventListener("click", () => this.closeHowTo());
    this.ui.pauseBtn?.addEventListener("click", () => {
      if (this.state === "playing") this.pause();
      else if (this.state === "paused") this.resume();
    });
    this.ui.restartBtn?.addEventListener("click", () => this.replayLevel());
    this.ui.homeBtn?.addEventListener("click", () => this.goHome());
    this.ui.resumeBtn?.addEventListener("click", () => this.resume());
    this.ui.pauseRestartBtn?.addEventListener("click", () => this.replayLevel());
    this.ui.pauseHomeBtn?.addEventListener("click", () => this.goHome());
    this.ui.nextLevelBtn?.addEventListener("click", () => this.nextLevel());
    this.ui.replayBtn?.addEventListener("click", () => this.replayLevel());
    this.ui.retryBtn?.addEventListener("click", () => this.replayLevel());
    this.ui.gameoverHomeBtn?.addEventListener("click", () => this.goHome());
    this.ui.soundBtn?.addEventListener("click", () => this.toggleSound());
  }

  goHome() {
    this.state = "title";
    this.setupLevel(1);
    this.score = 0;
    this.syncUI();
  }

  toggleSound() {
    const enabled = this.sound.toggle();
    if (this.ui.soundBtn) {
      this.ui.soundBtn.textContent = enabled ? "SFX: ON" : "SFX: OFF";
      this.ui.soundBtn.classList.toggle("muted", !enabled);
    }
  }

  handleKeyDown(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    this.keys.add(e.code);

    if (this.state === "title" && (e.code === "Enter" || e.code === "Space")) {
      this.start();
    } else if (this.state === "playing" && (e.code === "Space" || e.code === "KeyE")) {
      this.player.triggerPump();
      this.pumpNearestBellows();
    } else if (e.code === "Escape" && this.state === "howto") {
      this.closeHowTo();
    } else if (e.code === "KeyR" && (this.state === "playing" || this.state === "paused" || this.state === "gameover")) {
      this.replayLevel();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (this.state === "playing") {
        this.pause();
      } else if (this.state === "paused") {
        this.resume();
      }
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  activateBellows(bellows) {
    if (!bellows) return;
    bellows.compress();
    this.background.stokeFurnace(bellows.id - 1, 1);
    this.sound.playBellows();
    this.sound.playFurnace();
    this.score += 1;

    // Rotate gravity 90° clockwise after every fifth bellows action
    this.actionCount += 1;
    if (this.actionCount % 5 === 0) {
      this.gravityDir = (this.gravityDir + 1) % 4;
      this.rotationFlash = 0.7;
      this.player.setGravityDir(this.gravityDir);
      this.sound.playGravityShift();
    }

    // Track activated bellows across all levels
    this.activatedBellows.add(bellows.id);
    if (this.level === 1) {
      if (this.activatedBellows.has(1) && this.activatedBellows.has(2)) {
        this.tutorialStep = 2;
      } else if (this.activatedBellows.has(1)) {
        this.tutorialStep = 1;
      } else {
        this.tutorialStep = 0;
      }
    }

    this.syncUI();
  }

  activateBellowsAt(x, y) {
    for (const b of this.bellows) {
      const dx = Math.abs(x - b.x);
      const dy = y - (b.y - 38);
      if (dx <= b.width * 0.65 && Math.abs(dy) <= b.height * 0.85) {
        this.player.triggerPump();
        this.activateBellows(b);
        return true;
      }
    }
    return false;
  }

  pumpNearestBellows() {
    let closest = null;
    let minDist = 110;
    for (const b of this.bellows) {
      const dist = Math.hypot(this.player.x - b.x, this.player.y - b.y);
      if (dist < minDist) {
        minDist = dist;
        closest = b;
      }
    }
    if (closest) {
      this.activateBellows(closest);
    }
  }

  openHowTo() {
    this.state = "howto";
    this.syncUI();
  }

  closeHowTo() {
    this.state = "title";
    this.syncUI();
  }

  start() {
    this.state = "playing";
    this.score = 0;
    this.sound.startAmbient();
    this.setupLevel(1);
    this.syncUI();
  }

  completeLevel() {
    this.state = "victory";
    this.sound.playVictory();
    const isFinal = this.level >= 2;
    if (this.ui.victoryTitleEl) {
      this.ui.victoryTitleEl.textContent = isFinal ? "FOUNDRY MASTERED!" : `LEVEL ${this.level} COMPLETE!`;
    }
    if (this.ui.victoryTextEl) {
      this.ui.victoryTextEl.textContent = isFinal
        ? `Victory! You balanced all 4 linked furnaces through gravity shifts and active slag. Final Score: ${Math.floor(this.score)}`
        : `Tutorial cleared! Both furnaces stayed balanced. Score: ${Math.floor(this.score)}`;
    }
    if (this.ui.nextLevelBtn) {
      this.ui.nextLevelBtn.textContent = isFinal ? "Play Again" : "Next Level";
    }
    this.syncUI();
  }

  loseLevel(reason) {
    this.state = "gameover";
    if (this.ui.gameoverTextEl) {
      this.ui.gameoverTextEl.textContent = reason || `A furnace cooled down to 200°C! Score: ${Math.floor(this.score)}`;
    }
    this.syncUI();
  }

  nextLevel() {
    const targetLevel = this.level >= 2 ? 1 : this.level + 1;
    if (this.level >= 2) {
      this.score = 0;
    }
    this.setupLevel(targetLevel);
    this.state = "playing";
    this.lastTimestamp = performance.now();
    this.syncUI();
  }

  replayLevel() {
    this.setupLevel(this.level);
    this.state = "playing";
    this.lastTimestamp = performance.now();
    this.syncUI();
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.syncUI();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.lastTimestamp = performance.now();
    this.syncUI();
  }

  syncUI() {
    this.ui.titleOverlay?.classList.toggle("hidden", this.state !== "title");
    this.ui.howtoOverlay?.classList.toggle("hidden", this.state !== "howto");
    this.ui.pauseOverlay?.classList.toggle("hidden", this.state !== "paused");
    this.ui.victoryOverlay?.classList.toggle("hidden", this.state !== "victory");
    this.ui.gameoverOverlay?.classList.toggle("hidden", this.state !== "gameover");
    this.ui.hud?.classList.toggle("hidden", this.state === "title" || this.state === "howto");

    if (this.ui.levelEl) {
      this.ui.levelEl.textContent = String(this.level);
    }
    if (this.ui.scoreEl) {
      this.ui.scoreEl.textContent = String(Math.floor(this.score));
    }
    if (this.ui.tempEl && this.background?.furnaces?.length) {
      const avg = this.background.furnaces.reduce((sum, f) => sum + f.temp, 0) / this.background.furnaces.length;
      this.ui.tempEl.textContent = `${Math.round(avg)}°C`;
    }
    if (this.ui.progressFillEl) {
      this.ui.progressFillEl.style.width = `${Math.round(this.progress)}%`;
    }
    if (this.ui.progressPctEl) {
      this.ui.progressPctEl.textContent = `${Math.round(this.progress)}%`;
    }
    if (this.ui.stateEl) {
      this.ui.stateEl.textContent = this.state.toUpperCase();
    }
  }

  run() {
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.state === "paused") {
      return;
    }

    // Keep the foundry background alive on both title and playing screens
    this.background.update(dt);

    if (this.state !== "playing") {
      return;
    }

    // Update gravity rotation flash timer
    if (this.rotationFlash > 0) {
      this.rotationFlash = Math.max(0, this.rotationFlash - dt);
    }

    // Update game entities, player, physics, and collisions
    for (const entity of this.entities) {
      entity.update?.(dt, this);
    }

    // Lose condition: if any furnace cools completely to minTemp (200°C)
    const coldIndex = this.background.furnaces.findIndex((f) => f.temp <= this.background.minTemp);
    if (coldIndex !== -1) {
      this.loseLevel(`Furnace F${coldIndex + 1} cooled to 200°C! Final Score: ${Math.floor(this.score)}`);
      return;
    }

    // Objective bonus: require all bellows nodes to be activated, then hold all furnaces balanced
    const requiredBellows = this.bellows.length;
    const bellowsReady = this.activatedBellows.size >= requiredBellows;
    if (bellowsReady && this.background.areAllFurnacesOptimal()) {
      this.score += dt * 5;
      this.progress = Math.min(100, this.progress + dt * 12);
      if (this.progress >= 100) {
        this.completeLevel();
        return;
      }
      if (this.ui.stateEl) {
        this.ui.stateEl.textContent = "BALANCED";
      }
    } else if (this.ui.stateEl) {
      this.ui.stateEl.textContent = "STOKING";
    }

    if (this.ui.objectiveEl) {
      if (this.level === 1) {
        if (this.tutorialStep === 0) {
          this.ui.objectiveEl.textContent = "Tutorial 1/3: Walk to B1 and press E or Click";
        } else if (this.tutorialStep === 1) {
          this.ui.objectiveEl.textContent = "Tutorial 2/3: Pump B2 to heat the second furnace";
        } else {
          this.ui.objectiveEl.textContent = "Tutorial 3/3: Keep F1 & F2 between 700°C–1050°C";
        }
      } else if (!bellowsReady) {
        this.ui.objectiveEl.textContent = `Activate B1–B4 (${this.activatedBellows.size}/${requiredBellows}) & balance F1–F4`;
      } else {
        this.ui.objectiveEl.textContent = "Keep F1–F4 between 700°C–1050°C";
      }
    }

    if (this.ui.levelEl) {
      this.ui.levelEl.textContent = String(this.level);
    }
    if (this.ui.scoreEl) {
      this.ui.scoreEl.textContent = String(Math.floor(this.score));
    }
    if (this.ui.tempEl && this.background?.furnaces?.length) {
      const avg = this.background.furnaces.reduce((sum, f) => sum + f.temp, 0) / this.background.furnaces.length;
      this.ui.tempEl.textContent = `${Math.round(avg)}°C`;
    }
    if (this.ui.progressFillEl) {
      this.ui.progressFillEl.style.width = `${Math.round(this.progress)}%`;
    }
    if (this.ui.progressPctEl) {
      this.ui.progressPctEl.textContent = `${Math.round(this.progress)}%`;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Foundry smelting hall background
    this.background.render(ctx);

    // 1.5 Raised iron platforms
    this.drawPlatforms(ctx);

    // 2. Game entities layer
    for (const entity of this.entities) {
      entity.render?.(ctx, this);
    }

    // 3. Visual effect during gravity rotation
    if (this.rotationFlash > 0) {
      const alpha = this.rotationFlash / 0.7;
      const labels = ["GRAVITY ↓", "GRAVITY ←", "GRAVITY ↑", "GRAVITY →"];
      ctx.save();
      ctx.fillStyle = `rgba(255, 168, 56, ${alpha * 0.22})`;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.strokeStyle = `rgba(255, 210, 110, ${alpha * 0.8})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, this.width - 8, this.height - 8);

      ctx.fillStyle = `rgba(255, 240, 195, ${alpha})`;
      ctx.font = "bold 36px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`↻ ${labels[this.gravityDir]}`, this.width * 0.5, this.height * 0.42);
      ctx.restore();
    }
  }

  drawPlatforms(ctx) {
    for (const plat of this.platforms) {
      ctx.save();
      // Support brackets
      ctx.fillStyle = "#1c1512";
      ctx.fillRect(plat.x + 12, plat.y + plat.height, 8, 22);
      ctx.fillRect(plat.x + plat.width - 20, plat.y + plat.height, 8, 22);

      // Steel deck
      const grad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.height);
      grad.addColorStop(0, "#5e4638");
      grad.addColorStop(0.5, "#33251e");
      grad.addColorStop(1, "#18110e");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 4);
      ctx.fill();

      // Top highlight lip
      ctx.strokeStyle = "#b88a5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plat.x + 3, plat.y + 1);
      ctx.lineTo(plat.x + plat.width - 3, plat.y + 1);
      ctx.stroke();
      ctx.restore();
    }
  }
}
