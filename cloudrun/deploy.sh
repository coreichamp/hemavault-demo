#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# HemaVault — Cloud Run deployment script
# ─────────────────────────────────────────────────────────────────────────────
# Prerequisites:
#   - gcloud CLI authenticated (gcloud auth login)
#   - GCP project selected (gcloud config set project <PROJECT_ID>)
#   - Cloud SQL instance created (or external Postgres URL)
# Usage:
#   bash cloudrun/deploy.sh
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── Config (override via env vars) ───────────────────────────────────────────
PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-asia-southeast1}"
SERVICE_NAME="${SERVICE_NAME:-hemavault}"

# Required env — set these before running
: "${DATABASE_URL:?Set DATABASE_URL (e.g. postgresql://user:pass@/db?host=/cloudsql/PROJECT:REGION:INSTANCE)}"
: "${JWT_SECRET:?Set JWT_SECRET (long random string, e.g. $(openssl rand -hex 32))}"
: "${ADMIN_EMAILS:?Set ADMIN_EMAILS (comma-separated)}"

# Optional — Cloud SQL instance connection string (PROJECT:REGION:INSTANCE)
CLOUDSQL_INSTANCE="${CLOUDSQL_INSTANCE:-}"

# ── Sanity check ─────────────────────────────────────────────────────────────
if [ -z "$PROJECT_ID" ]; then
  echo "❌ No GCP project set. Run: gcloud config set project <PROJECT_ID>" >&2
  exit 1
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Deploying HemaVault to Cloud Run"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Project:      $PROJECT_ID"
echo "  Region:       $REGION"
echo "  Service:      $SERVICE_NAME"
[ -n "$CLOUDSQL_INSTANCE" ] && echo "  Cloud SQL:    $CLOUDSQL_INSTANCE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ── Enable required APIs (idempotent) ────────────────────────────────────────
echo "▶ Enabling required APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  sqladmin.googleapis.com \
  --project="$PROJECT_ID" --quiet

# ── Deploy ───────────────────────────────────────────────────────────────────
ENV_VARS="DATABASE_URL=$DATABASE_URL,JWT_SECRET=$JWT_SECRET,ADMIN_EMAILS=$ADMIN_EMAILS,JWT_EXPIRES_IN=7d"

DEPLOY_ARGS=(
  "$SERVICE_NAME"
  --source="."
  --region="$REGION"
  --project="$PROJECT_ID"
  --allow-unauthenticated
  --port=8080
  --memory=512Mi
  --cpu=1
  --min-instances=0
  --max-instances=5
  --set-env-vars="$ENV_VARS"
)

if [ -n "$CLOUDSQL_INSTANCE" ]; then
  DEPLOY_ARGS+=(--add-cloudsql-instances="$CLOUDSQL_INSTANCE")
fi

echo ""
echo "▶ Deploying (this builds + pushes + rolls out)..."
gcloud run deploy "${DEPLOY_ARGS[@]}"

echo ""
echo "✅ Deployment complete!"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --region="$REGION" --project="$PROJECT_ID" --format="value(status.url)")
echo ""
echo "🌐 Service URL: $SERVICE_URL"
echo "📖 API Docs:    $SERVICE_URL/docs"
echo "❤️  Health:     $SERVICE_URL/health"
echo ""
echo "Next steps:"
echo "  1. Visit $SERVICE_URL/register  (bootstrap admin with email in ADMIN_EMAILS)"
echo "  2. Login at $SERVICE_URL/login"
echo ""
