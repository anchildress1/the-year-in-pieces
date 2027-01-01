#!/bin/bash
set -euo pipefail

SERVICE="the-year-in-pieces"
ENV_FILE=".env.local"
REGION="${REGION:-us-east1}"
PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
RUNTIME_SA="$SERVICE@$PROJECT_ID.iam.gserviceaccount.com"
MAPPINGS=(
  ANTHROPIC_ORGANIZATION_ID ANTHROPIC_WORKSPACE_ID
  ANTHROPIC_FEDERATION_RULE_ID ANTHROPIC_SERVICE_ACCOUNT_ID
  OPENAI_IDENTITY_PROVIDER_ID OPENAI_SERVICE_ACCOUNT_ID
)

fail() {
  echo "error: $1" >&2
  exit 1
}

# Node parses the file exactly as `pnpm start` does; -u stops the shell's own value winning.
env_value() {
  env -u "$1" node --env-file="$ENV_FILE" -p "process.env.$1 ?? ''"
}

[[ -n "$PROJECT_ID" && "$PROJECT_ID" != "(unset)" ]] || fail "Select a Google Cloud project first."
[[ -f "$ENV_FILE" ]] || fail "Copy .env.example to $ENV_FILE and set the workload identifiers."

# Recreating a deleted account gives it a new subject even when the email is unchanged.
EXPECTED_ID="$(env_value GOOGLE_SERVICE_ACCOUNT_ID)"
[[ "$EXPECTED_ID" =~ ^[0-9]+$ ]] || fail "Missing Google service account ID."
ACCOUNT_ID="$(gcloud iam service-accounts describe "$RUNTIME_SA" --project "$PROJECT_ID" --format='value(uniqueId)')"
[[ "$ACCOUNT_ID" == "$EXPECTED_ID" ]] || fail "Runtime identity does not match the federation rules."

VARS="CLOUD_RUN_PROJECT=$PROJECT_ID"
for NAME in "${MAPPINGS[@]}" GEMINI_MODEL ANTHROPIC_MODEL OPENAI_MODEL; do
  VALUE="$(env_value "$NAME")"
  if [[ -z "$VALUE" && "$NAME" == *_MODEL ]]; then continue; fi
  [[ "$VALUE" =~ ^[A-Za-z0-9._-]+$ ]] || fail "Missing or invalid $NAME in $ENV_FILE."
  VARS+=",$NAME=$VALUE"
done

gcloud services enable artifactregistry.googleapis.com cloudbuild.googleapis.com \
  aiplatform.googleapis.com run.googleapis.com --project "$PROJECT_ID" --quiet

# The AI rate limit lives in memory, so every extra instance would multiply the spending cap.
gcloud run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --project "$PROJECT_ID" \
  --service-account "$RUNTIME_SA" \
  --set-env-vars "$VARS" \
  --remove-secrets GEMINI_API_KEY,ANTHROPIC_API_KEY,OPENAI_API_KEY \
  --max 1 \
  --allow-unauthenticated \
  --cpu-boost \
  --port 8080 \
  --quiet
