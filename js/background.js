/**
 * Procedural 2D Canvas renderer for the foundry smelting hall background.
 */
export class FoundryBackground {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    // Pre-generate rising embers
    this.embers = Array.from({ length: 48 }, () => this.createEmber(true));

    // Pre-generate subtle drifting smoke wisps
    this.smoke = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 14) * width + (Math.random() - 0.5) * 80,
      y: Math.random() * (height * 0.72),
      radius: 48 + Math.random() * 68,
      speedX: 8 + Math.random() * 14,
      speedY: 10 + Math.random() * 12,
      alpha: 0.04 + Math.random() * 0.05,
    }));

    // Furnaces with temperature values (in °C) and target operating range
    this.minTemp = 200;
    this.maxTemp = 1200;
    this.targetMin = 700;
    this.targetMax = 1050;
    this.configureLevel(1);
  }

  configureLevel(level = 1) {
    const w = this.width;
    this.level = level;
    if (level === 1) {
      // Guided tutorial: two connected furnaces
      this.coolRate = 20;
      this.furnaces = [
        { x: w * 0.3, width: 175, height: 240, heat: 0, temp: 580 },
        { x: w * 0.7, width: 175, height: 240, heat: 0, temp: 580 },
      ];
      this.links = [{ from: 0, to: 1, flow: 0 }];
    } else {
      // Challenging Level 2+: four connected furnace nodes in a chain
      this.coolRate = 24;
      this.furnaces = [
        { x: w * 0.17, width: 132, height: 210, heat: 0, temp: 520 },
        { x: w * 0.39, width: 142, height: 228, heat: 0, temp: 680 },
        { x: w * 0.61, width: 142, height: 228, heat: 0, temp: 560 },
        { x: w * 0.83, width: 132, height: 210, heat: 0, temp: 600 },
      ];
      this.links = [
        { from: 0, to: 1, flow: 0 },
        { from: 1, to: 2, flow: 0 },
        { from: 2, to: 3, flow: 0 },
      ];
    }
  }

  areAllFurnacesOptimal() {
    return this.furnaces.every((f) => f.temp >= this.targetMin && f.temp <= this.targetMax);
  }

  stokeFurnace(index, amount = 1) {
    const f = this.furnaces[index];
    if (!f) return;
    f.heat = Math.min(1.5, f.heat + amount);
    f.temp = Math.min(this.maxTemp, f.temp + 140 * amount);

    // Burst extra embers from the stoked furnace
    const floorY = this.height * 0.76;
    for (let i = 0; i < 12; i++) {
      this.embers.push({
        x: f.x + (Math.random() - 0.5) * f.width * 0.6,
        y: floorY - 30 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 90,
        vy: -(80 + Math.random() * 120),
        size: 1.8 + Math.random() * 3,
        alpha: 0.9,
        flickerSpeed: 6 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (this.embers.length > 90) {
      this.embers.splice(0, this.embers.length - 90);
    }
  }

  createEmber(randomY = false) {
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height * 0.78 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 28,
      vy: -(28 + Math.random() * 64),
      size: 1.2 + Math.random() * 2.6,
      alpha: 0.4 + Math.random() * 0.6,
      flickerSpeed: 3 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
    };
  }

  update(dt) {
    this.time += dt;

    for (const f of this.furnaces) {
      if (f.heat > 0) {
        f.heat = Math.max(0, f.heat - dt * 0.45);
      }
      // Slowly cool each furnace over time
      if (f.temp > this.minTemp) {
        f.temp = Math.max(this.minTemp, f.temp - dt * (this.coolRate || 20));
      }
    }

    // Transfer heat between linked furnaces via metal pipes
    const transferRate = 0.22;
    for (const link of this.links) {
      const a = this.furnaces[link.from];
      const b = this.furnaces[link.to];
      const diff = a.temp - b.temp;
      const transfer = diff * transferRate * dt;
      a.temp = Math.max(this.minTemp, Math.min(this.maxTemp, a.temp - transfer));
      b.temp = Math.max(this.minTemp, Math.min(this.maxTemp, b.temp + transfer));
      // Normalized flow direction & intensity (-1..1)
      link.flow = Math.max(-1, Math.min(1, diff / 350));
    }

    for (const ember of this.embers) {
      ember.x += ember.vx * dt + Math.sin(this.time * 2 + ember.phase) * 10 * dt;
      ember.y += ember.vy * dt;
      if (ember.y < -12 || ember.x < -12 || ember.x > this.width + 12) {
        Object.assign(ember, this.createEmber(false));
      }
    }

    for (const wisp of this.smoke) {
      wisp.x += wisp.speedX * dt;
      wisp.y -= wisp.speedY * dt;
      if (wisp.y + wisp.radius < 0) {
        wisp.y = this.height * 0.76 + wisp.radius;
        wisp.x = Math.random() * this.width;
      }
      if (wisp.x - wisp.radius > this.width) {
        wisp.x = -wisp.radius;
      }
    }
  }

  render(ctx) {
    const w = this.width;
    const h = this.height;
    const floorY = h * 0.76;

    this.drawBackWall(ctx, w, h, floorY);
    this.drawSidePillars(ctx, w, h, floorY);
    this.drawConnectingPipes(ctx, floorY);
    this.drawFurnaces(ctx, floorY);
    this.drawMoltenStream(ctx, w * 0.5, floorY);
    this.drawCatwalkAndGirders(ctx, w, h);
    this.drawCrane(ctx, w, h);
    this.drawFloor(ctx, w, h, floorY);
    this.drawSmoke(ctx);
    this.drawEmbers(ctx);
    this.drawVignette(ctx, w, h);
  }

  drawBackWall(ctx, w, h, floorY) {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    wallGrad.addColorStop(0, "#14100f");
    wallGrad.addColorStop(0.45, "#231915");
    wallGrad.addColorStop(1, "#332016");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, floorY);

    // Subtle industrial brickwork
    ctx.strokeStyle = "rgba(10, 6, 4, 0.45)";
    ctx.lineWidth = 1;
    const brickH = 22;
    const brickW = 54;
    for (let y = 0, row = 0; y < floorY; y += brickH, row++) {
      const offset = (row % 2) * (brickW * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      for (let x = -offset; x < w; x += brickW) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(y + brickH, floorY));
        ctx.stroke();
      }
    }

    // Warm ambient furnace glow washed onto the back wall
    const pulse = 0.92 + Math.sin(this.time * 3.1) * 0.08;
    const glow = ctx.createRadialGradient(w * 0.5, floorY - 120, 30, w * 0.5, floorY - 120, 440);
    glow.addColorStop(0, `rgba(255, 116, 30, ${0.34 * pulse})`);
    glow.addColorStop(0.5, `rgba(210, 72, 18, ${0.14 * pulse})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, floorY);

    // Vertical exhaust pipes along the back wall
    const pipePositions = [w * 0.11, w * 0.35, w * 0.65, w * 0.89];
    for (const px of pipePositions) {
      const pipeGrad = ctx.createLinearGradient(px - 14, 0, px + 14, 0);
      pipeGrad.addColorStop(0, "#120d0c");
      pipeGrad.addColorStop(0.45, "#3b2c25");
      pipeGrad.addColorStop(1, "#16100d");
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(px - 14, 0, 28, floorY);

      ctx.fillStyle = "#261c17";
      for (let py = 80; py < floorY; py += 120) {
        ctx.fillRect(px - 18, py, 36, 10);
      }
    }
  }

  drawSidePillars(ctx, w, h, floorY) {
    const pillars = [
      { x: 0, width: 68 },
      { x: w - 68, width: 68 },
    ];
    for (const p of pillars) {
      const grad = ctx.createLinearGradient(p.x, 0, p.x + p.width, 0);
      grad.addColorStop(0, "#151110");
      grad.addColorStop(0.5, "#2d231e");
      grad.addColorStop(1, "#120d0b");
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, 0, p.width, floorY);

      // Diagonal truss bracing
      ctx.strokeStyle = "rgba(8, 6, 5, 0.7)";
      ctx.lineWidth = 4;
      for (let y = 0; y < floorY; y += 90) {
        ctx.beginPath();
        ctx.moveTo(p.x + 8, y);
        ctx.lineTo(p.x + p.width - 8, y + 90);
        ctx.moveTo(p.x + p.width - 8, y);
        ctx.lineTo(p.x + 8, y + 90);
        ctx.stroke();
      }
    }
  }

  drawFurnaces(ctx, floorY) {
    for (let i = 0; i < this.furnaces.length; i++) {
      const f = this.furnaces[i];
      const left = f.x - f.width * 0.5;
      const top = floorY - f.height;
      const heatBoost = f.heat * 0.45;
      const flicker = Math.min(1.4, 0.88 + Math.sin(this.time * (4.2 + i * 0.9 + f.heat * 6) + i * 1.7) * 0.12 + heatBoost);

      // Hood / chimney
      ctx.fillStyle = "#1f1713";
      ctx.fillRect(f.x - f.width * 0.34, 0, f.width * 0.68, top + 20);

      // Heavy iron arch housing
      ctx.fillStyle = "#2b1f19";
      ctx.beginPath();
      ctx.moveTo(left, floorY);
      ctx.lineTo(left, top + f.width * 0.45);
      ctx.arc(f.x, top + f.width * 0.45, f.width * 0.5, Math.PI, 0, false);
      ctx.lineTo(left + f.width, floorY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#4d382b";
      ctx.lineWidth = 6;
      ctx.stroke();

      // Inner molten opening
      const innerW = f.width * 0.68;
      const innerH = f.height * 0.68;
      const innerTop = floorY - innerH;
      const moltenGrad = ctx.createRadialGradient(
        f.x,
        floorY - innerH * 0.35,
        8,
        f.x,
        floorY - innerH * 0.35,
        innerW * 0.95
      );
      moltenGrad.addColorStop(0, `rgba(255, 244, 184, ${flicker})`);
      moltenGrad.addColorStop(0.35, `rgba(255, 160, 42, ${0.95 * flicker})`);
      moltenGrad.addColorStop(0.7, `rgba(204, 58, 12, ${0.92 * flicker})`);
      moltenGrad.addColorStop(1, "#3b1008");

      ctx.fillStyle = moltenGrad;
      ctx.beginPath();
      ctx.moveTo(f.x - innerW * 0.5, floorY);
      ctx.lineTo(f.x - innerW * 0.5, innerTop + innerW * 0.42);
      ctx.arc(f.x, innerTop + innerW * 0.42, innerW * 0.5, Math.PI, 0, false);
      ctx.lineTo(f.x + innerW * 0.5, floorY);
      ctx.closePath();
      ctx.fill();

      // Iron grate bars across side furnaces
      if (!f.main) {
        ctx.fillStyle = "#1d1410";
        for (let b = -2; b <= 2; b++) {
          ctx.fillRect(f.x + b * 18 - 3, innerTop + 18, 6, innerH - 18);
        }
      }

      // Soft outer halo (expands when stoked)
      const haloRadius = f.width * (1.15 + f.heat * 0.45);
      const halo = ctx.createRadialGradient(f.x, floorY - innerH * 0.4, 20, f.x, floorY - innerH * 0.4, haloRadius);
      halo.addColorStop(0, `rgba(255, 138, 36, ${Math.min(0.62, 0.24 * flicker + f.heat * 0.2)})`);
      halo.addColorStop(1, "rgba(255, 80, 10, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(f.x, floorY - innerH * 0.4, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Temperature meter above each furnace
      this.drawTemperatureMeter(ctx, f.x, top - 28, f.temp, i + 1);
    }
  }

  drawConnectingPipes(ctx, floorY) {
    const pipeY = floorY - 98;
    const pipeH = 22;

    for (const link of this.links) {
      const a = this.furnaces[link.from];
      const b = this.furnaces[link.to];
      const x1 = a.x + a.width * 0.36;
      const x2 = b.x - b.width * 0.36;
      const len = x2 - x1;
      const absFlow = Math.abs(link.flow);

      // Outer heavy iron pipe
      const pipeGrad = ctx.createLinearGradient(0, pipeY - pipeH * 0.5, 0, pipeY + pipeH * 0.5);
      pipeGrad.addColorStop(0, "#4a382e");
      pipeGrad.addColorStop(0.5, "#231a15");
      pipeGrad.addColorStop(1, "#120c0a");
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(x1, pipeY - pipeH * 0.5, len, pipeH);

      // Glowing heat core inside pipe window
      const glowAlpha = Math.min(0.95, 0.25 + absFlow * 0.7);
      ctx.fillStyle = `rgba(255, 130, 34, ${glowAlpha})`;
      ctx.fillRect(x1, pipeY - 4, len, 8);

      // Soft outer heat bloom around the pipe
      const bloomGrad = ctx.createLinearGradient(0, pipeY - 24, 0, pipeY + 24);
      bloomGrad.addColorStop(0, "rgba(255, 110, 20, 0)");
      bloomGrad.addColorStop(0.5, `rgba(255, 140, 42, ${absFlow * 0.38})`);
      bloomGrad.addColorStop(1, "rgba(255, 110, 20, 0)");
      ctx.fillStyle = bloomGrad;
      ctx.fillRect(x1, pipeY - 24, len, 48);

      // Animated glowing heat pulses moving toward the cooler furnace
      if (absFlow > 0.04) {
        const dir = link.flow >= 0 ? 1 : -1;
        const speed = 70 + absFlow * 110;
        const count = 3;
        for (let i = 0; i < count; i++) {
          let phase = ((this.time * speed) / len + i / count) % 1;
          if (dir < 0) phase = 1 - phase;
          const px = x1 + phase * len;
          const pg = ctx.createRadialGradient(px, pipeY, 1, px, pipeY, 14);
          pg.addColorStop(0, `rgba(255, 245, 185, ${Math.min(1, 0.55 + absFlow * 0.45)})`);
          pg.addColorStop(1, "rgba(255, 100, 15, 0)");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, pipeY, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Iron flange collars
      ctx.fillStyle = "#3c2e26";
      for (const fx of [x1 + 6, x1 + len * 0.5 - 5, x2 - 16]) {
        ctx.fillRect(fx, pipeY - pipeH * 0.5 - 4, 10, pipeH + 8);
      }
    }
  }

  drawTemperatureMeter(ctx, cx, cy, temp, index) {
    const meterW = 112;
    const meterH = 12;
    const ratio = Math.max(0, Math.min(1, (temp - this.minTemp) / (this.maxTemp - this.minTemp)));
    const isOptimal = temp >= this.targetMin && temp <= this.targetMax;

    // Backing panel
    ctx.save();
    ctx.fillStyle = "rgba(18, 12, 9, 0.86)";
    ctx.strokeStyle = isOptimal ? "rgba(140, 235, 140, 0.78)" : "rgba(255, 176, 92, 0.45)";
    ctx.lineWidth = isOptimal ? 2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - meterW * 0.5 - 8, cy - 22, meterW + 16, 42, 6);
    ctx.fill();
    ctx.stroke();

    // Label & numeric temperature
    ctx.font = "bold 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = isOptimal ? "#b4f2b4" : "#d9b48a";
    ctx.fillText(isOptimal ? `F${index} OK` : `F${index}`, cx - meterW * 0.5, cy - 11);

    ctx.textAlign = "right";
    ctx.fillStyle = ratio > 0.78 ? "#ffe699" : ratio > 0.4 ? "#ffab52" : "#9ec5e6";
    ctx.fillText(`${Math.round(temp)}°C`, cx + meterW * 0.5, cy - 11);

    // Bar track
    ctx.fillStyle = "#2a1e18";
    ctx.beginPath();
    ctx.roundRect(cx - meterW * 0.5, cy, meterW, meterH, 4);
    ctx.fill();

    // Bar fill
    const fillW = Math.max(4, meterW * ratio);
    const barGrad = ctx.createLinearGradient(cx - meterW * 0.5, 0, cx + meterW * 0.5, 0);
    barGrad.addColorStop(0, "#4b8ec2");
    barGrad.addColorStop(0.45, "#e87a24");
    barGrad.addColorStop(1, "#fff099");
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(cx - meterW * 0.5, cy, fillW, meterH, 4);
    ctx.fill();

    // Target zone bracket markers on the bar
    const minRatio = (this.targetMin - this.minTemp) / (this.maxTemp - this.minTemp);
    const maxRatio = (this.targetMax - this.minTemp) / (this.maxTemp - this.minTemp);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.5;
    for (const r of [minRatio, maxRatio]) {
      const mx = cx - meterW * 0.5 + meterW * r;
      ctx.beginPath();
      ctx.moveTo(mx, cy - 1);
      ctx.lineTo(mx, cy + meterH + 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMoltenStream(ctx, cx, floorY) {
    const pulse = 0.9 + Math.sin(this.time * 9.5) * 0.1;
    const streamW = 14 + Math.sin(this.time * 6) * 2;
    const topY = floorY - 125;

    // Pouring spout lip
    ctx.fillStyle = "#261b16";
    ctx.fillRect(cx - 28, topY - 12, 56, 16);

    // Molten pour stream
    const streamGrad = ctx.createLinearGradient(cx - streamW, 0, cx + streamW, 0);
    streamGrad.addColorStop(0, "rgba(255, 92, 18, 0.85)");
    streamGrad.addColorStop(0.5, `rgba(255, 245, 195, ${pulse})`);
    streamGrad.addColorStop(1, "rgba(255, 92, 18, 0.85)");
    ctx.fillStyle = streamGrad;
    ctx.fillRect(cx - streamW * 0.5, topY, streamW, floorY - topY + 28);

    // Small splash cauldron / trough on floor
    ctx.fillStyle = "#1c1512";
    ctx.beginPath();
    ctx.moveTo(cx - 56, floorY + 28);
    ctx.lineTo(cx - 72, floorY - 6);
    ctx.lineTo(cx + 72, floorY - 6);
    ctx.lineTo(cx + 56, floorY + 28);
    ctx.closePath();
    ctx.fill();

    const poolGlow = ctx.createRadialGradient(cx, floorY - 2, 4, cx, floorY - 2, 72);
    poolGlow.addColorStop(0, `rgba(255, 232, 160, ${0.9 * pulse})`);
    poolGlow.addColorStop(0.5, `rgba(255, 118, 28, ${0.55 * pulse})`);
    poolGlow.addColorStop(1, "rgba(255, 60, 0, 0)");
    ctx.fillStyle = poolGlow;
    ctx.fillRect(cx - 76, floorY - 24, 152, 36);
  }

  drawCatwalkAndGirders(ctx, w, h) {
    // Upper ceiling truss beam
    ctx.fillStyle = "#14100f";
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = "#261c17";
    ctx.fillRect(0, 54, w, 12);

    // Mid-level catwalk
    const catY = h * 0.28;
    ctx.fillStyle = "#1e1714";
    ctx.fillRect(0, catY, w, 14);
    ctx.strokeStyle = "#3a2b23";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, catY - 26);
    ctx.lineTo(w, catY - 26);
    ctx.moveTo(0, catY - 13);
    ctx.lineTo(w, catY - 13);
    for (let x = 0; x < w; x += 48) {
      ctx.moveTo(x, catY);
      ctx.lineTo(x, catY - 26);
    }
    ctx.stroke();

    // Hanging industrial lamps
    const lampXs = [w * 0.22, w * 0.5, w * 0.78];
    for (const lx of lampXs) {
      ctx.strokeStyle = "#14100e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 66);
      ctx.lineTo(lx, 112);
      ctx.stroke();

      ctx.fillStyle = "#2a201b";
      ctx.beginPath();
      ctx.moveTo(lx - 18, 126);
      ctx.lineTo(lx - 8, 112);
      ctx.lineTo(lx + 8, 112);
      ctx.lineTo(lx + 18, 126);
      ctx.closePath();
      ctx.fill();

      const lampGlow = ctx.createRadialGradient(lx, 128, 2, lx, 128, 90);
      lampGlow.addColorStop(0, "rgba(255, 200, 120, 0.55)");
      lampGlow.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = lampGlow;
      ctx.beginPath();
      ctx.arc(lx, 128, 90, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCrane(ctx, w) {
    const sway = Math.sin(this.time * 0.7) * 6;
    const craneX = w * 0.66 + sway;

    ctx.strokeStyle = "#3a2d26";
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(craneX, 66);
    ctx.lineTo(craneX, 185);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hook block
    ctx.fillStyle = "#5a4229";
    ctx.fillRect(craneX - 10, 185, 20, 14);
    ctx.strokeStyle = "#231a15";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(craneX, 208, 10, Math.PI * 0.1, Math.PI * 1.15, false);
    ctx.stroke();
  }

  drawFloor(ctx, w, h, floorY) {
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, "#2f221b");
    floorGrad.addColorStop(0.25, "#211915");
    floorGrad.addColorStop(1, "#0f0b09");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Perspective steel floor seams
    ctx.strokeStyle = "rgba(8, 5, 4, 0.6)";
    ctx.lineWidth = 2;
    const vpX = w * 0.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vpX + i * 85, floorY);
      ctx.lineTo(vpX + i * 190, h);
      ctx.stroke();
    }
    for (const fy of [floorY + 28, floorY + 68, floorY + 120]) {
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(w, fy);
      ctx.stroke();
    }

    // Warm furnace reflections on the floor
    const pulse = 0.88 + Math.sin(this.time * 3.4) * 0.12;
    for (const f of this.furnaces) {
      const refGrad = ctx.createRadialGradient(f.x, floorY + 10, 10, f.x, floorY + 42, f.width * 1.1);
      refGrad.addColorStop(0, `rgba(255, 130, 36, ${0.3 * pulse})`);
      refGrad.addColorStop(1, "rgba(255, 90, 16, 0)");
      ctx.fillStyle = refGrad;
      ctx.fillRect(f.x - f.width * 1.2, floorY, f.width * 2.4, h - floorY);
    }
  }

  drawSmoke(ctx) {
    for (const wisp of this.smoke) {
      const g = ctx.createRadialGradient(wisp.x, wisp.y, 4, wisp.x, wisp.y, wisp.radius);
      g.addColorStop(0, `rgba(92, 68, 54, ${wisp.alpha})`);
      g.addColorStop(1, "rgba(30, 20, 16, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(wisp.x, wisp.y, wisp.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawEmbers(ctx) {
    for (const ember of this.embers) {
      const twinkle = 0.55 + Math.sin(this.time * ember.flickerSpeed + ember.phase) * 0.45;
      ctx.fillStyle = `rgba(255, 178, 72, ${ember.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawVignette(ctx, w, h) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
