/**
 * Cooling slag crust floor hazard with glowing cracks and warning effects.
 */
export class SlagCrust {
  constructor(x, y, width = 94, options = {}) {
    this.baseX = x;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = 24;
    this.time = Math.random() * Math.PI * 2;
    this.hitCooldown = 0;
    this.isTriggered = false;

    // Optional active movement for higher levels (Level 2+)
    this.patrolRange = options.patrolRange || 0;
    this.patrolSpeed = options.patrolSpeed || 0;
    this.phaseOffset = options.phaseOffset || 0;
  }

  update(dt, game) {
    this.time += dt;
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    // Active shifting slag crust movement on Level 2+
    if (this.patrolRange > 0 && this.patrolSpeed > 0) {
      this.x = this.baseX + Math.sin(this.time * this.patrolSpeed + this.phaseOffset) * this.patrolRange;
    }

    this.isTriggered = false;
    const p = game?.player;
    if (!p) return;

    // Only affect player if they are near the ground on top of the slag patch
    const horizontalOverlap = Math.abs(p.x - this.x) < (this.width * 0.5 + 14);
    const onFloor = Math.abs(p.y - p.groundY) < 18;

    if (horizontalOverlap && onFloor) {
      this.isTriggered = true;
      // Slow player down on hot cooling slag
      p.vx *= Math.pow(0.25, dt * 6);

      if (this.hitCooldown <= 0) {
        this.hitCooldown = 0.85;
        // Slight knockback nudge away from the center of the slag
        const pushDir = p.x >= this.x ? 1 : -1;
        p.vx = pushDir * 220;
        p.vy = -260;
        p.onGround = false;

        // Small score penalty on contact
        game.score = Math.max(0, game.score - 2);
        game.syncUI?.();
      }
    }
  }

  render(ctx) {
    const pulse = 0.65 + Math.sin(this.time * 5.2) * 0.35;
    const halfW = this.width * 0.5;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle warning glow pool beneath the slag crust
    const warnGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, halfW + 18);
    warnGlow.addColorStop(0, `rgba(255, 110, 24, ${this.isTriggered ? 0.55 : 0.28 * pulse})`);
    warnGlow.addColorStop(1, "rgba(255, 60, 0, 0)");
    ctx.fillStyle = warnGlow;
    ctx.beginPath();
    ctx.ellipse(0, 0, halfW + 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged dark cooled slag crust mound
    ctx.fillStyle = "#261b17";
    ctx.strokeStyle = `rgba(255, 128, 36, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfW, 6);
    ctx.lineTo(-halfW + 10, -8);
    ctx.lineTo(-halfW * 0.45, -14);
    ctx.lineTo(-6, -10);
    ctx.lineTo(14, -15);
    ctx.lineTo(halfW * 0.62, -9);
    ctx.lineTo(halfW, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing molten cracks across the crust
    ctx.strokeStyle = `rgba(255, 198, 76, ${0.55 + pulse * 0.45})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.65, 2);
    ctx.lineTo(-halfW * 0.35, -7);
    ctx.lineTo(-4, -2);
    ctx.lineTo(halfW * 0.25, -9);
    ctx.lineTo(halfW * 0.55, 1);
    ctx.stroke();

    // Floating warning sign icon above the hazard
    const warnY = -30 - Math.sin(this.time * 4.5) * 3;
    ctx.fillStyle = this.isTriggered ? "#ff4d24" : `rgba(255, 136, 36, ${0.7 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(0, warnY - 10);
    ctx.lineTo(10, warnY + 7);
    ctx.lineTo(-10, warnY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1a0e08";
    ctx.font = "bold 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 0, warnY + 1);

    ctx.restore();
  }
}
