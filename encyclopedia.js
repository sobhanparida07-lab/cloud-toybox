// Cloud Toybox — Master Engineering Encyclopedia (Searchable Production Reference)
// Covers OpenStack, OpenShift/K8s, Docker/Linux, Telco 4G/5G, Automation, DevOps/SRE & Ceph.

(function () {
  const ENTRIES = [
    // ======================= OPENSTACK =======================
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'Full Control Plane & Supporting Services Map',
      body: 'Beyond Nova/Neutron/Cinder, production OpenStack relies on a tightly coupled HA backbone of messaging, SQL quorum, caching, and orchestration services.',
      bullets: [
        'Core compute & placement: Keystone (auth), Glance (images), Placement (inventory/traits), Nova (scheduler/conductor/compute).',
        'Extended services: Heat (orchestration), Octavia (LBaaS via Amphora/OVN), Barbican (secrets), Designate (DNSaaS), Ironic (bare metal), Cyborg (accelerators).',
        'HA backbone: MariaDB Galera (synchronous multi-primary SQL), RabbitMQ (RPC message bus), Memcached (token/session cache), HAProxy + Keepalived (VIPs).'
      ],
      cmd: 'openstack endpoint list\nopenstack compute service list\nopenstack network agent list'
    },
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'Nova Boot, Live Migration & Evacuation',
      body: 'Every instance operation flows via RPC over RabbitMQ with a single req-<uuid> correlation ID across API, conductor, scheduler, and compute logs.',
      bullets: [
        'Placement checks resource providers, allocation ratios, aggregate traits, NUMA topology, and PCI/GPU devices before Scheduler weighs hosts.',
        'Live migration moves a running VM between hypervisors over shared storage (Ceph RBD) or block-migration—verify CPU model flags match.',
        'Evacuation rebuilds instances from a dead compute host onto healthy nodes using shared storage without losing attached volumes.'
      ],
      cmd: 'openstack server migrate --live-migration --host cmp-02 <vm>\nopenstack host evacuate cmp-01\nopenstack hypervisor stats show'
    },
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'Neutron OVN Architecture & Packet Path',
      body: 'OVN replaces fragile centralized l3-agent/dhcp-agent processes with distributed routing and stateful ACLs programmed directly into Open vSwitch.',
      bullets: [
        'Northbound DB (NB) stores logical intent from Neutron (switches, routers, ACLs, Floating IPs).',
        'northd translates NB intent into Logical Flows in Southbound DB (SB).',
        'ovn-controller on each hypervisor compiles SB flows into OpenFlow rules inside OVS br-int using Geneve tunnels for east-west traffic.'
      ],
      cmd: 'ovn-nbctl show\novn-sbctl show\novs-vsctl show\nopenstack port list --server <vm>'
    },
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'Keystone Fernet Tokens & RBAC',
      body: 'Modern OpenStack uses stateless Fernet tokens encrypted with symmetric AES keys—eliminating token database bloat and enabling horizontal API scaling.',
      bullets: [
        'Keys live in /etc/keystone/fernet-keys/ (0 = staging, max = primary) and MUST stay identical across all controller nodes.',
        'Rotate keys on a schedule using keystone-manage fernet_rotate and distribute atomically with Ansible or cron+rsync.',
        'Use Project-scoped RBAC roles (admin, member, reader) and application credentials for automation instead of personal admin passwords.'
      ],
      cmd: 'openstack token issue\nopenstack application credential create ci-bot --role member\nopenstack role assignment list --names'
    },
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'OpenStack Runbook: RabbitMQ, Galera & Stuck Volumes',
      body: 'Before restarting random services, isolate the real control-plane bottleneck.',
      bullets: [
        'RabbitMQ: check queue depth, memory watermark alarms, and unacked messages; drain stale reply_* queues carefully.',
        'Galera: confirm wsrep_cluster_size matches expected controllers and wsrep_local_state_comment is Synced.',
        'Cinder stuck attaching/detaching: check cinder-volume logs, Ceph health, and nova volume-detach / reset-state only after verifying libvirt XML.'
      ],
      cmd: 'rabbitmqctl list_queues name messages consumers | sort -k2 -nr | head\nmysql -e "SHOW STATUS LIKE \'wsrep_cluster_size\';"\nopenstack volume set --state available <vol-id>'
    },
    {
      cat: 'openstack',
      badge: 'OpenStack',
      title: 'Day-0/1/2: Director vs RHOSO on OpenShift',
      body: 'OpenStack control-plane deployment has evolved from standalone Undercloud VMs to cloud-native Operators running on OpenShift.',
      bullets: [
        'Classic RHOSP 16/17: TripleO Director (Undercloud) deploys Overcloud via Heat + Ansible + ironic bare-metal provisioning.',
        'Modern RHOSO 18+: OpenStack control-plane services run as Kubernetes Pods managed by Operators on OpenShift—faster upgrades, rolling restarts, unified observability.',
        'Compute & storage remain on dedicated RHEL/Linux data-plane nodes (EDPM) managed via Ansible.'
      ],
      cmd: 'openstack baremetal node list\noc get openstackcontrolplane -A\noc get openstackdataplanenodeset -A'
    },

    // ======================= OPENSHIFT & K8S =======================
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'Control Plane Internals & etcd Quorum',
      body: 'Everything in Kubernetes/OpenShift is an API object persisted in etcd. If etcd loses quorum or stalls on disk I/O, the whole cluster freezes.',
      bullets: [
        'kube-apiserver is the sole component that reads/writes etcd; all controllers, schedulers, and kubelets communicate over HTTPS/watch.',
        'etcd uses Raft consensus: 3 nodes tolerate 1 failure; 5 nodes tolerate 2. Never run an even number of etcd members.',
        'Monitor wal_fsync_duration_seconds (keep p99 < 10 ms) using dedicated NVMe/SSD storage.'
      ],
      cmd: 'oc get co etcd kube-apiserver\noc get nodes -l node-role.kubernetes.io/control-plane\n# On master:\n/usr/local/bin/cluster-backup.sh /home/core/assets/backup'
    },
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'Workloads: Deployment vs StatefulSet vs DaemonSet vs Job',
      body: 'Picking the right controller determines scaling behavior, network identity, storage attachment, and upgrade safety.',
      bullets: [
        'Deployment: stateless web/API apps with interchangeable Pods, ReplicaSets, and rolling updates.',
        'StatefulSet: databases/queues (PostgreSQL, Kafka) needing stable DNS names (pod-0, pod-1) and dedicated PVCs.',
        'DaemonSet: node-level agents (SR-IOV, logging, Prometheus node-exporter, GPU Operator) running 1 Pod per matching node.',
        'Job / CronJob: batch tasks, DB migrations, scheduled backups that run to Completion.'
      ],
      cmd: 'oc get deploy,sts,ds,job,cronjob -n <ns>\noc rollout undo deploy/<name>\noc rollout history deploy/<name>'
    },
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'Probes, Resource QoS & PodDisruptionBudgets',
      body: 'Healthy production workloads define explicit startup/readiness/liveness probes, honest CPU/memory bounds, and eviction guardrails.',
      bullets: [
        'startupProbe protects slow-booting apps (Java/ML models) from premature liveness restarts.',
        'readinessProbe removes busy/unhealthy Pods from Service endpoints without killing them.',
        'QoS classes: Guaranteed (requests == limits), Burstable (requests < limits), BestEffort (first evicted on pressure).',
        'PodDisruptionBudget (PDB) guarantees minimum available Pods during node drains and MCO reboots.'
      ],
      cmd: 'oc describe pod <pod> | grep -A6 -E "Liveness|Readiness|Requests|Limits"\noc get pdb -A'
    },
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'OpenShift Security: RBAC, SCCs & NetworkPolicies',
      body: 'OpenShift ships hardened by default—understanding why containers fail permissions makes you dramatically faster than plain K8s users.',
      bullets: [
        'restricted-v2 SCC assigns random non-root UIDs, drops Linux capabilities, disables privilege escalation, and applies seccomp RuntimeDefault.',
        'Fix permission errors by making container dirs group-writable (GID 0) rather than granting privileged/anyuid SCCs.',
        'NetworkPolicies default-allow unless explicitly restricted; pair with deny-by-default ingress + allow-listed namespace/pod selectors.'
      ],
      cmd: 'oc get scc\noc adm policy who-can create deployments -n <ns>\noc get networkpolicy -A'
    },
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'RHCOS, Ignition & MachineConfigOperator (MCO)',
      body: 'Never SSH into OpenShift nodes to edit /etc directly—MCO treats nodes as immutable artifacts reconciled from Git/API state.',
      bullets: [
        'Day-1 provisioning uses Ignition JSON to partition disks, write SSH keys, and bootstrap systemd.',
        'Day-2 OS changes (sysctl, chrony, kernel args, container registry mirrors) are submitted as MachineConfig CRs.',
        'MCO renders a unified config per MachineConfigPool (master/worker), then cordons, drains, updates, and reboots one node at a time (or per maxUnavailable).'
      ],
      cmd: 'oc get mcp\noc get mc\noc adm upgrade status'
    },
    {
      cat: 'openshift',
      badge: 'OpenShift & K8s',
      title: 'Day-2 Triage: CrashLoopBackOff, ImagePullBackOff & Pending',
      body: 'Three Pod states account for 80% of daily OpenShift/Kubernetes incidents.',
      bullets: [
        'CrashLoopBackOff: inspect previous crashed logs (--previous), exit code (137 = OOMKilled, 1/2 = app error, 126/127 = bad entrypoint/perm).',
        'ImagePullBackOff: verify registry URL, image tag, pull secret linked to ServiceAccount, and proxy/mirror config.',
        'Pending: check oc describe pod Events—FailedScheduling reveals missing CPU/RAM, PVC binding failure, taints/tolerations, or nodeSelector mismatch.'
      ],
      cmd: 'oc logs <pod> --previous --tail=50\noc get events --sort-by=.lastTimestamp -n <ns>\noc debug node/<node>'
    },

    // ======================= DOCKER & LINUX =======================
    {
      cat: 'linux',
      badge: 'Docker & Linux',
      title: 'How Containers Actually Work in the Linux Kernel',
      body: 'A container is NOT a lightweight VM—it is a normal Linux process wearing kernel isolation lenses.',
      bullets: [
        'Namespaces isolate what a process can SEE: pid (process IDs), net (NICs/IPs), mnt (filesystems), ipc, uts (hostname), user (UID mapping).',
        'cgroups v2 limit what a process can USE: CPU shares/quotas, memory limits (OOM killer), block I/O, and PID count.',
        'OverlayFS stacks read-only image layers beneath a thin writable container layer (copy-on-write).'
      ],
      cmd: 'lsns -p <pid>\ncat /sys/fs/cgroup/memory.max\npodman inspect <id> | jq ".[0].GraphDriver"'
    },
    {
      cat: 'linux',
      badge: 'Docker & Linux',
      title: 'Production Multi-Stage Dockerfile Patterns',
      body: 'Shipping build tools (compilers, dev headers, npm caches) in production images bloats size and explodes CVE counts.',
      bullets: [
        'Stage 1 (builder) compiles/installs artifacts; Stage 2 copies only the final binary/bundle into a slim/distroless/UBI-minimal image.',
        'Pin base image digests/versions, combine RUN layers cleanly, and always set a non-root USER with group-0 writable runtime dirs for OpenShift SCC.',
        'Always include a .dockerignore so .git, secrets, and local build caches never leak into image layers.'
      ],
      cmd: 'FROM golang:1.23 AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /app\nFROM registry.access.redhat.com/ubi9/ubi-micro:latest\nCOPY --from=build /app /app\nUSER 1001\nENTRYPOINT ["/app"]'
    },
    {
      cat: 'linux',
      badge: 'Docker & Linux',
      title: 'Linux Networking & Troubleshooting Toolkit',
      body: 'Strong Linux packet intuition solves both OpenStack OVS/OVN bugs and OpenShift/Kubernetes CNI issues in minutes.',
      bullets: [
        'Interface & routing: ip a, ip r, ip rule, ip netns exec <ns> ... (inspect veth pairs & router namespaces).',
        'Sockets & ports: ss -tulpn replaces legacy netstat; check listening PIDs and queue overflows (Recv-Q/Send-Q).',
        'Live capture & DNS: tcpdump -i any -nn port 443, dig +short, curl -vk --resolve to isolate TLS/SNI vs routing issues.'
      ],
      cmd: 'ip -br a && ip r\nss -tulpn | head -n 20\ntcpdump -i any -nn "host 10.10.0.5 and port 80" -c 20'
    },
    {
      cat: 'linux',
      badge: 'Docker & Linux',
      title: 'Linux Performance: CPU, Memory, Disk & systemd',
      body: 'Use the USE method (Utilization, Saturation, Errors) on every host before guessing.',
      bullets: [
        'systemd & journald: systemctl status, journalctl -u <unit> -b --since "1 hour ago", systemd-analyze blame.',
        'CPU/RAM/IO: uptime (load avg), vmstat 1, iostat -xz 1 (await/util), free -h, dmesg -T | grep -iE "oom|killed|error".',
        'SELinux: never jump straight to setenforce 0—inspect /var/log/audit/audit.log with ausearch -m avc or audit2why.'
      ],
      cmd: 'vmstat 1 5\niostat -xz 1 3\ndmesg -T | grep -i oom\nausearch -m avc -ts recent | audit2why'
    },

    // ======================= TELCO 4G/5G =======================
    {
      cat: 'telco',
      badge: 'Telco 4G/5G',
      title: '4G EPC Architecture & Call Flow (OpenStack VNFs)',
      body: 'Understanding the core packet path makes debugging telecom VNFs dramatically easier than memorizing acronyms.',
      bullets: [
        'Control plane: MME handles attach/mobility/auth (talks S6a to HSS over Diameter); PCRF enforces charging/QoS policy.',
        'User plane: eNodeB → SGW (local anchor) → PGW (IP allocation & internet breakout via GTP-U tunnels).',
        'VoLTE/IMS runs SIP/RTP signaling over dedicated high-priority QoS bearers backed by OpenStack NFVI.'
      ],
      cmd: 'openstack server show mme-01 -f yaml | grep -E "flavor|volumes|addresses"\n# Check pinned CPUs & NUMA:\nvirsh vcpuinfo <domain> | head -n 20'
    },
    {
      cat: 'telco',
      badge: 'Telco 4G/5G',
      title: '5G SA Service-Based Architecture (SBA) & CU/DU Split',
      body: '5G Standalone replaces point-to-point telecom protocols with HTTP/2 REST APIs between cloud-native Pods (CNFs) on OpenShift/Kubernetes.',
      bullets: [
        'Control plane CNFs: AMF (registration/mobility), SMF (session management), NRF (service discovery), AUSF/UDM (auth & subscriber DB), PCF (policy), NSSF (network slicing).',
        'User plane CNF: UPF runs high-throughput DPDK/SR-IOV packet forwarding—latency & zero packet drop are critical.',
        'Open RAN / vRAN splits base stations into vDU (real-time L1/L2, strict PTP sync, Single Node OpenShift) and vCU (higher-layer L3, edge/regional cloud).'
      ],
      cmd: 'oc get pods -n 5gc-core -o wide\noc get net-attach-def -A\noc get sriovnetworknodepolicies -n openshift-sriov-network-operator'
    },
    {
      cat: 'telco',
      badge: 'Telco 4G/5G',
      title: 'Carrier-Grade Real-Time Linux & PTP Tuning Checklist',
      body: 'Deterministic microsecond latency requires stripping jitter from every layer: BIOS, kernel, NIC, and container runtime.',
      bullets: [
        'BIOS: disable C-states/P-states/hyper-threading (where required), enable VT-x/VT-d (IOMMU) & SR-IOV.',
        'Kernel cmdline: hugepagesz=1G hugepages=N, isolcpus, nohz_full, rcu_nocbs, intel_iommu=on iommu=pt, PREEMPT_RT kernel.',
        'Time sync: PTP (ptp4l + phc2sys / OpenShift PTP Operator) locks vDU clocks within nanoseconds of Grandmaster GPS/GNSS.'
      ],
      cmd: 'cat /proc/cmdline\ngrep -i HugePages /proc/meminfo\npmc -u -b 0 "GET CURRENT_DATA_SET" | grep offsetFromMaster'
    },
    {
      cat: 'telco',
      badge: 'Telco 4G/5G',
      title: 'Nokia & Ericsson Telco Cloud Operations',
      body: 'Tier-1 operators (like Airtel & Jio) run large multi-vendor footprints where vendor management layers wrap OpenStack, Kubernetes/OpenShift, and bare-metal racks.',
      bullets: [
        'Nokia stack: AirFrame servers + CBIS (OpenStack NFVI) + CBAM (VNF lifecycle) + NCS (container platform) for 5G Core, IMS & AirScale Cloud RAN.',
        'Ericsson stack: CEE (OpenStack-based NFVI) + CNIS (cloud-native K8s infrastructure) for Dual-Mode 5G Core (EPC + 5GC) & Cloud RAN.',
        'Operator Day-2 focus: zero-touch provisioning (ZTP), automated pre/post upgrade health gates, hardware fault replacement, and multi-site DR.'
      ],
      cmd: '# Typical pre-upgrade gate\nopenstack compute service list\nceph health detail\noc get co | awk \'$3!="True" || $4!="False" || $5!="False"\''
    },

    // ======================= AUTOMATION (BASH/ANSIBLE/TF) =======================
    {
      cat: 'automation',
      badge: 'Automation',
      title: 'Defensive Production Bash Scripting Template',
      body: 'When you do write Bash, add strict mode, lockfiles, cleanup traps, and structured JSON parsing so scripts survive production edge cases.',
      bullets: [
        'Always open with set -euo pipefail and log timestamps cleanly to stderr for errors.',
        'Use flock to prevent overlapping cron runs, mktemp + trap EXIT to clean scratch files, and jq instead of fragile grep/awk parsing.',
        'Test scripts automatically in CI with shellcheck (catches quoting, word-splitting, and SC2086 bugs immediately).'
      ],
      cmd: '#!/usr/bin/env bash\nset -euo pipefail\nTMP="$(mktemp)"\ntrap \'rm -f "$TMP"\' EXIT\nexec 9>/var/lock/myjob.lock\nflock -n 9 || { echo "Already running" >&2; exit 0; }\nopenstack server list -f json | jq -r \'.[] | select(.Status=="ACTIVE") | .Name\' > "$TMP"\nshellcheck myscript.sh'
    },
    {
      cat: 'automation',
      badge: 'Automation',
      title: 'Production Ansible Architecture & Roles',
      body: 'Scale Ansible cleanly across dozens of clusters by separating reusable roles, environment inventories, and encrypted secrets.',
      bullets: [
        'Layout: inventories/prod/{hosts,group_vars,host_vars}, roles/<role>/{tasks,handlers,templates,defaults,vars}, playbooks/.',
        'Idempotency rule: running a playbook twice should yield changed=0 on the second run; use failed_when / changed_when for command modules.',
        'Safety: always test with --check --diff, wrap risky edits in block/rescue/always, and encrypt credentials with ansible-vault.'
      ],
      cmd: 'ansible-playbook -i inventories/prod site.yml --check --diff\nansible-vault edit inventories/prod/group_vars/all/vault.yml\nansible-lint playbooks/'
    },
    {
      cat: 'automation',
      badge: 'Automation',
      title: 'Terraform / OpenTofu State, Modules & Drift',
      body: 'Terraform tracks desired vs actual cloud infrastructure using a state file—protect that state like a production database.',
      bullets: [
        'Store terraform.tfstate in an encrypted remote backend (S3 / Ceph RGW) with state locking so two engineers never corrupt state concurrently.',
        'Prefer for_each (keyed by name) over count (indexed by number) so deleting item #2 does not recreate items #3–#10.',
        'Use terraform plan -out=tfplan in CI and require human approval before terraform apply tfplan.'
      ],
      cmd: 'terraform fmt -check -recursive\nterraform validate\nterraform plan -out=tfplan\nterraform show tfplan | head -n 40'
    },
    {
      cat: 'automation',
      badge: 'Automation',
      title: 'When to Graduate from Bash to Python',
      body: 'Knowing when to switch tools separates senior automation engineers from script-builders.',
      bullets: [
        'Switch to Python when logic exceeds ~150 lines, needs nested JSON/YAML manipulation, concurrent API calls, exponential backoff, or unit tests.',
        'Use openstacksdk for OpenStack (connection pooling, typed objects, built-in waiters) and the official kubernetes Python client for OpenShift/K8s.',
        'Pair with pytest + ruff/flake8 in CI so infrastructure code gets the same quality bar as application code.'
      ],
      cmd: 'import openstack\nconn = openstack.connect(cloud="prod")\nfor srv in conn.compute.servers(status="ERROR"):\n    print(srv.name, srv.fault)'
    },

    // ======================= DEVOPS & SRE =======================
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'Git Workflows, Branch Protection & Code Review',
      body: 'Clean Git habits power every CI/CD and GitOps pipeline—treat main as always deployable.',
      bullets: [
        'Trunk-based development uses short-lived feature branches, automated PR checks, and feature flags to avoid painful merge conflicts.',
        'Protect main: require PR review, passing lint/unit/security checks, and signed commits/tags for releases.',
        'Use Semantic Versioning (vMAJOR.MINOR.PATCH) so container images and Helm charts remain traceable and rollback-safe.'
      ],
      cmd: 'git switch -c feat/add-pdb\ngit status -sb && git diff --stat\ngit tag -a v1.2.0 -m "Add PDB and health checks"'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'CI/CD Pipelines (Tekton, GitLab CI, GitHub Actions, Jenkins)',
      body: 'A reliable pipeline converts every Git commit into a tested, scanned, signed, immutable artifact.',
      bullets: [
        'CI stages: Lint/Format (shellcheck, ansible-lint, yamllint) → Unit Tests → Build Image → Vulnerability Scan (Trivy/Clair) → Sign (Cosign) → Push to Registry.',
        'CD stages: Update GitOps manifest repo → Dev auto-sync → Smoke/integration tests → Manual/automated gate → Prod Canary/Blue-Green.',
        'Cache dependencies and run independent checks in parallel to keep PR feedback under 5 minutes.'
      ],
      cmd: 'trivy image --severity HIGH,CRITICAL registry.example.com/app:v1.2.0\noc get pipelineruns -n ci-cd\ncosign sign --key cosign.key registry.example.com/app:v1.2.0'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'GitOps & Progressive Delivery (Argo CD / OpenShift GitOps)',
      body: 'Git is the single source of truth for cluster configuration—if someone edits prod manually, Argo CD detects drift and reconciles it.',
      bullets: [
        'Use Kustomize or Helm overlays (base + overlays/dev, overlays/prod) to avoid duplicating YAML across environments.',
        'Progressive delivery (Argo Rollouts): shift 5% → 25% → 50% → 100% traffic to a canary revision and auto-rollback if error rate or p95 latency spikes.',
        'Never commit plaintext Secrets to Git—use External Secrets Operator (Vault) or Sealed Secrets.'
      ],
      cmd: 'argocd app list\nargocd app diff my-app-prod\nargocd app sync my-app-prod'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'GitOps Drift Detection, Self-Heal & Prune',
      body: 'Manual `oc edit` or `oc scale` in production creates drift—the live cluster no longer matches Git.',
      bullets: [
        'Argo CD continuously diffs Git desired state vs live Kubernetes/OpenShift objects and flags OutOfSync instantly.',
        'syncPolicy.automated.selfHeal: true automatically reverts unauthorized manual changes back to Git.',
        'syncPolicy.automated.prune: true removes orphaned resources deleted from Git (use carefully on PVCs/Namespaces).'
      ],
      cmd: 'argocd app diff my-app-prod\noc get applications -n openshift-gitops\n# Check sync status:\nargocd app get my-app-prod --show-operation'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'Real-Time Log & Telemetry Correlation',
      body: 'Tailing one Pod log fails at scale—senior SREs jump directly from error spike → trace_id → exact log line.',
      bullets: [
        'OpenShift: correlate Prometheus 5xx/p95 burn rate → OpenTelemetry trace_id (Tempo/Jaeger) → Loki error log line via LogQL.',
        'OpenStack: correlate API latency/500s using the single req-<uuid> across nova-api, scheduler, conductor, neutron, and compute logs.',
        'Ship structured JSON logs (timestamp, level, service, trace_id, req_id) so machines and alerts can query instantly.'
      ],
      cmd: '# Loki LogQL query\n{namespace="orders"} |= "timeout" | json | status >= 500\n# OpenStack correlation\ngrep "req-<uuid>" /var/log/nova/*.log /var/log/neutron/*.log'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'Observability & SRE: Metrics, Logs, Traces & SLOs',
      body: 'Monitoring tells you THAT something broke; observability lets you discover WHY even for brand-new failure modes.',
      bullets: [
        'Three pillars: Metrics (Prometheus + Grafana), Logs (Loki/ELK/OpenShift Logging), Distributed Traces (OpenTelemetry + Tempo/Jaeger).',
        'SRE foundations: SLI (measured ratio, e.g. % requests < 200ms), SLO (target, e.g. 99.9%), and Error Budget (how fast you can ship before freezing changes).',
        'Alert on symptoms (burn rate, user-facing errors, saturation), not noisy causes—and always run blameless postmortems.'
      ],
      cmd: '# PromQL: 5m HTTP 5xx error ratio\nsum(rate(http_requests_total{code=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))'
    },
    {
      cat: 'devops',
      badge: 'DevOps & SRE',
      title: 'DevSecOps & Supply Chain Security',
      body: 'Shift security left into every PR instead of discovering critical CVEs during an audit the night before launch.',
      bullets: [
        'Generate an SBOM (Software Bill of Materials) per build so you immediately know which services contain a newly announced vulnerability.',
        'Enforce policy-as-code (Kyverno / OPA Gatekeeper) to block :latest tags, privileged containers, or missing resource limits at admission time.',
        'Rotate credentials continuously, enforce least-privilege RBAC, and scan IaC (tfsec / checkov) in CI.'
      ],
      cmd: 'syft registry.example.com/app:v1.2.0 -o spdx-json > sbom.json\ncheckov -d terraform/\nconftest test manifests/'
    },

    // ======================= CEPH STORAGE =======================
    {
      cat: 'ceph',
      badge: 'Ceph Storage',
      title: 'Ceph Daemons, CRUSH Algorithm & Failure Domains',
      body: 'Ceph eliminates single-point-of-failure storage controllers by computing object placement mathematically instead of using a central lookup table.',
      bullets: [
        'Daemons: MON (cluster map & Paxos quorum), MGR (dashboard/telemetry/autoscaler), OSD (1 per disk, handles replication/recovery), MDS (CephFS metadata), RGW (S3/Swift API).',
        'CRUSH rule places replicas across distinct failure domains (host or rack) so losing one entire server or rack keeps data online.',
        'Clients talk directly to the right OSD—no central data bottleneck.'
      ],
      cmd: 'ceph status\nceph osd tree\nceph osd df tree'
    },
    {
      cat: 'ceph',
      badge: 'Ceph Storage',
      title: 'Replication vs Erasure Coding & PG Sizing',
      body: 'Choosing the right pool strategy balances raw disk overhead, write latency, and rebuild speed.',
      bullets: [
        'Replication (size=3, min_size=2): 3× raw space, best write latency & reliability—standard for Cinder RBD, Nova ephemeral, and OpenShift ODF PVCs.',
        'Erasure Coding (e.g. k=4, m=2): 1.5× raw space, great for cold backups and RGW S3 object archives (including large AI model weights).',
        'PG autoscaler keeps ~100 PGs per OSD; watch nearfull (85%) and full (95%) ratios closely—a full cluster blocks ALL writes!'
      ],
      cmd: 'ceph osd pool ls detail\nceph osd pool autoscale-status\nceph df detail'
    },
    {
      cat: 'ceph',
      badge: 'Ceph Storage',
      title: 'Ceph Degraded / Recovery Incident Runbook',
      body: 'Safe recovery protects data integrity during disk failures and maintenance windows.',
      bullets: [
        'Before rebooting a storage node for maintenance: set noout so Ceph does not trigger massive unnecessary data rebalancing.',
        'Unset noout immediately after the node returns healthy.',
        'If PGs show inactive/unfound or below min_size, STOP replacing disks blindly—bring existing OSDs back first and inspect ceph health detail.'
      ],
      cmd: 'ceph osd set noout\n# ... perform node maintenance ...\nceph osd unset noout\nceph health detail'
    }
  ];

  const grid = document.getElementById('enc-grid');
  const countEl = document.getElementById('enc-count');
  const searchEl = document.getElementById('enc-search');
  const filtersEl = document.getElementById('enc-filters');
  if (!grid) return;

  let activeCat = 'all';
  let query = '';

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function render() {
    const q = query.trim().toLowerCase();
    const list = ENTRIES.filter((e) => {
      if (activeCat !== 'all' && e.cat !== activeCat) return false;
      if (!q) return true;
      const hay = `${e.title} ${e.badge} ${e.body} ${e.bullets.join(' ')} ${e.cmd}`.toLowerCase();
      return hay.includes(q);
    });

    if (countEl) {
      countEl.textContent = `Showing ${list.length} of ${ENTRIES.length} deep-dive reference modules`;
    }

    if (!list.length) {
      grid.innerHTML = '<div class="enc-card"><h3>No matching topics</h3><p class="enc-card-body">Try a broader search term like <code>OVN</code>, <code>etcd</code>, <code>GitOps</code>, <code>DPDK</code>, or <code>CRUSH</code>.</p></div>';
      return;
    }

    grid.innerHTML = list.map((e) => `
      <article class="enc-card">
        <div class="enc-card-head">
          <span class="char-role">${escapeHtml(e.badge)}</span>
        </div>
        <h3>${escapeHtml(e.title)}</h3>
        <p class="enc-card-body">${escapeHtml(e.body)}</p>
        <ul class="enc-bullets">
          ${e.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
        </ul>
        <pre class="enc-cmd" tabindex="0"><code>${escapeHtml(e.cmd)}</code></pre>
      </article>
    `).join('');
  }

  filtersEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-enc-cat]');
    if (!btn) return;
    filtersEl.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    activeCat = btn.dataset.encCat;
    render();
  });

  searchEl?.addEventListener('input', () => {
    query = searchEl.value;
    render();
  });

  render();
})();
