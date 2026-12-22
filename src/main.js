const canvas = document.getElementById('game-canvas');

if (canvas) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#18110c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e89b3c';
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('G1393: Cuckoo Pyrometer', canvas.width / 2, canvas.height / 2 - 12);
  ctx.fillStyle = '#bba992';
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Warming carved clockmaker attic...', canvas.width / 2, canvas.height / 2 + 20);
}
