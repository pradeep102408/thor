/**
 * Interactive molten-slag bellows (air bladder) placed near a furnace.
 */
export class Bellows {
  constructor(id, x, y, nozzleDir = 1) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.nozzleDir = nozzleDir; // 1 = points right, -1 = points left

    this.width = 76;
    this.height = 56;
    this.time = Math.random() * Math.PI * 2;
    this.compression = 0; // 0 = expanded, 1 = fully compressed
    this.animTimer = 0;
    this.animDuration = 0.36;
    this.isHighlighted = false;
    this.puffs = [];
  }

  compress() {
    this.animTimer = this.animDuration;
    // Emit a burst of air/ember puffs from the nozzle
    const nozzleX = this.x + this.nozzleDir * (this.width * 0.5 + 18);
    const nozzleY = this.y - 26;
    for (let i = 0; i < 6; i++) {
      this.puffs.push({
        x: nozzleX,
        y: nozzleY + (Math.random() - 0.5) * 10,
        vx: this.nozzleDir * (70 + Math.random() * 65),
        vy: (Math.random() - 0.65) * 45,
        radius: 5 + Math.random() * 5,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
  }

  update(dt, game) {
    this.time += dt;

    if (this.animTimer > 0) {
      this.animTimer = Math.max(0, this.animTimer - dt);
      const t = 1 - this.animTimer / this.animDuration;
      // Fast squash in, smooth spring rebound out
      this.compression = t < 0.32 ? t / 0.32 : 1 - (t - 0.32) / 0.68;
    } else {
      this.compression = 0;
    }

    // Highlight when player is close enough to pump
    if (game?.player) {
      const dist = Math.hypot(game.player.x - this.x, game.player.y - this.y);
      this.isHighlighted = dist < 110;
    }

    // Update air puffs
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.radius += 18 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.puffs.splice(i, 1);
      }
    }
  }

  render(ctx) {
    const idleBreath = Math.sin(this.time * 2.2) * 0.04;
    const squash = this.compression * 0.44 + idleBreath;
    const scaleY = 1 - squash;
    const scaleX = 1 + squash * 0.22;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle proximity highlight ring
    if (this.isHighlighted) {
      const pulse = 0.55 + Math.sin(this.time * 8) * 0.25;
      ctx.strokeStyle = `rgba(255, 200, 90, ${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 46, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Heavy iron stand / base frame
    ctx.fillStyle = "#261d18";
    ctx.beginPath();
    ctx.roundRect(-36, -10, 72, 14, 4);
    ctx.fill();
    ctx.strokeStyle = "#4d3a2e";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brass nozzle pipe pointing toward the furnace
    ctx.save();
    ctx.scale(this.nozzleDir, 1);
    ctx.fillStyle = "#9c6b2e";
    ctx.fillRect(28, -32, 22, 12);
    ctx.fillStyle = "#e0a94c";
    ctx.fillRect(46, -35, 7, 18);
    // Nozzle ember glow during compression
    if (this.compression > 0.05) {
      const g = ctx.createRadialGradient(54, -26, 2, 54, -26, 22);
      g.addColorStop(0, `rgba(255, 240, 170, ${this.compression * 0.9})`);
      g.addColorStop(1, "rgba(255, 110, 20, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(54, -26, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Accordion air bladder body
    ctx.save();
    ctx.translate(0, -10);
    ctx.scale(scaleX, scaleY);

    // Outer bladder body
    const leatherGrad = ctx.createLinearGradient(0, -48, 0, 0);
    leatherGrad.addColorStop(0, "#b85a24");
    leatherGrad.addColorStop(0.5, "#8a3814");
    leatherGrad.addColorStop(1, "#4f1e0c");
    ctx.fillStyle = leatherGrad;
    ctx.beginPath();
    ctx.roundRect(-32, -48, 64, 48, 10);
    ctx.fill();

    // Accordion ribs for easy identification
    ctx.strokeStyle = "#f2b866";
    ctx.lineWidth = 2.5;
    for (const ry of [-36, -24, -12]) {
      ctx.beginPath();
      ctx.moveTo(-29, ry);
      ctx.lineTo(29, ry);
      ctx.stroke();
    }

    // Top wooden/brass cap plate
    ctx.fillStyle = "#3a2519";
    ctx.beginPath();
    ctx.roundRect(-35, -54, 70, 10, 4);
    ctx.fill();
    ctx.strokeStyle = "#d99d45";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brass rivets on cap plate
    ctx.fillStyle = "#ffd98a";
    for (const rx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.arc(rx, -49, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Clear identification badge above bellows
    const badgeY = -78 - Math.sin(this.time * 3) * 2;
    ctx.fillStyle = this.isHighlighted ? "#ff9e36" : "rgba(24, 16, 12, 0.88)";
    ctx.strokeStyle = "#ffbb66";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-14, badgeY - 12, 28, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.isHighlighted ? "#1a1009" : "#ffe4b5";
    ctx.font = "bold 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`B${this.id}`, 0, badgeY - 1);

    ctx.restore();

    // Render air/spark puffs in world space
    for (const p of this.puffs) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = `rgba(255, 220, 150, ${alpha * 0.65})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
