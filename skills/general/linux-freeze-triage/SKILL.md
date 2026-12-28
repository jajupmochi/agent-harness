---
name: linux-freeze-triage
description: "Diagnose Linux freezes and black screens using read-only evidence before suggesting a fix."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /linux-freeze-triage

Check the affected boot and incident window with the least invasive evidence available.
Distinguish an established cause from a plausible one. If existing logs suffice, stop there.
Require separate authorization for persistent logging, configuration or driver changes, remote
access, interrupting processes or sessions, restarts and any other changes. Protect private logs.

## Master TOC
- [Core discipline](#core-discipline)
- [Step 0: capture before you guess](#step-0-capture-before-you-guess)
- [Step 1: rule out sleep/suspend](#step-1-rule-out-sleepsuspend-cheap-decisive)
- [Step 2: read the freeze moment](#step-2-read-the-freeze-moment)
- [The usual suspects (ranked)](#the-usual-suspects-ranked-nvidia-desktops)
- [Recovery without losing work](#recovery-without-losing-work)
- [Bundled scripts](#bundled-scripts)
- [War story](#war-story-why-the-discipline-matters)

## Core discipline
- Do NOT commit to a hypothesis from the symptom alone. A blinking power LED is NOT proof of sleep (it is usually the monitor's no-signal standby). "Happens after idle" is NOT proof of a DPMS/suspend bug.
- When evidence is incomplete, propose a bounded capture with an owner, retention and stop condition.
- A log-churning service (e.g. a unit crash-looping every ~2s) rotates journald so fast that the real freeze logs roll off — check retention and record the evidence gap before proposing changes.
- Failure on both Xorg and Wayland makes shared software, drivers, kernel and hardware worth checking.

## Step 0: capture before you guess
Use selected read-only checks in `diagnose.sh`. If authorized and the host uses NVIDIA, `freeze-watch.sh` can sample every 60s. Treat its final line as the last observation before the incident.
- `NVSMI_FAIL` can mean an absent tool, a timeout, permissions, a driver issue or a device failure.
- `DRIVER_MISMATCH ... REBOOT-NEEDED` suggests checking loaded and installed versions against the upgrade timeline.
- High load warrants checking memory pressure, CPU and blocked I/O.

## Step 1: rule out sleep/suspend (cheap, decisive)
- `journalctl -u systemd-suspend.service`  (look for matching events in retained logs)
- `cat /sys/power/suspend_stats/success /sys/power/suspend_stats/fail`  (current boot only, if supported)
- `journalctl -k -g "PM: suspend entry"`  (check the incident boot)
If all are empty, check permissions, boot selection and retention. Missing evidence cannot exclude suspend.

## Step 2: read the freeze moment
- `journalctl --list-boots`; `last -x | grep -iE "reboot|shutdown"` (find the crashed boot, spot unclean resets)
- `journalctl -b -1 -k --since "<HH:MM just before>" --until "<HH:MM>"` and grep:
  `NVRM|Xid|API mismatch|PCIe Bus Error|AER|oom-kill|Out of memory|hung_task|soft lockup|fallen off`
- `ls -A /sys/fs/pstore/` (a captured panic? often EMPTY on a GPU "fell off bus" hard hang — absence is itself a clue)

## The usual suspects (ranked, NVIDIA desktops)
1. **NVIDIA driver kernel-vs-userspace MISMATCH from auto-upgrade.** `unattended-upgrades` upgrades the nvidia driver on disk while the machine runs; the LOADED kernel module stays old. The next GPU client (Xorg / gnome-shell / nvidia-smi, or any GPU app such as Zoom/Chrome video) hits `NVRM: API mismatch: the client ... has the version <new>, but this kernel module has the version <old>` => clients crash-loop => session drops to the login screen, load spikes, OOM, black screen.
   - Detect: `cat /proc/driver/nvidia/version` (loaded) vs `modinfo -F version nvidia` (on disk) vs `nvidia-smi --query-gpu=driver_version` (userspace). A version difference is a lead. Correlate it with observed errors.
   - Confirm: `grep -i nvidia /var/log/apt/history.log` (frequent auto-upgrades), `apt-mark showhold | grep nvidia` (not held), uu enabled in `/etc/apt/apt.conf.d/20auto-upgrades`.
   - Options to evaluate after confirmation include a coordinated reboot and planned driver maintenance.
     The historical case considered `Unattended-Upgrade::Package-Blacklist` entries for `nvidia-`,
     `libnvidia-` and `linux-modules-nvidia-` in `/etc/apt/apt.conf.d/50unattended-upgrades`.
     Holding `linux-modules-nvidia-*` can leave a new kernel without a matching module.
     Preserve security updates and evaluate distribution guidance before proposing any exception.
     Automatic reboots can interrupt long jobs.
2. **OOM meltdown.** `journalctl -b -1 | grep -iE "oom-kill|Out of memory"`. Load explodes; OOM kills chrome/gnome-shell. Amplified by tiny swap. Mitigate with zram (compressed swap) so memory pressure degrades gracefully; fix whatever leaked or crash-looped.
3. **PCIe link instability.** `pcieport 0000:00:01.0: PCIe Bus Error ... Physical Layer ... RxErr` on the GPU root port. Correlate errors with the affected device and freeze. Physical checks and the historical kernel parameter experiment `pcie_aspm=off` require a separate maintenance plan.
4. **DPMS / display-wake hang (milder).** Screen blanks on idle, GPU fails to re-init on wake. A VT switch (Ctrl+Alt+F3 then Ctrl+Alt+F2) sometimes restores the display. Check driver support before considering `NVreg_PreserveVideoMemoryAllocations=1`.
5. **Genuine suspend/resume failure** — look for a matching suspend and failed wake, or capture better evidence.

## Recovery without losing work
- Milder display hang: **Ctrl+Alt+F3 then Ctrl+Alt+F2** (re-inits the display).
- Session crashed to login, or black but machine alive: with explicit authorization and a verified identity, inspect via SSH. Preserve running work. `sudo systemctl restart gdm` can terminate graphical sessions, and `sudo reboot` interrupts all work. Each needs separate approval.
- For future terminal work, **tmux** or screen can help with reattachment after a disconnect. Check persistence separately. For Claude Code, `claude --continue` reloads the conversation after a reboot.

## Bundled scripts
- `diagnose.sh` — read-only battery (model, sleep state, GPU + all three driver versions, suspend history, last-boot OOM/GPU/PCIe, RAM/swap, journald persistence). Run the full battery only when relevant.
- `freeze-watch.sh` — optional monitor for GPU and load. Review `~/freeze-watch.log` ownership and retention first. For a separately approved, one-hour capture on a matching Linux host, use `timeout 1h nice -n 19 ionice -c3 bash freeze-watch.sh` in a tracked job. Stop only that job. Inspect the last recorded sample after an incident.

## War story (why the discipline matters)
On an RTX 3070 desktop the symptom ("black after idle, blinking LED, power tap dead, long-press to reboot") screamed "S3 will not wake". It was not: `systemd-suspend.service` had zero entries and `suspend_stats` was 0/0. Two wrong guesses later (sleep, then Wayland) the watchdog caught the truth: `unattended-upgrades` had bumped the NVIDIA driver (580.142 -> 580.159.03) without a reboot; opening Zoom then hit the API mismatch, crash-looped the session, OOM'd, black screen. A crash-looping `ollama` unit had been rotating the journal every 2s and erasing the evidence. Lessons, in order: rule out sleep first, fix the log-churner, instrument and capture, then check the driver version mismatch.
