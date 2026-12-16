---
name: cloudflare-tunnel-guide
description: Configuration and ingress routing guidelines for Cloudflare Tunnel and azurlane.uk subdomains.
---

# Cloudflare Tunnel & Domain Routing Guide (`azurlane.uk`)

This skill provides configuration standards for routing traffic through Cloudflare Tunnel into local and Kubernetes services.

---

## 1. Domain & Subdomain Layout (Single-Level Subdomains Only for Free SSL)

> **Important**: Cloudflare Universal SSL only covers single-level subdomains (`*.azurlane.uk`). Always use hyphenated `*-uat.azurlane.uk` for UAT instead of multi-level `*.uat.azurlane.uk`.

| Subdomain | Environment | K8s Internal Service URL / Destination | Purpose |
| :--- | :--- | :--- | :--- |
| `https://app.azurlane.uk` | Prod | Cloudflare Pages (`azurlanebob/vue-web` `main`) | Production Vue SPA UI |
| `https://app-uat.azurlane.uk` | UAT | Cloudflare Pages (`azurlanebob/vue-web` preview) | UAT Vue SPA UI |
| `https://docs.azurlane.uk` | Shared | Cloudflare Pages (`azurlanebob/docs`) | Architecture, ADRs, OpenAPI Docs |
| `https://api.azurlane.uk` | Prod | `http://laravel-api.azurlane-prod.svc.cluster.local:8080` | Production Core Business API |
| `https://api-uat.azurlane.uk` | UAT | `http://laravel-api.azurlane-uat.svc.cluster.local:8080` | UAT Core Business API |
| `wss://ws.azurlane.uk` | Prod | `http://go-chat.azurlane-prod.svc.cluster.local:8083` | Production Realtime Chat WS |
| `wss://ws-uat.azurlane.uk` | UAT | `http://go-chat.azurlane-uat.svc.cluster.local:8083` | UAT Realtime Chat WS |
| `https://webhook.azurlane.uk` | Prod | `http://go-orchestrator.azurlane-prod.svc.cluster.local:8081` | Production Linear/GitHub Webhook |
| `https://webhook-uat.azurlane.uk` | UAT | `http://go-orchestrator.azurlane-uat.svc.cluster.local:8081` | UAT Webhook Receiver |
| `https://argocd.azurlane.uk` | Platform | `https://argocd-server.argocd.svc.cluster.local:443` (`noTLSVerify: true`) | ArgoCD UI (Cloudflare Access Protected) |

---

## 2. Container-First Deployment (Recommended — Keep macOS Host Clean)

Run `cloudflared` inside OrbStack Docker or Kubernetes instead of installing it on the macOS host:
- **Docker / Compose**: Official image `cloudflare/cloudflared:latest` with `tunnel --no-autoupdate run --token $CLOUDFLARE_TUNNEL_TOKEN` (token injected via Infisical).
- **Kubernetes (OrbStack / EKS)**: Deploy `cloudflare/cloudflared:latest` as a K8s `Deployment` routing directly to internal K8s `Service` DNS names (e.g., `http://go-orchestrator.default.svc.cluster.local:8081`).

## 3. Standard `cloudflared` Ingress Config Template (Reference)

```yaml
tunnel: <YOUR-TUNNEL-UUID>
credentials-file: ~/.cloudflared/<YOUR-TUNNEL-UUID>.json

ingress:
  # 1. Linear Webhook Receiver
  - hostname: webhook.azurlane.uk
    service: http://localhost:8081

  # 2. Backend Go/PHP API
  - hostname: api.azurlane.uk
    service: http://localhost:8080

  # 2b. Realtime Chat WebSocket Gateway
  - hostname: ws.azurlane.uk
    service: http://localhost:8083

  # 3. Frontend App (If hosted locally)
  - hostname: app.azurlane.uk
    service: http://localhost:3000

  # 4. ArgoCD Dashboard
  - hostname: argocd.azurlane.uk
    service: https://localhost:8082
    originRequest:
      noTLSVerify: true

  # Default Catch-all rule (Mandatory)
  - service: http_status:404
```

---

## 4. Best Practices
1. **Never commit tunnel credentials JSON**: Keep `.json` credentials strictly in Infisical or local keychain.
2. **Enable WAF & Rate Limiting**: On Cloudflare Dashboard, configure rate limiting rules for `webhook.azurlane.uk` to prevent spam.
