// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Pure advice for a host that has already identified the task. Never run a tool by its name.
import {realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {selectSupport} from './capability-support.mjs';

// The keys describe deliverables. A known skill may narrow an ambiguous task,
// but never selects a provider or authorizes a side effect.
export const domains = {
  'setup': ['Check the effective host, existing entry points and ownership before changing setup.',
    'Preview only the requested merge in a disposable home. Test discovery, opt-outs and idempotence. Preserve local edits and explicit trust decisions.',
    'init-agent-config init-codex-config agent-config-adapter'],
  'discovery': ['Look up only the relevant host features, available tools or trusted version snapshots.',
    'Compare one capability with its installed version. Label missing or stale evidence. Confirm an executable route with a small safe check before relying on it.',
    'agent-harness-general agent-update-watcher autoresearch-toolfinder tui-installer'],
  'continuity': ['Use existing, authorized state only when a handoff or recurrence needs it.',
    'Identify the exact work, stable ID and stopping condition. Verify a preview. Require separate authority for persistent data, timers and transfers.',
    'autopilot claude-desktop-sessions long-running-tasks memory-flywheel end-of-turn-marker'],
  'coordination': ['Identify dependencies and isolate independent work only where it helps.',
    'Start with the blocking input and a verifiable milestone. Use permitted parallelism only for independent pieces and reconcile conflicting results.',
    'task-orchestrator task-relationship-analysis'],
  'engineering': ['Use the project’s test runner, compiler or profiler for the change at hand.',
    'Reproduce one failure, isolate its cause, run a focused regression and inspect the changed output and skipped tests. Expand checks when impact is broad.',
    'code-verifier verify-template'],
  'research': ['Match the claim to the study design, primary evidence and independent unit.',
    'Trace one result back to inputs, test leakage or a rival explanation and compare like with like. Preserve uncertainty and negative results.',
    'research-critic'],
  'writing': ['Use the original structure, audience and source evidence to choose the edit.',
    'Protect figures, examples, history, citations, units and the author’s deletions. Compare the diff and rendered text. Limit a field answer to that field.',
    'doc-writing prompt-library'],
  'operations': ['Identify the actual target using read-only system evidence.',
    'Check scope and recent state from two independent signals. Identify reversible options and verify the result. Separate diagnosis from deletion, repair or privileged changes.',
    'system-cleanup linux-freeze-triage'],
  'privacy': ['Minimize disclosure, including diagnostics and previews.',
    'Check destinations and the exact diff locally. Report categories and locations without secret values. Verify a synthetic positive and a clean control.',
    'privacy-redact'],
  'design': ['Match the source and target medium. Consider design variables, SVG, live layout or a scene renderer.',
    'Read just the requested node or state. For implementation, test fidelity, keyboard access, layout and intended motion on the target. Keep intentional overlays.',
    'figma-authoring-constraints figma-design-fetch verify-visual preview-template'],
  'render': ['For physical geometry and optics, consider a scene renderer such as Blender. For encoding, consider FFmpeg.',
    'Check available renderers, prototype one representative view and inspect lighting, occlusion and materials. For motion, check timing and continuity. Reopen the requested source or export.'],
  'interactive': ['For real-time interaction, consider the project stack, SVG, Canvas, Three.js, WebGL or WebGPU.',
    'Test one actual interaction, rendering and frame budget on the target. Verify input alternatives and a fallback when a dependency or GPU is unavailable.'],
  'data': ['Choose a scoped query, local SQL or a dataframe operation that preserves data semantics.',
    'Check keys, nulls, time zones and denominators on a small sample. Reconcile a result independently. Avoid persistent copies or whole-warehouse scans by default.'],
  'business': ['Use authoritative evidence and a reproducible calculation in the audience’s currency.',
    'Check a source date, unit and formula. Separate assumptions and sensitivity from observed facts. Exclude unconfirmed funding from the base case.'],
  'document': ['Choose an editable native format, a typesetter or a renderer according to the requested output.',
    'Inspect one representative table, figure and page. Verify equations, links, overflow and editability in the final format.'],
  'ml': ['Match model interfaces, memory and evaluation constraints to the local stack.',
    'Confirm a minimal input and expected output on synthetic data. Check resource costs and baselines before scaling. Do not execute untrusted code.'],
  'media': ['Consider source-native editing, a timeline or a suitable authorized generation tool for the target medium.',
    'Verify rights, permitted providers and costs. Test a small excerpt or storyboard for continuity and fidelity, then check the requested export.'],
  'integration': ['Prefer an existing scoped connector or a documented interface when it adds access or accuracy.',
    'Check the exact resource, authorization and schema with a minimal read. Separate preview from external action. Verify the resulting state without repeating a write.'],
  'generic': ['Choose an available capability only if it materially improves the deliverable.',
    'Identify the acceptance criterion. Check one representative result, diagnose any gap and try a suitable alternative within scope.']
};
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Localize the affordance, never the tool identifier or the user's model choice.
const zh = {
  setup: ['先检查实际宿主、现有入口及归属。', '在临时目录预演指定的合并，复测发现、禁用和重复安装，保留本地编辑及信任决策。'],
  discovery: ['只查与目标相关的工具、宿主能力和可信版本。', '核对安装状态，标明缺失或过时的证据，用小样验证真正可用的执行路径。'],
  continuity: ['只有需要交接或周期任务时才使用已授权的状态。', '核实工作对象、稳定标识和停止条件，验证一次预演。持久化、定时和迁移分别核对授权。'],
  coordination: ['先看依赖关系，只在确有收益时拆分任务。', '从阻塞输入和可验证的里程碑开始。在授权范围并行处理独立部分，复核冲突。'],
  engineering: ['可考虑项目自带的测试、编译或性能分析工具。', '复现一次故障，定位原因并做针对性回归。查实际输出和跳过项，影响面大时扩大验证。'],
  research: ['用研究设计、原始证据和独立样本检验结论。', '追溯一个结果的输入，寻找数据泄漏或竞争解释，做公平比较。保留不确定性和负面结果。'],
  writing: ['沿用原结构，根据读者和事实依据确定编辑范围。', '保护图表、示例、历史、引用、单位与作者主动删除的内容。核对差异和排版。表单只答当前字段。'],
  operations: ['通过只读系统证据确认真实目标。', '交叉核对范围和近期状态，优先可逆动作并验证结果。诊断与删除、修复和提权分开。'],
  privacy: ['预览和诊断也应减少敏感信息披露。', '在本地检查目的地和确切差异，仅报告类别和位置。用合成样本核实命中与误报。'],
  design: ['按源稿和成品媒介选择设计变量、SVG、实时布局或场景渲染。', '只查需要的节点或状态。实现后验证布局、键盘访问、运动和还原度，保留有意的叠层。'],
  render: ['真实几何与光学可考虑 Blender，编码可考虑 FFmpeg。', '检查可用渲染器，先验证代表性画面的材质、光照和遮挡。检查运动连贯性、时长及源稿可编辑性。'],
  interactive: ['实时交互可用现有技术栈、SVG、Canvas、Three.js、WebGL 或 WebGPU。', '验证真实交互、渲染、目标设备帧率和无障碍能力，确认依赖或显卡不可用时的替代方案。'],
  data: ['可用限定范围的 SQL 或数据表工具，保留原始数据含义。', '用小样核对键、空值、时区和分母，独立复算一个结果。避免默认缓存或扫描整库。'],
  business: ['采用权威来源，用读者适用币种复算。', '核对日期、单位、公式和敏感性，区分实绩和假设。基准方案排除尚未确认的资金。'],
  document: ['根据交付要求选择可编辑原生格式、排版工具或渲染器。', '抽查代表性表格、图片和页面，核对公式、链接、溢出与最终文件的可编辑性。'],
  ml: ['根据本地环境匹配模型接口、内存和评测约束。', '先验合成输入和预期输出，核查资源和基线后再扩大范围。避免运行不受信任的代码。'],
  media: ['可考虑编辑原始素材、时间线或已授权的生成工具。', '核对授权、适用的服务和成本。先在小片段检查连续性与保真度，再核对最终输出。'],
  integration: ['有助于访问或准确性时，优先用已授权的连接器和正式接口。', '先最小化读取，确认对象、范围及字段。预览和外部动作分开，写入后读回核实，避免重复。'],
  generic: ['只有能实质改善成果时才增加工具。', '明确验收条件，检查一个实际结果并定位差距。在授权范围内尝试合适的替代方法。'],
};
const skillDomains = new Map(Object.entries(domains).flatMap(([key,[,,names]]) =>
  names ? names.split(' ').map(name=>[name,key]) : []));
export function guide(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('invalid input');
  const domain = input.domain ?? skillDomains.get(input.skill) ?? 'generic';
  if (typeof domain !== 'string' || !Object.hasOwn(domains,domain)) throw Error('invalid domain');
  const support = selectSupport({...input,domain});
  const language = input.language ?? 'en';
  if (language !== 'en' && language !== 'zh') throw Error('unsupported language');
  const [cue, check] = (language === 'zh' ? zh : domains)[domain];
  return {...support, domain, advice: support.level === 'native' ? '' :
    support.level === 'hint' ? cue : cue + (language === 'zh' ? '' : ' ') + check};
}
if (process.argv[1] && process.argv[1] !== '-' && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.stdin.setEncoding('utf8');
    let input = '';
    for await (const chunk of process.stdin) {
      input += chunk;
      if (input.length > 2_000_000) throw new RangeError();
    }
    console.log(JSON.stringify(guide(JSON.parse(input))));
  }
  catch { console.error('Invalid capability request. Check the domain and calibration fields.'); process.exitCode=2; }
}
