---
title: OpenAPI 3.1 契約規格
aside: false
---

# OpenAPI 3.1 契約規格

本頁直接載入倉庫內唯一的契約真源 [`specs/openapi.yaml`](/openapi.yaml)，提供互動式端點檢視與 Schema 查詢。

<div class="openapi-actions">
  <a class="openapi-raw-link" href="/openapi.yaml" target="_blank" rel="noopener noreferrer">下載 / 檢視原始 openapi.yaml</a>
</div>

<div id="scalar-openapi-root" class="openapi-viewer-frame">
  <p class="openapi-loading">正在載入互動式 OpenAPI 3.1 規格…</p>
</div>

<script setup>
import { onMounted } from 'vue'

onMounted(() => {
  const root = document.getElementById('scalar-openapi-root')
  if (!root || typeof window === 'undefined') return

  const mountScalar = () => {
    const scalar = window.Scalar
    if (scalar && typeof scalar.createApiReference === 'function') {
      root.innerHTML = ''
      scalar.createApiReference(root, {
        url: '/openapi.yaml',
        hideClientButton: true,
        showSidebar: true,
      })
    }
  }

  if (window.Scalar && typeof window.Scalar.createApiReference === 'function') {
    mountScalar()
    return
  }

  const existing = document.querySelector('script[data-scalar-api-reference]')
  if (existing) {
    existing.addEventListener('load', mountScalar, { once: true })
    return
  }

  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference'
  script.async = true
  script.dataset.scalarApiReference = 'true'
  script.addEventListener('load', mountScalar, { once: true })
  script.addEventListener('error', () => {
    root.innerHTML = '<p>無法載入互動檢視器，請直接開啟 <a href="/openapi.yaml" target="_blank" rel="noopener noreferrer">openapi.yaml</a>。</p>'
  })
  document.head.appendChild(script)
})
</script>

<style scoped>
.openapi-actions {
  margin: 0.75rem 0 1.25rem;
}

.openapi-raw-link {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  font-size: 0.9rem;
  text-decoration: none;
}

.openapi-viewer-frame {
  min-height: 70vh;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}

.openapi-loading {
  padding: 1.5rem;
  color: var(--vp-c-text-2);
}
</style>
