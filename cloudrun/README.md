# HemaVault — Deploy to Google Cloud Run

Single-container deployment: frontend + backend + API docs served from one Cloud Run service. Database via Cloud SQL (PostgreSQL) or any external Postgres provider.

## Architecture

```
                          ┌─────────────────────────┐
 User ──https──▶ Cloud ──▶│  Cloud Run Service     │
                  Run     │  ┌─────────────────┐   │
                          │  │ Express server  │   │
                          │  │ - serves React  │   │
                          │  │ - /auth, /api   │   │
                          │  │ - /docs         │   │
                          │  └────────┬────────┘   │
                          └───────────┼────────────┘
                                      │ Unix socket
                                      ▼
                          ┌────────────────────────┐
                          │  Cloud SQL (Postgres)  │
                          └────────────────────────┘
```

## Prerequisites

- [gcloud CLI](https://cloud.google.com/sdk/docs/install) installed + authenticated (`gcloud auth login`)
- GCP project with billing enabled
- Docker (optional — Cloud Build handles image builds)

---

## Step 1 — GCP Setup

```bash
# Select your project
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  sqladmin.googleapis.com
```

## Step 2 — Database (pick one)

### Option A: Neon (Recommended for demo / low traffic — **$0/month**)

Neon is serverless Postgres with scale-to-zero — perfect match for Cloud Run. No idle cost.

1. Sign up at https://neon.tech (Google login available)
2. Create Project:
   - Name: `hemavault`
   - Region: **Asia Pacific (Singapore)** (closest to `asia-southeast1`)
   - PostgreSQL 17
3. Copy the **Pooled connection string** from the dashboard — recommended for serverless clients like Cloud Run.
   Format:
   ```
   postgresql://USER:PASSWORD@ep-xxxxxx-pooler.ap-southeast-1.aws.neon.tech/DB?sslmode=require
   ```
4. Skip to Step 3 — `CLOUDSQL_INSTANCE` can be left unset.

Free tier covers ~0.5 GB storage + enough compute hours for demo usage.

### Option B: Cloud SQL (for production / always-on workloads — **~$9-10/month**)

```bash
# ~5-10 min to create. Choose a region near you.
gcloud sql instances create hemavault-db \
  --database-version=POSTGRES_16 \
  --edition=ENTERPRISE \
  --tier=db-f1-micro \
  --region=asia-southeast1 \
  --storage-size=10GB \
  --storage-auto-increase

# Create database
gcloud sql databases create hemavault --instance=hemavault-db

# Create DB user (save this password!)
gcloud sql users create hemavault \
  --instance=hemavault-db \
  --password=STRONG_PASSWORD_HERE

# Get the connection name (PROJECT:REGION:INSTANCE)
gcloud sql instances describe hemavault-db --format="value(connectionName)"
# Example output: my-project:asia-southeast1:hemavault-db
```

## Step 3 — Deploy

```bash
# Common env vars
export PROJECT_ID="your-gcp-project"
export REGION="asia-southeast1"

# --- If using Neon (Option A) ---
export DATABASE_URL="postgresql://USER:PASS@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/DB?sslmode=require"
# CLOUDSQL_INSTANCE is NOT needed — leave unset

# --- If using Cloud SQL (Option B) ---
# export CLOUDSQL_INSTANCE="$PROJECT_ID:$REGION:hemavault-db"
# export DATABASE_URL="postgresql://hemavault:STRONG_PASSWORD_HERE@/hemavault?host=/cloudsql/$CLOUDSQL_INSTANCE"

# Generate a strong JWT secret
export JWT_SECRET="$(openssl rand -hex 32)"

# Emails allowed to bootstrap as admin via /register
export ADMIN_EMAILS="you@example.com"

# Deploy
bash cloudrun/deploy.sh
```

The script will:
1. Enable required APIs (idempotent)
2. Build the Docker image via Cloud Build (~3-5 min first time)
3. Push to Artifact Registry
4. Deploy to Cloud Run with env vars + Cloud SQL connector
5. Print the service URL

## Step 4 — Bootstrap admin

Visit `https://hemavault-xxx.run.app/register` once to create your admin account (email must match `ADMIN_EMAILS`).

After that, **all user management** happens via `/admin/users`. The `/register` endpoint rejects any email not in `ADMIN_EMAILS` (403).

---

## Updating

Any code change → re-run `bash cloudrun/deploy.sh`. Cloud Run does a rolling deploy with zero downtime.

## Scaling

Edit `cloudrun/deploy.sh`:
```bash
--min-instances=0      # scale to zero (cold start ~2-4s)
--min-instances=1      # always warm (~$8/mo for 1 CPU, 512Mi)
--max-instances=5
```

## Monitoring

```bash
# Live logs
gcloud run services logs tail hemavault --region=asia-southeast1

# Service details
gcloud run services describe hemavault --region=asia-southeast1
```

## Cost estimate (demo usage)

| Component | Config | Neon | Cloud SQL |
|---|---|---|---|
| Cloud Run | min=0, ~1k req/day | $0 | $0 |
| Database | free tier / db-f1-micro | $0 | ~$9-10 |
| Cloud Build | <120 min/month | $0 | $0 |
| Artifact Registry | <0.5 GB | $0 | $0 |
| **Total** | | **~$0/month** | **~$9-10/month** |

For production with always-on (`--min-instances=1`) add ~$50/month for Cloud Run CPU+RAM.

## Troubleshooting

**Cold start slow?** Set `--min-instances=1` (costs ~$8/mo but always warm).

**DB connection errors?** Verify:
- `DATABASE_URL` uses the Unix socket format: `postgresql://user:pass@/db?host=/cloudsql/PROJECT:REGION:INSTANCE`
- `--add-cloudsql-instances` flag includes the full connection name
- The Cloud Run service account has `Cloud SQL Client` IAM role (usually auto-granted)

**Migration failed on startup?** Check logs:
```bash
gcloud run services logs read hemavault --region=asia-southeast1 --limit=50
```

**Change env vars without redeploying image:**
```bash
gcloud run services update hemavault \
  --region=asia-southeast1 \
  --update-env-vars="ADMIN_EMAILS=new@email.com"
```
