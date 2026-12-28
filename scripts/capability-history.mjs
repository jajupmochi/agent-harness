#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// A local evaluator supplies outcomes. Nothing here reads a transcript or executes a tool.
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, parse, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { domains, guide } from './capability-guide.mjs';

const contextKeys = ['model', 'host', 'hostVersion', 'effort', 'release', 'domain'];
const common = [...contextKeys, 'language', 'protocol'];
const queryKeys = [...common, 'skill', 'simple', 'preference', 'externalDrift'];
const recordKeys = [...common, 'source', 'verified', 'validator', 'trialId', 'outcome', 'level', 'date'];
const rowKeys = ['context', 'id', 'date', 'outcome', 'level', 'validator'];
const maxBytes = 1024 * 1024;
const maxRows = 4096;
const today = () => new Date().toISOString().slice(0, 10);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const identifier = /^[\p{L}\p{N}_][\p{L}\p{N}\p{M}._:+-]*$/u;

function check(ok) {
  if (!ok) throw Error('Invalid local evaluation or unsafe history.');
}

function onlyKeys(x, keys) {
  check(x && typeof x === 'object' && !Array.isArray(x) &&
    [null, Object.prototype].includes(Object.getPrototypeOf(x)) &&
    Object.keys(x).every(key => keys.includes(key)));
}

function token(value, allowModelNamespace = false) {
  return typeof value === 'string' && value.length <= 256 &&
    (allowModelNamespace ? value.split('/') : [value]).every(part => identifier.test(part));
}

function validDate(date) {
  return typeof date === 'string' && datePattern.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
}

function validateResult(row) {
  check(validDate(row.date) && ['pass','miss','infra'].includes(row.outcome) &&
    ['native','hint','guided'].includes(row.level) &&
    ['test','artifact','rubric','exact'].includes(row.validator));
}

function validateContext(input) {
  check(input.language === undefined || ['en','zh'].includes(input.language));
  check(input.protocol === undefined || token(input.protocol));
  for (const field of contextKeys) {
    const value = input[field];
    if (value != null) check(token(value, field === 'model'));
  }
}

function hash(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

function contextId(store, input) {
  return hash(store.salt, ...contextKeys.map(key => input[key]), input.language ?? 'en', input.protocol ?? null);
}

function recent(date, now) {
  const age = (Date.parse(now) - Date.parse(date)) / 86400000;
  return age >= 0 && age < 30;
}

// Walk components before creating anything below them. Never chmod or claim
// existing directories. Persistence requires POSIX ownership and no-follow opens.
function directory(create) {
  check(typeof process.geteuid === 'function' && fs.constants.O_NOFOLLOW);
  const xdg = process.env.XDG_STATE_HOME;
  const root = xdg && isAbsolute(xdg) ? xdg : join(homedir(), '.local', 'state');
  check(isAbsolute(root));
  // Existing Harness backups can belong to a different sharing policy.
  // Never inspect or change those permissions to make feedback available.
  const parent = resolve(root, 'agent-harness-feedback');
  const target = join(parent, 'capability-history');
  let current = parse(target).root;
  for (const part of target.slice(current.length).split(sep)) {
    current = join(current, part);
    let st = fs.lstatSync(current, {throwIfNoEntry: false});
    if (!st) {
      if (!create) return null;
      try { fs.mkdirSync(current, {mode: 0o700}); }
      catch (err) { if (err.code !== 'EEXIST') throw err; }
      st = fs.lstatSync(current);
    }
    check(st.isDirectory());
    if (current === parent || current === target) {
      check(st.uid === process.geteuid() && !(st.mode & (current === target ? 0o077 : 0o022)));
    }
  }
  return target;
}

function readStore(dir) {
  if (!dir) return null;
  const path = join(dir, 'scores-v1.json');
  const stat = fs.lstatSync(path, {throwIfNoEntry:false});
  if (!stat) return null;
  check(stat.isFile());
  const fd = fs.openSync(path, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const st = fs.fstatSync(fd);
    check(st.isFile() && st.nlink === 1 && st.uid === process.geteuid() &&
      !(st.mode & 0o077) && st.size <= maxBytes);
    const store = JSON.parse(fs.readFileSync(fd,'utf8'));
    onlyKeys(store,['version','salt','rows']);
    check(store.version === 1 && typeof store.salt === 'string' && /^[a-f0-9]{32}$/.test(store.salt));
    check(Array.isArray(store.rows) && store.rows.length <= maxRows);
    for (const row of store.rows) {
      onlyKeys(row,rowKeys);
      check([row.context,row.id].every(s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)));
      validateResult(row);
      check(row.outcome !== 'infra');
    }
    return store;
  } finally { fs.closeSync(fd); }
}

// One exclusively created staging file doubles as a writer lock. A reader
// sees the previous complete snapshot until rename. Never steal an old lock.
function acquire(path) {
  const wait = new Int32Array(new SharedArrayBuffer(4));
  for (let attempt=0; ; attempt++) {
    try { return fs.openSync(path, 'wx', 0o600); }
    catch (err) {
      if (err.code !== 'EEXIST' || attempt >= 40) throw err;
      Atomics.wait(wait,0,0,10);
    }
  }
}

function writeResult(input, now) {
  const dir = directory(true);
  const staging = join(dir,'scores-v1.tmp');
  const fd = acquire(staging);
  let committed = false;
  try {
    const store = readStore(dir) ?? {version:1, salt:randomBytes(16).toString('hex'), rows:[]};
    const context = contextId(store,input);
    const {level, outcome, date, validator} = input;
    const id = hash(store.salt, context, input.trialId);
    const oldLength = store.rows.length;
    store.rows = store.rows.filter(r => recent(r.date,now));
    const duplicate = store.rows.some(r => r.context === context && r.id === id &&
      r.date === date && r.level === level && r.outcome === outcome);
    if (!duplicate) {
      check(store.rows.length < maxRows);
      store.rows.push({context,id,date,level,outcome,validator});
    }
    if (!duplicate || store.rows.length !== oldLength) {
      const data = JSON.stringify(store) + '\n';
      check(Buffer.byteLength(data) <= maxBytes);
      fs.writeFileSync(fd,data);
      fs.fsyncSync(fd);
      fs.renameSync(staging,join(dir,'scores-v1.json'));
      committed = true;
    }
    return {recorded:!duplicate, reason:duplicate ? 'duplicate' : 'stored'};
  } finally {
    fs.closeSync(fd);
    if (!committed) fs.unlinkSync(staging);
  }
}

/**
 * Read-only counterpart of guide(input). A resolved skill or domain and the
 * other five context fields identify local history. Language (default en)
 * and optional evaluation protocol also isolate evidence. Simple tasks and
 * explicit choices bypass storage. Missing records never create files.
 */
export function guideHistory(input = {}) {
  onlyKeys(input,queryKeys);
  for (const field of ['simple','externalDrift']) {
    check(input[field] === undefined || typeof input[field] === 'boolean');
  }
  validateContext(input);
  const now = today();
  const baseline = guide({...input, asOf:now});
  if (baseline.reason !== 'no-evidence') return baseline;
  const key = {...input, domain:baseline.domain};
  let store;
  try { store = readStore(directory(false)); }
  catch { return {...baseline, reason:'history-unavailable', retest:true}; }
  if (!store) return baseline;
  const context = contextId(store,key);
  const events = store.rows.filter(r => r.context === context).map(r => ({
    ...key, trialId:r.id, source:'local', date:r.date, level:r.level, outcome:r.outcome,
  }));
  return guide({...key, events, asOf:now});
}

/**
 * Trusted local evaluators call this after independent scoring. The caller
 * owns verification. These fields are assertions, not process authentication.
 * Never pass model-supplied JSON through as a record. Supply all six context
 * fields, trialId, source='local', verified=true, validator, level, outcome
 * and optionally a UTC batch date, language and protocol. Reject unrelated
 * fields. No input text or unhashed context identifiers are saved.
 */
export function recordHistory(input) {
  onlyKeys(input,recordKeys);
  validateContext(input);
  const now = today();
  const row = {...input, date:input.date === undefined ? now : input.date};
  check(contextKeys.every(k => Object.hasOwn(row,k) && row[k] != null));
  check(row.source === 'local' && row.verified === true && Object.hasOwn(domains,row.domain));
  // Reject placeholder trial IDs before hashing would turn them into valid-looking votes.
  check(token(row.trialId) && !/^(?:unknown|default|auto|latest|none|null)$/i.test(row.trialId));
  validateResult(row);
  check(recent(row.date,now) && (!datePattern.test(row.release) || row.date >= row.release));
  check(guide({...row,asOf:now}).reason === 'no-evidence');
  if (row.outcome === 'infra') return {recorded:false,reason:'infra'};
  try { return writeResult(row,now); }
  catch { throw Error('History unavailable. No verified write.'); }
}

const entry = process.argv[1];
if (entry && entry !== '-' && fs.existsSync(entry) && fs.realpathSync(entry) === fileURLToPath(import.meta.url)) {
  try {
    const mode = process.argv[2] ?? 'guide';
    check(process.argv.length <= 3 && ['guide','record'].includes(mode));
    let data = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      data += chunk;
      check(Buffer.byteLength(data) <= 16384);
    }
    const input = JSON.parse(data);
    console.log(JSON.stringify(mode === 'record' ? recordHistory(input) : guideHistory(input)));
  } catch {
    console.error('Invalid local evaluation or unavailable history. No result confirmed.');
    process.exitCode = 2;
  }
}
