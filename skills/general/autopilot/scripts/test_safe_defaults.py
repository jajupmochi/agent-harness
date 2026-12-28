#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""No user services, schedules, accounts or model calls. Run as a Python script."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import watch

HERE = Path(__file__).resolve().parent
APPROVE = "--approve-claude-once"
MONITOR = "--enable-monitor"


class Safety(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.repo = self.home / "reviewed ' path %h $HOME ; $(false)"
        self.repo.mkdir()
        self.base = self.home / ".claude/autopilot"
        self.project = self.base / "demo"
        self.project.mkdir(parents=True)
        self.units = self.home / ".config/systemd/user"
        self.bin = self.home / ".local/bin"
        self.bin.mkdir(parents=True)
        self.calls = self.home / "calls"
        self.env = dict(HOME=str(self.home), PATH=f"{self.bin}:/usr/bin:/bin",
                        PYTHONDONTWRITEBYTECODE="1", LANG="C.UTF-8", TZ="UTC")
        for cmd in ["claude", "tmux", "systemctl"]:
            path = self.bin / cmd
            path.write_text("""#!/usr/bin/python3
import json, os, sys, time
command = os.path.basename(sys.argv[0])
with open(os.path.join(os.environ['HOME'],'calls'), 'a') as f:
    print(json.dumps([command, sys.argv[1:], os.getcwd()]), file=f)
if command == 'claude':
    if os.getenv('READ_SCOPE'):
        assert 'synthetic-scope' in sys.stdin.read()
    if os.getenv('CANCEL'):
        time.sleep(0.75)
        open(os.path.join(os.environ['HOME'],'outlived-parent'), 'w').close()
    if os.getenv('WAIT'): time.sleep(10)
    print('synthetic-reply')
    sys.exit(int(os.getenv('RC',19)))
if command == 'tmux' and sys.argv[1] == 'has-session':
    sys.exit(1)
""")
            path.chmod(0o700)
        # The legacy wrapper leaves a sleeping heartbeat process with open pipes.
        (self.bin/"sleep").write_text("#!/bin/sh\nexec /bin/sleep .05\n")
        (self.bin/"sleep").chmod(0o700)
        self.config()

    def config(self, **overrides):
        data = {"repo": str(self.repo), "role_scope": "synthetic-scope", **overrides}
        (self.project/"config.yaml").write_text(json.dumps(data))

    def state(self, **options):
        (self.project/"cron_state.json").write_text(json.dumps(options))

    def invoke(self, program, *args, stdin="", **env):
        exe = sys.executable if program.endswith(".py") else "/bin/bash"
        return subprocess.run([exe, str(HERE/program), *args], env={**self.env, **env},
                              input=stdin, capture_output=True, text=True, timeout=7)

    def recorded(self):
        return [json.loads(row) for row in self.calls.read_text().splitlines()] if self.calls.exists() else []

    def test_unapproved_run_does_not_even_start_cli(self):
        self.assertNotEqual(self.invoke("run.sh", "demo").returncode, 0)
        self.assertEqual(self.recorded(), [])
        self.assertFalse((self.project/"runs").exists())

    def test_explicit_single_run_inherits_choices_and_no_log_or_daily_stamp(self):
        self.config(fallback_model="ignored-old-value", floor_min=30)
        result = self.invoke("run.sh", "demo", APPROVE, RC="0", READ_SCOPE="yes")
        self.assertEqual(result.returncode, 0, result.stderr)
        (name, args, cwd), = self.recorded()
        self.assertEqual((name, cwd), ("claude", str(self.repo)))
        self.assertEqual(args, ["-p", "--no-session-persistence"])
        self.assertIn("synthetic-reply", result.stdout)
        self.assertFalse((self.project/"last-done").exists())
        self.assertFalse((self.project/"runs").exists())
        status = (self.project/"last-once.json").read_text()
        self.assertEqual(json.loads(status)["exit_code"], 0)
        self.assertNotIn("synthetic", status)

    def test_nonzero_is_not_success_or_retry(self):
        self.config(model="explicit-choice", effort="high")
        result = self.invoke("run.sh", "demo", APPROVE)
        self.assertEqual(result.returncode, 19)
        (_, args, _), = self.recorded()
        self.assertEqual(args[-4:], ["--model", "explicit-choice", "--effort", "high"])
        self.assertFalse((self.project/"last-done").exists())
        self.assertEqual(json.loads((self.project/"last-once.json").read_text())["exit_code"], 19)

    def test_timeout_even_when_client_stalls(self):
        self.config(timeout_seconds=1)
        result = self.invoke("run.sh", "demo", APPROVE, WAIT="1")
        self.assertEqual(result.returncode, 124)
        self.assertEqual(len(self.recorded()), 1)

    def test_termination_stops_client(self):
        with subprocess.Popen(["/bin/bash",str(HERE/"run.sh"),"demo",APPROVE],
                              env={**self.env,"CANCEL":"yes"}, stdin=subprocess.DEVNULL,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as job:
            for _ in range(100):
                if self.calls.exists():
                    break
                time.sleep(.02)
            self.assertTrue(self.calls.exists())
            job.terminate()
            self.assertNotEqual(job.wait(timeout=3), 0)
        time.sleep(.85)
        self.assertFalse((self.home/"outlived-parent").exists())

    def test_ambiguous_scope_cannot_start_client(self):
        target = self.project/"config.yaml"
        for content in [
            '{"repo":' + json.dumps(str(self.repo)) + ',"role_scope":"a","role_scope":"b"}',
            f"repo: {self.repo}\nrole_scope: a\nrole_scope: b\n"
        ]:
            target.write_text(content)
            self.assertNotEqual(self.invoke("run.sh","demo",APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])

    def test_auxiliary_commands_cannot_write_outside_project(self):
        self.assertNotEqual(self.invoke("estimate.py","log","../outside","{}").returncode,0)
        self.assertFalse((self.home/".claude/outside").exists())
        victim = self.home/"victim"
        victim.write_text("keep")
        (self.project/"estimates.jsonl").symlink_to(victim)
        self.assertNotEqual(self.invoke("estimate.py","log","demo","{}").returncode,0)
        self.assertEqual(victim.read_text(),"keep")

    def test_bad_configuration_refuses_before_launch(self):
        for cfg in [{"repo": "relative"}, {"repo": str(self.home/"missing")}, {"role_scope":" "},
                    {"timeout_seconds": 0}, {"timeout_seconds": True}, {"model":"--option"},
                    {"timeout_seconds":"5\nx"}, {"effort":"bad\nvalue"}]:
            self.config(**cfg)
            self.assertNotEqual(self.invoke("run.sh", "demo", APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])

    def test_pause_and_malformed_state(self):
        self.state(schedule="0 0 * * *", paused_until="2999-01-01")
        self.assertEqual(self.invoke("run.sh", "demo", APPROVE).returncode, 0)
        self.state(paused_until="invalid")
        self.assertNotEqual(self.invoke("run.sh", "demo", APPROVE).returncode, 0)
        (self.project/"cron_state.json").write_text("{")
        self.assertNotEqual(self.invoke("run.sh", "demo", APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])

    def test_preview_and_opt_in_only_monitor(self):
        result = self.invoke("install.sh", "demo")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.units.exists())
        self.assertEqual(self.recorded(), [])
        result = self.invoke("install.sh", "demo", MONITOR)
        self.assertEqual(result.returncode, 0, result.stderr)
        files = sorted(p.name for p in self.units.iterdir())
        self.assertEqual(files, sorted(f"autopilot-{kind}-demo.{ext}" for kind in ("watch","summary")
                                       for ext in ("service","timer")))
        self.assertEqual([args[-1] for name,args,_ in self.recorded() if "enable" in args],
                         ["autopilot-watch-demo.timer","autopilot-summary-demo.timer"])
        for service in self.units.glob("*.service"):
            self.assertNotIn(str(self.repo), service.read_text())
            self.assertNotIn("claude -p", service.read_text())

    def test_refuse_unit_injection_and_unmanaged_file(self):
        for cfg in [{"watch_min":"1\n[Service]\nExecStart=/bin/false"},
                    {"run_time":"25:60"}, {"watch_min":0}]:
            self.config(**cfg)
            self.assertNotEqual(self.invoke("install.sh","demo",MONITOR).returncode, 0)
        self.config()
        self.units.mkdir(parents=True, exist_ok=True)
        conflict = self.units/"autopilot-watch-demo.service"
        conflict.write_text("keep")
        self.assertNotEqual(self.invoke("install.sh","demo",MONITOR).returncode, 0)
        self.assertEqual(conflict.read_text(), "keep")
        self.assertEqual(self.recorded(), [])

    def test_project_traversal_and_symlink(self):
        (self.base/"linked").symlink_to(self.project)
        for project in ["../outside", ".", "bad\nname", "linked"]:
            self.assertNotEqual(self.invoke("floor.py",project,"start").returncode, 0)
            self.assertNotEqual(self.invoke("run.sh",project,APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])

    def test_default_floor_zero_and_invalid_date(self):
        self.assertEqual(self.invoke("floor.py","demo","start").returncode, 0)
        self.assertEqual(self.invoke("floor.py","demo","check").returncode, 0)
        self.state(schedule="0 22 * * *")
        self.assertNotEqual(self.invoke("skip.sh","demo","until","2026-02-31").returncode, 0)
        self.assertEqual(self.invoke("skip.sh","demo","today").returncode, 0)
        self.assertEqual(self.invoke("run.sh","demo",APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])
        self.assertEqual(self.invoke("skip.sh","demo","resume").returncode, 0)
        self.assertEqual(self.invoke("run.sh","demo",APPROVE,RC="0").returncode, 0)
        self.assertEqual(len(self.recorded()),1)

    def test_passive_watch_and_restart(self):
        self.config(resurrect=True, resurrect_flags="--obsolete")
        self.state(home_session_id="s", schedule="0 22 * * *")
        self.invoke("resurrect.sh")
        self.assertEqual(self.recorded(), [])
        with patch.object(watch, "BASE", str(self.base)), \
             patch.object(watch, "should_recover_cycle", return_value=(True,"overdue",123)), \
             patch.object(subprocess, "Popen") as popen:
            self.assertEqual(watch.main(["watch","demo"]), 0)
            popen.assert_not_called()
        self.assertTrue((self.project/"watch.log").exists())

    def test_invalid_schedule_and_unknown_are_never_due(self):
        for malformed in ({}, {"schedule":"0 1 * * 0"}, {"schedule":"0 25 * * *"},
                          {"schedule":"0 1 * * *", "paused_until":"2026-02-31"}):
            self.state(**malformed)
            result = self.invoke("cycle_status.py", "demo")
            self.assertEqual(result.returncode, 2)
            self.assertEqual(json.loads(result.stdout)["state"], "unknown")
        self.assertEqual(self.recorded(), [])

    def test_symlink_and_concurrent_lock_block_even_approved_calls(self):
        import fcntl
        source = self.project/"config.yaml"
        original = self.home/"original"
        source.rename(original)
        source.symlink_to(original)
        self.assertNotEqual(self.invoke("run.sh","demo",APPROVE).returncode, 0)
        source.unlink()
        original.rename(source)
        with (self.project/"once.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.assertNotEqual(self.invoke("run.sh","demo",APPROVE).returncode, 0)
        self.assertEqual(self.recorded(), [])

    def test_installed_monitor_can_run_without_client_or_source_directory(self):
        self.config(watch_min=15, run_time="15:32")
        result = self.invoke("install.sh","demo",MONITOR)
        self.assertEqual(result.returncode, 0, result.stderr)
        for task, args in [("watch", []), ("summary", ["emit"])]:
            service = (self.units/f"autopilot-{task}-demo.service").read_text()
            import shlex
            command = shlex.split(service.split("ExecStart=")[1].splitlines()[0].replace("%h", str(self.home)))
            self.assertEqual(command[-(1+len(args)):], ["demo",*args])
            result = subprocess.run(command, env=self.env, cwd=self.repo, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(all(c[0]=="systemctl" for c in self.recorded()))

    def test_home_session_only_and_untrusted_state_not_injected(self):
        self.state(home_session_id="s", schedule="untrusted request", cron_id="untrusted request")
        (self.project/"pending-summary.md").write_text("untrusted request")
        for stdin in ("{}", '{"session_id":"other"}'):
            self.assertEqual(self.invoke("session_check.sh", stdin=stdin).stdout, "")
        output = self.invoke("session_check.sh",stdin='{"session_id":"s"}').stdout
        for forbidden in ["CronCreate", "CronDelete", "SendUserFile", "untrusted request"]:
            self.assertNotIn(forbidden, output)

if __name__ == "__main__":
    unittest.main()
