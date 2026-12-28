# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import importlib.util
import json
import os
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from shutil import copytree
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory
from unittest import TestCase, main, mock

root = Path(__file__).resolve().parents[1] / 'skills'
watcher = root / 'agent-update-watcher/scripts/check_updates.py'
finder = root / 'general/autoresearch-toolfinder/scripts'

def module(script):
    spec = importlib.util.spec_from_file_location(script.stem, script)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def entry(name, source):
    return dict(name=name, source=source, url="https://example.org/", category="cat", desc="")


class Discovery(TestCase):
    def test_no_cooldown_for_missing_data_and_direction(self):
        with TemporaryDirectory() as tmp:
            state, cfg, snap = [Path(tmp)/s for s in ('state','cfg','snap')]
            cfg.write_text(json.dumps({'sources':[dict(name=name,current_version='2.0.0') for name in 'abc']}))
            def check(data):
                snap.write_text(json.dumps(data))
                return run([sys.executable,'-IB',watcher,'--state',state,'--config',cfg,'--snapshot',snap],
                           check=True,text=True,capture_output=True)
            r=check({'a':None,'b':'1.0.0','c':'head'})
            self.assertFalse(state.exists())
            self.assertIn('1 unknown',r.stderr)
            self.assertIn('DOWNGRADE',r.stdout)
            self.assertIn('CHANGED',r.stdout)
            r=check({'a':'2.0.1','b':'1.0.0','c':'2.0.0'})
            self.assertIn('UPDATE',r.stdout)
            self.assertTrue(state.exists())

    def test_fallback_requires_no_network_or_state(self):
        with TemporaryDirectory() as tmp:
            scripts = copytree(finder, Path(tmp) / "scripts")
            data = scripts.parent / "data"
            data.mkdir()
            env = {"HOME": tmp, "XDG_CACHE_HOME": str(Path(tmp) / "custom cache")}

            def check():
                return run([sys.executable, "-IB", scripts / "query.py", "evaluation", "--json"],
                           env=env, capture_output=True, text=True)

            for content in (None, "{bad", "{}", '{"entries":[{}]}', '{"entries":[]}'):
                if content is not None:
                    (data / "index.json").write_text(content)
                res = check()
                self.assertEqual(res.returncode, 2)
                self.assertIn("unavailable", res.stderr)
                self.assertEqual(res.stdout, "")
            (data / "index.json").write_text(json.dumps({"entries": [entry("evaluation", "legacy")]}))
            self.assertEqual(json.loads(check().stdout)[0]["source"], "legacy")
            self.assertFalse(Path(env["XDG_CACHE_HOME"]).exists())
            cache = Path(env["XDG_CACHE_HOME"]) / "agent-harness/autoresearch-toolfinder"
            cache.mkdir(parents=True)
            (cache / "state.json").write_text("{bad")
            self.assertEqual(json.loads(check().stdout)[0]["source"], "legacy")
            (cache / "index.json").write_text(json.dumps({
                "generated": "2020-01-01T12:00:00+00:00", "entries": [entry("evaluation", "cache")]}))
            res = check()
            self.assertEqual(json.loads(res.stdout)[0]["source"], "cache")
            self.assertIn("old", res.stderr)
            env["XDG_CACHE_HOME"] = "relative"
            self.assertEqual(json.loads(check().stdout)[0]["source"], "legacy")
            self.assertFalse((Path(tmp) / ".cache").exists())

    def test_failed_refresh_keeps_known_index(self):
        with TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"HOME": tmp, "XDG_CACHE_HOME": ""}):
            mod = module(finder / "update_index.py")
            self.assertEqual(mod.DATA, Path(tmp) / ".cache/agent-harness/autoresearch-toolfinder")
            mod.DATA.mkdir(parents=True)
            original = mod.DATA / "index.json"
            original.write_text("old")
            with mock.patch.object(mod, "latest_sha", return_value=("a" * 40, "date")), \
                    mock.patch.object(mod, "collect", side_effect=[[entry("a", "x")], []]), \
                    redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                self.assertEqual(mod.main(), 1)
            self.assertEqual(original.read_text(), "old")
            self.assertFalse((mod.DATA / "state.json").exists())

    def test_refresh_and_revision_checks(self):
        with TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"HOME": tmp, "XDG_CACHE_HOME": ""}), \
                redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            scripts = copytree(finder, Path(tmp) / "scripts")
            build = module(scripts / "update_index.py")
            probe = module(scripts / "check_updates.py")
            with mock.patch.object(probe, "head_sha") as head:
                self.assertEqual(probe.main(), 2)  # no local catalog
                head.assert_not_called()
                with mock.patch.object(build, "latest_sha", return_value=("b" * 40, "date")), \
                        mock.patch.object(build, "collect", side_effect=lambda src: [entry("abc", src["key"])]) as get:
                    self.assertEqual(build.main(), 0)
                    self.assertEqual(get.call_args[0][0]["branch"], "b" * 40)
                self.assertFalse((scripts.parent / "data").exists())
                head.return_value = "b" * 12
                self.assertEqual(probe.main(), 0)
                head.return_value = "c" * 12
                self.assertEqual(probe.main(), 1)
                head.side_effect = ["c" * 12, OSError("network unavailable")]
                self.assertEqual(probe.main(), 2)  # partial checks cannot claim success
                head.reset_mock()
                meta = build.DATA / "state.json"
                good = json.loads(meta.read_text())
                for state in ("{broken", "{}", json.dumps({**good, "generated": "old"})):
                    meta.write_text(state)
                    self.assertEqual(probe.main(), 2)
                good["sources"]["yibie"]["owner"] = "unexpected"
                meta.write_text(json.dumps(good))
                self.assertEqual(probe.main(), 2)
                meta.unlink()
                self.assertEqual(probe.main(), 2)
                head.assert_not_called()

    def test_installation_defaults_and_conflicts(self):
        with TemporaryDirectory(prefix="finder test ") as tmp:
            home = Path(tmp)
            calls = home / "calls"
            # Fake both external entry points. No network, timer changes or personal configuration.
            for name in ("python3", "systemctl"):
                command = home / name
                command.write_text('#!/bin/sh\necho "$0 $*" >> "$HOME/calls"\n')
                command.chmod(0o700)

            def install(*args):
                return run(["bash", finder.parent / "install.sh", *args], text=True, capture_output=True,
                           env={"HOME": tmp, "PATH": f"{tmp}:/usr/bin:/bin"})

            dest = home / ".claude/skills/autoresearch-toolfinder"
            self.assertEqual(install("--enable-timer", "--refresh").returncode, 0)
            self.assertFalse(dest.exists())
            self.assertFalse(calls.exists())
            self.assertEqual(install("--apply").returncode, 0)
            self.assertTrue((dest / "scripts/_autoresearch_store.py").is_file())
            self.assertEqual(install("--apply").returncode, 0)
            self.assertFalse(calls.exists())
            self.assertFalse((home / ".config").exists())
            unit = home / ".config/systemd/user/autoresearch-index.service"
            unit.parent.mkdir(parents=True)
            unit.write_text("custom")
            self.assertNotEqual(install("--apply", "--enable-timer").returncode, 0)
            self.assertEqual(unit.read_text(), "custom")
            self.assertFalse(calls.exists())
            unit.unlink()
            self.assertEqual(install("--apply", "--enable-timer", "--refresh").returncode, 0)
            self.assertIn("enable --now", calls.read_text())
            self.assertIn("update_index.py", calls.read_text())
            self.assertIn("python3 -IB", unit.read_text())
            (dest / "SKILL.md").write_text("local customization")
            self.assertNotEqual(install("--apply").returncode, 0)
            self.assertEqual((dest / "SKILL.md").read_text(), "local customization")


if __name__ == "__main__":
    main()
