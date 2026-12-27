#!/usr/bin/env node
// AI-Provenance: tool=Claude Code; model=claude-opus-5-5; effort=unknown; date=2026-11-29
// needs-user-stop (Stop hook). When a turn ends with [END:NEEDS_USER] and a Stop hook has already sent the agent back
// once (stop_hook_active), the agent really needs the person, so this hook ends the turn with continue:false, which
// Claude Code honours over any other hook's block. Without it, a /goal whose condition depends on the person (or any
// blocking Stop hook) re-runs the agent forever on the same question. The first NEEDS_USER is left alone, so a goal
// still gets one chance to send the agent back to work. Set AGENT_HARNESS_NEEDS_USER_STOP=off to disable.
// AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=unknown; date=2026-11-30
// [END:WAIT] is treated the same way: a turn waiting on a background task or a schedule is woken by that task's
// notification, never by the goal, so a second WAIT after a bounce ends the turn (seen looping on 30 Nov 2026).
import {closeSync, fstatSync, openSync, readSync} from 'node:fs'

const MARKER = /\[END:(NEEDS_USER|WAIT)\]\s*$/
const CHUNK = 256 * 1024
const MAX_BYTES = 16 * 1024 * 1024

function readStdin() {
  const chunks = []
  let size
  const buffer = Buffer.alloc(65536)
  while ((size = readSync(0, buffer, 0, buffer.length, null)) > 0) chunks.push(Buffer.from(buffer.subarray(0, size)))
  return Buffer.concat(chunks).toString('utf8')
}

const textOf = message => {
  const content = message?.content
  if (typeof content === 'string') return content
  return Array.isArray(content) ? content.filter(part => part?.type === 'text').map(part => part.text).join('\n') : ''
}

// The last main-thread assistant entry that carries text, read backwards from the end of a possibly huge transcript.
export function lastAssistantText(path) {
  const fd = openSync(path, 'r')
  try {
    let end = fstatSync(fd).size, carry = '', scanned = 0
    while (end > 0 && scanned < MAX_BYTES) {
      const start = Math.max(0, end - CHUNK)
      const buffer = Buffer.alloc(end - start)
      readSync(fd, buffer, 0, buffer.length, start)
      scanned += buffer.length
      const lines = (buffer.toString('utf8') + carry).split('\n')
      carry = start > 0 ? lines.shift() : ''
      for (let index = lines.length - 1; index >= 0; index--) {
        if (!lines[index].trim()) continue
        let row
        try { row = JSON.parse(lines[index]) } catch { continue }
        if (row.type !== 'assistant' || row.isSidechain) continue
        const text = textOf(row.message)
        if (text.trim()) return text
      }
      end = start
    }
    return ''
  } finally { closeSync(fd) }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function main() {
  if (String(process.env.AGENT_HARNESS_NEEDS_USER_STOP || '').toLowerCase() === 'off') return
  let input
  try { input = JSON.parse(readStdin() || '{}') } catch {
    process.stderr.write("needs-user-stop: hook input was not JSON, not acting\n")
    return
  }
  if (input.stop_hook_active !== true) return
  let text = typeof input.last_assistant_message === 'string' ? input.last_assistant_message : ''
  if (!text && input.transcript_path) {
    try { text = lastAssistantText(input.transcript_path) } catch {
      process.stderr.write("needs-user-stop: could not read the transcript, not acting\n")
      return
    }
  }
  const marker = MARKER.exec(text.trimEnd())?.[1]
  if (!marker) return
  const waitingOn = marker === 'WAIT' ? 'the background work or schedule it named, which wakes it' : 'you'
  process.stdout.write(JSON.stringify({
    continue: false,
    stopReason: `Waiting for ${waitingOn}: the turn ended with [END:${marker}] again after a Stop hook sent it back. ` +
      'A /goal stays set; reply to continue, or run /goal clear to drop it.',
  }) + '\n')
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) main()
