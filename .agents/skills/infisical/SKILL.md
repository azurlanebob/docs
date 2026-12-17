---
name: infisical-guide
description: Manage API keys, tokens, and secrets using Infisical across Local Dev, GitHub Actions, and Kubernetes.
---

# Infisical Secret Management Guide

This skill provides guidelines and common commands for managing secrets in the project using Infisical.

## 1. Core Secret Keys Used in this Project
* `GEMINI_API_KEY`: API key for Gemini LLM decision and code generation.
* `LINEAR_API_KEY` / `LINEAR_WEBHOOK_SECRET`: Linear issue tracking integration.
* `GITHUB_TOKEN`: GitHub API integration for creating feature branches and PRs.
* `SLACK_WEBHOOK_URL`: Slack notifications for PM and alert channels.
* `TIDB_HOST` / `TIDB_PORT` / `TIDB_USER` / `TIDB_PASSWORD` / `TIDB_DATABASE`: TiDB Cloud or local database connection parameters.
* `REDIS_SENTINEL_HOSTS` / `REDIS_PASSWORD` / `REDIS_MASTER_NAME`: Redis Sentinel high-availability connection parameters.
* `MEILISEARCH_HOST` / `MEILISEARCH_API_KEY` *(Optional)*: Meilisearch full-text search engine for chat history keyword search.
* `CLOUDFLARE_R2_ACCOUNT_ID` / `CLOUDFLARE_R2_ACCESS_KEY_ID` / `CLOUDFLARE_R2_SECRET_ACCESS_KEY` / `CLOUDFLARE_R2_BUCKET_NAME`: S3-compatible object storage access.
* `CLOUDFLARE_AI_API_TOKEN`: Cloudflare Workers AI API token (e.g. `@cf/black-forest-labs/flux-1-schnell` NPC avatar generation, paired with `CLOUDFLARE_R2_ACCOUNT_ID`).
* `BASE_DOMAIN`: `azurlane.uk` (Root domain)
* `API_BASE_URL`: `https://api.azurlane.uk` (Backend Go/PHP API)
* `WS_BASE_URL`: `wss://ws.azurlane.uk` (Realtime Chat WebSocket Gateway)
* `WEBHOOK_URL`: `https://webhook.azurlane.uk` (Linear/GitHub webhook receiver)
* `APP_BASE_URL`: `https://app.azurlane.uk` (Frontend Vue app)
* `DOCS_BASE_URL`: `https://docs.azurlane.uk` (Architecture & OpenAPI documentation portal)
* `CLOUDFLARE_TUNNEL_TOKEN`: Cloudflare Tunnel token for containerized `cloudflared` runtime.
* `NEW_RELIC_LICENSE_KEY`: New Relic APM and Infrastructure monitoring.

## 2. Container-First Local Development Workflow (Keep macOS Host Clean)
To avoid polluting the macOS host, prefer injecting secrets directly inside containers or Kubernetes:
1. **Kubernetes (OrbStack / EKS) — Preferred**: Deploy the Infisical Kubernetes Operator so secrets automatically sync into native K8s `Secret` objects mounted by Go/PHP Pods.
2. **Docker / DevContainer**: Include `infisical` CLI inside the dev container image (or run via official `infisical/cli` container) authenticated with a Machine Identity token, and start the dev process with `infisical run -- air` or `infisical run -- php artisan octane:start`.
*(Host CLI install via `brew install infisical/get-cli/infisical` is strictly optional and not required.)*

## 3. GitHub Actions CI Integration
Use the official Infisical action to pull secrets dynamically during CI:
```yaml
- name: Read secrets from Infisical
  uses: Infisical/secrets-action@v1.0.7
  with:
    client-id: ${{ secrets.INFISICAL_CLIENT_ID }}
    client-secret: ${{ secrets.INFISICAL_CLIENT_SECRET }}
    project-id: ${{ secrets.INFISICAL_PROJECT_ID }}
    env-slug: "dev"
```

## 4. Kubernetes (k3d / OrbStack / EKS) Sync
Deploy the Infisical Kubernetes Operator to automatically sync secrets into native K8s `Secret` objects for Go/PHP Pods.
