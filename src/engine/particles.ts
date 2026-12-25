const COLORS = ['#F2B84B', '#2EC4B6', '#FF6B57', '#6E3557', '#6BF0FF'];
const pool = Array.from({ length: 160 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 0, gravity: 0, color: '' }));
let cursor = 0;

export function burst(x: number, y: number, kind: 'dust' | 'confetti'): void {
  const confetti = kind === 'confetti';
  for (let i = 0; i < (confetti ? 60 : 8); i++) {
    const p = pool[cursor++ % pool.length];
    const angle = confetti ? Math.random() * Math.PI * 2 : -Math.random() * Math.PI;
    const speed = confetti ? 120 + Math.random() * 320 : 30 + Math.random() * 90;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed * (confetti ? 1 : 0.4);
    p.max = p.life = confetti ? 0.8 + Math.random() * 0.7 : 0.3 + Math.random() * 0.25;
    p.size = confetti ? 4 + Math.random() * 4 : 3 + Math.random() * 4;
    p.gravity = confetti ? 600 : -40;
    p.color = confetti ? COLORS[i % COLORS.length] : '#D9C7A3';
  }
}

export function updateParticles(dt: number): void {
  for (const p of pool) {
    if (p.life <= 0) continue;
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D): void {
  pool.forEach((p, i) => {
    if (p.life <= 0) return;
    ctx.globalAlpha = Math.min(1, (p.life / p.max) * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    const shape = p.gravity > 0 ? i % 3 : 0; // dust stays round
    if (shape === 0) ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    else {
      const spin = p.life * 9 + i, points = shape === 1 ? 4 : 8;
      for (let k = 0; k < points; k++) {
        const a = spin + (k / points) * Math.PI * 2;
        const r = p.size * (shape === 1 ? 1.3 : k % 2 ? 0.55 : 1.7); // square or sparkle
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
    }
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}
