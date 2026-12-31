#!/bin/bash
set -euo pipefail

SERVICE="the-year-in-pieces"
PREFIX="YEAR_IN_PIECES"
ENV_FILE=".env.local"
REGION="${REGION:-us-east1}"
PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
KEYS=(GEMINI_API_KEY ANTHROPIC_API_KEY OPENAI_API_KEY)
MODELS=(GEMINI_MODEL ANTHROPIC_MODEL OPENAI_MODEL)

fail() {
  echo "error: $1" >&2
  exit 1
}

# Node parses the file exactly as `pnpm start` does; -u stops the shell's own value winning.
env_value() {
  env -u "$1" node --env-file="$ENV_FILE" -p "process.env.$1 ?? ''"
}

[[ -n "$PROJECT_ID" && "$PROJECT_ID" != "(unset)" ]] || fail "run 'gcloud config set project <id>' first."
[[ -f "$ENV_FILE" ]] || fail "$ENV_FILE is missing. Copy .env.example and set the keys."
for KEY in "${KEYS[@]}"; do
  [[ -n "$(env_value "$KEY")" ]] || fail "$KEY is empty in $ENV_FILE."
done

RUNTIME_SA="$SERVICE@$PROJECT_ID.iam.gserviceaccount.com"
echo "Deploying $SERVICE to $PROJECT_ID/$REGION"

gcloud services enable artifactregistry.googleapis.com cloudbuild.googleapis.com \
  iam.googleapis.com run.googleapis.com secretmanager.googleapis.com \
  --project "$PROJECT_ID" --quiet

if ! gcloud iam service-accounts describe "$RUNTIME_SA" --project "$PROJECT_ID" --quiet >/dev/null 2>&1; then
  gcloud iam service-accounts create "$SERVICE" --project "$PROJECT_ID" --quiet
  # A new account takes a moment to exist everywhere, and granting it access fails until then.
  sleep 15
fi

SECRETS=""
for KEY in "${KEYS[@]}"; do
  ID="${PREFIX}_$KEY"
  VALUE="$(env_value "$KEY")"
  if ! gcloud secrets describe "$ID" --project "$PROJECT_ID" --quiet >/dev/null 2>&1; then
    gcloud secrets create "$ID" --replication-policy automatic --project "$PROJECT_ID" --quiet
  fi
  if [[ "$(gcloud secrets versions access latest --secret "$ID" --project "$PROJECT_ID" 2>/dev/null)" != "$VALUE" ]]; then
    printf %s "$VALUE" | gcloud secrets versions add "$ID" --data-file=- --project "$PROJECT_ID" --quiet
  fi
  gcloud secrets add-iam-policy-binding "$ID" \
    --member "serviceAccount:$RUNTIME_SA" \
    --role roles/secretmanager.secretAccessor \
    --project "$PROJECT_ID" --condition None --quiet >/dev/null
  SECRETS+="${SECRETS:+,}$KEY=$ID:latest"
done

# The AI rate limit lives in memory, so every extra instance would multiply the spending cap.
DEPLOY=(
  --source .
  --region "$REGION"
  --project "$PROJECT_ID"
  --service-account "$RUNTIME_SA"
  --set-secrets "$SECRETS"
  --max-instances 1
  --allow-unauthenticated
  --cpu-boost
  --port 8080
  --quiet
)
VARS=""
for MODEL in "${MODELS[@]}"; do
  VALUE="$(env_value "$MODEL")"
  [[ -z "$VALUE" ]] || VARS+="${VARS:+,}$MODEL=$VALUE"
done
if [[ -n "$VARS" ]]; then
  DEPLOY+=(--set-env-vars "$VARS")
else
  DEPLOY+=(--clear-env-vars)
fi

gcloud run deploy "$SERVICE" "${DEPLOY[@]}"
