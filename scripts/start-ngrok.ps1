param(
  [ValidateSet('app', 'admin')]
  [string]$Target = 'app'
)

# Single-tunnel ngrok helper for free ngrok accounts (1 public URL).
# Default ('app'): Exposes port 5173 (Aura Wealth Frontend + /api proxy -> Core API :4000 -> AI/ML :8000 & Subscription :4100).
# Optional ('admin'): Exposes port 5175 (Company Subscription Control Center) for remote admin testing.

$port = if ($Target -eq 'admin') { 5175 } else { 5173 }
$label = if ($Target -eq 'admin') { 'Company Subscription Control Center (:5175)' } else { 'Aura Wealth Full Stack via Single Port (:5173 -> :4000 -> :8000 & :4100)' }

Write-Host "Starting single ngrok tunnel for $label..." -ForegroundColor Cyan
Write-Host "Inspect live HTTP requests at: http://127.0.0.1:4040" -ForegroundColor DarkGray
ngrok http $port --host-header="localhost:$port"
