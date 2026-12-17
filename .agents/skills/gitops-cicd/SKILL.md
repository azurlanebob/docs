---
name: gitops-cicd-guide
description: Complete guidelines, workflow templates, and best practices for GitHub Actions (CI) and ArgoCD (CD GitOps) in this project.
---

# GitHub Actions & ArgoCD GitOps Pipeline Guide

This skill provides step-by-step guidelines and manifest templates for implementing the Continuous Integration (CI) and Continuous Deployment (CD) pipeline.

---

## 1. CI Phase: GitHub Actions Pipeline Standards

All CI workflows must reside in `.github/workflows/` and adhere to the two-job dependency standard (`test` -> `build`).

### Standard CI Workflow Template (`.github/workflows/ci.yml`)
```yaml
name: CI & Docker Build

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  # Job 1: Unit tests and linting
  test:
    name: Run Unit Tests & Lint
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Set up Go
        uses: actions/setup-go@v5
        with:
          go-version: '1.22'
          cache: true

      - name: Run Tests
        run: go test -v -race -cover ./...

  # Job 2: Multi-stage Docker Build & Push (Depends on Test)
  build:
    name: Build & Push Docker Image
    needs: test
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and Push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: |
            ghcr.io/${{ github.repository }}:${{ github.sha }}
            ghcr.io/${{ github.repository }}:latest

      # Update K8s Manifest Repo with the new Git Commit Hash Tag
      - name: Update K8s Manifest Image Tag
        run: |
          echo "Updating K8s Manifest repo for ArgoCD to detect new image tag: ${{ github.sha }}"
          # Trigger GitOps commit to Manifest repo
```

---

## 2. CD Phase: ArgoCD GitOps Standards

ArgoCD continuously monitors the Manifest Git repository (Single Source of Truth) and reconciles the state into the Kubernetes cluster (OrbStack / EKS).

### Standard ArgoCD Application Manifest (`argocd/application.yaml`)
```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: projectb-app
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: default
  source:
    repoURL: 'https://github.com/azurlanebob/manifests.git'
    targetRevision: HEAD
    path: overlays/uat
  destination:
    server: 'https://kubernetes.default.svc'
    namespace: default
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

---

## 3. Core GitOps & Versioning Rules for Agents
1. **Never use `kubectl apply` directly in CI**: Deployment is strictly pull-based via ArgoCD.
2. **Dual-Track Versioning (Commit SHA + SemVer 2.0.0 on `main`)**:
   - Every merge to `main` automatically computes and pushes a **Semantic Versioning 2.0.0** Git tag (`vMAJOR.MINOR.PATCH`, starting at `v0.1.0`) based on **Conventional Commits** (`BREAKING CHANGE` / `!:` -> MAJOR, `feat:` -> MINOR, others -> PATCH) and publishes a GitHub Release with auto-generated notes.
   - Backend Docker images are tagged with BOTH immutable `${{ github.sha }}` (for UAT continuous delivery) and `${{ steps.semver.outputs.tag }}` (`vX.Y.Z`, recommended for Production promotion in `manifests/apps/overlays/prod/`). Never rely on mutable `latest` tags in production.
3. **Full-Stack CI Test Gate**:
   - `laravel-api`: `php artisan test`
   - `go-chat` & `go-orchestrator`: `go test -v -race -cover ./...`
   - `vue-web`: `npm run type-check` (`vue-tsc --noEmit`) + `npm test` (`vitest run`)
4. **Self-Healing Enabled**: ArgoCD `selfHeal: true` ensures that any manual tampering with cluster resources is automatically reverted to the state defined in Git.
