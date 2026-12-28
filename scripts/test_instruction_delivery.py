#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Exercise rule delivery on disposable homes. --host inspects real model-visible input without a model call."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

repo = Path(__file__).resolve().parents[1]
cli = repo / 'bin/rule-activation.mjs'
cue = "先给结论"
begin, end = ('<!-- agent-harness:rules:' + name + ' -->' for name in ['begin','end'])

def run(env, cwd, *args, expected=0):
    r = subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True, timeout=30)
    if r.returncode != expected:
        raise AssertionError((args, r.returncode, r.stderr[:300], r.stdout[:120]))
    return r.stdout

def test():
    with tempfile.TemporaryDirectory() as td:
        h = Path(td)
        env = dict(os.environ, HOME=td, CODEX_HOME=str(h / 'disposable-codex'),
                   CLAUDE_CONFIG_DIR=str(h / 'disposable-claude'), AGENT_HARNESS_HOME=str(h / 'agents'),
                   XDG_CONFIG_HOME=str(h / 'config'), XDG_CACHE_HOME=str(h / 'cache'),
                   XDG_DATA_HOME=str(h / 'data'), XDG_STATE_HOME=str(h / 'state'),
                   GIT_CEILING_DIRECTORIES=str(h))
        def call(*args, agent='codex', expected=0):
            return run(env,h,'node',str(cli),'--agent',agent,*args,expected=expected)
        target = Path(env['CODEX_HOME'])/'AGENTS.md'
        before = set(h.iterdir())
        call('--apply','--dry-run')
        assert before == set(h.iterdir()), 'preview wrote to the home directory'
        call('--apply')
        assert target.exists() and not (h/'.codex').exists(), 'ignored CODEX_HOME'
        core = target.read_text()
        assert cue in core and 'exact output' in core and len(core.encode()) < 14000, 'missing or oversized adaptive profile'
        # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
        assert '简短只约束聊天回复' in core and '图表、示例与历史' in core, 'lost document preservation'
        # The former 10.9 kB mix included entire domain manuals even for a translation.
        # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
        assert 'scripts/capability-history.mjs guide' in core
        assert 'scripts/capability-guide.mjs' in core and 'Never rank by vendor or age' in core
        assert len(core.encode()) < 6000, 'default profile contains too much standing material'
        # An agent misrouted a one-sentence copy edit containing a p value during the paired pilot.
        assert 'Do not launch research review for copy edits' in core
        for part in ['organization', 'license', 'LaTeX', 'unconfirmed', 'raw prompts', 'counterexamples', 'irreversible']:
            assert part in core, 'lost durable requirement: ' + part
        assert 'profile=adaptive' in core and 'NEEDS_USER' not in core, 'simple answer requires a trailer'
        assert 'raw prompts' in core and 'SSH' in core and 'review' in core
        call('--check')
        call('--apply', agent='claude')
        assert cue in (Path(env['CLAUDE_CONFIG_DIR'])/'CLAUDE.md').read_text()
        # Both hosts share an ignore list in the user's chosen Claude directory.
        ignores = Path(env['CLAUDE_CONFIG_DIR'])/'agent-harness-rule-activation.ignore'
        ignores.write_text('output-brevity  # already expressed by the user\n')
        call('--check',expected=1)
        call('--apply')
        assert cue not in target.read_text(), 'custom ignore directory was bypassed'
        ignores.unlink()
        call('--apply')
        assert target.read_text() == core
        call('--check',agent='opencode')
        assert not (h/'.agent').exists()
        # Changing one sentence without changing the heading must fail freshness checks.
        stale = core.replace(cue, 'STALE')
        target.write_text('keep BEFORE  \n\n'+stale+'\nkeep AFTER  \n')
        call('--check',expected=1)
        call('--apply')
        assert target.read_text()=='keep BEFORE  \n\n'+core+'\nkeep AFTER  \n'
        call('--apply','--profile','strict')
        strict = target.read_text()
        assert 'profile=strict' in strict and 'explicit approval before each phase' in strict
        call('--apply')
        assert target.read_text()==strict, 'lost explicit strict choice'
        call('--apply','--profile','adaptive')
        assert 'profile=adaptive' in target.read_text()
        call('--apply','--profile','typo',expected=1)
        for broken in [begin, end, end+begin, core+core]:
            target.write_text(broken)
            call('--apply',expected=1)
            assert target.read_text()==broken, 'partial markers rewritten'
        target.unlink()
        other = h/'keep'
        other.write_text('mine')
        target.symlink_to(other)
        call('--apply',expected=1)
        assert target.is_symlink() and other.read_text()=='mine'
        target.unlink()
        target.write_text(core)
        override = target.with_name('AGENTS.override.md')
        override.write_text('OVERRIDE_SCOPE')
        assert 'shadow' in call('--check',expected=1).lower()
        override.unlink()
        if '--host' in sys.argv:
            root=h/'project'
            child=root/'component'
            child.mkdir(parents=True)
            (root/'.git').mkdir()
            (root/'AGENTS.md').write_text('ROOT_SCOPE')
            (child/'AGENTS.override.md').write_text('CHILD_SCOPE. Return only YAML here.')
            def prompt(cwd, question):
                out=run(env,cwd,'codex','debug','prompt-input',question)
                return '\n'.join(c.get('text','') for m in json.loads(out) for c in m.get('content',[]) if isinstance(c,dict))
            start=prompt(root,'Explain git status.')
            assert cue in start and 'ROOT_SCOPE' in start and 'CHILD_SCOPE' not in start
            nested=prompt(child,'Return only YAML.')
            assert nested.index(cue) < nested.index('ROOT_SCOPE') < nested.index('CHILD_SCOPE')
            again=prompt(root,'Resume from this redacted checkpoint. Validate the previous patch.')
            assert cue in again and 'ROOT_SCOPE' in again
            override.write_text('OVERRIDE_SCOPE')
            shadow=prompt(root,'Explain git status.')
            assert cue not in shadow and 'OVERRIDE_SCOPE' in shadow
            print('Real Codex prompt input: global, project, nested override, fresh restart with checkpoint, shadowing OK.')
            print('No generation, actual thread resume or compliance inference.')
        print('Delivery and safe update checks OK. Managed bytes:',len(core.encode()))
if __name__ == '__main__':
    test()
