# AegisRAG — Modular Input Screening, Boundary Isolation & Evidence-Grounded Verification for RAG

**AegisRAG** is an enterprise-grade Retrieval-Augmented Generation (RAG) security and trust verification platform built over the `trustrag` defense-in-depth engine. It protects RAG pipelines against direct/indirect prompt injection, obfuscation, corpus poisoning, generator context hijacking, and ungrounded or contradictory claims.

---

## Architecture Diagram

```text
User / Client Browser
         │
         ▼ (HTTP :80 / HTTPS :443)
┌──────────────────────────────────────────────────────────┐
│  frontend container (Nginx Unprivileged :8080)           │
│  - Serves compiled React 19 + TypeScript + Tailwind SPA  │
│  - Gzip compression, immutable asset cache, SPA fallback │
│  - Proxies /api/, /health, /docs -> http://backend:8000  │
└───────────────────────────┬──────────────────────────────┘
                            │ (Internal Docker Network: aegisrag_internal)
                            ▼
┌──────────────────────────────────────────────────────────┐
│  backend container (Python 3.12 Slim, UID 1001, :8000)   │
│                                                          │
│  [G1 Input Guardrail] -> [Retrieval + G2 MSD (F1-F6)]    │
│          -> [Boundary Firewall] -> [G3 DeBERTa NLI]      │
│          -> [SRM Arbitration] -> [SHA-256 Audit Store]   │
└───────┬──────────────────────────┬───────────────────────┘
        │ (Read-only host mounts)  │ (Named persistent volumes)
        ▼                          ▼
  ./data & ./models        aegisrag_logs & aegisrag_config_backups
```

---

## Container Architecture

| Service | Image / Base | User | Public Port | Internal Port | Purpose |
|---|---|---|---|---|---|
| `frontend` | `nginxinc/nginx-unprivileged:1.27-alpine` | `101` (`nginx`) | `${FRONTEND_PORT:-80}` | `8080` | Serves SPA static bundles & proxies `/api/` to `backend:8000` |
| `backend` | `python:3.12-slim` (CPU PyTorch + Transformers) | `1001` (`aegisrag`) | **None (internal only)** | `8000` | Runs `trustrag.api.server` (G1, G2, Boundary Firewall, G3, SRM, Audit) |

- **Network Isolation:** Both containers share an isolated bridge network (`aegisrag_internal`). Only `frontend` publishes a host port; `backend` is unreachable directly from the internet.
- **Persistent Storage:**
  - `./data` mounted read-only to `/app/data` (datasets & benchmarks).
  - `./models` mounted read-only to `/app/models` (classifiers & mounted DeBERTa checkpoints).
  - `aegisrag_logs` volume mounted to `/app/logs` (`audit_events.jsonl` and runtime logs).
  - `aegisrag_config_backups` volume mounted to `/app/configs/backups` (validated configuration snapshots).

---

## Repository Structure

```text
.
├── backend/
│   ├── src/trustrag/         # G1, G2 MSD, Boundary Firewall, G3, SRM, API, Serving
│   ├── configs/              # base.yaml, datasets.yaml, adaptive calibrators
│   ├── tests/                # Backend unit, integration & evaluation suites
│   ├── scripts/              # E2E & dataset verification scripts
│   ├── tools/                # Spec validation, training & evaluation tools
│   ├── Dockerfile            # Multi-stage CPU Python 3.12 runtime
│   ├── .dockerignore
│   ├── .env.example
│   └── pyproject.toml
├── frontend/
│   ├── src/                  # React 19 + TypeScript + Vite + Tailwind CSS v4 console
│   ├── tests/                # Vitest suite
│   ├── Dockerfile            # 3-stage Node 22 build + unprivileged Nginx runtime
│   ├── .dockerignore
│   └── .env.example
├── deploy/
│   └── nginx/
│       ├── default.conf      # Production HTTP reverse-proxy & SPA configuration
│       └── https.conf.example# TLS 1.2/1.3 template for Certbot on AWS EC2
├── data/                     # Datasets, processed splits, and benchmarks
├── models/                   # Classifiers and frozen DeBERTa checkpoints
├── reports/                  # Evaluation reports and figures
├── research/                 # Manuscript and reproducibility manifest
├── docs/                     # Technical architecture & dataset documentation
├── docker-compose.yml        # Full-stack Compose orchestration
├── .env.example              # Root deployment environment template
└── .gitignore
```

---

## Prerequisites

- **Docker Engine** 24+ and **Docker Compose v2+** (`docker compose version`)
- At least **4 GB RAM** (recommended `t3.medium` or `t3.large` on AWS EC2 when loading CPU DeBERTa-v3-small)
- **Git** and `openssl` (for generating `TRUSTRAG_API_TOKEN`)

---

## Environment Configuration

Copy the root template before building or launching:

```bash
cp .env.example .env
```

Key variables in `.env`:
- `TRUSTRAG_ENV=production` — Enforces Bearer token validation on mutating API routes.
- `TRUSTRAG_API_TOKEN` — **Required in production.** Generate with `openssl rand -hex 32`.
- `FRONTEND_PORT=80` — Public HTTP port exposed by Nginx.
- `TRUSTRAG_CORS_ORIGINS` — Allowed origins (add `http://<EC2_PUBLIC_IP>` or `https://<DOMAIN>`).
- `TRUSTRAG_VERIFICATION_NLI_BACKEND=hybrid` & `TRUSTRAG_VERIFICATION_NLI_MODEL_PATH=/app/models/trained/deberta-v3-small-nli-phase11_1-full3epoch` — Uses CPU DeBERTa-v3-small when checkpoint files exist under `./models/trained/`, falling back safely to deterministic heuristic mode otherwise.
- `TRUSTRAG_SRM_BACKEND=disabled` — Safe deterministic fallback by default; set to `neural_nli` when the frozen DeBERTa checkpoint is mounted.

Never commit `.env` or real tokens to Git.

---

## Local Docker Deployment

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env and set a strong TRUSTRAG_API_TOKEN

# 2. Validate Compose configuration
docker compose config

# 3. Build multi-stage images
docker compose build

# 4. Start stack in detached mode
docker compose up -d

# 5. Verify status and logs
docker compose ps
docker compose logs -f
```

Verify endpoints locally:
- **UI Console:** `http://localhost/`
- **Backend Health (proxied via Nginx):** `http://localhost/health`
- **API Status:** `http://localhost/api/v1/status`
- **OpenAPI Docs:** `http://localhost/docs`

---

## AWS EC2 Deployment (Ubuntu + Docker Compose Only)

### 1. Launch Ubuntu EC2 & Configure Security Group
- Launch **Ubuntu Server 22.04 LTS / 24.04 LTS** (`t3.medium` minimum; `t3.large` recommended for CPU DeBERTa).
- Restrict **EC2 Security Group Inbound Rules**:
  - `SSH (22/tcp)`: Your trusted admin IP only (`x.x.x.x/32`)
  - `HTTP (80/tcp)`: `0.0.0.0/0` (for web access & ACME challenge / redirect)
  - `HTTPS (443/tcp)`: `0.0.0.0/0` (once TLS certificates are provisioned)
  - **Do NOT open port `8000` publicly** — backend remains internal to Docker networking.

### 2. Install Docker Engine & Docker Compose Plugin
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
newgrp docker
```

### 3. Clone Repository & Configure `.env`
```bash
git clone <YOUR_REPO_URL> AegisRAG
cd AegisRAG
cp .env.example .env

# Generate a strong API token and set CORS origin
TOKEN=$(openssl rand -hex 32)
sed -i "s|TRUSTRAG_API_TOKEN=.*|TRUSTRAG_API_TOKEN=${TOKEN}|" .env
# Update TRUSTRAG_CORS_ORIGINS in .env to include http://<EC2_PUBLIC_IP> or https://<DOMAIN>
```

*(Optional)* Place frozen DeBERTa-v3-small weights in `./models/trained/deberta-v3-small-nli-phase11_1-full3epoch/` so the read-only mount exposes them at `/app/models/trained/...`.

### 4. Build, Start & Verify
```bash
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f
```
Wait until `aegisrag-backend` and `aegisrag-frontend` report `healthy`, then visit `http://<EC2_PUBLIC_IP>/`.

---

## HTTPS Setup (TLS via Certbot / Let's Encrypt)

Port `443` alone does not enable HTTPS — you must provision real TLS certificates for a domain pointing to your EC2 Elastic IP:

1. Point your domain's DNS `A` record to the EC2 public IP.
2. Provision a certificate on the host using Certbot (`standalone` or `webroot`):
   ```bash
   sudo apt-get install -y certbot
   docker compose stop frontend
   sudo certbot certonly --standalone -d <YOUR_DOMAIN>
   ```
3. Copy `deploy/nginx/https.conf.example` to `deploy/nginx/default.conf`, replace `<DOMAIN>` with `<YOUR_DOMAIN>`, mount `/etc/letsencrypt:/etc/letsencrypt:ro` in `docker-compose.yml` under `frontend`, and publish `"443:8443"`.
4. Start the stack (`docker compose up -d`) and test auto-renewal:
   ```bash
   sudo certbot renew --dry-run
   ```

---

## Upgrade, Backup, Restore & Maintenance Commands

### Common Operations
```bash
# View container status & resource usage
docker compose ps
docker stats --no-stream

# View live logs (all or specific service)
docker compose logs -f
docker compose logs -f backend

# Health checks
curl -fsS http://localhost/health
curl -fsS http://localhost/api/v1/status

# Restart or stop services
docker compose restart
docker compose down

# Rebuild & update deployment from latest Git commit
git pull origin main
docker compose build
docker compose up -d --remove-orphans
```

### Backup & Restore Persistent Volumes
```bash
# Backup audit logs and config backups to timestamped tarballs
mkdir -p backups
docker run --rm -v aegisrag_logs:/data -v "$(pwd)/backups":/backup alpine \
  tar czf "/backup/aegisrag_logs_$(date +%F_%H%M).tar.gz" -C /data .
docker run --rm -v aegisrag_config_backups:/data -v "$(pwd)/backups":/backup alpine \
  tar czf "/backup/aegisrag_configs_$(date +%F_%H%M).tar.gz" -C /data .

# Restore audit logs volume from backup
docker run --rm -v aegisrag_logs:/data -v "$(pwd)/backups":/backup alpine \
  sh -c "rm -rf /data/* && tar xzf /backup/<LOGS_ARCHIVE>.tar.gz -C /data"
```

### Safely Clean Unused Docker Resources
```bash
# Remove dangling images and stopped build cache without deleting persistent volumes
docker image prune -f
docker builder prune -f
```
*(Avoid `docker system prune --volumes` in production so `aegisrag_logs` and `aegisrag_config_backups` are preserved.)*

---

## Troubleshooting

- **Backend exits immediately with `TRUSTRAG_API_TOKEN must be configured`:** Ensure `TRUSTRAG_API_TOKEN` in `.env` is non-empty when `TRUSTRAG_ENV=production`.
- **Frontend returns `502 Bad Gateway` on `/api/`:** Check `docker compose logs backend` and wait for `backend` healthcheck (`start_period: 20s`) to transition to `healthy`.
- **DeBERTa checkpoint not detected:** Verify the checkpoint folder exists under `./models/trained/` and matches `TRUSTRAG_VERIFICATION_NLI_MODEL_PATH` (`/app/models/trained/...`).
- **Low memory OOM on EC2:** CPU DeBERTa requires ~1.5 GB RAM; upgrade from `t3.micro`/`t3.small` to at least `t3.medium` (4 GB RAM) or set `TRUSTRAG_VERIFICATION_NLI_BACKEND=heuristic`.

---

## Local Non-Docker Development & Testing

- **Frontend:** `cd frontend && npm install && npm run dev` (`npm run build` / `npm test`)
- **Backend:** `cd backend && pip install -r requirements.txt aiohttp && PYTHONPATH=src python -m trustrag.api.server --host 127.0.0.1 --port 8000 --frontend-dir ../frontend`
