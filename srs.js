// Cloud Toybox — Ultra-Lightweight SM-2 Spaced Repetition Trainer & Enhanced Free Shell Launcher
// Zero external dependencies, zero page bloat (~4 KB total).

(function () {
  // ======================= 1. SM-2 SPACED REPETITION =======================
  const SRS_KEY = 'cloud-toybox-srs-v1';
  const CARDS = [
    { id: 'os1', cat: 'OpenStack', q: 'Trace the 4 main services in a Nova VM boot.', a: 'nova-api → Placement (filter/weigh traits, NUMA, GPU) → nova-scheduler → nova-compute (Glance + Neutron + Cinder + libvirt).' },
    { id: 'os2', cat: 'OpenStack', q: 'Why does Neutron OVN beat legacy ML2/OVS?', a: 'Distributed routing & ACLs compiled directly into OVS—no centralized l3-agent/dhcp-agent bottleneck.' },
    { id: 'oc1', cat: 'OpenShift', q: 'Route returns 503 — what are the first 3 checks?', a: '1) oc get pods (Ready?), 2) oc get endpoints (selector match?), 3) Route targetPort & TLS mode.' },
    { id: 'oc2', cat: 'OpenShift', q: 'How should you edit sysctl on OpenShift worker nodes?', a: 'Via a MachineConfig CR managed by MachineConfigOperator (MCO)—never SSH and edit /etc manually.' },
    { id: 'k8s1', cat: 'K8s', q: 'Deployment vs StatefulSet vs DaemonSet?', a: 'Deployment = stateless apps; StatefulSet = stable DNS/PVCs (DBs); DaemonSet = 1 Pod per node (agents).' },
    { id: 'tel1', cat: 'Telco 5G', q: 'Why can a 5G UPF Pod drop packets while 1/1 Running?', a: 'Cross-NUMA hop between vCPUs/HugePages & SR-IOV NIC, exhausted VFs, or missing TopologyManager single-numa-node.' },
    { id: 'ai1', cat: 'AI Stack', q: 'Why does OpenShift AI autoscale vLLM with KEDA instead of CPU?', a: 'LLMs are GPU-bound—CPU looks idle during traffic jams. KEDA watches queue depth & Inter-Token Latency (ITL).' },
    { id: 'bsh1', cat: 'Bash', q: 'What does `set -euo pipefail` + `trap` guarantee?', a: 'Fail on errors (-e), unset vars (-u), broken pipes (pipefail), and always clean temp files via trap EXIT.' },
    { id: 'cph1', cat: 'Ceph', q: 'What flag prevents unnecessary rebalancing during a node reboot?', a: '`ceph osd set noout` before maintenance, then `ceph osd unset noout` immediately after!' }
  ];

  function loadSRS() {
    try { return JSON.parse(localStorage.getItem(SRS_KEY) || '{}'); } catch { return {}; }
  }
  function saveSRS(d) {
    try { localStorage.setItem(SRS_KEY, JSON.stringify(d)); } catch {}
  }

  let srs = loadSRS();
  let flipped = false;

  const srsMount = document.getElementById('srs-mount');
  function getDueCards() {
    const now = Date.now();
    return CARDS.filter((c) => !srs[c.id] || srs[c.id].due <= now);
  }

  function rateCard(cardId, quality) {
    // Lightweight SM-2 interval math (days)
    const prev = srs[cardId] || { interval: 0, reps: 0, ease: 2.5 };
    let interval = 0;
    let reps = prev.reps;
    let ease = prev.ease;

    if (quality === 0) {
      // Again — review in 1 minute
      interval = 0;
      reps = 0;
      srs[cardId] = { interval, reps, ease: Math.max(1.3, ease - 0.2), due: Date.now() + 60 * 1000 };
    } else {
      if (reps === 0) interval = quality === 1 ? 1 : quality === 2 ? 3 : 6;
      else if (reps === 1) interval = quality === 1 ? 2 : quality === 2 ? 6 : 10;
      else interval = Math.round(prev.interval * (quality === 1 ? 1.2 : quality === 2 ? ease : ease * 1.3));
      ease = Math.max(1.3, ease + (quality === 2 ? 0 : quality === 3 ? 0.15 : -0.15));
      srs[cardId] = { interval, reps: reps + 1, ease, due: Date.now() + interval * 86400000 };
    }
    saveSRS(srs);
    flipped = false;
    renderSRS();
  }

  function renderSRS() {
    if (!srsMount) return;
    const due = getDueCards();
    const mastered = CARDS.length - due.length;

    if (!due.length) {
      srsMount.innerHTML = `
        <div class="inc-solved" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">
          <span>🎉 All caught up! ${mastered}/${CARDS.length} spaced-repetition cards scheduled for future review.</span>
          <button type="button" class="btn btn-secondary" id="srs-reset-due">↺ Practice All Again</button>
        </div>
      `;
      srsMount.querySelector('#srs-reset-due')?.addEventListener('click', () => {
        srs = {}; saveSRS(srs); flipped = false; renderSRS();
      });
      return;
    }

    const card = due[0];
    srsMount.innerHTML = `
      <div class="srs-card">
        <div class="enc-card-head">
          <span class="char-role">${card.cat}</span>
          <span class="path-pct">Due now: ${due.length} · Scheduled: ${mastered}/${CARDS.length}</span>
        </div>
        <p class="srs-q">${flipped ? card.a : card.q}</p>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
          ${!flipped
            ? `<button type="button" class="btn btn-primary" id="srs-flip">Reveal Answer</button>`
            : `
              <button type="button" class="chip-btn" data-q="0">Again (1m)</button>
              <button type="button" class="chip-btn" data-q="1">Hard (1d+)</button>
              <button type="button" class="chip-btn is-active" data-q="2">Good (3d+)</button>
              <button type="button" class="chip-btn" data-q="3">Easy (6d+)</button>
            `}
        </div>
      </div>
    `;

    srsMount.querySelector('#srs-flip')?.addEventListener('click', () => { flipped = true; renderSRS(); });
    srsMount.querySelectorAll('[data-q]').forEach((b) => {
      b.addEventListener('click', () => rateCard(card.id, Number(b.dataset.q)));
    });
  }
  renderSRS();

  // ======================= 2. LIGHTWEIGHT FREE SANDBOX LAUNCHER =======================
  const extraMount = document.getElementById('free-sandboxes-mount');
  if (extraMount) {
    extraMount.innerHTML = `
      <div class="safety-strip" style="margin-block-start:1rem; background:var(--purple-soft);">
        <span aria-hidden="true">⚡</span>
        <div>
          <strong>Want real Linux / Kubernetes / Docker terminals for free (zero page bloat)?</strong>
          <p style="margin:0.25rem 0 0.55rem;">Keeping this page under ~200 KB keeps it instant on mobile &amp; offline. When you need a <em>full real kernel or cluster</em>, launch these free on-demand browser labs in a new tab:</p>
          <div style="display:flex; flex-wrap:wrap; gap:0.45rem;">
            <a class="chip-btn" href="https://killercoda.com/playgrounds" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Killercoda K8s/Linux ↗</a>
            <a class="chip-btn" href="https://labs.play-with-docker.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Play with Docker ↗</a>
            <a class="chip-btn" href="https://webvm.io/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">WebVM (WASM Linux) ↗</a>
          </div>
        </div>
      </div>
    `;
  }
})();
