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

    // Horizontal movement tuning (responsive acceleration & friction)
    this.maxSpeedX = 340;
    this.accelGround = 2600;
    this.accelAir = 1800;
    this.frictionGround = 2400;
    this.frictionAir = 600;

    // Jumping & gravity tuning
    this.groundY = y;
    this.gravity = 1950;
    this.jumpSpeed = 690;
    this.coyoteTime = 0;
    this.jumpBufferTime = 0;
    this.jumpHeldPrev = false;
    this.onGround = true;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    this.animTime = 0;
    this.isMoving = false;
    this.pumpTimer = 0;
    this.squashX = 1;
    this.squashY = 1;

    // Gravity rotation state: 0=Down, 1=Left, 2=Up, 3=Right
    this.gravityDir = 0;
    this.visualAngle = 0;
  }

  setGravityDir(dir) {
    this.gravityDir = ((dir % 4) + 4) % 4;
    this.onGround = false;
  }

  triggerPump() {
    this.pumpTimer = 0.28;
  }

  update(dt, game) {
    const keys = game.keys;
    let moveX = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;

    // Smooth horizontal acceleration / deceleration
    const accel = this.onGround ? this.accelGround : this.accelAir;
    const friction = this.onGround ? this.frictionGround : this.frictionAir;

    if (moveX !== 0) {
      this.vx += moveX * accel * dt;
      if (Math.abs(this.vx) > this.maxSpeedX) {
        this.vx = Math.sign(this.vx) * this.maxSpeedX;
      }
      this.facing = moveX > 0 ? 1 : -1;
    } else if (Math.abs(this.vx) > 0) {
      const decel = friction * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Jump input with buffering and coyote time
    const jumpHeld = keys.has("ArrowUp") || keys.has("KeyW");
    const jumpJustPressed = jumpHeld && !this.jumpHeldPrev;
    this.jumpHeldPrev = jumpHeld;

    if (this.onGround) {
      this.coyoteTime = 0.1;
    } else {
      this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    }

    if (jumpJustPressed) {
      this.jumpBufferTime = 0.1;
    } else {
      this.jumpBufferTime = Math.max(0, this.jumpBufferTime - dt);
    }

    if (this.jumpBufferTime > 0 && this.coyoteTime > 0) {
      this.vy = -this.jumpSpeed;
      this.onGround = false;
      this.coyoteTime = 0;
      this.jumpBufferTime = 0;
      this.squashX = 0.84;
      this.squashY = 1.18;
    }

    // Variable jump height when releasing jump early
    if (!jumpHeld && this.vy < -220) {
      this.vy += this.gravity * 1.4 * dt;
    }

    // Apply gravity along active gravity direction (0=Down, 1=Left, 2=Up, 3=Right)
    const prevY = this.y;
    const prevX = this.x;
    const gVectors = [
      [0, 1],   // Down
      [-1, 0],  // Left
      [0, -1],  // Up
      [1, 0],   // Right
    ];
    const [gx, gy] = gVectors[this.gravityDir];

    if (this.gravityDir === 0) {
      this.vy += this.gravity * dt;
    } else if (this.gravityDir === 2) {
      this.vy -= this.gravity * 0.7 * dt;
    } else {
      // Sideways gravity (Left or Right)
      this.vx += gx * this.gravity * 0.55 * dt;
      this.vy += this.gravity * 0.15 * dt;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Platform top-surface collision (one-way landing from above when gravity is Down)
    this.onGround = false;
    const halfW = this.width * 0.5;
    if (this.gravityDir === 0 && game.platforms && this.vy >= 0) {
      for (const plat of game.platforms) {
        const withinX = this.x + halfW * 0.7 > plat.x && this.x - halfW * 0.7 < plat.x + plat.width;
        const crossedTop = prevY <= plat.y + 8 && this.y >= plat.y;
        if (withinX && crossedTop) {
          if (this.vy > 180) {
            this.squashX = 1.16;
            this.squashY = 0.84;
          }
          this.y = plat.y;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    }

    // Floor collision
    if (this.y >= this.groundY) {
      if (this.vy > 180) {
        this.squashX = 1.16;
        this.squashY = 0.84;
      }
      this.y = this.groundY;
      this.vy = 0;
      if (this.gravityDir === 0) this.onGround = true;
    }

    // Ceiling wall collision
    if (this.y - this.height < 64) {
      this.y = 64 + this.height;
      if (this.vy < 0) this.vy = 0;
      if (this.gravityDir === 2) this.onGround = true;
    }

    // Side wall collisions
    if (this.x < this.bounds.minX + halfW) {
      this.x = this.bounds.minX + halfW;
      this.vx = 0;
      if (this.gravityDir === 1) this.onGround = true;
    } else if (this.x > this.bounds.maxX - halfW) {
      this.x = this.bounds.maxX - halfW;
      this.vx = 0;
      if (this.gravityDir === 3) this.onGround = true;
    }

    // Smoothly rotate visual angle to match gravity direction
    const targetAngle = this.gravityDir * (Math.PI * 0.5);
    this.visualAngle += (targetAngle - this.visualAngle) * Math.min(1, dt * 8);

    // Smoothly recover squash & stretch
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    this.isMoving = Math.abs(this.vx) > 12;
    this.animTime += dt * (this.isMoving ? 11 : 3.2);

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

    // Ground contact shadow (shrinks slightly when jumping)
    const heightAboveGround = Math.max(0, this.groundY - this.y);
    const shadowScale = Math.max(0.45, 1 - heightAboveGround / 260);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(0, heightAboveGround + 2, 26 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally based on facing direction and apply squash/stretch + gravity rotation
    ctx.rotate(this.visualAngle);
    ctx.scale(this.facing * this.squashX, this.squashY);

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
