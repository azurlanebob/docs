# Benchmarks (Laravel Swoole vs Go Hot-Path)

本目錄用於存放 `k6` 壓測腳本與壓測結果紀錄，比較 `azurlanebob/laravel-api`（Laravel + Swoole Octane）與 `azurlanebob/go-chat`（Go）在相同 K8s 資源限額下的熱點 API 效能表現。

## 執行方式（Container-First，無需在本機安裝 k6）

```bash
docker run --rm -i \
  -v "$(pwd)/benchmarks:/scripts" \
  grafana/k6 run /scripts/chat_messages.js
```

## 公平對照標準

| 指標 | 控制條件 |
| :--- | :--- |
| **API 契約** | 共同遵循 `specs/openapi.yaml` (`GET /v1/rooms/{roomId}/messages`) |
| **K8s Pod 限額** | `requests/limits` 一致（例如 `500m CPU / 512Mi RAM`） |
| **觀測指標** | RPS、P50 / P95 / P99 Latency、Error Rate、Container CPU/RAM（搭配 New Relic APM） |
