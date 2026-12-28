#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
# Optional freeze watchdog (v3). Part of the linux-freeze-triage skill.
#   - 60s poll; runs at nice 19 + ionice idle (yields to everything)
#   - logs GPU + load; if nvidia-smi hangs/fails => NVSMI_FAIL (check tool availability, driver and device)
#   - DRIVER MISMATCH DETECTOR: compares the LOADED nvidia kernel module
#     (/proc/driver/nvidia/version) vs the ON-DISK module (modinfo). If they differ,
#     a driver upgrade landed without a reboot -> logs 'DRIVER_MISMATCH ... REBOOT-NEEDED'.
#     Works even when nvidia-smi is already broken by the mismatch. Correlate with incident logs.
#   - self-trims log to 3000 lines (~240 KB).
# Run only with authorization. Track the job and bound its lifetime, for example:
# timeout 1h nice -n 19 ionice -c3 bash freeze-watch.sh
# Stop only the owned job. Log in ~/freeze-watch.log.
umask 077
LOG="$HOME/freeze-watch.log"
if [[ -L "$LOG" || ( -e "$LOG" && ( ! -f "$LOG" || ! -O "$LOG" ) ) ]]; then
  echo "Refusing an unsafe log destination" >&2
  exit 1
fi
INTERVAL=60
MAXLINES=3000
echo "=== freeze-watch v3 started $(date -Is) pid=$$ interval=${INTERVAL}s ===" >> "$LOG"
i=0
while true; do
  ts=$(date -Is)
  gpu=$(timeout 8 nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw \
        --format=csv,noheader,nounits 2>/dev/null)
  rc=$?
  if [ "$rc" -ne 0 ] || [ -z "$gpu" ]; then gpu="NVSMI_FAIL_or_TIMEOUT(rc=$rc)"; fi
  warn=""
  loaded=$(grep -oE '[0-9]{3}\.[0-9]+(\.[0-9]+)?' /proc/driver/nvidia/version 2>/dev/null | head -1)
  ondisk=$(modinfo -F version nvidia 2>/dev/null | head -1)
  if [ -n "$loaded" ] && [ -n "$ondisk" ] && [ "$loaded" != "$ondisk" ]; then
    warn=" | DRIVER_MISMATCH loaded=$loaded ondisk=$ondisk REBOOT-NEEDED"
  fi
  printf '%s | load=%s | gpu=%s%s\n' "$ts" "$(cut -d' ' -f1-3 /proc/loadavg)" "$gpu" "$warn" >> "$LOG"
  i=$((i + 1))
  if [ "$((i % 200))" -eq 0 ] && [ -f "$LOG" ]; then
    tmp=$(mktemp "$LOG.XXXXXXXX") || exit 1
    tail -n "$MAXLINES" "$LOG" > "$tmp" && mv -- "$tmp" "$LOG" || exit 1
  fi
  sleep "$INTERVAL"
done
