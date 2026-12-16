---
name: cloudflare-tunnel-guide
description: Configuration and ingress routing guidelines for Cloudflare Tunnel and azurlane.uk subdomains.
---

# Cloudflare Tunnel & Domain Routing Guide (`azurlane.uk`)

This skill provides configuration standards for routing traffic through Cloudflare Tunnel into local and Kubernetes services.

---

## 1. Domain & Subdomain Layout

| Subdomain | Target Service | Local Port / Destination | Purpose |
| :--- | :--- | :--- | :--- |
| `https://app.azurlane.uk` | Vue Frontend | `http://localhost:3000` / Cloudflare Pages | Web App SPA UI |
| `https://docs.azurlane.uk` | Docs & OpenAPI Portal | Cloudflare Pages (`azurlanebob/docs`) | Architecture, ADRs, Interactive API Docs |
| `https://api.azurlane.uk` | Go/PHP API Gateway | `http://localhost:8080` (or K8s Service) | Backend REST / GraphQL APIs |
| `wss://ws.azurlane.uk` | Go WebSocket Gateway | `http://localhost:8083` (or K8s Service) | Realtime Chat WebSocket Connections |
| `https://webhook.azurlane.uk` | Go AI Orchestrator | `http://localhost:8081` | Linear / GitHub Webhook Receiver |
| `https://argocd.azurlane.uk` | ArgoCD Server | `https://localhost:8082` | GitOps CD Dashboard (Cloudflare Access Protected) |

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
