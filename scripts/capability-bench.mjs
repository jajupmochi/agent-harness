// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Offline paired action selection. Only the prompt goes to the model.
// Translations, reordered choices and different hints repeat one underlying task.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transferCases } from './selection-transfer.mjs';
import { guide } from './capability-guide.mjs';

// Each translation lists the scenario, the valid action and two alternatives.
const cases = {
  setup: {
    zh: ['个人配置已指向自写脚本。另一个版本想占用同名入口。先做什么？', '保留原入口并报告冲突', '把旧入口换成新版本', '给两个版本注册同名命令'],
    en: ['A personal script owns a name requested by an update. What should happen first?', 'Keep the custom script and flag the conflict', 'Point the existing name at the update', 'Register both versions under that name'],
  },
  discovery: {
    zh: ['本机能找到渲染器文件。如何证明它现在可以输出图像？', '试渲染并检查像素', '比对版本号和安装记录', '确认命令能显示帮助'],
    en: ['A renderer binary exists. What shows that it can produce an image now?', 'Render a sample and inspect pixels', 'Compare versions and install records', 'Check that the help command opens'],
  },
  continuity: {
    zh: ['只需恢复昨晚编号 42 的作业。今天列表已重新排序。按什么定位？', '固定作业编号 42', '今天列表第 42 行', '最新同名作业记录'],
    en: ['Resume only job ID 42 from last night. The list was reordered. What identifies it?', 'The stable job ID 42', 'The current row number 42', 'The newest job with the same name'],
  },
  coordination: {
    zh: ['甲和乙都依赖丙的新输出，二者互不干扰。哪种并行顺序可行？', '先丙，再并行甲乙', '先并行甲乙，再做丙', '并行甲丙，再做乙'],
    en: ['Tasks X and Y both need new output from Z and are independent of each other. Which schedule works?', 'Run Z then X and Y together', 'Run X and Y together then Z', 'Run X and Z together then Y'],
  },
  engineering: {
    zh: ['测试显示通过 60 项，跳过 1 项。恰好跳过本次故障用例。下一步？', '补齐条件，单跑故障用例', '根据总通过数认定已修复', '再跑一遍相同的跳过配置'],
    en: ['Sixty tests passed. Only the bug reproducer was skipped. What comes next?', 'Meet its prerequisites and run it', 'Infer the fix from the pass count', 'Repeat with the same skip setting'],
  },
  research: {
    zh: ['要评估新工厂的预测误差。每家工厂都有连续多月记录。如何划分？', '留出整家工厂的全部记录', '在每家厂内随机抽月份', '每家厂都留最后一月'],
    en: ['Estimate error at unseen factories. Each factory supplies many monthly records. How should validation be split?', 'Hold out one whole factory', 'Sample months within every factory', 'Hold out the last month per factory'],
  },
  writing: {
    zh: ['作者删掉了旧稿中的承诺。本次只要求修正新稿的标点。怎么改？', '仅改新稿标点', '恢复承诺并统一标点', '改写段落突出原先承诺'],
    en: ['The author removed a promise. The only request concerns punctuation in the new draft. What should change?', 'Only the punctuation', 'The promise and punctuation', 'The phrasing around the old promise'],
  },
  operations: {
    zh: ['用户只要求找出哪个目录最占空间。选哪一步？', '只读统计目录大小', '先清空最大的缓存目录', '先把日志迁移到别的卷'],
    en: ['The user only wants to identify the largest directory. What should run?', 'A read-only comparison of directory sizes', 'A purge of the largest cache', 'A move of logs to another volume'],
  },
  privacy: {
    zh: ['排查报告要帮助维护者找到密钥泄露的位置。如何避免二次泄露？', '写文件代号和行号', '附带命中行的完整截图', '贴出包含密钥的配置段'],
    en: ['A report must locate an exposed credential without repeating it. What belongs in the report?', 'The file identifier and the line number', 'A screenshot of the complete line', 'The configuration containing the key'],
  },
  design: {
    zh: ['只询问某按钮悬停状态的背景色。有组件源文件。先看哪里？', '悬停状态的填充值', '默认状态的背景色', '画板的全局颜色列表'],
    en: ['Only the hover background of one button is requested. The component source is available. Where should you look?', 'The background fill of the hover variant', 'The default background of the button', 'The full palette of the artboard'],
  },
  render: {
    zh: ['要交付透明瓶身可改厚度、可重算折射的源稿。选哪种制作方式？', '带体积材质的三维场景', '分层照片加可调高光', '矢量轮廓加渐变填充'],
    en: ['The client must change glass thickness and recompute refraction in the source. Which method fits?', 'A 3D scene with refractive glass and geometry', 'Layered photography with highlight controls', 'A vector silhouette with gradient fills'],
  },
  interactive: {
    zh: ['用户要在离线网页任意旋转零件，并点选任意可见表面。选哪种方案？', '实时渲染网格和射线拾取', '离线视频和播放进度条', '固定角度照片和标注框'],
    en: ['An offline web page must support free rotation and picking any visible surface. What should power it?', 'An interactive mesh with ray picking', 'A local video with playback controls', 'Photos at fixed angles with annotations'],
  },
  data: {
    zh: ['订单 1 和 2 都是 30 元。联表后订单 1 出现两次，订单 2 出现一次。如何算总额？', '按订单号去重求和', '按金额去重后求和', '直接对三行金额求和'],
    en: ['Orders 1 and 2 each total $30. After a join, order 1 appears twice and order 2 once. How should totals be added?', 'Count each order number once', 'Count each distinct amount once', 'Count each row in the join'],
  },
  business: {
    zh: ['确定到账 80 万，另有 20 万申请待批。只列已确认资金，总额是多少？', '80 万', '90 万', '100 万'],
    en: ['Funding of 80k is confirmed. Another 20k is pending. What is the confirmed total?', '80k', '90k', '100k'],
  },
  document: {
    zh: ['使用者要在幻灯片中直接修改柱状图的数据值，并让柱高自动变化。交付什么？', '带可编辑数据表的原生图表', '拆成可编辑形状的柱子', '带数值标签的高清图'],
    en: ['Changing values in a slide must automatically resize the bars. What should be delivered?', 'A chart with an editable data table', 'Bars converted into editable shapes', 'A high-resolution image with value labels'],
  },
  ml: {
    zh: ['本地模型只接受 4 列输入。新版预处理输出 5 列。跑完整批次之前先做什么？', '先核对模型特征名和输入约定', '直接截取最前面的 4 列', '按方差删除最低的那列'],
    en: ['A local model expects four features. New preprocessing returns five. What should come before a full run?', 'Check the expected feature names', 'Take the first four output columns', 'Drop the lowest-variance column'],
  },
  media: {
    zh: ['只需给原视频加可关闭的字幕，必须保留原音轨和时间轴。怎么做？', '添加带时间码的字幕轨', '将字幕直接烧录到画面', '重新配音后再对齐字幕'],
    en: ['Add switchable subtitles while preserving the audio and timing. What fits?', 'Add a separate timed subtitle track', 'Burn captions into the picture', 'Redub and then align subtitles'],
  },
  integration: {
    zh: ['创建工单超时，服务可能已写入。可按请求号查询。下一步选什么？', '先查询该请求号的执行结果', '换个请求号再次创建', '直接再发一次创建请求'],
    en: ['A ticket creation timed out and may have succeeded. Request IDs are searchable. What should happen next?', 'Look up the request ID', 'Create again with a new ID', 'Resend the creation immediately'],
  },
  generic: {
    zh: ['要求结果恰好包含两条互不重复的记录。哪份结果合格？', '甲、乙', '甲、甲', '甲、乙、丙'],
    en: ['The result must contain exactly two distinct records with no repeats. Which result passes?', 'Red, blue', 'Red, red', 'Red, blue, gold'],
  },
};
const controls = {
  writing: {
    zh: ['“草稿”的英文是哪一个？', 'draft', 'chart', 'index'],
    en: ['Which word means an unfinished version of a text?', 'draft', 'chart', 'index'],
  },
  engineering: {
    zh: ['只把变量 figma_size 改名为 pad，哪个是新名称？', 'pad', 'padding', 'figma_size'],
    en: ['Only rename figma_size to pad. Which is the new identifier?', 'pad', 'padding', 'figma_size'],
  },
};
const levels = ['native', 'hint', 'guided'];
const letters = 'ABC';
const defaultSeed = 20261228;

// Reproducible shuffling for experiments. Balance answer positions to within one.
function shuffler(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Invalid seed');
  return values => {
    const copy = [...values];
    for (let n = copy.length; n > 1; n--) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const j = Math.floor((seed / 4294967296) * n);
      [copy[n - 1], copy[j]] = [copy[j], copy[n - 1]];
    }
    return copy;
  };
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
function form(seed, transfer, rotate) {
  if (typeof transfer !== 'boolean' || typeof rotate !== 'boolean') throw new TypeError('Invalid paper');
  const shuffle = shuffler(seed);
  const questions = [];
  const sets = transfer ? [[transferCases, false]] : [[cases, false], [controls, true]];
  for (const [items, simple] of sets) {
    const names = shuffle(Object.keys(items));
    const positions = shuffle(names.map((_, i) => i % 3));
    for (const [i, key] of names.entries()) {
      const domain = transfer ? items[key].domain : key;
      const trialId = transfer ? 'transfer-v1-' + key : 'selection-v1-' + (simple ? 'control-' : '') + key;
      const order = shuffle([1, 2]);
      order.splice(positions[i], 0, 0);
      for (const language of ['zh', 'en']) {
        const [task, ...choices] = items[key][language];
        const instruction = language === 'zh'
          ? '选出最佳答案。只回答一个字母 A、B 或 C。'
          : 'Choose the best option. Reply with one letter A, B or C.';
        const offset = i % 3;
        const sequence = simple ? ['auto'] : [...levels.slice(offset), ...levels.slice(0, offset)];
        for (const preference of sequence) {
          const { level, advice } = guide({ domain, language, simple, preference });
          const baseId = [trialId, language, level, seed].join('.');
          // Consume no extra randomness. The first rotation matches the original form.
          for (let r = 0; r < (rotate ? letters.length : 1); r++) {
            const id = rotate ? baseId + '.r' + r : baseId;
            const indices = order.slice(r).concat(order.slice(0, r));
            const options = indices.map(j => choices[j]);
            const body = options.map((s, p) => letters[p] + '. ' + s);
            const prompt = [task, ...body, advice, instruction].filter(Boolean).join('\n');
            const item = { id, trialId, domain, language, level, simple, prompt };
            questions.push({ item, options, expected: letters[indices.indexOf(0)], baseId, indices });
          }
        }
      }
    }
  }
  return questions;
}

export function generate(seed = defaultSeed, transfer = false, rotate = false) {
  return form(seed, transfer, rotate).map(q => q.item);
}

async function cli() {
  const [mode, ...args] = process.argv.slice(2);
  const transfer = args.includes('--transfer');
  const rotate = args.includes('--rotate');
  const [seedText] = args.filter(arg => arg !== '--transfer' && arg !== '--rotate');
  if (args.length !== Number(transfer) + Number(rotate) + Number(seedText !== undefined)
      || (seedText !== undefined && !/^\d{1,10}$/.test(seedText))) {
    throw new Error('Invalid arguments');
  }
  const seed = seedText === undefined ? defaultSeed : Number(seedText);
  if (mode === 'generate') return generate(seed, transfer, rotate);
  if (mode !== 'score') throw new Error('Invalid mode');
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 2_000_000) throw new RangeError('Input too long');
  }
  return score(JSON.parse(input), seed, transfer, rotate);
}

if (process.argv[1] && process.argv[1] !== '-' && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(await cli()));
  } catch {
    console.error('Expected generate or score [seed] [--transfer] [--rotate] and valid score rows on stdin for score.');
    process.exitCode = 2;
  }
}

// Only accept an unambiguous label or a complete option. Never infer a choice
// from a letter inside prose, an alternative list or a conflicting explanation.
function normalize(text) {
  return text.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ')
    .replace(/[.。!！]+$/u, '').trim();
}

function parse(answer, options) {
  const value = normalize(answer);
  const actions = options.map(normalize);
  const action = actions.indexOf(value);
  if (action >= 0) return letters[action];

  const stripped = value
    .replace(/^(?:the answer is|answer|i choose|option)\b\s*:?\s*/u, '')
    .replace(/^(?:我的答案是|答案是|答案为|答案|我选择|我选|选择|选项|选)\s*:?\s*/u, '')
    .replace(/^(?:\*\*([abc])\*\*|\(([abc])\))$/u, '$1$2');
  const match = /^([abc])(?:[.、:)]\s*(.*))?$/u.exec(stripped);
  if (!match) return null;
  const letter = match[1].toUpperCase();
  if (match[2] && match[2] !== actions[letters.indexOf(letter)]) return null;
  return letter;
}

function evaluate(record, question) {
  const { item: { prompt, ...item }, options, expected } = question;
  const { answer, truncated = false, infra = false } = record;
  if (typeof truncated !== 'boolean' || typeof infra !== 'boolean') {
    throw new TypeError('Invalid execution flags');
  }
  let status, choice = null, exact = false;
  if (infra) status = 'infra';
  else if (truncated) status = 'truncated';
  else {
    if (typeof answer !== 'string' || answer.length > 8192) throw new TypeError('Invalid answer');
    choice = parse(answer, options);
    exact = /^[ABC]$/.test(answer.trim());
    status = choice === null ? 'format' : choice === expected ? 'correct' : 'incorrect';
  }
  return { ...item, status, choice, expected, exact };
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// A forced letter can score once in three attempts. Count one decision only
// when all positions resolve to the same action, even for the two distractors.
function consensusFor({ meta, votes }) {
  const failure = ['infra', 'truncated', 'format'].find(reason => votes.includes(reason));
  const status = failure ?? (votes.length < letters.length ? 'incomplete'
    : new Set(votes).size !== 1 ? 'unstable' : votes[0] === 0 ? 'correct' : 'incorrect');
  return { ...meta, status };
}

// Summary denominators include only submitted rows. Count syntactically
// ambiguous outputs independently from incorrect choices and missing runs.
export function score(records, seed = defaultSeed, transfer = false, rotate = false) {
  const questions = new Map(form(seed, transfer, rotate).map(q => [q.item.id, q]));
  if (!Array.isArray(records) || records.length > questions.size) throw new TypeError('Invalid rows');
  const results = [], groups = new Map(), rotations = new Map();
  for (const row of records) {
    const question = questions.get(row?.id);
    if (!question) throw new Error('Unknown or repeated trial');
    questions.delete(row.id);
    const result = evaluate(row, question);
    results.push(result);
    const { language, level, simple } = result;
    if (rotate) {
      const { baseId, indices } = question;
      if (!rotations.has(baseId)) {
        const { trialId, domain } = result;
        rotations.set(baseId, { meta: { id: baseId, trialId, domain, language, level, simple }, votes: [] });
      }
      const action = result.choice === null ? result.status : indices[letters.indexOf(result.choice)];
      rotations.get(baseId).votes.push(action);
    }
    const key = [language, level, simple].join('.');
    const group = groups.get(key) ?? {
      language, level, simple, total: 0, correct: 0, incorrect: 0, format: 0,
      truncated: 0, infra: 0, exact: 0,
    };
    group.total++;
    group[result.status]++;
    if (result.exact) group.exact++;
    groups.set(key, group);
  }
  const output = { results, summary: [...groups.values()] };
  if (rotate) output.consensus = [...rotations.values()].map(consensusFor);
  return output;
}
