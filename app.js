// Cloud Toybox — Interactive Logic

const STORAGE_KEY = 'cloud-toybox-progress-v1';
const state = loadProgress();

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { mastered: [], quizDone: false, simVisited: [0] };
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  updateXP();
}

function updateXP() {
  const el = document.getElementById('xp-count');
  if (!el) return;
  const stars = Math.min(
    6,
    (state.mastered.length >= 2 ? 1 : 0) +
    (state.mastered.length >= 5 ? 1 : 0) +
    (state.mastered.length >= 8 ? 1 : 0) +
    (state.simVisited.length >= 3 ? 1 : 0) +
    (state.simVisited.length >= 6 ? 1 : 0) +
    (state.quizDone ? 1 : 0)
  );
  el.textContent = String(stars);
}

// ---------------------------------------------------------------------------
// 1. Dark Mode Toggle (2-state system/override per Modern Web Guidance)
// ---------------------------------------------------------------------------
const metaScheme = document.querySelector('meta[name="color-scheme"]');
const themeBtn = document.getElementById('theme-toggle');

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getRenderedScheme() {
  const content = metaScheme.getAttribute('content');
  return content === 'light' || content === 'dark' ? content : getSystemScheme();
}

themeBtn?.addEventListener('click', () => {
  const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
  const sys = getSystemScheme();
  try {
    if (target === sys) localStorage.removeItem('color-scheme');
    else localStorage.setItem('color-scheme', target);
  } catch {}
  metaScheme.setAttribute('content', target === sys ? 'light dark' : target);
});

window.addEventListener('storage', (e) => {
  if (e.key === 'color-scheme') {
    metaScheme.setAttribute('content', e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark');
  }
});

// ---------------------------------------------------------------------------
// 2. Scrollspy fallback for browsers without scroll-target-group
// ---------------------------------------------------------------------------
const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
if (navLinks.length) {
  const supportsSTG = CSS.supports('scroll-target-group: auto');
  if (!supportsSTG) {
    const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            const active = link.getAttribute('href') === id;
            link.classList.toggle('target-current', active);
            link.setAttribute('aria-current', active ? 'true' : 'false');
          });
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((sec) => observer.observe(sec));
  } else {
    const syncAria = () => {
      const current = document.querySelector('.site-nav a:target-current');
      navLinks.forEach((l) => l.setAttribute('aria-current', l === current ? 'true' : 'false'));
    };
    document.addEventListener('scrollend', syncAria);
    syncAria();
  }
}

// ---------------------------------------------------------------------------
// 3. Copy Button (Invoker Commands + click fallback + live region)
// ---------------------------------------------------------------------------
const copyTimers = new WeakMap();
let lastCopyMsg = '';

function legacyCopy(text) {
  const prev = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try { return document.execCommand('copy'); }
  finally { field.remove(); prev?.focus({ preventScroll: true }); }
}

async function copyFromButton(button, target) {
  const text = target.innerText.trim();
  if (!text) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = legacyCopy(text);
  }
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let msg = ok ? 'Copied!' : 'Copy failed';
  if (msg === lastCopyMsg) msg += '\u00A0';
  lastCopyMsg = msg;
  const label = button.querySelector('.copy-label');
  if (label) label.textContent = ok ? 'Copied' : 'Retry';
  if (tip) tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => { if (tip) tip.textContent = msg; });
  copyTimers.set(button, setTimeout(() => {
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    if (tip) tip.textContent = '';
    if (label) label.textContent = 'Copy';
  }, 2000));
}

if ('CommandEvent' in window) {
  document.addEventListener('command', (e) => {
    if (e.command === '--copy') copyFromButton(e.source, e.target);
  }, true);
} else {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const btn = e.target.closest('button[command="--copy"]');
    if (!btn) return;
    const target = document.getElementById(btn.getAttribute('commandfor'));
    if (target) copyFromButton(btn, target);
  });
}

// ---------------------------------------------------------------------------
// 4. OpenStack & OpenShift Character Cards
// ---------------------------------------------------------------------------
const openstackChars = [
  { emoji: '🔑', role: 'Auth', name: 'Keystone', nick: 'The Ticket Bouncer', desc: 'Checks your ID card and hands out tokens before you touch any service.', cmd: 'openstack token issue' },
  { emoji: '🌟', role: 'Compute', name: 'Nova', nick: 'The House Builder', desc: 'Creates, starts, stops, and destroys Virtual Machines (instances).', cmd: 'openstack server list' },
  { emoji: '🛣️', role: 'Network', name: 'Neutron', nick: 'The Road Painter', desc: 'Draws private networks, routers, Floating IPs, and firewall Security Groups.', cmd: 'openstack network list' },
  { emoji: '🖼️', role: 'Images', name: 'Glance', nick: 'The Picture Menu', desc: 'Stores ready-made OS images (Ubuntu, RHEL, Fedora) to clone new VMs.', cmd: 'openstack image list' },
  { emoji: '💾', role: 'Block', name: 'Cinder', nick: 'The USB Hard Drive', desc: 'Persistent virtual disks you plug into a VM so data survives reboots.', cmd: 'openstack volume list' },
  { emoji: '🪣', role: 'Object', name: 'Swift', nick: 'The Giant Photo Locker', desc: 'Stores backups, logs, and AI datasets as named objects over HTTP.', cmd: 'openstack object list my-bucket' },
  { emoji: '🏎️', role: 'Metal', name: 'Ironic', nick: 'The Real-Metal Pit Crew', desc: 'Installs OS directly onto physical servers—huge for bare-metal AI GPUs!', cmd: 'openstack baremetal node list' },
  { emoji: '🦾', role: 'GPU', name: 'Cyborg', nick: 'The Accelerator Manager', desc: 'Tracks and safely slices GPUs, FPGAs, and AI chips across tenants.', cmd: 'openstack accelerator device list' }
];

const openshiftChars = [
  { emoji: '📁', role: 'Space', name: 'Project', nick: 'Your Private Playground', desc: 'A fenced Kubernetes namespace so teams never step on each other’s toys.', cmd: 'oc new-project pizza-shop' },
  { emoji: '🫛', role: 'Unit', name: 'Pod', nick: 'The Lunchbox', desc: 'Smallest unit in OpenShift—holds 1 or more containers sharing IP & storage.', cmd: 'oc get pods -n pizza-shop' },
  { emoji: '🚀', role: 'Scaler', name: 'Deployment', nick: 'The Chef Manager', desc: 'Makes sure the exact number of Pods stay healthy and handles rolling updates.', cmd: 'oc scale deploy/pizza --replicas=3' },
  { emoji: '📞', role: 'Internal', name: 'Service', nick: 'The Stable Phone Number', desc: 'Gives changing Pods one permanent internal name & load balancer.', cmd: 'oc get svc -n pizza-shop' },
  { emoji: '🚪', role: 'Public', name: 'Route', nick: 'The Neon Street Sign', desc: 'Exposes a Service to the outside world with a real URL and HTTPS padlock.', cmd: 'oc expose svc/pizza' },
  { emoji: '🛡️', role: 'Security', name: 'SCC', nick: 'The Kitchen Safety Rules', desc: 'Prevents containers from running as scary root users by default.', cmd: 'oc get scc' },
  { emoji: '🤖', role: 'Brain', name: 'Operator', nick: 'The Robot Manager', desc: 'Automates installing, upgrading, and backing up complex apps & databases.', cmd: 'oc get csv -A' },
  { emoji: '✨', role: 'AI Helper', name: 'OpenShift AI', nick: 'The Smart Brain Kitchen', desc: 'Runs LLMs with vLLM, KServe, and GPU autoscaling right on your cluster.', cmd: 'oc get inferenceservices -A' }
];

function renderCharGrid(id, items) {
  const grid = document.getElementById(id);
  if (!grid) return;
  grid.innerHTML = items.map((c) => `
    <button type="button" class="char-card" aria-expanded="false">
      <div class="char-top">
        <span class="char-emoji" aria-hidden="true">${c.emoji}</span>
        <span class="char-role">${c.role}</span>
      </div>
      <h3>${c.name}</h3>
      <p class="char-nick">${c.nick}</p>
      <p>${c.desc}</p>
      <div class="char-cmd">$ ${c.cmd}</div>
      <span class="char-hint">Click to show CLI command</span>
    </button>
  `).join('');

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.char-card');
    if (!card) return;
    const expanded = card.getAttribute('aria-expanded') === 'true';
    card.setAttribute('aria-expanded', String(!expanded));
    const hint = card.querySelector('.char-hint');
    if (hint) hint.textContent = expanded ? 'Click to show CLI command' : 'Click to hide CLI command';
  });
}

renderCharGrid('openstack-grid', openstackChars);
renderCharGrid('openshift-grid', openshiftChars);

const k8sChars = [
  { emoji: '🐳', role: 'Docker', name: 'Dockerfile & Image', nick: 'The Recipe & Frozen Meal', desc: 'A Dockerfile builds a portable Image; running it creates a live Container.', cmd: 'docker build -t pizza:v1 . && docker run -p 8080:80 pizza:v1' },
  { emoji: '🧠', role: 'K8s Brain', name: 'Control Plane', nick: 'The Ship Bridge', desc: 'Schedules Pods onto Nodes and keeps the cluster matching your desired plan.', cmd: 'kubectl cluster-info' },
  { emoji: '💪', role: 'K8s Muscle', name: 'Worker Node', nick: 'The Deck Hand', desc: 'A real or virtual machine (often from OpenStack!) that actually runs Pods.', cmd: 'kubectl get nodes -o wide' },
  { emoji: '🫛', role: 'K8s Unit', name: 'Pod', nick: 'The Lunchbox', desc: 'Wraps 1 or more containers that share the same IP and storage volume.', cmd: 'kubectl get pods -A' },
  { emoji: '🚀', role: 'K8s Scaler', name: 'Deployment', nick: 'The Replica Boss', desc: 'Creates multiple Pod copies, auto-heals crashes, and rolls out updates.', cmd: 'kubectl rollout status deploy/web' },
  { emoji: '🚪', role: 'K8s Access', name: 'Service & Ingress', nick: 'The Phone & Front Door', desc: 'Stable internal IP (Service) plus smart HTTP routing (Ingress).', cmd: 'kubectl get svc,ingress' },
  { emoji: '📝', role: 'K8s Config', name: 'ConfigMap & Secret', nick: 'Note & Locked Diary', desc: 'Stores settings cleanly outside your Docker image (Secrets hide passwords).', cmd: 'kubectl get configmap,secret' },
  { emoji: '💾', role: 'K8s Disk', name: 'PVC (Volume Claim)', nick: 'The Storage Ticket', desc: 'Asks Ceph or Cinder for a persistent disk so data survives Pod restarts.', cmd: 'kubectl get pvc' }
];
renderCharGrid('k8s-grid', k8sChars);

// ---------------------------------------------------------------------------
// 5. Interactive Build Simulator
// ---------------------------------------------------------------------------
const simData = [
  {
    title: '1. Show your ticket (Keystone)',
    kid: 'Before entering LEGO Town, you wave your magic wristband so the gate lets you build.',
    cmd: 'source openrc.sh && openstack token issue'
  },
  {
    title: '2. Paint a road (Neutron)',
    kid: 'Draw a private street so your houses can chat safely without strangers peeking in.',
    cmd: 'openstack network create app-net && openstack subnet create --network app-net --subnet-range 10.10.0.0/24 app-subnet'
  },
  {
    title: '3. Build a house (Nova)',
    kid: 'Order a shiny new VM using the Ubuntu picture menu (Glance) and attach it to your road.',
    cmd: 'openstack server create --image ubuntu-24.04 --flavor m1.medium --network app-net web-node-1'
  },
  {
    title: '4. Claim a kitchen (OpenShift Project)',
    kid: 'Open a labeled playground inside OpenShift so your app has its own walls and rules.',
    cmd: 'oc new-project toybox-pizza'
  },
  {
    title: '5. Launch 3 chef Pods (Deployment)',
    kid: 'Start 3 copies of your app lunchbox so if one trips, the other two keep serving pizza!',
    cmd: 'oc new-app quay.io/example/pizza:v1 --name=pizza && oc scale deploy/pizza --replicas=3'
  },
  {
    title: '6. Hang the neon sign (Route)',
    kid: 'Expose the app with a real web address so friends around the world can visit it.',
    cmd: 'oc expose svc/pizza && oc get route pizza -o jsonpath="{.spec.host}"'
  }
];

let currentSim = 0;
function renderSim() {
  const stepsEl = document.getElementById('sim-steps');
  const detailEl = document.getElementById('sim-detail');
  const counterEl = document.getElementById('sim-counter');
  if (!stepsEl || !detailEl) return;

  if (!state.simVisited.includes(currentSim)) {
    state.simVisited.push(currentSim);
    saveProgress();
  }

  stepsEl.innerHTML = simData.map((s, idx) => {
    const cls = idx === currentSim ? 'is-active' : state.simVisited.includes(idx) ? 'is-done' : '';
    return `<button type="button" class="sim-step-btn ${cls}" data-idx="${idx}">${s.title}</button>`;
  }).join('');

  document.querySelectorAll('#sim-visual-layer .sim-token').forEach((tok) => {
    const i = Number(tok.dataset.step);
    tok.classList.toggle('is-current', i === currentSim);
    tok.classList.toggle('is-lit', i < currentSim);
  });

  const item = simData[currentSim];
  detailEl.innerHTML = `
    <h3>${item.title}</h3>
    <p>${item.kid}</p>
    <div class="code-shell">
      <div class="code-header">
        <span class="code-filename">terminal</span>
        <span class="copy">
          <button type="button" class="copy-button" command="--copy" commandfor="sim-cmd-code" aria-label="Copy command">
            <span class="copy-label">Copy</span>
          </button>
          <span class="tip" role="status"></span>
        </span>
      </div>
      <pre tabindex="0"><code id="sim-cmd-code">${item.cmd}</code></pre>
    </div>
  `;
  counterEl.textContent = `Step ${currentSim + 1} of ${simData.length}`;
  document.getElementById('sim-prev').disabled = currentSim === 0;
  document.getElementById('sim-next').disabled = currentSim === simData.length - 1;
}

document.getElementById('sim-steps')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.sim-step-btn');
  if (!btn) return;
  currentSim = Number(btn.dataset.idx);
  renderSim();
});
document.getElementById('sim-prev')?.addEventListener('click', () => { if (currentSim > 0) { currentSim--; renderSim(); } });
document.getElementById('sim-next')?.addEventListener('click', () => { if (currentSim < simData.length - 1) { currentSim++; renderSim(); } });
renderSim();

// ---------------------------------------------------------------------------
// 6. Bash Robot Workshop
// ---------------------------------------------------------------------------
const recipes = {
  vm: {
    filename: 'create-vm.sh',
    title: 'Launch an OpenStack VM Safely',
    desc: 'Checks if you are logged in, creates a VM, and polls until it reports ACTIVE.',
    fields: [
      { id: 'vmName', label: 'VM Name', val: 'demo-web-01' },
      { id: 'image', label: 'Image', val: 'ubuntu-24.04' },
      { id: 'flavor', label: 'Flavor (Size)', val: 'm1.small' },
      { id: 'network', label: 'Network', val: 'private-net' }
    ],
    build: (v) => `#!/usr/bin/env bash
set -euo pipefail

VM_NAME="\${1:-${v.vmName}}"
IMAGE="${v.image}"
FLAVOR="${v.flavor}"
NETWORK="${v.network}"

echo "🔑 Checking OpenStack login..."
openstack token issue >/dev/null

echo "🌟 Building VM: $VM_NAME"
openstack server create \\
  --image "$IMAGE" \\
  --flavor "$FLAVOR" \\
  --network "$NETWORK" \\
  "$VM_NAME"

echo "⏳ Waiting until $VM_NAME is ACTIVE..."
until [[ "$(openstack server show "$VM_NAME" -f value -c status)" == "ACTIVE" ]]; do
  sleep 3
done

echo "✅ $VM_NAME is alive and ready!"`,
    glossary: [
      ['#!/usr/bin/env bash', 'Tells the computer: "Use the Bash robot to read this note."'],
      ['set -euo pipefail', 'Safety helmet: stop right away if a command fails or a variable is missing.'],
      ['${1:-demo-web-01}', 'Use the first word you typed—or fall back to the default name!'],
      ['>/dev/null', 'Throw away noisy output we do not need to read on screen.'],
      ['until [[ ... ]]; do ... done', 'Keep checking every 3 seconds until the VM wakes up.']
    ]
  },
  pods: {
    filename: 'check-pods.sh',
    title: 'Catch Grumpy OpenShift Pods',
    desc: 'Finds pods that are NOT Running or Completed in any project and prints helpful clues.',
    fields: [
      { id: 'namespace', label: 'OpenShift Project', val: 'pizza-shop' }
    ],
    build: (v) => `#!/usr/bin/env bash
set -euo pipefail

PROJECT="\${1:-${v.namespace}}"

echo "🔍 Inspecting project: $PROJECT"
oc project "$PROJECT" >/dev/null

BAD_PODS=$(oc get pods --no-headers | awk '$3 != "Running" && $3 != "Completed" {print $1}')

if [[ -z "$BAD_PODS" ]]; then
  echo "🎉 All pods in $PROJECT look happy!"
  exit 0
fi

for pod in $BAD_PODS; do
  echo "⚠️  Checking grumpy pod: $pod"
  oc logs "$pod" --tail=20 || true
done`,
    glossary: [
      ['awk \'$3 != "Running"\'', 'Reads each row like a spreadsheet and picks column 3 (the status).'],
      ['[[ -z "$BAD_PODS" ]]', 'Asks: "Is this box completely empty?" (-z means zero length).'],
      ['for pod in $BAD_PODS', 'Visits each grumpy pod one by one in a loop.'],
      ['|| true', 'Even if one pod has no logs yet, keep checking the rest!']
    ]
  },
  scale: {
    filename: 'scale-rollout.sh',
    title: 'Scale & Watch OpenShift Rollout',
    desc: 'Changes replica count and waits cleanly until every new Pod passes readiness.',
    fields: [
      { id: 'project', label: 'Project', val: 'pizza-shop' },
      { id: 'deploy', label: 'Deployment Name', val: 'pizza-api' },
      { id: 'replicas', label: 'Target Replicas', val: '4' }
    ],
    build: (v) => `#!/usr/bin/env bash
set -euo pipefail

PROJECT="${v.project}"
DEPLOY="${v.deploy}"
REPLICAS="${v.replicas}"

echo "🚀 Scaling $DEPLOY to $REPLICAS pods in $PROJECT..."
oc scale "deployment/$DEPLOY" -n "$PROJECT" --replicas="$REPLICAS"

echo "⏳ Waiting for rollout to finish..."
oc rollout status "deployment/$DEPLOY" -n "$PROJECT" --timeout=120s

echo "🚪 Current Route URL:"
oc get route -n "$PROJECT" -o custom-columns=NAME:.metadata.name,HOST:.spec.host`,
    glossary: [
      ['--replicas="$REPLICAS"', 'Tells OpenShift how many identical chef Pods should run.'],
      ['oc rollout status', 'Waits politely until every new Pod reports Ready—no guessing!'],
      ['-o custom-columns=...', 'Prints only the neat columns you care about (Name and URL).']
    ]
  },
  combo: {
    filename: 'health-both.sh',
    title: 'Morning Health Check (OpenStack + OpenShift)',
    desc: 'One quick script to verify both your city (OpenStack) and your kitchen (OpenShift).',
    fields: [
      { id: 'osNet', label: 'OpenStack Check', val: 'nova' },
      { id: 'ocNs', label: 'OpenShift Project', val: 'default' }
    ],
    build: (v) => `#!/usr/bin/env bash
set -euo pipefail

echo "=== 🏙️ OpenStack Check ==="
openstack server list -c Name -c Status -f table
openstack baremetal node list -c Name -c "Power State" -f table 2>/dev/null || echo "(No Ironic access)"

echo ""
echo "=== 🍕 OpenShift Check ==="
oc whoami --show-server
oc get nodes -o wide
oc get pods -n "${v.ocNs}" --field-selector=status.phase!=Running 2>/dev/null || true

echo ""
echo "✅ Morning check finished at $(date '+%H:%M:%S')!"`,
    glossary: [
      ['-f table', 'Formats OpenStack output as a neat ASCII table.'],
      ['2>/dev/null', 'Hides noisy error messages (like if Ironic is not enabled on your cloud).'],
      ['$(date ...)', 'Runs the date command first and pastes the time right into the text!']
    ]
  }
};

let activeRecipeKey = 'vm';
let recipeValues = {};

function renderRecipe() {
  const r = recipes[activeRecipeKey];
  if (!r) return;
  document.getElementById('recipe-title').textContent = r.title;
  document.getElementById('recipe-desc').textContent = r.desc;
  document.getElementById('recipe-filename').textContent = r.filename;

  const inputsEl = document.getElementById('recipe-inputs');
  recipeValues = {};
  r.fields.forEach((f) => { recipeValues[f.id] = f.val; });

  inputsEl.innerHTML = r.fields.map((f) => `
    <div class="input-group">
      <label for="inp-${f.id}">${f.label}</label>
      <input id="inp-${f.id}" type="text" value="${f.val}" data-field="${f.id}">
    </div>
  `).join('');

  inputsEl.querySelectorAll('input').forEach((inp) => {
    inp.addEventListener('input', () => {
      recipeValues[inp.dataset.field] = inp.value || 'value';
      document.getElementById('recipe-code').textContent = r.build(recipeValues);
    });
  });

  document.getElementById('recipe-code').textContent = r.build(recipeValues);
  document.getElementById('translator-list').innerHTML = r.glossary
    .map(([sym, meaning]) => `<div><dt>${sym}</dt><dd>${meaning}</dd></div>`).join('');
}

document.querySelectorAll('#bash-robot [role="tab"]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('#bash-robot [role="tab"]').forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.toggleAttribute('focusgroupstart', sel);
    });
    activeRecipeKey = tab.dataset.recipe;
    renderRecipe();
  });
});

document.getElementById('kid-translator-toggle')?.addEventListener('change', (e) => {
  document.getElementById('translator-box').hidden = !e.target.checked;
});

renderRecipe();

// ---------------------------------------------------------------------------
// 7. AI Deep-Dive Tabs (with hidden="until-found" support)
// ---------------------------------------------------------------------------
const aiTabs = Array.from(document.querySelectorAll('.ai-tabs [role="tab"]'));
function selectAiTab(selected) {
  aiTabs.forEach((t) => {
    const isSel = t === selected;
    t.setAttribute('aria-selected', String(isSel));
    t.toggleAttribute('focusgroupstart', isSel);
    const panel = document.getElementById(t.dataset.aiPanel);
    if (panel) {
      if (isSel) { panel.hidden = false; panel.tabIndex = 0; }
      else { panel.hidden = 'until-found'; panel.removeAttribute('tabindex'); }
    }
  });
}
aiTabs.forEach((t) => t.addEventListener('click', () => selectAiTab(t)));
document.addEventListener('beforematch', (e) => {
  const matchTab = aiTabs.find((t) => t.dataset.aiPanel === e.target.id);
  if (matchTab) selectAiTab(matchTab);
});

// Pro Deep-Dive, Ansible & Interview Tabs
const proTabs = Array.from(document.querySelectorAll('.pro-tabs [role="tab"]'));
function selectProTab(selected) {
  proTabs.forEach((t) => {
    const isSel = t === selected;
    t.setAttribute('aria-selected', String(isSel));
    t.toggleAttribute('focusgroupstart', isSel);
    const panel = document.getElementById(t.dataset.proPanel);
    if (panel) {
      if (isSel) { panel.hidden = false; panel.tabIndex = 0; }
      else { panel.hidden = 'until-found'; panel.removeAttribute('tabindex'); }
    }
  });
}
proTabs.forEach((t) => t.addEventListener('click', () => selectProTab(t)));
document.addEventListener('beforematch', (e) => {
  const matchTab = proTabs.find((t) => t.dataset.proPanel === e.target.id);
  if (matchTab) selectProTab(matchTab);
});

// ---------------------------------------------------------------------------
// 8. Flip-and-Remember Flashcards
// ---------------------------------------------------------------------------
const flashcards = [
  { id: 'os1', cat: 'openstack', q: 'What is Nova in one funny phrase?', a: 'The House Builder! It creates, starts, and manages Virtual Machines.' },
  { id: 'os2', cat: 'openstack', q: 'Cinder vs Swift — which one is a USB drive?', a: 'Cinder is the USB hard drive (block storage). Swift is the giant photo locker (object storage).' },
  { id: 'os3', cat: 'openstack', q: 'What does Keystone check at the gate?', a: 'Your ID card & password! It hands out auth tokens.' },
  { id: 'd1', cat: 'docker', q: 'Dockerfile vs Image vs Container?', a: 'Dockerfile = Recipe. Image = Frozen meal. Container = Hot meal running right now!' },
  { id: 'k1', cat: 'k8s', q: 'Why is Kubernetes nicknamed K8s?', a: 'Because there are 8 letters between K and s! And it steers whole fleets of containers.' },
  { id: 'k2', cat: 'k8s', q: 'How does OpenShift relate to Kubernetes?', a: 'OpenShift IS Kubernetes underneath—with built-in security (SCCs), Routes, Operators, & AI tools.' },
  { id: 'oc1', cat: 'openshift', q: 'What is a Pod like in a pizza shop?', a: 'A lunchbox carrying 1 or more containers that share the same IP and storage.' },
  { id: 'oc2', cat: 'openshift', q: 'How do you expose an OpenShift app to the internet?', a: 'Create a Route! Example: oc expose svc/pizza.' },
  { id: 'oc3', cat: 'openshift', q: 'Why do OpenShift SCCs exist?', a: 'Kitchen safety rules! They block containers from running as risky root users.' },
  { id: 'b1', cat: 'bash', q: 'What does set -euo pipefail do?', a: 'The robot safety helmet: stops on errors, missing variables, or broken pipes.' },
  { id: 'b2', cat: 'bash', q: 'What does ${1:-default} mean in Bash?', a: 'Use the 1st argument passed to the script—or use "default" if nothing was typed.' },
  { id: 'ai1', cat: 'ai', q: 'Why did OpenStack Ironic explode in popularity for AI?', a: 'Bare-metal provisioning removes hypervisor overhead for massive GPU training & inference racks.' },
  { id: 'ai2', cat: 'ai', q: 'What is OpenStack Cyborg’s superpower?', a: 'Managing and safely slicing GPUs/accelerators (MIG, SR-IOV) across isolated teams.' },
  { id: 'ai3', cat: 'ai', q: 'How does vLLM save GPU memory on OpenShift AI?', a: 'PagedAttention! Like smart sticky notes that stop wasting VRAM desk space.' },
  { id: 'ai4', cat: 'ai', q: 'What is OpenShift Lightspeed?', a: 'A built-in GenAI helper inside the OpenShift web console that answers troubleshooting questions.' }
];

let fcFilter = 'all';
function renderFlashcards() {
  const grid = document.getElementById('flashcard-grid');
  if (!grid) return;
  const list = fcFilter === 'all' ? flashcards : flashcards.filter((c) => c.cat === fcFilter);
  grid.innerHTML = list.map((c) => {
    const mastered = state.mastered.includes(c.id);
    return `
      <div class="flashcard ${mastered ? 'is-mastered' : ''}" role="button" tabindex="0" data-id="${c.id}" data-flipped="false">
        <span class="fc-tag">${c.cat}</span>
        <div class="fc-body">${c.q}</div>
        <div class="fc-footer">
          <span class="fc-hint">Tap to flip</span>
          <button type="button" class="fc-mark ${mastered ? 'is-done' : ''}" data-mark="${c.id}">
            ${mastered ? '✓ Got it!' : 'Mark learned'}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

document.querySelectorAll('.flashcard-filters .chip-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.flashcard-filters .chip-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    fcFilter = btn.dataset.filter;
    renderFlashcards();
  });
});

document.getElementById('flashcard-grid')?.addEventListener('click', (e) => {
  const markBtn = e.target.closest('[data-mark]');
  if (markBtn) {
    e.stopPropagation();
    const id = markBtn.dataset.mark;
    if (state.mastered.includes(id)) state.mastered = state.mastered.filter((x) => x !== id);
    else state.mastered.push(id);
    saveProgress();
    renderFlashcards();
    return;
  }
  const card = e.target.closest('.flashcard');
  if (!card) return;
  flipCard(card);
});

document.getElementById('flashcard-grid')?.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.flashcard');
  if (!card || e.target.matches('button')) return;
  e.preventDefault();
  flipCard(card);
});

function flipCard(card) {
  const item = flashcards.find((c) => c.id === card.dataset.id);
  const flipped = card.dataset.flipped === 'true';
  card.dataset.flipped = String(!flipped);
  card.classList.toggle('is-flipped', !flipped);
  card.querySelector('.fc-body').textContent = !flipped ? item.a : item.q;
  card.querySelector('.fc-hint').textContent = !flipped ? 'Tap for question' : 'Tap to flip';
}
renderFlashcards();

// ---------------------------------------------------------------------------
// 9. Quiz + Confetti
// ---------------------------------------------------------------------------
const quizQuestions = [
  {
    q: 'You need to give a brand-new AI lab 20 physical GPU servers with zero hypervisor slowdown. Which OpenStack helper shines brightest?',
    opts: ['Keystone', 'Ironic', 'Glance', 'Horizon'],
    ans: 1,
    why: 'Ironic provisions bare-metal servers directly—no VM hypervisor layer eating GPU speed!'
  },
  {
    q: 'Which OpenShift object hands your app a public web URL (like a neon street sign)?',
    opts: ['Route', 'Secret', 'ConfigMap', 'Volume'],
    ans: 0,
    why: 'A Route exposes an OpenShift Service with a real URL and optional TLS padlock.'
  },
  {
    q: 'Why should almost every Bash automation script start with set -euo pipefail?',
    opts: ['It makes text rainbow-colored', 'It stops safely on errors, missing variables, or broken pipes', 'It installs OpenShift automatically'],
    ans: 1,
    why: 'That is your robot safety helmet so a small typo cannot cause a runaway mess!'
  },
  {
    q: 'Inside OpenShift AI, which engine uses PagedAttention to serve LLMs super efficiently?',
    opts: ['vLLM', 'Neutron', 'Cinder', 'awk'],
    ans: 0,
    why: 'vLLM manages GPU memory like smart sticky notes using PagedAttention.'
  },
  {
    q: 'Which OpenStack project tracks and slices GPUs/accelerators safely across multiple teams?',
    opts: ['Cyborg', 'Swift', 'Heat', 'Designate'],
    ans: 0,
    why: 'Cyborg handles GPUs, FPGAs, and accelerator partitioning (MIG / SR-IOV) securely.'
  },
  {
    q: 'What should KEDA watch when autoscaling an LLM inference pod on OpenShift AI?',
    opts: ['Keyboard clicks', 'CPU temperature only', 'Queue length & Inter-Token Latency (ITL)'],
    ans: 2,
    why: 'LLMs are GPU-bound, so CPU metrics miss the traffic jam—queue depth and ITL tell the real story!'
  }
];

let qIdx = 0;
let qScore = 0;
let qAnswered = false;

function fireConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#2b6cf6', '#e23b3b', '#169b62', '#f5b700', '#7c4dff'];
  for (let i = 0; i < 42; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 2200);
  }
}

function renderQuiz() {
  const box = document.getElementById('quiz-card');
  if (!box) return;
  if (qIdx >= quizQuestions.length) {
    state.quizDone = true;
    saveProgress();
    if (qScore === quizQuestions.length) fireConfetti();
    box.innerHTML = `
      <h3>🎉 You scored ${qScore} / ${quizQuestions.length}!</h3>
      <p>${qScore === quizQuestions.length ? 'Master Toybox Engineer! You earned a confetti shower!' : 'Awesome run! Try again whenever you want a perfect 6/6.'}</p>
      <button type="button" class="btn btn-primary" id="quiz-retry">Play Again</button>
    `;
    document.getElementById('quiz-retry').addEventListener('click', () => {
      qIdx = 0; qScore = 0; qAnswered = false; renderQuiz();
    });
    return;
  }

  const item = quizQuestions[qIdx];
  box.innerHTML = `
    <p class="eyebrow">Question ${qIdx + 1} of ${quizQuestions.length}</p>
    <h3>${item.q}</h3>
    <div class="quiz-options">
      ${item.opts.map((o, i) => `<button type="button" class="quiz-opt" data-opt="${i}">${o}</button>`).join('')}
    </div>
    <div id="quiz-feedback-slot"></div>
  `;

  box.querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (qAnswered) return;
      qAnswered = true;
      const pick = Number(btn.dataset.opt);
      const right = pick === item.ans;
      if (right) qScore++;
      box.querySelectorAll('.quiz-opt').forEach((b, i) => {
        b.disabled = true;
        if (i === item.ans) b.classList.add('is-correct');
        else if (i === pick) b.classList.add('is-wrong');
      });
      document.getElementById('quiz-feedback-slot').innerHTML = `
        <div class="quiz-feedback"><strong>${right ? '✅ Nailed it!' : '💡 Nice try!'}</strong> ${item.why}</div>
        <button type="button" class="btn btn-primary" id="quiz-next">${qIdx === quizQuestions.length - 1 ? 'See My Score' : 'Next Question →'}</button>
      `;
      document.getElementById('quiz-next').addEventListener('click', () => {
        qIdx++; qAnswered = false; renderQuiz();
      });
    });
  });
}
renderQuiz();

// Reset progress
document.getElementById('reset-progress')?.addEventListener('click', () => {
  state.mastered = [];
  state.quizDone = false;
  state.simVisited = [0];
  saveProgress();
  currentSim = 0;
  renderSim();
  renderFlashcards();
  qIdx = 0; qScore = 0; qAnswered = false; renderQuiz();
});

updateXP();

// ---------------------------------------------------------------------------
// 10. Virtual Bash + OpenStack + OpenShift Playground
// ---------------------------------------------------------------------------
const pgOutput = document.getElementById('pg-output');
const pgStateEl = document.getElementById('pg-state');
const pgInput = document.getElementById('pg-script-input');
const pgSingle = document.getElementById('pg-single-cmd');

let cloud = defaultCloud();
let shellVars = {};

function defaultCloud() {
  return {
    networks: ['public-net'],
    vms: [],
    project: 'default',
    projects: ['default'],
    apps: {}, // name -> { replicas, project }
    routes: [],
    baremetal: [
      { name: 'gpu-node-01', power: 'on', gpus: '4x H100' },
      { name: 'gpu-node-02', power: 'on', gpus: '4x B200' }
    ],
    missions: { vm: false, scale: false, route: false }
  };
}

function appendTerm(text, cls = '') {
  if (!pgOutput) return;
  const line = document.createElement('div');
  if (cls) line.className = cls;
  line.textContent = text;
  pgOutput.appendChild(line);
  pgOutput.scrollTop = pgOutput.scrollHeight;
}

function renderCloudState() {
  if (!pgStateEl) return;
  const appEntries = Object.entries(cloud.apps);
  const totalPods = appEntries.reduce((sum, [, a]) => sum + a.replicas, 0);
  pgStateEl.innerHTML = `
    <div class="pg-stat-box"><strong>Networks</strong>${cloud.networks.length} (${cloud.networks.join(', ')})</div>
    <div class="pg-stat-box"><strong>OpenStack VMs</strong>${cloud.vms.length ? cloud.vms.map((v) => v.name).join(', ') : 'None yet'}</div>
    <div class="pg-stat-box"><strong>OC Project</strong>${cloud.project}</div>
    <div class="pg-stat-box"><strong>Running Pods</strong>${totalPods}</div>
    <div class="pg-stat-box"><strong>Public Routes</strong>${cloud.routes.length ? cloud.routes.length : 'None'}</div>
    <div class="pg-stat-box"><strong>AI Bare-Metal</strong>${cloud.baremetal.length} nodes</div>
  `;

  const setMission = (id, done, label) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-done', done);
    el.textContent = `${done ? '✅' : '⬜'} ${label}`;
  };
  setMission('mission-vm', cloud.missions.vm, 'Mission 1: Create an OpenStack VM');
  setMission('mission-scale', cloud.missions.scale, 'Mission 2: Scale an OpenShift app to 3+');
  setMission('mission-route', cloud.missions.route, 'Mission 3: Expose a public Route');
}

function expandVars(str) {
  return str.replace(/\$(\w+)|\$\{(\w+)\}/g, (_, a, b) => shellVars[a || b] ?? '');
}

function runSingleLine(rawLine) {
  const trimmed = rawLine.trim();
  if (!trimmed || trimmed.startsWith('#')) return;
  const line = expandVars(trimmed);

  // Simple variable assignment: NAME=value
  const assign = trimmed.match(/^([A-Za-z_]\w*)=(.*)$/);
  if (assign) {
    shellVars[assign[1]] = assign[2].replace(/^['"]|['"]$/g, '');
    return;
  }

  appendTerm(`$ ${line}`, 'term-cmd');

  if (line === 'clear') { pgOutput.innerHTML = ''; return; }
  if (line === 'help') {
    appendTerm([
      'Try these simulated commands:',
      '  echo "hello" | VAR=web-1',
      '  openstack token issue',
      '  openstack network create <name> | list',
      '  openstack server create [--image ...] [--network ...] <name>',
      '  openstack server list | delete <name>',
      '  openstack baremetal node list',
      '  openstack accelerator device list',
      '  oc new-project <name> | oc project <name>',
      '  oc new-app <name> | oc get pods | oc get routes | oc get nodes',
      '  oc scale deploy/<name> --replicas=<n>',
      '  oc expose svc/<name>',
      '  for i in 1 2 3; do openstack server create vm-$i; done'
    ].join('\n'));
    return;
  }

  if (line.startsWith('echo ')) {
    appendTerm(line.slice(5).replace(/^['"]|['"]$/g, ''));
    return;
  }

  // OpenStack commands
  if (line === 'openstack token issue') {
    appendTerm('🔑 Token issued! Valid for 1 hour (Keystone says hello).', 'term-ok');
    return;
  }
  if (line === 'openstack network list') {
    appendTerm(cloud.networks.map((n) => `| ${n.padEnd(14)} | ACTIVE |`).join('\n'));
    return;
  }
  if (line.startsWith('openstack network create ')) {
    const name = line.split(/\s+/).pop();
    if (!cloud.networks.includes(name)) cloud.networks.push(name);
    appendTerm(`🛣️  Created Neutron network: ${name}`, 'term-ok');
    renderCloudState();
    return;
  }
  if (line.startsWith('openstack server create ')) {
    const parts = line.split(/\s+/);
    const name = parts[parts.length - 1];
    cloud.vms.push({ name, status: 'ACTIVE' });
    cloud.missions.vm = true;
    appendTerm(`🌟 Nova built VM "${name}" -> ACTIVE`, 'term-ok');
    renderCloudState();
    return;
  }
  if (line === 'openstack server list') {
    if (!cloud.vms.length) appendTerm('(no VMs yet — try: openstack server create web-1)');
    else appendTerm(cloud.vms.map((v) => `| ${v.name.padEnd(14)} | ${v.status} |`).join('\n'));
    return;
  }
  if (line.startsWith('openstack server delete ')) {
    const name = line.split(/\s+/).pop();
    cloud.vms = cloud.vms.filter((v) => v.name !== name);
    appendTerm(`🗑️  Deleted VM: ${name}`);
    renderCloudState();
    return;
  }
  if (line.startsWith('openstack baremetal node list')) {
    appendTerm(cloud.baremetal.map((b) => `| ${b.name} | power=${b.power} | ${b.gpus} |`).join('\n'));
    return;
  }
  if (line.startsWith('openstack accelerator device list')) {
    appendTerm('| gpu-0 | NVIDIA-MIG-1g.10gb | AVAILABLE |\n| gpu-1 | NVIDIA-MIG-1g.10gb | IN_USE |');
    return;
  }

  // OpenShift & Kubernetes commands
  if (line === 'docker ps') {
    appendTerm('CONTAINER ID   IMAGE          STATUS         NAMES\na1b2c3d4e5f6   pizza:v1       Up 2 minutes   toybox-pizza');
    return;
  }
  if (line.startsWith('docker run ')) {
    const img = line.split(/\s+/).pop();
    appendTerm(`🐳 Started container from image "${img}" (isolated lunchbox running!).`, 'term-ok');
    return;
  }
  if (line === 'kubectl get nodes' || line === 'kubectl get nodes -o wide') {
    appendTerm('worker-gpu-01   Ready   worker,gpu   v1.31\nworker-gpu-02   Ready   worker,gpu   v1.31');
    return;
  }
  if (line === 'kubectl get pods') {
    runSingleLine('oc get pods');
    return;
  }
  if (line.startsWith('kubectl scale ')) {
    runSingleLine(line.replace('kubectl ', 'oc '));
    return;
  }
  if (line === 'ceph status') {
    appendTerm('cluster: health: HEALTH_OK | 3 pools | RBD + CephFS + RGW active', 'term-ok');
    return;
  }
  if (line.startsWith('oc new-project ')) {
    const p = line.split(/\s+/)[2];
    if (p) {
      cloud.project = p;
      if (!cloud.projects.includes(p)) cloud.projects.push(p);
      appendTerm(`📁 Now using project "${p}" on toybox cluster.`, 'term-ok');
      renderCloudState();
    }
    return;
  }
  if (line.startsWith('oc project ')) {
    const p = line.split(/\s+/)[2];
    cloud.project = p || cloud.project;
    appendTerm(`Switched to project "${cloud.project}".`);
    renderCloudState();
    return;
  }
  if (line.startsWith('oc new-app ')) {
    const raw = line.split(/\s+/)[2] || 'demo-app';
    const name = raw.split('/').pop().split(':')[0];
    cloud.apps[name] = { replicas: 1, project: cloud.project };
    appendTerm(`🚀 Deployed app "${name}" in project "${cloud.project}" (1 pod).`, 'term-ok');
    renderCloudState();
    return;
  }
  if (line.startsWith('oc scale ')) {
    const mName = line.match(/(?:deploy|deployment)\/([\w-]+)/);
    const mRep = line.match(/--replicas=(\d+)/);
    const name = mName ? mName[1] : Object.keys(cloud.apps)[0];
    const reps = mRep ? Number(mRep[1]) : 1;
    if (!name) { appendTerm('Error: no deployment found. Run oc new-app <name> first.', 'term-err'); return; }
    cloud.apps[name] = { replicas: reps, project: cloud.project };
    if (reps >= 3) cloud.missions.scale = true;
    appendTerm(`📈 Scaled deployment/${name} to ${reps} replica(s).`, 'term-ok');
    renderCloudState();
    return;
  }
  if (line.startsWith('oc expose ')) {
    const mName = line.match(/(?:svc|service)\/([\w-]+)/);
    const name = mName ? mName[1] : Object.keys(cloud.apps)[0] || 'app';
    const host = `${name}-${cloud.project}.apps.toybox.local`;
    if (!cloud.routes.includes(host)) cloud.routes.push(host);
    cloud.missions.route = true;
    appendTerm(`🚪 Route exposed: https://${host}`, 'term-ok');
    renderCloudState();
    return;
  }
  if (line === 'oc get pods') {
    const entries = Object.entries(cloud.apps);
    if (!entries.length) { appendTerm('No pods yet. Try: oc new-app pizza-api'); return; }
    const rows = [];
    entries.forEach(([name, a]) => {
      for (let i = 1; i <= a.replicas; i++) rows.push(`${name}-${i}    1/1    Running    0    12s`);
    });
    appendTerm('NAME                 READY  STATUS     RESTARTS  AGE\n' + rows.join('\n'));
    return;
  }
  if (line === 'oc get routes' || line === 'oc get route') {
    appendTerm(cloud.routes.length ? cloud.routes.join('\n') : 'No routes exposed yet.');
    return;
  }
  if (line === 'oc get nodes') {
    appendTerm('worker-gpu-01   Ready   worker,gpu   v1.31\nworker-gpu-02   Ready   worker,gpu   v1.31');
    return;
  }

  appendTerm(`sandbox: unknown command "${line}" — type "help" to see supported commands.`, 'term-err');
}

function runScriptText(script) {
  const lines = script.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    // Support single-line for loops: for i in a b c; do cmd $i; done
    const inlineFor = line.match(/^for\s+(\w+)\s+in\s+([^;]+);\s*do\s+(.+);\s*done$/);
    if (inlineFor) {
      const [, varName, listStr, body] = inlineFor;
      listStr.trim().split(/\s+/).forEach((val) => {
        shellVars[varName] = val;
        runSingleLine(body);
      });
      continue;
    }
    runSingleLine(line);
  }
}

document.getElementById('pg-run-script')?.addEventListener('click', () => {
  appendTerm('--- Running sandbox.sh ---', 'term-ok');
  runScriptText(pgInput.value);
});

document.getElementById('pg-exec-btn')?.addEventListener('click', () => {
  runSingleLine(pgSingle.value);
  pgSingle.value = '';
  pgSingle.focus();
});

pgSingle?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runSingleLine(pgSingle.value);
    pgSingle.value = '';
  }
});

const presets = {
  vm: `#!/usr/bin/env bash
# Loop to build 3 OpenStack VMs in 1 line!
openstack network create app-net
for n in 1 2 3; do openstack server create --image ubuntu-24.04 web-$n; done
openstack server list`,
  oc: `#!/usr/bin/env bash
# Deploy Pizza API on OpenShift and expose it
oc new-project pizza-shop
oc new-app pizza-api
oc scale deploy/pizza-api --replicas=3
oc expose svc/pizza-api
oc get pods
oc get routes`,
  ai: `#!/usr/bin/env bash
# Inspect AI bare-metal GPUs (Ironic & Cyborg) + OpenShift nodes
openstack baremetal node list
openstack accelerator device list
oc get nodes
echo "✅ AI hardware check complete!"`
};

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    pgInput.value = presets[btn.dataset.preset] || presets.vm;
    pgInput.focus();
  });
});

document.getElementById('pg-reset-cloud')?.addEventListener('click', () => {
  cloud = defaultCloud();
  shellVars = {};
  pgOutput.innerHTML = '';
  appendTerm('🧹 Toy cloud reset! Click "Run Script" or type "help".', 'term-ok');
  renderCloudState();
});

appendTerm('👋 Welcome to the Virtual Bash & Cloud Playground!\nClick "Run Script" on the left or type "help" below.', 'term-ok');
renderCloudState();

// ---------------------------------------------------------------------------
// 11. Read-Aloud Audio Mode (Web Speech API)
// ---------------------------------------------------------------------------
(function setupReadAloud() {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;

  const synth = window.speechSynthesis;
  let voices = [];
  let selectedVoice = null;
  let rate = 1;
  let readingSection = null;
  let readingQueue = [];
  let queueIdx = 0;
  let isPaused = false;

  function loadVoices() {
    voices = synth.getVoices().filter((v) => /^en/i.test(v.lang));
    if (!selectedVoice && voices.length) {
      selectedVoice =
        voices.find((v) => /natural|samantha|google us english|daniel|karen/i.test(v.name)) ||
        voices[0];
    }
  }
  loadVoices();
  synth.addEventListener?.('voiceschanged', loadVoices);

  // Floating Listen Dock
  const dock = document.createElement('div');
  dock.className = 'tts-dock';
  dock.setAttribute('role', 'region');
  dock.setAttribute('aria-label', 'Read aloud audio controls');
  dock.innerHTML = `
    <button type="button" class="tts-btn" id="tts-read-all">🔊 Listen to Page</button>
    <button type="button" class="tts-btn tts-btn-alt" id="tts-pause" disabled>⏸ Pause</button>
    <button type="button" class="tts-btn tts-btn-alt" id="tts-stop" disabled>⏹ Stop</button>
    <select class="tts-rate" id="tts-rate" aria-label="Reading speed">
      <option value="0.85">0.85×</option>
      <option value="1" selected>1.0×</option>
      <option value="1.15">1.15×</option>
      <option value="1.35">1.35×</option>
      <option value="1.6">1.6×</option>
    </select>
    <span class="tts-status" id="tts-status" aria-live="polite">Tap any chapter's Listen button or press Listen to Page</span>
  `;
  document.body.appendChild(dock);

  const btnAll = dock.querySelector('#tts-read-all');
  const btnPause = dock.querySelector('#tts-pause');
  const btnStop = dock.querySelector('#tts-stop');
  const selRate = dock.querySelector('#tts-rate');
  const statusEl = dock.querySelector('#tts-status');

  const sections = Array.from(document.querySelectorAll('main section[id]'));

  // Inject Listen button into every chapter header
  sections.forEach((sec) => {
    const head = sec.querySelector('.section-head') || sec.querySelector('.hero-copy');
    if (!head) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'section-listen-btn';
    btn.innerHTML = '<span aria-hidden="true">🔊</span><span>Listen to this section</span>';
    btn.addEventListener('click', () => {
      if (readingSection === sec && synth.speaking) {
        stopSpeech();
      } else {
        readingQueue = [sec];
        queueIdx = 0;
        speakCurrent();
      }
    });
    head.appendChild(btn);
  });

  function extractReadableText(sec) {
    const clone = sec.cloneNode(true);
    // Skip interactive controls, code blocks, textareas, and listen buttons
    clone.querySelectorAll('pre, code, textarea, input, select, button, .code-shell, .pg-editor-card, .pg-terminal, .confetti-layer, .section-listen-btn').forEach((el) => el.remove());
    return clone.innerText
      .replace(/\s+/g, ' ')
      .replace(/[🏙️🍕🤖🧱⭐☀️🌙🔑🛣️🌟📁🫛🚪🚀🛡️💾🪣🏎️🦾🐳☸️👑🐙🧹🏗️⚡💬🔁🎉✅⬜💡📋▶⏸⏹🔊]/g, '')
      .trim();
  }

  function clearActiveUI() {
    document.querySelectorAll('.section.is-reading-now').forEach((s) => s.classList.remove('is-reading-now'));
    document.querySelectorAll('.section-listen-btn.is-speaking').forEach((b) => {
      b.classList.remove('is-speaking');
      b.innerHTML = '<span aria-hidden="true">🔊</span><span>Listen to this section</span>';
    });
  }

  function syncButtons(active) {
    btnPause.disabled = !active;
    btnStop.disabled = !active;
    btnPause.textContent = isPaused ? '▶ Resume' : '⏸ Pause';
  }

  function stopSpeech() {
    readingQueue = [];
    queueIdx = 0;
    readingSection = null;
    isPaused = false;
    synth.cancel();
    clearActiveUI();
    syncButtons(false);
    statusEl.textContent = 'Stopped. Ready whenever you want to listen!';
  }

  function speakCurrent() {
    synth.cancel();
    clearActiveUI();
    if (queueIdx >= readingQueue.length) {
      readingSection = null;
      isPaused = false;
      syncButtons(false);
      statusEl.textContent = 'Finished reading! 🎉';
      return;
    }

    const sec = readingQueue[queueIdx];
    readingSection = sec;
    isPaused = false;
    const title = sec.querySelector('h1, h2')?.textContent?.trim() || 'Section';
    const text = extractReadableText(sec);
    if (!text) {
      queueIdx++;
      speakCurrent();
      return;
    }

    sec.classList.add('is-reading-now');
    const secBtn = sec.querySelector('.section-listen-btn');
    if (secBtn) {
      secBtn.classList.add('is-speaking');
      secBtn.innerHTML = '<span aria-hidden="true">⏹</span><span>Stop listening</span>';
    }
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = rate;
    if (selectedVoice) utter.voice = selectedVoice;
    utter.onend = () => {
      if (readingSection !== sec) return;
      queueIdx++;
      speakCurrent();
    };
    utter.onerror = () => {
      if (readingSection === sec) stopSpeech();
    };

    syncButtons(true);
    statusEl.textContent = `Reading: ${title}`;
    synth.speak(utter);
  }

  btnAll.addEventListener('click', () => {
    readingQueue = sections.filter((s) => s.id !== 'playground' && s.id !== 'share');
    queueIdx = 0;
    speakCurrent();
  });

  btnPause.addEventListener('click', () => {
    if (!synth.speaking) return;
    if (isPaused) {
      synth.resume();
      isPaused = false;
      statusEl.textContent = `Resumed: ${readingSection?.querySelector('h1, h2')?.textContent?.trim() || ''}`;
    } else {
      synth.pause();
      isPaused = true;
      statusEl.textContent = 'Paused';
    }
    syncButtons(true);
  });

  btnStop.addEventListener('click', stopSpeech);

  selRate.addEventListener('change', () => {
    rate = Number(selRate.value) || 1;
    if (readingSection && synth.speaking) {
      speakCurrent();
    }
  });

  window.addEventListener('beforeunload', () => synth.cancel());
})();

// ---------------------------------------------------------------------------
// 12. Built-in AI Study Copilot ("Cloud Copilot" — instant, offline-ready)
// ---------------------------------------------------------------------------
(function setupAICopilot() {
  const knowledge = [
    {
      keys: ['nova', 'boot', 'error', 'build', 'stuck', 'scheduler', 'placement', 'triage'],
      title: 'Nova VM Boot & Triage',
      ans:
        'Nova flow: nova-api → Keystone check → nova-conductor + Placement (filter/weigh traits, NUMA, GPU) → nova-scheduler → nova-compute (Glance + Neutron VIF + Cinder RBD) → libvirt/QEMU.\n\n' +
        'Fast triage:\n• openstack server show <id>  (grab fault & req-id)\n• grep req-<id> across scheduler/conductor/compute logs\n• Check RabbitMQ queues, Galera wsrep_cluster_size & Ceph status.'
    },
    {
      keys: ['nfv', 'sdn', 'vnf', 'cnf', 'ovs', 'ovn', 'dpdk', 'sriov', 'sr-iov', 'hugepage', 'numa'],
      title: 'NFV vs SDN in Linux & Telco Cloud',
      ans:
        '• NFV replaces hardware boxes (firewall, MME, PGW, UPF) with software running on Linux servers (KVM VMs = VNFs; Pods = CNFs). Speed comes from DPDK, SR-IOV, HugePages (2M/1G), CPU pinning, NUMA alignment & PREEMPT_RT.\n' +
        '• SDN separates the control brain (OVN / OVN-Kubernetes) from forwarding (OVS / Linux bridges). Multus CNI gives 5G Pods multiple isolated NICs.\n\n' +
        'Memory hook: NFV = WHAT runs as software. SDN = HOW packets are steered.'
    },
    {
      keys: ['telco', '5g', '4g', 'nokia', 'ericsson', 'airtel', 'jio', 'airframe', 'cbis', 'cbam', 'ncs', 'cee', 'cnis'],
      title: 'Telco Cloud: Nokia, Ericsson & AirFrame',
      ans:
        '• 4G EPC (MME/SGW/PGW/IMS) runs as VNFs on OpenStack NFVI.\n' +
        '• 5G SA (AMF/SMF/UPF/NRF/UDM/PCF) & vDU/vCU run as CNFs on OpenShift/Kubernetes.\n' +
        '• Nokia stack: CBIS (OpenStack NFVI), CBAM (VNF LCM), NCS (container platform) on AirFrame racks.\n' +
        '• Ericsson stack: CEE (OpenStack NFVI) & CNIS (cloud-native 5G Core).\n\n' +
        'AirFrame private cloud in 4 steps: 1) Size controllers/compute/storage, 2) BIOS/IOMMU/SR-IOV/VLAN prep, 3) Bootstrap via CBIS or Red Hat Director/Ironic/Assisted Installer, 4) Validate Ceph HEALTH_OK, HugePages, PTP & automate Day-2 with Ansible.'
    },
    {
      keys: ['enterprise', 'corporate', 'it ', 'difference', 'compare', 'vs', 'devops', 'cicd', 'ci/cd', 'gitops', 'argo', 'tekton', 'developer'],
      title: 'IT Software Dev / DevOps vs Telco Cloud',
      ans:
        'Same OpenStack + OpenShift stack, opposite tuning:\n' +
        '• IT Dev & DevOps: fast releases, CI/CD (Tekton/Jenkins/GitLab CI), GitOps (Argo CD), ephemeral OpenStack PR labs via Terraform/Ansible, CPU/RAM overcommit, microservices, Prometheus/Grafana/OpenTelemetry.\n' +
        '• Telco Cloud: 99.999% uptime & deterministic latency (CPU pinning, NUMA, HugePages, SR-IOV/DPDK, Multus, PTP clock sync).'
    },
    {
      keys: ['503', 'route', 'openshift', 'ingress', 'haproxy', 'scc', 'mco', 'etcd', 'rhcos'],
      title: 'OpenShift 503 Triage & Day-2 Ops',
      ans:
        'Route returning 503? Check 4 things:\n' +
        '1. oc get pods (Running + Ready probe passing?)\n' +
        '2. oc get endpoints (does Service selector match Pod labels?)\n' +
        '3. Route targetPort & TLS mode (edge / passthrough / reencrypt)\n' +
        '4. NetworkPolicies & HAProxy router logs.\n\n' +
        'Day-2 checks: oc get co, oc get mcp, cluster-backup.sh for etcd, and oc adm must-gather.'
    },
    {
      keys: ['bash', 'ansible', 'python', 'terraform', 'optimal', 'script', 'playbook', 'automate'],
      title: 'Bash vs Ansible vs Terraform vs Python',
      ans:
        'Interview-ready rule:\n' +
        '• Bash: quick CLI glue, CI wrappers & emergency triage (always use set -euo pipefail).\n' +
        '• Terraform: declarative infra lifecycle & drift detection (networks/VMs/volumes).\n' +
        '• Ansible: idempotent Day-2 ops, patching & multi-host orchestration (--check --diff, vault).\n' +
        '• Python (openstacksdk / k8s client): complex API logic, retries, tests & big scripts.'
    },
    {
      keys: ['command', 'remember', 'cli', 'grammar', 'forget', 'oc ', 'kubectl', 'openstack'],
      title: 'CLI Grammar Trick',
      ans:
        '• OpenStack = NOUN first:  openstack <THING> <ACTION>  (e.g., openstack server list)\n' +
        '• OpenShift = VERB first:  oc <ACTION> <THING>         (e.g., oc get pods)\n\n' +
        'Tip: enable autocomplete once:\n  source <(oc completion bash)\n  source <(openstack complete)'
    },
    {
      keys: ['ai', 'vllm', 'kserve', 'keda', 'lightspeed', 'ironic', 'cyborg', 'gpu', 'mig', 'modelcar'],
      title: 'How AI Changed OpenStack & OpenShift',
      ans:
        '• OpenStack: Ironic powers bare-metal GPU clouds (no hypervisor penalty); Cyborg tracks & slices GPUs (MIG/SR-IOV) securely per project.\n' +
        '• OpenShift AI: vLLM uses PagedAttention for high-throughput LLM serving; KServe RawDeployment supports canary rollouts; KEDA autoscales on queue length & ITL (not CPU!); OpenShift Lightspeed is the built-in console AI copilot.'
    },
    {
      keys: ['ceph', 'storage', 'rbd', 'rgw', 'cephfs', 'pg', 'osd', 'cinder', 'swift'],
      title: 'Ceph Storage Quick Guide',
      ans:
        'Ceph gives you 3 storage types in one cluster:\n' +
        '• RBD = Block disks (for Cinder & OpenShift PVCs)\n' +
        '• CephFS = Shared filesystem\n' +
        '• RGW = S3-compatible object buckets (backups & AI model weights)\n\n' +
        'Degraded PGs? Run: ceph status, ceph health detail, and ceph osd df—never delete OSDs blindly while below min_size.'
    },
    {
      keys: ['docker', 'kubernetes', 'k8s', 'container', 'pod', 'deployment'],
      title: 'Docker vs Kubernetes vs OpenShift',
      ans:
        '• Docker = 1 lunchbox (Dockerfile → Image → Container).\n' +
        '• Kubernetes (K8s) = Captain steering fleets of Pods across Nodes.\n' +
        '• OpenShift = Kubernetes + RHCOS + SCC security + Routes + Operators + AI.'
    },
    {
      keys: ['quiz', 'test', 'interview', 'ask me'],
      title: 'Quick Interview Challenge',
      ans:
        'Senior Interview Question:\n' +
        '"A 5G UPF Pod on OpenShift is dropping packets under load, even though oc get pods shows Running. What 5 layers do you inspect?"\n\n' +
        'Hint: think Multus, SR-IOV VFs, NUMA/TopologyManager, HugePages, and NIC ring buffers/PTP sync! (Type "nfv" or "telco" for a refresher.)'
    }
  ];

  function answerQuery(q) {
    const clean = q.toLowerCase();
    let best = null;
    let bestScore = 0;
    knowledge.forEach((item) => {
      const score = item.keys.reduce((s, k) => s + (clean.includes(k) ? 1 : 0), 0);
      if (score > bestScore) { bestScore = score; best = item; }
    });
    if (best) return `${best.title}\n\n${best.ans}`;
    return (
      'I can help you with OpenStack internals, OpenShift Day-2 ops, Telco Cloud (4G/5G, Nokia/Ericsson, AirFrame), ' +
      'NFV vs SDN, CLI grammar tricks, Bash vs Ansible vs Terraform vs Python, Ceph, Docker/K8s, and AI (vLLM/Ironic/Cyborg).\n\n' +
      'Try asking: "Nova ERROR triage", "Route 503 fix", "NFV vs SDN", or "Quiz me"!'
    );
  }

  function speakShort(text) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[•→]/g, ' '));
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  }

  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'ai-fab';
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'ai-copilot-drawer');
  fab.innerHTML = '<span aria-hidden="true">🤖</span><span>Ask AI Copilot</span>';

  const drawer = document.createElement('section');
  drawer.id = 'ai-copilot-drawer';
  drawer.className = 'ai-drawer';
  drawer.hidden = true;
  drawer.setAttribute('aria-label', 'Cloud Toybox AI Copilot');
  drawer.innerHTML = `
    <div class="ai-drawer-head">
      <strong>🤖 Cloud Copilot (Offline AI Mentor)</strong>
      <button type="button" class="ai-close-btn" id="ai-close-btn" aria-label="Close AI Copilot">✕</button>
    </div>
    <div class="ai-messages" id="ai-messages" aria-live="polite"></div>
    <div class="ai-quick-chips">
      <button type="button" class="ai-qchip" data-q="Nova ERROR triage">Nova triage</button>
      <button type="button" class="ai-qchip" data-q="Route 503 fix">Route 503</button>
      <button type="button" class="ai-qchip" data-q="NFV vs SDN">NFV vs SDN</button>
      <button type="button" class="ai-qchip" data-q="Nokia Ericsson AirFrame">Telco 5G</button>
      <button type="button" class="ai-qchip" data-q="Bash vs Ansible vs Python">Bash vs Ansible</button>
      <button type="button" class="ai-qchip" data-q="Quiz me">Interview quiz</button>
    </div>
    <form class="ai-form" id="ai-form">
      <input type="text" id="ai-input" placeholder="Ask OpenStack, OpenShift, Telco, AI..." autocomplete="off" aria-label="Ask the AI Copilot">
      <button type="submit" class="ai-send-btn">Ask</button>
    </form>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(drawer);

  const msgsEl = drawer.querySelector('#ai-messages');
  const form = drawer.querySelector('#ai-form');
  const input = drawer.querySelector('#ai-input');

  function addMessage(text, isUser = false) {
    const div = document.createElement('div');
    div.className = `ai-msg ${isUser ? 'ai-msg-user' : 'ai-msg-bot'}`;
    div.textContent = text;
    if (!isUser && 'speechSynthesis' in window) {
      const sp = document.createElement('button');
      sp.type = 'button';
      sp.className = 'ai-msg-speak';
      sp.textContent = '🔊 Speak';
      sp.addEventListener('click', () => speakShort(text));
      div.appendChild(document.createElement('br'));
      div.appendChild(sp);
    }
    msgsEl.appendChild(div);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  addMessage(
    'Hi! I’m your built-in Cloud Copilot—works offline with zero API keys.\n' +
    'Ask me about OpenStack, OpenShift, Telco 4G/5G (Nokia/Ericsson/AirFrame), NFV/SDN, Ansible, Ceph, or interview prep!'
  );

  function toggleDrawer(open) {
    drawer.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  }

  fab.addEventListener('click', () => toggleDrawer(drawer.hidden));
  drawer.querySelector('#ai-close-btn').addEventListener('click', () => toggleDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) toggleDrawer(false);
  });

  drawer.querySelectorAll('.ai-qchip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.q;
      addMessage(q, true);
      addMessage(answerQuery(q), false);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    addMessage(q, true);
    addMessage(answerQuery(q), false);
    input.value = '';
  });
})();

// ---------------------------------------------------------------------------
// 13. Waitlist / Early-Access Capture (Local Demo Storage)
// ---------------------------------------------------------------------------
(function setupWaitlist() {
  const form = document.getElementById('waitlist-form');
  const emailEl = document.getElementById('waitlist-email');
  const tierEl = document.getElementById('waitlist-tier');
  const statusEl = document.getElementById('waitlist-status');
  if (!form || !emailEl || !tierEl || !statusEl) return;

  document.querySelectorAll('.waitlist-pick').forEach((btn) => {
    btn.addEventListener('click', () => {
      tierEl.value = btn.dataset.tier || tierEl.value;
      emailEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      emailEl.focus();
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = emailEl.value.trim();
    const tier = tierEl.value;
    if (!email) return;
    try {
      const list = JSON.parse(localStorage.getItem('cloud-toybox-waitlist') || '[]');
      list.push({ email, tier, savedAt: new Date().toISOString() });
      localStorage.setItem('cloud-toybox-waitlist', JSON.stringify(list));
    } catch {}
    statusEl.textContent = `✅ Saved locally for "${tier}" (${email}). Connect Buttondown, Formspree, or Stripe to collect real signups!`;
    emailEl.value = '';
  });
})();
