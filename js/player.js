/**
 * Foundry worker player character with procedural animations and keyboard movement.
 */
export class Player {
  constructor(x, y, bounds) {
    this.x = x;
    this.y = y;
    this.bounds = bounds; // { minX, maxX, minY, maxY }

    this.width = 48;
    this.height = 82;
    this.speedX = 280;
    this.speedY = 170;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    this.animTime = 0;
    this.isMoving = false;
    this.pumpTimer = 0;
  }

  triggerPump() {
    this.pumpTimer = 0.28;
  }

  update(dt, game) {
    const keys = game.keys;
    let moveX = 0;
    let moveY = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;

    // Normalize diagonal movement
    if (moveX !== 0 && moveY !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveY *= inv;
    }

    this.vx = moveX * this.speedX;
    this.vy = moveY * this.speedY;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep player strictly inside the game screen / floor bounds
    const halfW = this.width * 0.5;
    this.x = Math.max(this.bounds.minX + halfW, Math.min(this.bounds.maxX - halfW, this.x));
    this.y = Math.max(this.bounds.minY, Math.min(this.bounds.maxY, this.y));

    if (moveX !== 0) {
      this.facing = moveX > 0 ? 1 : -1;
    }

    this.isMoving = moveX !== 0 || moveY !== 0;
    this.animTime += dt * (this.isMoving ? 10 : 3.2);

    if (this.pumpTimer > 0) {
      this.pumpTimer = Math.max(0, this.pumpTimer - dt);
    }
  }

  render(ctx) {
    const walkSwing = this.isMoving ? Math.sin(this.animTime) : 0;
    const bodyBob = this.isMoving
      ? Math.abs(Math.sin(this.animTime)) * 4
      : Math.sin(this.animTime) * 1.8;
    const pumpOffset = this.pumpTimer > 0 ? Math.sin((this.pumpTimer / 0.28) * Math.PI) * 8 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally based on facing direction
    ctx.scale(this.facing, 1);

    // Subtle body bob
    ctx.translate(0, -bodyBob);

    // Back leg
    this.drawLeg(ctx, -6 - walkSwing * 9, -24, walkSwing * 0.35, "#2b201a");
    // Front leg
    this.drawLeg(ctx, 6 + walkSwing * 9, -24, -walkSwing * 0.35, "#3a2b23");

    // Back arm
    this.drawArm(ctx, -10, -52, -walkSwing * 0.45, "#4a3326");

    // Torso (leather foundry apron)
    ctx.fillStyle = "#5c341f";
    ctx.beginPath();
    ctx.roundRect(-16, -58, 32, 36, 7);
    ctx.fill();
    ctx.strokeStyle = "#8a5634";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Apron strap & brass buckle
    ctx.fillStyle = "#d99b43";
    ctx.fillRect(-14, -36, 28, 5);
    ctx.fillStyle = "#ffe099";
    ctx.fillRect(-4, -37, 8, 7);

    // Front arm holding hand bellows
    ctx.save();
    ctx.translate(10, -50);
    ctx.rotate(walkSwing * 0.25 + pumpOffset * 0.04);
    ctx.fillStyle = "#3f2a20";
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 22, 4);
    ctx.fill();

    // Leather glove
    ctx.fillStyle = "#261a14";
    ctx.beginPath();
    ctx.arc(0, 22, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Hand bellows nozzle
    ctx.fillStyle = "#7a4424";
    ctx.beginPath();
    ctx.moveTo(2, 16);
    ctx.lineTo(18, 10 - pumpOffset * 0.4);
    ctx.lineTo(18, 22 + pumpOffset * 0.4);
    ctx.closePath();
    ctx.fill();

    // Brass tip
    ctx.fillStyle = "#e0a54a";
    ctx.fillRect(18, 14, 10, 4);

    // Air puff when pumping
    if (this.pumpTimer > 0) {
      const alpha = this.pumpTimer / 0.28;
      ctx.fillStyle = `rgba(255, 232, 185, ${alpha * 0.8})`;
      ctx.beginPath();
      ctx.arc(34 + (1 - alpha) * 14, 16, 4 + (1 - alpha) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Head / foundry helmet
    ctx.fillStyle = "#e6b891";
    ctx.beginPath();
    ctx.arc(0, -68, 12, 0, Math.PI * 2);
    ctx.fill();

    // Heavy iron dome helmet
    ctx.fillStyle = "#3d332f";
    ctx.beginPath();
    ctx.arc(0, -71, 13.5, Math.PI, 0, false);
    ctx.lineTo(16, -68);
    ctx.lineTo(-15, -68);
    ctx.closePath();
    ctx.fill();

    // Glowing heat-visor goggles
    ctx.fillStyle = "#ff9e3d";
    ctx.beginPath();
    ctx.roundRect(1, -70, 11, 5.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = "#1f1815";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  drawLeg(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-5.5, 0, 11, 22, 4);
    ctx.fill();
    // Boot
    ctx.fillStyle = "#1a1310";
    ctx.beginPath();
    ctx.roundRect(-5.5, 18, 14, 6.5, 2.5);
    ctx.fill();
    ctx.restore();
  }

  drawArm(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 21, 4);
    ctx.fill();
    ctx.fillStyle = "#261a14";
    ctx.beginPath();
    ctx.arc(0, 21, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
