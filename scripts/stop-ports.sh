#!/usr/bin/env bash
# Stop processes on ports used by KisanBazaar (backend 3000, client 8080, admin 8081).
# Run from repo root: ./scripts/stop-ports.sh

set -e
for port in 3000 8080 8081; do
  if command -v lsof >/dev/null 2>&1; then
    pid=$(lsof -ti:$port 2>/dev/null || true)
    if [ -n "$pid" ]; then
      echo "Stopping process on port $port (PID $pid)"
      kill -9 $pid 2>/dev/null || true
    fi
  fi
done
echo "Ports 3000, 8080, 8081 cleared."
