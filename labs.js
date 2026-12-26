// Cloud Toybox — Structured Free Learning Paths & Interactive Incident Triage Labs

(function () {
  const PATH_KEY = 'cloud-toybox-paths-v1';

  const PATHS = [
    {
      id: 'student',
      badge: 'Track A · Beginner',
      title: 'Zero-to-Cloud Student',
      desc: 'Start with zero experience and build a complete mental model of modern cloud.',
      steps: [
        { id: 's1', label: 'Read the Toy Town Story & Memory Palace', href: '#big-picture' },
        { id: 's2', label: 'Meet OpenStack Characters (Keystone → Cyborg)', href: '#openstack' },
        { id: 's3', label: 'Learn Docker & Kubernetes Basics', href: '#containers-k8s' },
        { id: 's4', label: 'Finish the Step-by-Step Build Lab', href: '#simulator' },
        { id: 's5', label: 'Run all 3 missions in Bash Playground', href: '#playground' },
        { id: 's6', label: 'Score 6/6 on the Toybox Quiz', href: '#quiz' }
      ]
    },
    {
      id: 'devops',
      badge: 'Track B · Career Switch',
      title: 'OpenStack → OpenShift & DevOps',
      desc: 'Level up from VM scripts into enterprise containers, GitOps, and production Ansible.',
      steps: [
        { id: 'd1', label: 'Master the CLI Grammar Trick', href: '#pro-mastery' },
        { id: 'd2', label: 'Explore OpenShift Day-2 Ops (MCO, etcd, SCC)', href: '#pro-mastery' },
        { id: 'd3', label: 'Study the IT Dev & DevOps CI/CD/GitOps tab', href: '#pro-mastery' },
        { id: 'd4', label: 'Copy & adapt production Ansible playbooks', href: '#pro-mastery' },
        { id: 'd5', label: 'Search Ceph & DevSecOps in Encyclopedia', href: '#encyclopedia' },
        { id: 'd6', label: 'Solve the Route 503 & Ceph Outage Labs', href: '#breakthrough-labs' }
      ]
    },
    {
      id: 'telco-ai',
      badge: 'Track C · Senior / Architect',
      title: 'Telco 5G & AI Cloud Specialist',
      desc: 'Prepare for principal cloud, Nokia/Ericsson Telco, and private AI interviews.',
      steps: [
        { id: 't1', label: 'Review NFV vs SDN & Carrier-Grade Tuning', href: '#encyclopedia' },
        { id: 't2', label: 'Study Nokia (CBIS/NCS) & Ericsson (CEE/CNIS)', href: '#pro-mastery' },
        { id: 't3', label: 'Learn 4-step Nokia AirFrame Cloud Bootstrap', href: '#pro-mastery' },
        { id: 't4', label: 'Dive into Ironic, Cyborg, vLLM & KEDA', href: '#ai-deep-dive' },
        { id: 't5', label: 'Practice all 6 Senior Interview Q&As', href: '#pro-mastery' },
        { id: 't6', label: 'Solve the Nova ERROR & 5G UPF Outage Labs', href: '#breakthrough-labs' }
      ]
    }
  ];

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(PATH_KEY) || '{}'); } catch { return {}; }
  }
  function saveChecks(data) {
    try { localStorage.setItem(PATH_KEY, JSON.stringify(data)); } catch {}
  }

  let checks = loadChecks();
  const pathsMount = document.getElementById('learning-paths-mount');

  function renderPaths() {
    if (!pathsMount) return;
    let totalSteps = 0;
    let totalDone = 0;

    const cards = PATHS.map((p) => {
      const doneCount = p.steps.filter((s) => checks[s.id]).length;
      const pct = Math.round((doneCount / p.steps.length) * 100);
      totalSteps += p.steps.length;
      totalDone += doneCount;

      return `
        <article class="path-card">
          <div class="enc-card-head">
            <span class="char-role">${p.badge}</span>
            <strong>${pct}%</strong>
          </div>
          <h3>${p.title}</h3>
          <p class="enc-card-body">${p.desc}</p>
          <div class="path-progress-wrap" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${p.title} progress">
            <div class="path-progress-bar" style="inline-size: ${pct}%;"></div>
          </div>
          <p class="path-pct">${doneCount} of ${p.steps.length} milestones completed</p>
          <ul class="path-list">
            ${p.steps.map((s) => `
              <li>
                <label>
                  <input type="checkbox" data-step-id="${s.id}" ${checks[s.id] ? 'checked' : ''}>
                  <span>${s.label}</span>
                  <a href="${s.href}">Go →</a>
                </label>
              </li>
            `).join('')}
          </ul>
        </article>
      `;
    }).join('');

    const overallPct = Math.round((totalDone / totalSteps) * 100);
    pathsMount.innerHTML = `
      <div class="paths-grid">${cards}</div>
      <div class="cert-banner">
        <div>
          <strong>🎓 Overall Mastery: ${totalDone}/${totalSteps} milestones (${overallPct}%)</strong>
          <p style="margin:0.15rem 0 0; font-size:0.88rem; color:var(--ink-muted);">Progress saves automatically in your browser. 100% free—no login, no fees.</p>
        </div>
        <button type="button" class="btn btn-primary" id="print-cert-btn">🖨️ Print Free Progress Summary</button>
      </div>
    `;

    pathsMount.querySelectorAll('input[data-step-id]').forEach((inp) => {
      inp.addEventListener('change', () => {
        checks[inp.dataset.stepId] = inp.checked;
        saveChecks(checks);
        renderPaths();
      });
    });

    pathsMount.querySelector('#print-cert-btn')?.addEventListener('click', () => {
      window.print();
    });
  }

  // ---------------- Interactive Incident Triage Simulator ----------------
  const INCIDENTS = [
    {
      id: 'nova-err',
      label: '🚨 Nova VM ERROR',
      alert: 'ALERT: Production VM "billing-api-04" failed to boot (state: ERROR) after launching.',
      stages: [
        {
          log: '$ openstack server list | grep billing-api-04\n| 9a1f... | billing-api-04 | ERROR | | m1.xlarge |',
          prompt: 'Step 1 of 2 — What is the fastest first diagnostic command?',
          choices: [
            { text: 'Delete and recreate the VM blindly in a loop', ok: false, msg: 'Blindly retrying hides the root cause and can worsen scheduler/RabbitMQ pressure.' },
            { text: 'Run `openstack server show billing-api-04` to grab the fault & req-id', ok: true, msg: 'Exact right move! Grabbing the fault message and req-<uuid> lets you trace Placement, Scheduler, and Compute cleanly.' },
            { text: 'Reboot all OpenStack controller nodes immediately', ok: false, msg: 'Way too disruptive—never reboot a healthy HA control plane before isolating one failing VM.' }
          ]
        },
        {
          log: '$ openstack server show billing-api-04 -f value -c fault\n{\'message\': \'No valid host was found. There are not enough hosts available.\', \'code\': 500}\n$ grep req-7c21 /var/log/nova/nova-scheduler.log\nFiltered hosts: 0 remaining after NUMATopologyFilter',
          prompt: 'Step 2 of 2 — `NUMATopologyFilter` rejected every compute host. What is your fix?',
          choices: [
            { text: 'Verify free HugePages / dedicated pinned CPUs per NUMA node & right-size flavor or add capacity', ok: true, msg: 'Resolved! On pinned/NUMA-aware clouds, total RAM can look free while no single NUMA cell satisfies the flavor request.' },
            { text: 'Disable Keystone authentication so Scheduler runs faster', ok: false, msg: 'Disabling auth is a severe security outage and unrelated to NUMA placement filtering.' },
            { text: 'Run `rm -rf /var/log/nova/*` to free space', ok: false, msg: 'Destroys audit/debug logs and does not change compute host NUMA capacity.' }
          ]
        }
      ],
      summary: 'Incident Resolved! Senior takeaway: Always trace `req-<uuid>` from `openstack server show` → `nova-scheduler` / Placement filters before touching compute hosts.'
    },
    {
      id: 'route-503',
      label: '🌐 OpenShift 503',
      alert: 'ALERT: Public Route `https://orders.apps.prod.example.com` returns HTTP 503 Service Unavailable.',
      stages: [
        {
          log: '$ curl -skI https://orders.apps.prod.example.com | head -n 1\nHTTP/1.1 503 Service Unavailable',
          prompt: 'Step 1 of 2 — Where do you look first?',
          choices: [
            { text: 'Check `oc get pods` and `oc get endpoints orders` in the target project', ok: true, msg: 'Spot on! A 503 from OpenShift HAProxy usually means zero Ready endpoints behind the Service.' },
            { text: 'Delete the entire OpenShift Project and redeploy from scratch', ok: false, msg: 'Deleting the project wipes PVCs/Secrets/Routes unnecessarily.' },
            { text: 'Disable OpenShift SCCs cluster-wide', ok: false, msg: 'Never weaken cluster-wide security policies to debug a routing mismatch.' }
          ]
        },
        {
          log: '$ oc get pods -n orders\norders-api-7f9b-x2k   1/1   Running   0   14m\n$ oc get endpoints orders -n orders\nNAME     ENDPOINTS   AGE\norders   <none>      14m',
          prompt: 'Step 2 of 2 — Pod is `1/1 Running`, yet `ENDPOINTS` is `<none>`. What caused it?',
          choices: [
            { text: 'The Service selector labels do not match the Pod template labels', ok: true, msg: 'Nailed it! Fix the selector mismatch (e.g. `app: orders-api` vs `app: orders`) and HAProxy immediately starts serving 200 OK.' },
            { text: 'The DNS TTL expired on the worker node', ok: false, msg: 'DNS would fail name resolution, not return HTTP 503 from the HAProxy Router with `<none>` endpoints.' },
            { text: 'Ceph RGW ran out of bucket quota', ok: false, msg: 'Object storage quota does not stop a Kubernetes Service from selecting Pod labels.' }
          ]
        }
      ],
      summary: 'Incident Resolved! Always check the chain: Pod Ready → Service selector → Endpoints populated → Route targetPort/TLS.'
    },
    {
      id: 'ceph-warn',
      label: '🐙 Ceph Degraded',
      alert: 'ALERT: `ceph status` reports `HEALTH_WARN: 1 osds down; Degraded data redundancy` during planned maintenance.',
      stages: [
        {
          log: '$ ceph status\nhealth: HEALTH_WARN\n  1 osds down\n  42/128 pgs degraded\nservices: mon: 3 daemons, osd: 18 osds: 17 up, 18 in',
          prompt: 'Step 1 of 2 — You are about to reboot storage node `ceph-03` for a kernel patch. What flag do you set first?',
          choices: [
            { text: 'Run `ceph osd set noout` so Ceph does not rebalance data unnecessarily during the brief reboot', ok: true, msg: 'Textbook storage engineering! `noout` prevents a massive recovery storm while the node is temporarily down.' },
            { text: 'Immediately purge all OSDs on `ceph-03` from the CRUSH map', ok: false, msg: 'Dangerous! Purging OSDs triggers full data migration and risks losing redundancy if another disk fails.' },
            { text: 'Change pool size to 1 to silence the warning', ok: false, msg: 'Never reduce replication size to 1 on production—any single disk failure causes permanent data loss!' }
          ]
        },
        {
          log: '# Kernel patch complete. Node ceph-03 is back online.\n$ ceph osd stat\n18 osds: 18 up, 18 in\nflags: noout',
          prompt: 'Step 2 of 2 — All 18 OSDs are `up` again. What MUST you do now?',
          choices: [
            { text: 'Run `ceph osd unset noout` and confirm `ceph status` returns `HEALTH_OK`', ok: true, msg: 'Perfect! Leaving `noout` set after maintenance prevents Ceph from protecting against a real future node failure.' },
            { text: 'Leave `noout` enabled forever so future warnings stay quiet', ok: false, msg: 'Leaving `noout` permanently disables automatic self-healing!' },
            { text: 'Restart all OpenStack Nova compute services', ok: false, msg: 'Unnecessary—compute services do not clear the Ceph `noout` flag.' }
          ]
        }
      ],
      summary: 'Incident Resolved! Golden Ceph habit: `noout` before maintenance, `unset noout` immediately after.'
    },
    {
      id: 'upf-5g',
      label: '📡 5G UPF Drops',
      alert: 'ALERT: 5G Standalone `UPF` Pod shows `1/1 Running` on OpenShift, but subscriber throughput crashed & packet drops spiked.',
      stages: [
        {
          log: '$ oc get pod upf-0 -n 5gc\nNAME    READY   STATUS    RESTARTS\nupf-0   1/1     Running   0\n$ # High packet drops reported by SMF/gNodeB peers',
          prompt: 'Step 1 of 2 — Standard CPU usage is low. Which telco-specific layer do you inspect?',
          choices: [
            { text: 'Check Multus secondary interface bindings, SR-IOV VF allocation, and NUMA alignment (`TopologyManager`)', ok: true, msg: 'Exactly what telco interviewers want to hear! User-plane CNFs bypass the default CNI via Multus + SR-IOV/DPDK.' },
            { text: 'Increase the default OpenShift Route timeout from 30s to 60s', ok: false, msg: 'UPF user-plane traffic uses GTP-U/N3/N4 over secondary interfaces, not HTTP Routes.' },
            { text: 'Add more replicas to the Prometheus Dashboard Pod', ok: false, msg: 'Scaling monitoring does not fix dropped packets on the UPF dataplane.' }
          ]
        },
        {
          log: '$ oc describe pod upf-0 -n 5gc | grep -A3 "SR-IOV"\n  openshift.io/sriov_dpdk_n3: 1\n$ # Host NIC shows dropped rx_missed_errors on NUMA node 1 while Pod ran on NUMA node 0',
          prompt: 'Step 2 of 2 — Pod vCPUs and the SR-IOV NIC sit on different NUMA nodes! What is the fix?',
          choices: [
            { text: 'Enforce `TopologyManager` policy `single-numa-node` + HugePages + pinned Guaranteed QoS', ok: true, msg: 'Solved! Aligning vCPUs, HugePages, and SR-IOV PCI devices on the same NUMA socket eliminates cross-socket QPI/UPI latency and drops.' },
            { text: 'Switch the UPF from DPDK back to a default Linux bridge', ok: false, msg: 'Going back to a default kernel bridge makes throughput and jitter dramatically worse.' },
            { text: 'Enable CPU overcommit on the worker node', ok: false, msg: 'CPU overcommit breaks deterministic latency on 5G user-plane CNFs.' }
          ]
        }
      ],
      summary: 'Incident Resolved! For 5G UPF CNFs, always verify the full dataplane: Multus → SR-IOV VF → NUMA alignment → HugePages → NIC counters/PTP.'
    }
  ];

  const labMount = document.getElementById('incident-lab-mount');
  let activeInc = 0;
  let stageIdx = 0;
  let feedback = null; // { ok, msg }

  function renderLab() {
    if (!labMount) return;
    const inc = INCIDENTS[activeInc];
    const done = stageIdx >= inc.stages.length;

    const tabsHtml = INCIDENTS.map((item, i) => `
      <button type="button" class="chip-btn ${i === activeInc ? 'is-active' : ''}" data-inc-idx="${i}">${item.label}</button>
    `).join('');

    let bodyHtml = '';
    if (done) {
      bodyHtml = `
        <div class="inc-solved">
          🎉 ${inc.summary}
        </div>
        <div>
          <button type="button" class="btn btn-secondary" id="inc-restart">↺ Replay Incident</button>
        </div>
      `;
    } else {
      const st = inc.stages[stageIdx];
      bodyHtml = `
        <div class="inc-alert">${inc.alert}</div>
        <pre class="inc-log" tabindex="0"><code>${st.log}</code></pre>
        <strong>${st.prompt}</strong>
        <div class="inc-choices">
          ${st.choices.map((c, ci) => `
            <button type="button" class="inc-choice" data-choice="${ci}">${c.text}</button>
          `).join('')}
        </div>
        ${feedback ? `<div class="inc-feedback"><strong>${feedback.ok ? '✅ Great call!' : '⚠️ Try again:'}</strong> ${feedback.msg}</div>` : ''}
        ${feedback && feedback.ok ? `<div><button type="button" class="btn btn-primary" id="inc-next">${stageIdx === inc.stages.length - 1 ? 'Finish Incident ✓' : 'Next Step →'}</button></div>` : ''}
      `;
    }

    labMount.innerHTML = `
      <div class="inc-tabs" role="group" aria-label="Choose simulated cloud incident">${tabsHtml}</div>
      <div class="inc-card">${bodyHtml}</div>
    `;

    labMount.querySelectorAll('[data-inc-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        activeInc = Number(b.dataset.incIdx);
        stageIdx = 0;
        feedback = null;
        renderLab();
      });
    });

    labMount.querySelectorAll('[data-choice]').forEach((b) => {
      b.addEventListener('click', () => {
        const ch = inc.stages[stageIdx].choices[Number(b.dataset.choice)];
        feedback = { ok: ch.ok, msg: ch.msg };
        renderLab();
      });
    });

    labMount.querySelector('#inc-next')?.addEventListener('click', () => {
      stageIdx++;
      feedback = null;
      renderLab();
    });

    labMount.querySelector('#inc-restart')?.addEventListener('click', () => {
      stageIdx = 0;
      feedback = null;
      renderLab();
    });
  }

  renderPaths();
  renderLab();
})();
