export function launchConfetti(canvas, duration = 2800) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#5b4bff', '#ffffff', '#4cc9f0'];
  const pieces = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.3,
    r: 4 + Math.random() * 6,
    c: colors[Math.floor(Math.random() * colors.length)],
    v: 2 + Math.random() * 4,
    a: Math.random() * Math.PI,
    s: 0.02 + Math.random() * 0.05
  }));
  const start = performance.now();
  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const piece of pieces) {
      piece.y += piece.v;
      piece.x += Math.sin(piece.a) * 1.4;
      piece.a += piece.s;
      ctx.fillStyle = piece.c;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.a);
      ctx.fillRect(-piece.r, -piece.r / 2, piece.r * 2, piece.r);
      ctx.restore();
    }
    if (elapsed < duration) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}
