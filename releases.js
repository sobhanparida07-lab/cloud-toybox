// Cloud Toybox — Live Official Release Tracker Loader
(async function () {
  const mount = document.getElementById('releases-mount');
  const stamp = document.getElementById('releases-stamp');
  if (!mount) return;

  try {
    const res = await fetch('data/releases.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (stamp) {
      stamp.textContent = `Last auto-checked by GitHub Actions: ${data.updated_at} · Runs daily at 06:00 UTC (free).`;
    }
    mount.innerHTML = (data.items || []).map((it) => `
      <article class="char-card">
        <div class="char-top">
          <span class="char-emoji" aria-hidden="true">${it.icon}</span>
          <span class="char-role">${it.version}</span>
        </div>
        <h3>${it.name}</h3>
        <p style="font-size:0.84rem; color:var(--ink-muted);">Published: ${it.published_at || 'N/A'}</p>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:auto;">
          <a class="chip-btn" href="${it.url}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Release Notes ↗</a>
          <a class="chip-btn" href="${it.docs}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Official Docs ↗</a>
        </div>
      </article>
    `).join('');
  } catch {
    if (stamp) stamp.textContent = 'Live release data loads automatically when served via GitHub Pages or HTTP.';
  }
})();
