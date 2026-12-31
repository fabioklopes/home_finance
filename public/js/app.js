// Clock
(function () {
  const el = document.getElementById('clock');
  function tick() {
    if (!el) return;
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  tick();
  setInterval(tick, 15000);
})();

// Mobile menu
(function () {
  const btn = document.getElementById('btnMenu');
  const sidebar = document.querySelector('.sidebar');
  if (!btn || !sidebar) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (window.innerWidth > 900) return;
    if (!sidebar.contains(e.target) && !btn.contains(e.target)) sidebar.classList.remove('open');
  });
})();

// Dashboard chart
(function () {
  const canvas = document.getElementById('catChart');
  const data = window.__catData;
  if (!canvas || !data || typeof Chart === 'undefined') return;
  const hasData = data.values.some(v => Number(v) > 0);
  const labels = hasData ? data.labels : ['Sem dados'];
  const values = hasData ? data.values : [1];
  const colors = hasData ? data.colors : ['#1f2f4a'];
  new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderColor: '#0c1220',
        borderWidth: 3,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#c7d7ea', boxWidth: 12, padding: 10, font: { family: 'Rajdhani', size: 12 } }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const v = Number(ctx.raw || 0);
              return ` ${ctx.label}: ${v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
            }
          }
        }
      }
    }
  });
})();
// Dashboard KPI focus interaction
(function () {
  const grid = document.querySelector('.kpi-grid');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('.kpi-link'));
  if (!cards.length) return;
  const clear = () => { grid.classList.remove('has-focus'); cards.forEach(c => c.classList.remove('is-focus')); };
  const focus = (card) => { grid.classList.add('has-focus'); cards.forEach(c => c.classList.toggle('is-focus', c === card)); };
  cards.forEach((card) => {
    card.addEventListener('mouseenter', () => focus(card));
    card.addEventListener('mouseleave', clear);
    card.addEventListener('focus', () => focus(card));
    card.addEventListener('blur', clear);
    card.addEventListener('touchstart', () => focus(card), { passive: true });
  });
  grid.addEventListener('mouseleave', clear);
  document.addEventListener('touchstart', (e) => { if (!grid.contains(e.target)) clear(); }, { passive: true });
})();
