// Cloud Toybox — Scroll Progress Bar, Persona Mode Switch, Fix-It Debugger Lab & PWA Registration

(function () {
  // 1. Scroll Reading Progress Bar
  const prog = document.createElement('div');
  prog.className = 'scroll-progress';
  prog.setAttribute('aria-hidden', 'true');
  document.body.prepend(prog);

  const updateScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, (doc.scrollTop / max) * 100) : 0;
    prog.style.inlineSize = `${pct}%`;
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // 2. Persona Mode Switch (All / Beginner / Pro / Telco)
  const MODE_KEY = 'cloud-toybox-persona';
  const MODE_VISIBILITY = {
    all: null, // show everything
    beginner: new Set(['top', 'big-picture', 'openstack', 'containers-k8s', 'openshift', 'simulator', 'bash-robot', 'playground', 'flashcards', 'quiz', 'docs', 'share']),
    pro: new Set(['top', 'pro-mastery', 'packet-tracer', 'breakthrough-labs', 'playground', 'toolbelt', 'encyclopedia', 'ai-deep-dive', 'latest-releases', 'docs', 'roadmap-plans']),
    telco: new Set(['top', 'openstack', 'containers-k8s', 'pro-mastery', 'packet-tracer', 'breakthrough-labs', 'encyclopedia', 'ai-deep-dive', 'latest-releases', 'docs'])
  };

  const bar = document.getElementById('persona-bar');
  if (bar) {
    const applyMode = (mode) => {
      const allowed = MODE_VISIBILITY[mode] || null;
      document.querySelectorAll('main section[id]').forEach((sec) => {
        sec.hidden = allowed ? !allowed.has(sec.id) : false;
      });
      bar.querySelectorAll('[data-persona]').forEach((btn) => {
        const active = btn.dataset.persona === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      try { localStorage.setItem(MODE_KEY, mode); } catch {}
      updateScroll();
    };

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-persona]');
      if (!btn) return;
      applyMode(btn.dataset.persona);
    });

    let saved = 'all';
    try { saved = localStorage.getItem(MODE_KEY) || 'all'; } catch {}
    if (!MODE_VISIBILITY.hasOwnProperty(saved)) saved = 'all';
    applyMode(saved);
  }

  // 3. Interactive "Fix It" Broken-Config Debugger Lab
  const CHALLENGES = [
    {
      id: 'bash-bug',
      title: '🐛 Fix 1: Dangerous Bash Script',
      goal: 'Spot the missing safety/quoting bug so this script fails safely when VM names contain spaces or OpenStack errors occur.',
      broken: `#!/usr/bin/env bash
# Creates a VM and deletes temp file
TMP=/tmp/vm.json
openstack server show $1 -f json > $TMP
rm -f $TMP`,
      hint: 'Add strict mode (`set -euo pipefail`), quote `"$1"` / `"$TMP"`, and add `trap` cleanup.',
      mustInclude: ['set -euo pipefail', '"$1"', 'trap'],
      fixedSample: `#!/usr/bin/env bash
set -euo pipefail
TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT
openstack server show "$1" -f json > "$TMP"`
    },
    {
      id: 'ocp-503-bug',
      title: '🐛 Fix 2: OpenShift 503 Selector Mismatch',
      goal: 'Fix the Service YAML so it matches the Pod template label and resolves HTTP 503.',
      broken: `apiVersion: v1
kind: Service
metadata:
  name: orders
spec:
  selector:
    app: order-wrong
  ports:
    - port: 8080
      targetPort: 8080
# Pod label is: app: orders-api`,
      hint: 'Change `selector.app` to `orders-api`.',
      mustInclude: ['app: orders-api'],
      fixedSample: `apiVersion: v1
kind: Service
metadata:
  name: orders
spec:
  selector:
    app: orders-api
  ports:
    - port: 8080
      targetPort: 8080`
    },
    {
      id: 'ansible-bug',
      title: '🐛 Fix 3: Non-Idempotent Ansible Task',
      goal: 'Replace raw `shell: openstack network create` with the idempotent OpenStack collection module.',
      broken: `- name: Create app network
  hosts: localhost
  tasks:
    - name: Make network
      shell: openstack network create app-net`,
      hint: 'Use `openstack.cloud.network:` with `state: present`.',
      mustInclude: ['openstack.cloud.network', 'state: present'],
      fixedSample: `- name: Create app network
  hosts: localhost
  tasks:
    - name: Ensure network exists
      openstack.cloud.network:
        name: app-net
        state: present`
    },
    {
      id: 'telco-bug',
      title: '🐛 Fix 4: 5G UPF Cross-NUMA Latency Drop',
      goal: 'Update the kubelet TopologyManager policy so vCPUs, HugePages, and SR-IOV NIC align on the same CPU socket.',
      broken: `kubeletConfig:
  topologyManagerPolicy: none
  cpuManagerPolicy: none`,
      hint: 'Set `topologyManagerPolicy: single-numa-node` and `cpuManagerPolicy: static`.',
      mustInclude: ['single-numa-node', 'static'],
      fixedSample: `kubeletConfig:
  topologyManagerPolicy: single-numa-node
  cpuManagerPolicy: static`
    }
  ];

  const mount = document.getElementById('fixit-lab-mount');
  if (mount) {
    let idx = 0;

    const render = () => {
      const ch = CHALLENGES[idx];
      mount.innerHTML = `
        <div class="pt-tabs" role="group" aria-label="Choose broken config challenge">
          ${CHALLENGES.map((c, i) => `<button type="button" class="chip-btn ${i === idx ? 'is-active' : ''}" data-fx-idx="${i}">${c.title}</button>`).join('')}
        </div>
        <div class="inc-card">
          <div>
            <h3 style="margin:0 0 0.25rem;">${ch.title}</h3>
            <p style="margin:0; color:var(--ink-muted); font-size:0.92rem;">${ch.goal}</p>
          </div>
          <textarea id="fixit-editor" class="fixit-editor" spellcheck="false" rows="8" aria-label="Editable broken config">${ch.broken}</textarea>
          <div style="display:flex; flex-wrap:wrap; gap:0.55rem;">
            <button type="button" class="btn btn-primary" id="fixit-check">✓ Validate Fix</button>
            <button type="button" class="btn btn-secondary" id="fixit-hint">💡 Show Hint</button>
            <button type="button" class="btn btn-secondary" id="fixit-sol">👀 Apply Solution</button>
          </div>
          <div id="fixit-msg" class="inc-feedback" hidden></div>
        </div>
      `;

      const ed = mount.querySelector('#fixit-editor');
      const msg = mount.querySelector('#fixit-msg');

      mount.querySelectorAll('[data-fx-idx]').forEach((b) => {
        b.addEventListener('click', () => { idx = Number(b.dataset.fxIdx); render(); });
      });

      mount.querySelector('#fixit-hint').addEventListener('click', () => {
        msg.hidden = false;
        msg.innerHTML = `<strong>💡 Hint:</strong> ${ch.hint}`;
      });

      mount.querySelector('#fixit-sol').addEventListener('click', () => {
        ed.value = ch.fixedSample;
        msg.hidden = false;
        msg.innerHTML = '<strong>✨ Solution loaded!</strong> Hit <em>Validate Fix</em> to verify.';
      });

      mount.querySelector('#fixit-check').addEventListener('click', () => {
        const val = ed.value;
        const missing = ch.mustInclude.filter((token) => !val.includes(token));
        msg.hidden = false;
        if (!missing.length) {
          msg.style.borderColor = 'var(--green)';
          msg.style.background = 'var(--green-soft)';
          msg.innerHTML = '<strong>🎉 Nailed it!</strong> Your fix passes every production check.';
        } else {
          msg.style.borderColor = 'var(--red)';
          msg.style.background = 'var(--red-soft)';
          msg.innerHTML = `<strong>⚠️ Almost there!</strong> Still missing: <code>${missing.join('</code>, <code>')}</code>`;
        }
      });
    };

    render();
  }

  // 4. Register Offline PWA Service Worker (works on HTTPS / localhost)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
