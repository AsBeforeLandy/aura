/** 差异行类型 */
export type DiffLineType = 'equal' | 'add' | 'remove';

/** 单行差异记录 */
export interface DiffLine {
  /** 行变更类型 */
  type: DiffLineType;
  /** 行文本内容 */
  content: string;
  /** 原始文件行号（1-based，新增行无此字段） */
  oldLineNumber?: number;
  /** 修改后文件行号（1-based，删除行无此字段） */
  newLineNumber?: number;
}

/** 差异统计信息 */
export interface DiffStats {
  /** 新增行数 */
  additions: number;
  /** 删除行数 */
  deletions: number;
  /** 未变更行数 */
  unchanged: number;
}

/** Split 双栏视图单行配对结构 */
export interface DiffSplitRow {
  /** 左侧原始行（新增行对应的占位为空） */
  left?: DiffLine;
  /** 右侧修改行（删除行对应的占位为空） */
  right?: DiffLine;
}

/** LCS 动态规划矩阵最大单元格数，超过时回退为线性对比防止阻塞主线程 */
const MAX_LCS_CELLS = 250_000;

/**
 * 将文本按行拆分；空串返回空数组，并统一换行符为 `\n`。
 */
export function splitDiffLines(text: string): string[] {
  if (!text) return [];
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
}

/**
 * 基于 LCS（最长公共子序列）的纯逐行差异计算函数。
 * - 先裁剪前后公共前缀与后缀，大幅缩小核心计算范围；
 * - 当核心对比行积超过 250,000 时采用线性回退，避免大文本 O(N*M) 阻塞。
 */
export function computeLineDiff(
  original: string,
  modified: string,
): DiffLine[] {
  const oldLines = splitDiffLines(original);
  const newLines = splitDiffLines(modified);

  if (oldLines.length === 0 && newLines.length === 0) {
    return [];
  }

  let prefix = 0;
  const minLen = Math.min(oldLines.length, newLines.length);
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    oldLines[oldLines.length - 1 - suffix] ===
      newLines[newLines.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const result: DiffLine[] = [];

  // 1. 公共前缀
  for (let i = 0; i < prefix; i += 1) {
    result.push({
      type: 'equal',
      content: oldLines[i],
      oldLineNumber: i + 1,
      newLineNumber: i + 1,
    });
  }

  const coreOld = oldLines.slice(prefix, oldLines.length - suffix);
  const coreNew = newLines.slice(prefix, newLines.length - suffix);
  const m = coreOld.length;
  const n = coreNew.length;

  // 2. 核心差异区
  if (m === 0) {
    for (let j = 0; j < n; j += 1) {
      result.push({
        type: 'add',
        content: coreNew[j],
        newLineNumber: prefix + j + 1,
      });
    }
  } else if (n === 0) {
    for (let i = 0; i < m; i += 1) {
      result.push({
        type: 'remove',
        content: coreOld[i],
        oldLineNumber: prefix + i + 1,
      });
    }
  } else if (m * n > MAX_LCS_CELLS) {
    // 大文本线性回退：避免 O(N*M) 内存与主线程卡顿
    for (let i = 0; i < m; i += 1) {
      result.push({
        type: 'remove',
        content: coreOld[i],
        oldLineNumber: prefix + i + 1,
      });
    }
    for (let j = 0; j < n; j += 1) {
      result.push({
        type: 'add',
        content: coreNew[j],
        newLineNumber: prefix + j + 1,
      });
    }
  } else {
    // 标准 LCS 动态规划表（扁平 Uint32Array，降低 GC 压力）
    const cols = n + 1;
    const dp = new Uint32Array((m + 1) * cols);

    for (let i = m - 1; i >= 0; i -= 1) {
      const rowOffset = i * cols;
      const nextRowOffset = (i + 1) * cols;
      for (let j = n - 1; j >= 0; j -= 1) {
        if (coreOld[i] === coreNew[j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (coreOld[i] === coreNew[j]) {
        result.push({
          type: 'equal',
          content: coreOld[i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: prefix + j + 1,
        });
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
        result.push({
          type: 'remove',
          content: coreOld[i],
          oldLineNumber: prefix + i + 1,
        });
        i += 1;
      } else {
        result.push({
          type: 'add',
          content: coreNew[j],
          newLineNumber: prefix + j + 1,
        });
        j += 1;
      }
    }
    while (i < m) {
      result.push({
        type: 'remove',
        content: coreOld[i],
        oldLineNumber: prefix + i + 1,
      });
      i += 1;
    }
    while (j < n) {
      result.push({
        type: 'add',
        content: coreNew[j],
        newLineNumber: prefix + j + 1,
      });
      j += 1;
    }
  }

  // 3. 公共后缀
  const oldSuffixStart = oldLines.length - suffix;
  const newSuffixStart = newLines.length - suffix;
  for (let k = 0; k < suffix; k += 1) {
    result.push({
      type: 'equal',
      content: oldLines[oldSuffixStart + k],
      oldLineNumber: oldSuffixStart + k + 1,
      newLineNumber: newSuffixStart + k + 1,
    });
  }

  return result;
}

/**
 * 统计新增、删除与未变更行数。
 */
export function computeDiffStats(lines: readonly DiffLine[]): DiffStats {
  let additions = 0;
  let deletions = 0;
  let unchanged = 0;
  for (const line of lines) {
    if (line.type === 'add') additions += 1;
    else if (line.type === 'remove') deletions += 1;
    else unchanged += 1;
  }
  return { additions, deletions, unchanged };
}

/**
 * 将逐行 diff 序列对齐组装为 Split 双栏行列表。
 * 连续的 remove 与紧随的 add 块会逐行并排对齐，避免错位。
 */
export function buildSplitRows(lines: readonly DiffLine[]): DiffSplitRow[] {
  const rows: DiffSplitRow[] = [];
  let idx = 0;
  const total = lines.length;

  while (idx < total) {
    const current = lines[idx];
    if (current.type === 'equal') {
      rows.push({ left: current, right: current });
      idx += 1;
      continue;
    }

    const removed: DiffLine[] = [];
    const added: DiffLine[] = [];

    while (idx < total && lines[idx].type === 'remove') {
      removed.push(lines[idx]);
      idx += 1;
    }
    while (idx < total && lines[idx].type === 'add') {
      added.push(lines[idx]);
      idx += 1;
    }

    const pairCount = Math.max(removed.length, added.length);
    for (let k = 0; k < pairCount; k += 1) {
      rows.push({
        left: removed[k],
        right: added[k],
      });
    }
  }

  return rows;
}
