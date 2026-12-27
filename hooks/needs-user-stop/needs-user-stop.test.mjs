// AI-Provenance: tool=Claude Code; model=claude-opus-5-5; effort=unknown; date=2026-11-29
// needs-user-stop: ends the turn when the agent still needs the person after a Stop hook already sent it back.
// Each case runs the real hook as Claude Code does (JSON on stdin, JSON or nothing on stdout). If these fail, a /goal
// (or any blocking Stop hook) loops forever on a question only the person can answer, or the hook stops an agent that
// should have kept working.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawnSync} from 'node:child_process'
import {mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const HOOK = fileURLToPath(new URL('./needs-user-stop.mjs', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'needs-user-stop-'))
const entry = (type, content, extra = {}) => JSON.stringify({type, isSidechain: false, message: {role: type, content}, ...extra})
const text = value => [{type: 'text', text: value}]
function transcript(name, lines) { const path = join(dir, name); writeFileSync(path, lines.join('\n') + '\n'); return path }
function run(input, env = {}) {
  const out = execFileSync('node', [HOOK], {input: JSON.stringify(input), env: {...process.env, ...env}, encoding: 'utf8'})
  return out.trim() ? JSON.parse(out) : null
}
const asking = transcript('asking.jsonl', [entry('user', text('do it')), entry('assistant', text('Done most of it.\n\nWhich logo should I use?\n\n[END:NEEDS_USER]'))])

test('a second NEEDS_USER after a Stop hook block stops the turn, overriding the block', () => {
  const result = run({hook_event_name: 'Stop', stop_hook_active: true, transcript_path: asking})
  assert.equal(result.continue, false)
  assert.match(result.stopReason, /NEEDS_USER/)
  assert.match(result.stopReason, /\/goal clear/)
})

test('the first NEEDS_USER is left alone, so a goal still gets one chance to send the agent back to work', () => {
  assert.equal(run({hook_event_name: 'Stop', stop_hook_active: false, transcript_path: asking}), null)
})

test('FINAL and a waiting marker quoted mid text do nothing', () => {
  const final = transcript('final.jsonl', [entry('assistant', text('All merged.\n\n[END:FINAL]'))])
  const quoted = transcript('quoted.jsonl', [entry('assistant', text('I will not end with [END:NEEDS_USER] or [END:WAIT] here.\n\n[END:FINAL]'))])
  assert.equal(run({stop_hook_active: true, transcript_path: final}), null)
  assert.equal(run({stop_hook_active: true, transcript_path: quoted}), null)
})

// AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=unknown; date=2026-11-30
// Found on a real session (30 Nov 2026): a /goal kept sending the agent back while it waited for a check it had
// scheduled two hours ahead at the person's request; every bounce ended with [END:WAIT] again, more than ten times.
// Waiting is woken by the background task's notification or the schedule, never by the goal, so the second WAIT after
// a bounce ends the turn exactly like NEEDS_USER.
const waiting = transcript('waiting.jsonl', [entry('user', text('check again in two hours')), entry('assistant', text('Waiting for the 17:41 check.\n\n[END:WAIT]'))])

test('a second WAIT after a Stop hook block stops the turn, overriding the block', () => {
  const result = run({hook_event_name: 'Stop', stop_hook_active: true, transcript_path: waiting})
  assert.equal(result.continue, false)
  assert.match(result.stopReason, /\[END:WAIT\]/)
  assert.match(result.stopReason, /\/goal clear/)
})

test('the first WAIT is left alone, so a goal can still send the agent to work it could do meanwhile', () => {
  assert.equal(run({hook_event_name: 'Stop', stop_hook_active: false, transcript_path: waiting}), null)
})

test('a WAIT given as last_assistant_message also stops, and can be switched off', () => {
  assert.equal(run({stop_hook_active: true, last_assistant_message: 'Deploy running.\n[END:WAIT]', transcript_path: '/nonexistent'}).continue, false)
  assert.equal(run({stop_hook_active: true, transcript_path: waiting}, {AGENT_HARNESS_NEEDS_USER_STOP: 'off'}), null)
})

test('the last assistant text wins: tool calls, tool results, sidechains and later system lines are skipped', () => {
  const path = transcript('mixed.jsonl', [
    entry('assistant', text('Earlier question?\n\n[END:NEEDS_USER]')),
    entry('user', text('go on')),
    entry('assistant', [{type: 'tool_use', id: 't1', name: 'Bash', input: {}}]),
    entry('user', [{type: 'tool_result', tool_use_id: 't1', content: 'ok'}]),
    entry('assistant', text('Now finished.\n\n[END:FINAL]')),
    entry('assistant', text('sub agent asks?\n\n[END:NEEDS_USER]'), {isSidechain: true}),
    JSON.stringify({type: 'system', subtype: 'stop_hook_summary'}),
  ])
  assert.equal(run({stop_hook_active: true, transcript_path: path}), null)
})

test('last_assistant_message from the hook input is used when present', () => {
  assert.equal(run({stop_hook_active: true, last_assistant_message: 'Need your files.\n[END:NEEDS_USER]', transcript_path: '/nonexistent'}).continue, false)
})

test('a large transcript is read from its end only', () => {
  const filler = Array.from({length: 20000}, (_, i) => entry('user', text('x'.repeat(200) + i)))
  const path = transcript('large.jsonl', [...filler, entry('assistant', text('Pick one.\n\n[END:NEEDS_USER]  '))])
  const started = Date.now()
  assert.equal(run({stop_hook_active: true, transcript_path: path}).continue, false)
  assert.ok(Date.now() - started < 3000, 'answers quickly')
})

test('a missing transcript or bad input never blocks and says why on stderr', () => {
  const out = execFileSync('node', [HOOK], {input: '{not json', encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']})
  assert.equal(out.trim(), '')
  assert.equal(run({stop_hook_active: true, transcript_path: join(dir, 'missing.jsonl')}), null)
})

test('the hook can be switched off', () => {
  assert.equal(run({stop_hook_active: true, transcript_path: asking}, {AGENT_HARNESS_NEEDS_USER_STOP: 'off'}), null)
})

test('a tool call that merely mentions the marker is not mistaken for the ending', () => {
  // Found on a real transcript: writing these tests put "[END:NEEDS_USER]" inside a tool_use input.
  const path = transcript('tool-mention.jsonl', [
    entry('assistant', text('Writing the tests now.')),
    entry('assistant', [{type: 'tool_use', id: 't2', name: 'Write', input: {content: 'Pick one.\n[END:NEEDS_USER]'}}]),
  ])
  assert.equal(run({stop_hook_active: true, transcript_path: path}), null)
})

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Parse errors in Node can echo parts of the input. Keep hook diagnostics payload-free.
test('malformed private text stays out of diagnostics', () => {
  const out = spawnSync('node', [HOOK], { input: 'private-draft-in-test', encoding:'utf8' })
  assert.equal(out.status, 0)
  assert.equal(out.stdout.trim(), '')
  assert.match(out.stderr, /not JSON/)
  assert.doesNotMatch(out.stderr, /private|draft-in-test/)
})
