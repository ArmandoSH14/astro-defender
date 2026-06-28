'use strict';

// ── Level config ────────────────────────────────────────────────────────────
const LEVELS = [
  { total: 10, spawnInterval: 130, types: ['basic'] },
  { total: 18, spawnInterval: 85,  types: ['basic', 'basic', 'fast'] },
  { total: 28, spawnInterval: 55,  types: ['basic', 'fast', 'fast', 'tank'] },
];

// ── StarField ────────────────────────────────────────────────────────────────
class StarField {
  constructor(w, h) {
    this.stars = Array.from({ length: 180 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      speed: Math.random() * 0.6 + 0.1,
      size: Math.random() < 0.15 ? 2 : 1,
      alpha: Math.random() * 0.5 + 0.3,
    }));
    this.w = w;
    this.h = h;
  }
  update() {
    for (const s of this.stars) {
      s.y += s.speed;
      if (s.y > this.h) { s.y = 0; s.x = Math.random() * this.w; }
    }
  }
  draw(ctx) {
    for (const s of this.stars) {
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
  resize(w, h) { this.w = w; this.h = h; }
}

// ── Particle ─────────────────────────────────────────────────────────────────
class Particle {
  constructor(x, y, color, vx, vy, life) {
    this.x = x; this.y = y;
    this.color = color;
    this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.size = Math.random() * 4 + 2;
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vx *= 0.93; this.vy *= 0.93;
    this.life--;
  }
  draw(ctx) {
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
    ctx.globalAlpha = 1;
  }
}

// ── Bullet ───────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, dx, dy) {
    this.x = x; this.y = y;
    this.dx = dx * 13; this.dy = dy * 13;
    this.trail = [];
  }
  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 7) this.trail.shift();
    this.x += this.dx; this.y += this.dy;
  }
  draw(ctx) {
    const angle = Math.atan2(this.dy, this.dx);
    // Trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const a = (i / this.trail.length) * 0.3;
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#00aa44';
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // Bill
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);
    ctx.shadowColor = '#00ff66';
    ctx.shadowBlur = 10;
    // Body
    ctx.fillStyle = '#005c1e';
    ctx.fillRect(-10, -5, 20, 10);
    ctx.fillStyle = '#00893a';
    ctx.fillRect(-8, -3, 16, 6);
    // Border
    ctx.fillStyle = '#00ff66';
    ctx.fillRect(-10, -5, 20, 1);
    ctx.fillRect(-10, 4, 20, 1);
    ctx.fillRect(-10, -5, 1, 10);
    ctx.fillRect(9, -5, 1, 10);
    // $ sign (pixel)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -3, 2, 7);
    ctx.fillRect(-3, -3, 6, 1);
    ctx.fillRect(-3, -1, 6, 1);
    ctx.fillRect(-3, 1, 6, 1);
    ctx.shadowBlur = 0;
    ctx.restore();
  }
  outOfBounds(w, h) {
    return this.x < -20 || this.x > w + 20 || this.y < -20 || this.y > h + 20;
  }
  hits(ex, ey, er) {
    const dx = this.x - ex, dy = this.y - ey;
    return dx * dx + dy * dy < (er + 5) * (er + 5);
  }
}

// ── Enemy ────────────────────────────────────────────────────────────────────
class Enemy {
  constructor(x, y, type) {
    this.x = x; this.y = y;
    this.type = type;
    this.tick = Math.random() * Math.PI * 2;
    this.zigDir = 1; this.zigOff = 0;
    this.hitFlash = 0;
    this._configure();
  }
  _configure() {
    switch (this.type) {
      case 'basic':
        this.speed = 1.3; this.maxHp = 1; this.radius = 18;
        this.color = '#00ff66'; this.glowColor = '#00ff66'; this.points = 10; break;
      case 'fast':
        this.speed = 3.0; this.maxHp = 1; this.radius = 13;
        this.color = '#ffcc00'; this.glowColor = '#ffcc00'; this.points = 20; break;
      case 'tank':
        this.speed = 0.75; this.maxHp = 3; this.radius = 26;
        this.color = '#ff3333'; this.glowColor = '#ff3333'; this.points = 50; break;
    }
    this.hp = this.maxHp;
  }
  hit() {
    this.hp--;
    this.hitFlash = 8;
    return this.hp <= 0;
  }
  update(px, py) {
    this.tick += 0.08;
    if (this.hitFlash > 0) this.hitFlash--;
    const dx = px - this.x, dy = py - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.1) return;
    const nx = dx / dist, ny = dy / dist;
    if (this.type === 'fast') {
      this.zigOff += 0.14 * this.zigDir;
      if (Math.abs(this.zigOff) > 1.8) this.zigDir *= -1;
      this.x += nx * this.speed + (-ny) * this.zigOff * 2.2;
      this.y += ny * this.speed + nx * this.zigOff * 2.2;
    } else {
      this.x += nx * this.speed;
      this.y += ny * this.speed;
    }
  }
  draw(ctx) {
    ctx.save();
    const bob = Math.sin(this.tick) * 2.5;
    const flash = this.hitFlash > 0 && this.hitFlash % 2 === 0;
    ctx.shadowColor = this.glowColor;
    ctx.shadowBlur = flash ? 24 : 10;
    ctx.fillStyle = flash ? '#ffffff' : this.color;
    const x = this.x, y = this.y + bob;
    if (this.type === 'basic') this._drawBasic(ctx, x, y, flash);
    else if (this.type === 'fast') this._drawFast(ctx, x, y, flash);
    else this._drawTank(ctx, x, y, flash);
    ctx.restore();
  }
  _drawBasic(ctx, x, y, flash) {
    const s = 18;
    // body
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
    // antennae
    ctx.fillRect(x - 6, y - s / 2 - 6, 4, 7);
    ctx.fillRect(x + 2, y - s / 2 - 6, 4, 7);
    ctx.fillRect(x - 8, y - s / 2 - 10, 4, 4);
    ctx.fillRect(x + 4, y - s / 2 - 10, 4, 4);
    // eyes
    ctx.fillStyle = flash ? '#ff0000' : '#000';
    ctx.fillRect(x - 7, y - 4, 5, 5);
    ctx.fillRect(x + 2, y - 4, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 6, y - 5, 2, 2);
    ctx.fillRect(x + 3, y - 5, 2, 2);
    // legs
    ctx.fillStyle = flash ? '#ffffff' : this.color;
    ctx.fillRect(x - s / 2 - 5, y + 4, 5, 5);
    ctx.fillRect(x + s / 2, y + 4, 5, 5);
    ctx.fillRect(x - s / 2 - 4, y - 2, 4, 5);
    ctx.fillRect(x + s / 2, y - 2, 4, 5);
  }
  _drawFast(ctx, x, y, flash) {
    const s = 13;
    // pointed diamond hull
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.4);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x + s * 0.5, y + s * 0.7);
    ctx.lineTo(x, y + s * 0.4);
    ctx.lineTo(x - s * 0.5, y + s * 0.7);
    ctx.lineTo(x - s, y);
    ctx.closePath();
    ctx.fill();
    // wings
    ctx.fillRect(x - s * 1.5, y - s * 0.2, s * 0.5, s * 0.6);
    ctx.fillRect(x + s, y - s * 0.2, s * 0.5, s * 0.6);
    // eye
    ctx.fillStyle = flash ? '#ff0000' : '#000';
    ctx.fillRect(x - 3, y - s * 0.5, 6, 6);
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x - 1, y - s * 0.4, 2, 2);
  }
  _drawTank(ctx, x, y, flash) {
    const s = 26;
    const hpRatio = this.hp / this.maxHp;
    // side armor
    const armorColor = flash ? '#ffffff' : `rgb(${Math.floor(200 * hpRatio)},0,0)`;
    ctx.fillStyle = armorColor;
    ctx.fillRect(x - s / 2 - 8, y - s / 4, 8, s / 2);
    ctx.fillRect(x + s / 2, y - s / 4, 8, s / 2);
    ctx.fillRect(x - s / 4, y - s / 2 - 8, s / 2, 8);
    // main body
    ctx.fillStyle = flash ? '#ffffff' : this.color;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
    // inner detail
    ctx.fillStyle = flash ? '#ffaaaa' : '#880000';
    ctx.fillRect(x - s / 4, y - s / 4, s / 2, s / 2);
    // eyes glow yellow
    ctx.fillStyle = flash ? '#000000' : '#ffff00';
    ctx.fillRect(x - s / 4, y - s / 6, s / 6, s / 6);
    ctx.fillRect(x + s / 12, y - s / 6, s / 6, s / 6);
    // HP pips
    for (let i = 0; i < this.maxHp; i++) {
      ctx.fillStyle = i < this.hp ? '#ff4444' : '#330000';
      ctx.fillRect(x - s / 2 + i * 10 + 2, y + s / 2 + 4, 8, 5);
    }
  }
  touchesPlayer(px, py, pr) {
    const dx = this.x - px, dy = this.y - py;
    return dx * dx + dy * dy < (this.radius + pr) * (this.radius + pr);
  }
}

// ── Player ───────────────────────────────────────────────────────────────────
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.radius = 16;
    this.shootFlash = 0;
    this.hitFlash = 0;
    this.bobTick = 0;
  }
  update(mx, my) {
    this.x += (mx - this.x) * 0.04;
    this.y += (my - this.y) * 0.04;
    this.bobTick += 0.04;
    if (this.shootFlash > 0) this.shootFlash--;
    if (this.hitFlash > 0) this.hitFlash--;
  }
  draw(ctx) {
    ctx.save();
    const bob = Math.sin(this.bobTick) * 3;
    const x = Math.round(this.x);
    const y = Math.round(this.y + bob);

    if (this.hitFlash > 0 && this.hitFlash % 3 < 2) ctx.globalAlpha = 0.35;

    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = this.shootFlash > 0 ? 22 : 12;

    // Thruster flames (animated)
    const flameLen = 6 + Math.random() * 8;
    ctx.fillStyle = this.shootFlash > 0 ? '#ffff44' : '#ff6600';
    ctx.fillRect(x - 10, y + 14, 6, flameLen);
    ctx.fillRect(x + 4, y + 14, 6, flameLen);
    ctx.fillStyle = '#ffccaa';
    ctx.fillRect(x - 8, y + 14, 2, flameLen * 0.5);
    ctx.fillRect(x + 6, y + 14, 2, flameLen * 0.5);

    // Wings
    ctx.fillStyle = '#0088cc';
    ctx.fillRect(x - 22, y + 2, 14, 8);
    ctx.fillRect(x + 8, y + 2, 14, 8);
    // Wing tips
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(x - 24, y + 4, 4, 5);
    ctx.fillRect(x + 20, y + 4, 4, 5);
    // Wing detail
    ctx.fillStyle = '#005588';
    ctx.fillRect(x - 20, y + 4, 8, 4);
    ctx.fillRect(x + 12, y + 4, 8, 4);

    // Main hull
    ctx.fillStyle = '#00ccee';
    ctx.fillRect(x - 8, y - 16, 16, 30);
    // Hull shading
    ctx.fillStyle = '#009ab8';
    ctx.fillRect(x - 6, y - 14, 4, 26);
    ctx.fillRect(x + 2, y - 14, 4, 26);

    // Nose
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(x - 6, y - 22, 12, 8);
    ctx.fillRect(x - 4, y - 28, 8, 6);
    ctx.fillRect(x - 2, y - 32, 4, 4);

    // Cockpit
    ctx.fillStyle = '#aaeeff';
    ctx.fillRect(x - 4, y - 14, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, y - 13, 3, 4);

    // Muzzle flash
    if (this.shootFlash > 0) {
      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffff00';
      ctx.fillRect(x - 3, y - 38, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 40, 2, 6);
    }
    ctx.restore();
  }
  shoot() { this.shootFlash = 7; }
  takeHit() { this.hitFlash = 24; }
}

// ── Game ─────────────────────────────────────────────────────────────────────
class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());

    this.state = 'menu';
    this.keys = {};
    this.isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.autoFireTimer = 0;
    this.mx = this.canvas.width / 2;
    this.my = this.canvas.height / 2;

    this.score = 0;
    this.bestScore = parseInt(localStorage.getItem('bestScore') || '0', 10);
    this.lives = 3;
    this.level = 0;

    this.player = null;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.stars = new StarField(this.canvas.width, this.canvas.height);

    this.spawnTimer = 0;
    this.spawnedCount = 0;
    this.invTimer = 0;
    this.shockwaves = [];

    this._bindInput();
    requestAnimationFrame(() => this._loop());
  }

  _resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.stars) this.stars.resize(this.canvas.width, this.canvas.height);
  }

  _bindInput() {
    this.canvas.addEventListener('mousemove', e => {
      const r = this.canvas.getBoundingClientRect();
      this.mx = e.clientX - r.left;
      this.my = e.clientY - r.top;
    });
    this.canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      const r = this.canvas.getBoundingClientRect();
      const t = e.touches[0];
      this.mx = t.clientX - r.left;
      this.my = t.clientY - r.top;
    }, { passive: false });
    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      const r = this.canvas.getBoundingClientRect();
      const t = e.touches[0];
      this.mx = t.clientX - r.left;
      this.my = t.clientY - r.top;
    }, { passive: false });
    this.canvas.addEventListener('click', e => {
      const r = this.canvas.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      const W = this.canvas.width;
      if (cx >= W - 70 && cx <= W - 16 && cy >= 48 && cy <= 76) {
        if (this.state === 'playing' || this.state === 'paused') { this._togglePause(); return; }
      }
      if (this.state !== 'playing') return;
      if (!this.isMobile) this._fire(cx, cy);
    });
    document.addEventListener('keydown', e => {
      this.keys[e.key] = true;
      if ((e.key === 'Escape' || e.key === ' ') &&
          (this.state === 'playing' || this.state === 'paused')) {
        e.preventDefault();
        this._togglePause();
      }
    });
    document.addEventListener('keyup', e => { this.keys[e.key] = false; });
    document.getElementById('playBtn').addEventListener('click', () => this._startGame());
    document.getElementById('retryBtn').addEventListener('click', () => this._startGame());
    document.getElementById('nextLevelBtn').addEventListener('click', () => this._nextLevel());
  }

  _togglePause() {
    this.state = this.state === 'paused' ? 'playing' : 'paused';
  }

  _showScreen(id) {
    for (const sid of ['menuScreen', 'levelCompleteScreen', 'gameOverScreen']) {
      document.getElementById(sid).style.display = 'none';
    }
    if (id) document.getElementById(id).style.display = 'flex';
  }

  _startGame() {
    this.score = 0; this.lives = 3; this.level = 0;
    this._initLevel();
    this.state = 'playing';
    this._showScreen(null);
  }

  _nextLevel() {
    this.level++;
    this._initLevel();
    this.state = 'playing';
    this._showScreen(null);
  }

  _initLevel() {
    this.bullets = []; this.enemies = []; this.particles = []; this.shockwaves = [];
    this.spawnTimer = 0; this.spawnedCount = 0; this.invTimer = 60; this.autoFireTimer = 0;
    const cx = this.canvas.width / 2, cy = this.canvas.height / 2;
    this.player = new Player(cx, cy);
  }

  _fire(tx, ty) {
    const dx = tx - this.player.x, dy = ty - this.player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.1) return;
    this.bullets.push(new Bullet(this.player.x, this.player.y - 34, dx / dist, dy / dist));
    this.player.shoot();
    this._burst(this.player.x, this.player.y - 34, '#ffff44', 6, 3);
  }

  _spawnEnemy() {
    const cfg = LEVELS[this.level];
    const W = this.canvas.width, H = this.canvas.height;
    const side = Math.floor(Math.random() * 4);
    let x, y;
    switch (side) {
      case 0: x = Math.random() * W; y = -50; break;
      case 1: x = W + 50; y = Math.random() * H; break;
      case 2: x = Math.random() * W; y = H + 50; break;
      default: x = -50; y = Math.random() * H;
    }
    const t = cfg.types[Math.floor(Math.random() * cfg.types.length)];
    this.enemies.push(new Enemy(x, y, t));
    this.spawnedCount++;
  }

  _burst(x, y, color, count, speed = 4) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 / count) * i + Math.random() * 0.6;
      const s = speed * (Math.random() * 0.6 + 0.7);
      this.particles.push(new Particle(x, y, color, Math.cos(a) * s, Math.sin(a) * s, 28 + Math.random() * 20));
    }
  }

  _explode(x, y, color) {
    this._burst(x, y, color, 22, 6);
    this._burst(x, y, '#ffff00', 10, 4);
    this._burst(x, y, '#ffffff', 8, 3);
    this.shockwaves.push({ x, y, r: 4, maxR: 60, life: 18, maxLife: 18, color });
  }

  _update() {
    this.stars.update();
    if (this.state !== 'playing') return;

    const cfg = LEVELS[this.level];
    const W = this.canvas.width, H = this.canvas.height;

    this.player.update(this.mx, this.my);
    if (this.invTimer > 0) this.invTimer--;

    // Auto-fire on mobile
    if (this.isMobile && this.enemies.length > 0) {
      this.autoFireTimer++;
      if (this.autoFireTimer >= 20) {
        this.autoFireTimer = 0;
        let nearest = null, minD = Infinity;
        for (const e of this.enemies) {
          const dx = e.x - this.player.x, dy = e.y - this.player.y;
          const d = dx * dx + dy * dy;
          if (d < minD) { minD = d; nearest = e; }
        }
        if (nearest) this._fire(nearest.x, nearest.y);
      }
    }


    // Spawn
    if (this.spawnedCount < cfg.total) {
      this.spawnTimer++;
      if (this.spawnTimer >= cfg.spawnInterval) { this.spawnTimer = 0; this._spawnEnemy(); }
    }

    // Update enemies
    for (const e of this.enemies) e.update(this.player.x, this.player.y);

    // Update bullets
    this.bullets = this.bullets.filter(b => !b.outOfBounds(W, H));
    for (const b of this.bullets) b.update();

    // Update particles
    this.particles = this.particles.filter(p => p.life > 0);
    for (const p of this.particles) p.update();

    // Update shockwaves
    this.shockwaves = this.shockwaves.filter(s => s.life > 0);
    for (const s of this.shockwaves) { s.r = s.maxR * (1 - s.life / s.maxLife); s.life--; }

    // Bullet ↔ Enemy
    const deadBullets = new Set();
    const deadEnemies = new Set();
    for (let bi = 0; bi < this.bullets.length; bi++) {
      if (deadBullets.has(bi)) continue;
      const b = this.bullets[bi];
      for (let ei = 0; ei < this.enemies.length; ei++) {
        if (deadEnemies.has(ei)) continue;
        const e = this.enemies[ei];
        if (b.hits(e.x, e.y, e.radius)) {
          deadBullets.add(bi);
          if (e.hit()) {
            deadEnemies.add(ei);
            this.score += e.points;
            this._explode(e.x, e.y, e.color);
          } else {
            this._burst(e.x, e.y, '#ffffff', 4, 2);
          }
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((_, i) => !deadBullets.has(i));
    this.enemies = this.enemies.filter((_, i) => !deadEnemies.has(i));

    // Enemy ↔ Player
    if (this.invTimer === 0) {
      for (const e of this.enemies) {
        if (e.touchesPlayer(this.player.x, this.player.y, this.player.radius)) {
          this.lives--;
          this.invTimer = 110;
          this.player.takeHit();
          this._burst(this.player.x, this.player.y, '#ff3333', 12, 4);
          if (this.lives <= 0) { this._endGame(false); return; }
          break;
        }
      }
    }

    // Level complete?
    if (this.spawnedCount >= cfg.total && this.enemies.length === 0) {
      if (this.level >= LEVELS.length - 1) {
        this._endGame(true);
      } else {
        this.state = 'level_complete';
        document.getElementById('lcScore').textContent = this.score;
        this._showScreen('levelCompleteScreen');
      }
    }
  }

  _endGame(won) {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('bestScore', this.bestScore);
    }
    this.state = 'game_over';
    document.getElementById('gameOverTitle').textContent = won ? 'eres casi tan bueno como yo' : 'GAME OVER';
    document.getElementById('gameOverTitle').style.color = won ? '#00ff88' : '#ffff00';
    document.getElementById('finalScore').textContent = this.score;
    document.getElementById('bestScoreGO').textContent = this.bestScore;
    this._showScreen('gameOverScreen');
  }

  _drawHUD() {
    const ctx = this.ctx;
    const W = this.canvas.width;

    // Score
    ctx.fillStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 8;
    ctx.font = '14px "Press Start 2P"';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + this.score, 20, 38);

    // Level
    ctx.textAlign = 'center';
    ctx.fillText('WAVE ' + (this.level + 1) + '/3', W / 2, 38);

    // Lives (pixel hearts)
    ctx.shadowBlur = 0;
    for (let i = 0; i < 3; i++) {
      const hx = W - 24 - (2 - i) * 32;
      const hy = 16;
      const alive = i < this.lives;
      ctx.shadowColor = alive ? '#ff4466' : 'transparent';
      ctx.shadowBlur = alive ? 8 : 0;
      this._drawHeart(ctx, hx, hy, 3, alive ? '#ff4466' : '#222233');
    }
    ctx.shadowBlur = 0;

    // Pause button — below hearts
    ctx.fillStyle = 'rgba(0,20,40,0.75)';
    ctx.fillRect(W - 70, 48, 54, 28);
    ctx.strokeStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 6;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W - 70, 48, 54, 28);
    ctx.fillStyle = '#00e5ff';
    ctx.font = '10px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('II', W - 43, 67);
    ctx.shadowBlur = 0;

    // Invincibility flicker
    if (this.invTimer > 0) {
      const alpha = Math.sin(this.invTimer * 0.3) * 0.5 + 0.5;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffff00';
      ctx.font = '10px "Press Start 2P"';
      ctx.textAlign = 'center';
      ctx.fillText('INVINCIBLE!', W / 2, this.canvas.height - 30);
      ctx.globalAlpha = 1;
    }
  }

  // Pixel heart: 7-wide × 6-tall grid, p = pixel unit size
  _drawHeart(ctx, x, y, p, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + p,     y,       p * 2, p);
    ctx.fillRect(x + p * 4, y,       p * 2, p);
    ctx.fillRect(x,         y + p,   p * 7, p);
    ctx.fillRect(x,         y + p*2, p * 7, p);
    ctx.fillRect(x + p,     y + p*3, p * 5, p);
    ctx.fillRect(x + p * 2, y + p*4, p * 3, p);
    ctx.fillRect(x + p * 3, y + p*5, p,     p);
  }

  _drawCrosshair(ctx) {
    if (this.isMobile) return;
    const x = this.mx, y = this.my;
    const s = 13, g = 5;
    ctx.save();
    ctx.strokeStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - s - g, y); ctx.lineTo(x - g, y);
    ctx.moveTo(x + g, y);     ctx.lineTo(x + s + g, y);
    ctx.moveTo(x, y - s - g); ctx.lineTo(x, y - g);
    ctx.moveTo(x, y + g);     ctx.lineTo(x, y + s + g);
    ctx.stroke();
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _draw() {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    this.stars.draw(ctx);

    if (this.state === 'playing' || this.state === 'paused' || this.state === 'level_complete' || this.state === 'game_over') {
      if (this.player) {
        for (const b of this.bullets) b.draw(ctx);
        for (const e of this.enemies) e.draw(ctx);
        this.player.draw(ctx);
        for (const p of this.particles) p.draw(ctx);
        // Shockwaves
        for (const s of this.shockwaves) {
          ctx.save();
          ctx.globalAlpha = (s.life / s.maxLife) * 0.75;
          ctx.strokeStyle = s.color;
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (this.state === 'playing') { this._drawHUD(); this._drawCrosshair(ctx); }
        if (this.state === 'paused') {
          this._drawHUD();
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#00e5ff';
          ctx.shadowColor = '#00e5ff';
          ctx.shadowBlur = 18;
          ctx.font = '28px "Press Start 2P"';
          ctx.textAlign = 'center';
          ctx.fillText('PAUSED', W / 2, H / 2 - 18);
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#556677';
          ctx.font = '9px "Press Start 2P"';
          ctx.fillText('P  /  ESC  to resume', W / 2, H / 2 + 22);
        }
      }
    }
  }

  _loop() {
    this._update();
    this._draw();
    requestAnimationFrame(() => this._loop());
  }
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  document.getElementById('menuBestScore').textContent =
    localStorage.getItem('bestScore') || '0';
  new Game();
});
