// Cloud Toybox — Interactive Packet-Flow Tracer & Instant Cmd+K Command Palette

(function () {
  // ======================= 1. PACKET-FLOW TRACER =======================
  const FLOWS = [
    {
      id: 'os-ovn',
      label: '🏙️ OpenStack VM → OVN → Floating IP',
      hops: [
        {
          icon: '💻', name: 'Guest VM (vNIC)',
          kid: 'Your app drops an envelope into its bedroom mail slot.',
          tech: 'Packet leaves eth0 inside the Nova QEMU/KVM VM via virtio-net across a TAP device (tapXXXX) attached to OVS bridge br-int.',
          cmd: 'ip -br a && ip r\nvirsh domiflist <instance-domain>',
          drop: 'Guest MTU mismatch or wrong default gateway/DHCP lease inside the VM.'
        },
        {
          icon: '🔀', name: 'OVS br-int (Flow Rules)',
          kid: 'The hallway mail sorter checks your security rules and stamps where to go next.',
          tech: 'ovn-controller programs OpenFlow rules into br-int from the OVN Southbound DB—evaluating Security Group ACLs and distributed L3 routing.',
          cmd: 'ovs-vsctl show\novn-sbctl show\novs-ofctl dump-flows br-int | head -n 20',
          drop: 'Security Group missing ingress/egress rule, or stale OVN Logical_Flow after port update.'
        },
        {
          icon: '🚇', name: 'Geneve Tunnel',
          kid: 'An underground pneumatic tube carries the envelope straight to the exit building.',
          tech: 'East-west traffic between hypervisors is encapsulated in Geneve (UDP 6081) across the provider/overlay NIC.',
          cmd: 'tcpdump -i any -nn udp port 6081 -c 10\nip link show type geneve',
          drop: 'Underlay MTU < 1558 bytes causing silent fragmentation drops on large TLS/TCP packets!'
        },
        {
          icon: '🌐', name: 'Gateway & Floating IP',
          kid: 'The front-desk guard swaps your private nickname for your public street address (NAT).',
          tech: 'Distributed NAT (or chassisredirect gateway node) rewrites src IP to the Floating IP on br-ex and forwards out the physical uplink.',
          cmd: 'openstack floating ip list\novn-nbctl lr-nat-list <router-uuid>',
          drop: 'Missing external provider VLAN tagging or Floating IP bound to the wrong Neutron port.'
        }
      ]
    },
    {
      id: 'ocp-route',
      label: '🍕 OpenShift Route → Service → Pod → Ceph',
      hops: [
        {
          icon: '🚪', name: 'HAProxy Route',
          kid: 'The neon street sign greets visitors and terminates the HTTPS padlock.',
          tech: 'External traffic enters the OpenShift IngressController (HAProxy Router). It matches the Host header to a Route and handles edge/passthrough/reencrypt TLS.',
          cmd: 'oc get route -n <ns>\ncurl -skI https://<route-host>',
          drop: '503 Service Unavailable (zero Ready endpoints) or 404 (wrong Host/path).'
        },
        {
          icon: '📞', name: 'Service (ClusterIP)',
          kid: 'A permanent internal phone number that ring-forwards to healthy chefs.',
          tech: 'OVN-Kubernetes programs Service ClusterIP load balancing straight into OVS/conntrack rules pointing to Ready Pod IPs listed in Endpoints/EndpointSlices.',
          cmd: 'oc get svc,endpoints -n <ns>\noc describe svc <name> -n <ns>',
          drop: 'Service selector labels do not match Pod template labels (ENDPOINTS shows <none>).'
        },
        {
          icon: '🫛', name: 'App Pod (Container)',
          kid: 'The lunchbox cooking your API response behind SCC kitchen safety rules.',
          tech: 'Traffic arrives on the Pod eth0 veth pair, guarded by NetworkPolicies, readinessProbe, and restricted-v2 SCC non-root UID enforcement.',
          cmd: 'oc get pods -n <ns> -o wide\noc logs -f <pod> -n <ns>',
          drop: 'CrashLoopBackOff, failing readinessProbe, or NetworkPolicy blocking ingress from router namespace.'
        },
        {
          icon: '🐙', name: 'Ceph RBD / ODF PVC',
          kid: 'The octopus storage backpack keeps 3 safe copies of every database byte.',
          tech: 'Stateful Pods read/write PersistentVolumeClaims backed by Ceph RBD block images mounted via CSI driver across host/rack failure domains.',
          cmd: 'oc get pvc -n <ns>\nceph status && ceph osd df',
          drop: 'Multi-Attach error on RWO PVC, full OSD (nearfull/full blocking writes), or degraded PGs.'
        }
      ]
    },
    {
      id: 'telco-5g',
      label: '📡 5G SA UPF Pod → Multus → SR-IOV → NUMA',
      hops: [
        {
          icon: '📶', name: 'gNodeB (GTP-U / N3)',
          kid: 'Millions of phones stream packets straight from the cell tower into the core.',
          tech: '5G user-plane packets arrive tagged with GTP-U tunnels on the N3 interface, demanding deterministic microsecond latency and zero jitter.',
          cmd: 'oc get net-attach-def -n 5gc\noc describe pod upf-0 -n 5gc | grep -A4 networks',
          drop: 'Wrong VLAN ID or MTU mismatch on the N3/N4 provider uplink switch.'
        },
        {
          icon: '🔌', name: 'Multus Secondary NIC',
          kid: 'An express side-door skips the busy lobby (default CNI) completely.',
          tech: 'Multus CNI attaches dedicated secondary interfaces to the 5G UPF Pod so signaling (SCTP), OAM, and user-plane traffic stay strictly separated.',
          cmd: 'oc exec upf-0 -n 5gc -- ip -br a\noc get network-attachment-definitions -A',
          drop: 'Misconfigured NetworkAttachmentDefinition or missing IPAM pool allocation.'
        },
        {
          icon: '🏎️', name: 'SR-IOV VF + DPDK',
          kid: 'Slices one physical network card into VIP private lanes directly for the Pod.',
          tech: 'SR-IOV Network Operator passes a hardware Virtual Function (VF) straight into the Pod; DPDK polls packets in user space bypassing the Linux kernel stack.',
          cmd: 'oc get sriovnetworknodepolicies -n openshift-sriov-network-operator\nethtool -S <pf-nic> | grep -i drop',
          drop: 'Exhausted VFs on the Physical Function (PF) or rx_missed_errors under burst load.'
        },
        {
          icon: '🧠', name: 'NUMA Socket & HugePages',
          kid: 'Keeps the chef, oven, and fridge on the SAME side of the kitchen—zero hallway sprinting!',
          tech: 'TopologyManager (single-numa-node) pins vCPUs, 1G HugePages, and the SR-IOV PCI address onto one physical CPU socket; PTP syncs clocks to nanoseconds.',
          cmd: 'grep -i HugePages /proc/meminfo\npmc -u -b 0 "GET CURRENT_DATA_SET" | grep offsetFromMaster',
          drop: 'Cross-NUMA memory hop or unaligned PCI device causes silent packet drops under peak 5G load.'
        }
      ]
    }
  ];

  const mount = document.getElementById('packet-tracer-mount');
  if (mount) {
    let flowIdx = 0;
    let hopIdx = 0;
    let dropMode = false;

    const render = () => {
      const flow = FLOWS[flowIdx];
      const hop = flow.hops[hopIdx];

      mount.innerHTML = `
        <div class="pt-tabs" role="group" aria-label="Choose packet flow architecture">
          ${FLOWS.map((f, i) => `<button type="button" class="chip-btn ${i === flowIdx ? 'is-active' : ''}" data-pt-flow="${i}">${f.label}</button>`).join('')}
        </div>
        <div class="pt-stage">
          <div class="pt-rail" role="list">
            ${flow.hops.map((h, i) => {
              const cls = i === hopIdx ? (dropMode ? 'is-drop' : 'is-active') : (i < hopIdx ? 'is-visited' : '');
              return `
                <button type="button" class="pt-hop ${cls}" data-pt-hop="${i}">
                  <span class="pt-icon" aria-hidden="true">${h.icon}</span>
                  <span>${i + 1}. ${h.name}</span>
                </button>
                ${i < flow.hops.length - 1 ? '<span class="pt-arrow" aria-hidden="true">➜</span>' : ''}
              `;
            }).join('')}
          </div>
          <div class="pt-detail">
            <h3 style="margin:0;">${dropMode ? '🚨 Simulated Drop at: ' : 'Hop ' + (hopIdx + 1) + ': '}${hop.name}</h3>
            <p style="margin:0;"><strong>Simple picture:</strong> ${hop.kid}</p>
            <p style="margin:0; color:var(--ink-muted); font-size:0.92rem;"><strong>Under the hood:</strong> ${hop.tech}</p>
            <p style="margin:0; font-size:0.9rem; color:${dropMode ? 'var(--red)' : 'var(--ink)'};"><strong>${dropMode ? 'Root cause to check right now:' : 'Common failure mode:'}</strong> ${hop.drop}</p>
            <pre class="enc-cmd" tabindex="0"><code>${hop.cmd}</code></pre>
          </div>
          <div class="pt-controls">
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="pt-prev" ${hopIdx === 0 ? 'disabled' : ''}>← Prev Hop</button>
              <button type="button" class="btn btn-primary" id="pt-next">${hopIdx === flow.hops.length - 1 ? 'Restart Flow ↺' : 'Next Hop →'}</button>
            </div>
            <button type="button" class="btn btn-secondary" id="pt-drop">${dropMode ? '✅ Clear Drop' : '🚨 Simulate Drop Here'}</button>
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-pt-flow]').forEach((b) => {
        b.addEventListener('click', () => { flowIdx = Number(b.dataset.ptFlow); hopIdx = 0; dropMode = false; render(); });
      });
      mount.querySelectorAll('[data-pt-hop]').forEach((b) => {
        b.addEventListener('click', () => { hopIdx = Number(b.dataset.ptHop); dropMode = false; render(); });
      });
      mount.querySelector('#pt-prev')?.addEventListener('click', () => { if (hopIdx > 0) { hopIdx--; dropMode = false; render(); } });
      mount.querySelector('#pt-next')?.addEventListener('click', () => { hopIdx = (hopIdx + 1) % flow.hops.length; dropMode = false; render(); });
      mount.querySelector('#pt-drop')?.addEventListener('click', () => { dropMode = !dropMode; render(); });
    };
    render();
  }

  // ======================= 2. CMD+K COMMAND PALETTE =======================
  const ITEMS = [
    { label: 'The Toy Town Story & Memory Palace', href: '#big-picture', cat: 'Guide' },
    { label: 'OpenStack Characters (Keystone → Cyborg)', href: '#openstack', cat: 'OpenStack' },
    { label: 'Docker & Kubernetes Made Easy', href: '#containers-k8s', cat: 'Containers' },
    { label: 'OpenShift Characters & Superpowers', href: '#openshift', cat: 'OpenShift' },
    { label: 'Step-by-Step Build Lab', href: '#simulator', cat: 'Lab' },
    { label: 'Bash Robot Workshop + Kid Translator', href: '#bash-robot', cat: 'Bash' },
    { label: 'Virtual Bash & Cloud Playground', href: '#playground', cat: 'Sandbox' },
    { label: 'Ansible, Terraform & Ceph Toolbelt', href: '#toolbelt', cat: 'Toolbelt' },
    { label: 'Pro Internals, Telco 5G, Nokia AirFrame & Interviews', href: '#pro-mastery', cat: 'Senior' },
    { label: 'Interactive Packet-Flow Tracer (OVN / Route / 5G UPF)', href: '#packet-tracer', cat: 'Visualizer' },
    { label: 'Free Learning Paths & 4 Incident Outage Labs', href: '#breakthrough-labs', cat: 'Labs' },
    { label: '32-Module Searchable Engineering Encyclopedia', href: '#encyclopedia', cat: 'Reference' },
    { label: 'How AI Changed OpenStack & OpenShift', href: '#ai-deep-dive', cat: 'AI' },
    { label: 'Latest Official Releases Radar (Auto-Updated Daily)', href: '#latest-releases', cat: 'Live' },
    { label: 'Official Documentation Links & Bash Cheat Sheet', href: '#docs', cat: 'Docs' },
    { label: 'Flip-and-Remember Flashcards', href: '#flashcards', cat: 'Memory' },
    { label: '6-Question Toybox Quiz', href: '#quiz', cat: 'Quiz' },
    { label: 'Product Roadmap, Free/Pro Plans & Waitlist', href: '#roadmap-plans', cat: 'Roadmap' }
  ];

  const dialog = document.createElement('dialog');
  dialog.className = 'cmdk-dialog';
  dialog.setAttribute('aria-label', 'Quick jump command palette');
  dialog.innerHTML = `
    <div class="cmdk-head">
      <span aria-hidden="true">🔎</span>
      <input type="search" id="cmdk-input" placeholder="Jump to any topic, lab, or cheat sheet..." autocomplete="off">
      <button type="button" class="ai-close-btn" id="cmdk-close" aria-label="Close search">✕</button>
    </div>
    <ul class="cmdk-list" id="cmdk-list"></ul>
  `;
  document.body.appendChild(dialog);

  const inp = dialog.querySelector('#cmdk-input');
  const listEl = dialog.querySelector('#cmdk-list');

  function renderCmdk() {
    const q = inp.value.trim().toLowerCase();
    const matches = ITEMS.filter((it) => !q || `${it.label} ${it.cat}`.toLowerCase().includes(q));
    listEl.innerHTML = matches.length
      ? matches.map((m) => `<li><a class="cmdk-item" href="${m.href}"><span>${m.label}</span><span class="cmdk-cat">${m.cat}</span></a></li>`).join('')
      : '<li class="cmdk-item"><span>No matches found</span></li>';
    listEl.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => dialog.close());
    });
  }

  function openCmdk() {
    inp.value = '';
    renderCmdk();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    inp.focus();
  }

  document.getElementById('cmdk-trigger')?.addEventListener('click', openCmdk);
  dialog.querySelector('#cmdk-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  inp.addEventListener('input', renderCmdk);

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openCmdk();
    }
  });
})();
