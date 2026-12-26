#!/usr/bin/env python3
"""Fetch latest official release metadata into data/releases.json (zero external deps)."""
import datetime
import json
import os
import urllib.request

REPOS = [
    {"name": "Kubernetes", "repo": "kubernetes/kubernetes", "icon": "☸️", "docs": "https://kubernetes.io/docs/home/"},
    {"name": "OKD / OpenShift Upstream", "repo": "okd-project/okd", "icon": "🍕", "docs": "https://docs.redhat.com/en/documentation/openshift_container_platform"},
    {"name": "Docker Engine (Moby)", "repo": "moby/moby", "icon": "🐳", "docs": "https://docs.docker.com/"},
    {"name": "Ansible Core", "repo": "ansible/ansible", "icon": "🧹", "docs": "https://docs.ansible.com/"},
    {"name": "Terraform", "repo": "hashicorp/terraform", "icon": "🏗️", "docs": "https://developer.hashicorp.com/terraform/docs"},
    {"name": "Ceph Storage", "repo": "ceph/ceph", "icon": "🐙", "docs": "https://docs.ceph.com/en/latest/"},
    {"name": "vLLM (AI Serving)", "repo": "vllm-project/vllm", "icon": "⚡", "docs": "https://docs.redhat.com/en/documentation/red_hat_openshift_ai_self-managed"},
    {"name": "Argo CD (GitOps)", "repo": "argoproj/argo-cd", "icon": "🔁", "docs": "https://argo-cd.readthedocs.io/"},
]

HEADERS = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "cloud-toybox-release-tracker",
}
token = os.environ.get("GITHUB_TOKEN")
if token:
    HEADERS["Authorization"] = f"Bearer {token}"


def fetch_latest(repo):
    headers = dict(HEADERS)
    url = f"https://api.github.com/repos/{repo}/releases/latest"
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {
                "version": data.get("tag_name") or data.get("name") or "latest",
                "published_at": (data.get("published_at") or "")[:10],
                "url": data.get("html_url") or f"https://github.com/{repo}/releases",
            }
    except Exception:
        # Fallback for projects like Ceph that publish Git tags instead of GitHub latest release objects
        tag_url = f"https://api.github.com/repos/{repo}/tags?per_page=1"
        req = urllib.request.Request(tag_url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            tags = json.loads(resp.read().decode("utf-8"))
            tag = tags[0]["name"] if tags else "latest"
            return {
                "version": tag,
                "published_at": "Tag",
                "url": f"https://github.com/{repo}/tags",
            }


def main():
    items = [
        {
            "name": "OpenStack (Series Hub)",
            "icon": "🏙️",
            "version": "Track Latest",
            "published_at": "Ongoing",
            "url": "https://releases.openstack.org/",
            "docs": "https://docs.openstack.org/",
        }
    ]
    for entry in REPOS:
        try:
            rel = fetch_latest(entry["repo"])
            items.append({
                "name": entry["name"],
                "icon": entry["icon"],
                "version": rel["version"],
                "published_at": rel["published_at"],
                "url": rel["url"],
                "docs": entry["docs"],
            })
        except Exception as exc:
            print(f"WARN: failed {entry['repo']}: {exc}")

    os.makedirs("data", exist_ok=True)
    out = {
        "updated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "items": items,
    }
    with open("data/releases.json", "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(f"Wrote data/releases.json with {len(items)} items at {out['updated_at']}")


if __name__ == "__main__":
    main()
