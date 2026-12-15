/** 二维码纠错等级（容错率：L 7% / M 15% / Q 25% / H 30%） */
export type QRCodeErrorLevel = 'L' | 'M' | 'Q' | 'H';

/** 单个版本×纠错等级的 RS 块结构：[ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] */
type EcBlockSpec = readonly [number, number, number, number, number];

/** ISO/IEC 18004 标准 Version 1~10 各纠错等级 RS 块表 */
const RS_BLOCK_TABLE: Record<number, Record<QRCodeErrorLevel, EcBlockSpec>> = {
  1: {
    L: [7, 1, 19, 0, 0],
    M: [10, 1, 16, 0, 0],
    Q: [13, 1, 13, 0, 0],
    H: [17, 1, 9, 0, 0],
  },
  2: {
    L: [10, 1, 34, 0, 0],
    M: [16, 1, 28, 0, 0],
    Q: [22, 1, 22, 0, 0],
    H: [28, 1, 16, 0, 0],
  },
  3: {
    L: [15, 1, 55, 0, 0],
    M: [26, 1, 44, 0, 0],
    Q: [18, 2, 17, 0, 0],
    H: [22, 2, 13, 0, 0],
  },
  4: {
    L: [20, 1, 80, 0, 0],
    M: [18, 2, 32, 0, 0],
    Q: [26, 2, 24, 0, 0],
    H: [16, 4, 9, 0, 0],
  },
  5: {
    L: [26, 1, 108, 0, 0],
    M: [24, 2, 43, 0, 0],
    Q: [18, 2, 15, 2, 16],
    H: [22, 2, 11, 2, 12],
  },
  6: {
    L: [18, 2, 68, 0, 0],
    M: [16, 4, 27, 0, 0],
    Q: [24, 4, 19, 0, 0],
    H: [28, 4, 15, 0, 0],
  },
  7: {
    L: [20, 2, 78, 0, 0],
    M: [18, 4, 31, 0, 0],
    Q: [18, 2, 14, 4, 15],
    H: [26, 4, 13, 1, 14],
  },
  8: {
    L: [24, 2, 97, 0, 0],
    M: [22, 2, 38, 2, 39],
    Q: [22, 4, 18, 2, 19],
    H: [26, 4, 14, 2, 15],
  },
  9: {
    L: [30, 2, 116, 0, 0],
    M: [22, 3, 36, 2, 37],
    Q: [20, 4, 16, 4, 17],
    H: [24, 4, 12, 4, 13],
  },
  10: {
    L: [18, 2, 68, 2, 69],
    M: [26, 4, 43, 1, 44],
    Q: [24, 6, 19, 2, 20],
    H: [28, 6, 15, 2, 16],
  },
};

/** Version 1~10 校正图案中心坐标表 */
const ALIGNMENT_PATTERNS: Record<number, readonly number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

/** 纠错等级在格式信息中的 2-bit 编码 */
const EC_FORMAT_BITS: Record<QRCodeErrorLevel, number> = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2,
};

/** 预计算 GF(256) 指数表与对数表（本原多项式 x^8 + x^4 + x^3 + x^2 + 1 = 0x11D） */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

/** 计算长度为 degree 的 Reed-Solomon 生成多项式系数 */
function buildRsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

/** 计算单个数据块的 Reed-Solomon 纠错码字 */
function computeRsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGenerator(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j += 1) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

/** UTF-8 编码（不依赖外部库，兼容所有运行时） */
export function encodeUtf8Bytes(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        i += 1;
        code = ((code - 0xd800) << 10) + (low - 0xdc00) + 0x10000;
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f),
        );
      }
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

/** 计算给定版本与纠错等级的字节模式最大承载字节数 */
function getByteCapacity(version: number, level: QRCodeErrorLevel): number {
  const [, g1Blocks, g1Data, g2Blocks, g2Data] = RS_BLOCK_TABLE[version][level];
  const totalDataBytes = g1Blocks * g1Data + g2Blocks * g2Data;
  const countBits = version <= 9 ? 8 : 16;
  const overheadBytes = Math.ceil((4 + countBits) / 8);
  return Math.max(0, totalDataBytes - overheadBytes);
}

/** 自动选择能容纳 payload 字节数的最小版本（1~10）；超出上限返回 10 */
function selectVersion(byteLength: number, level: QRCodeErrorLevel): number {
  for (let v = 1; v <= 10; v += 1) {
    if (byteLength <= getByteCapacity(v, level)) {
      return v;
    }
  }
  return 10;
}

/** 按字节模式组装数据码字，并完成 RS 纠错编码与块交织 */
function encodeCodewords(
  rawBytes: Uint8Array,
  version: number,
  level: QRCodeErrorLevel,
): Uint8Array {
  const [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] =
    RS_BLOCK_TABLE[version][level];
  const totalDataBytes = g1Blocks * g1Data + g2Blocks * g2Data;
  const maxBytes = getByteCapacity(version, level);
  const payload =
    rawBytes.length > maxBytes ? rawBytes.slice(0, maxBytes) : rawBytes;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte 模式指示符 0100 + 长度字段
  pushBits(0b0100, 4);
  pushBits(payload.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < payload.length; i += 1) {
    pushBits(payload[i], 8);
  }

  // 终止符（最多 4 bit 0）+ 字节边界对齐
  const maxDataBits = totalDataBytes * 8;
  const terminator = Math.min(4, maxDataBits - bits.length);
  for (let i = 0; i < terminator; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  // 转字节并交替填充 0xEC / 0x11
  const dataBytes = new Uint8Array(totalDataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) {
      b = (b << 1) | bits[i + j];
    }
    dataBytes[byteIdx] = b;
    byteIdx += 1;
  }
  let padToggle = true;
  while (byteIdx < totalDataBytes) {
    dataBytes[byteIdx] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
    byteIdx += 1;
  }

  // 分块计算 Reed-Solomon 纠错码
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < g1Blocks; i += 1) {
    const block = dataBytes.slice(offset, offset + g1Data);
    offset += g1Data;
    dataBlocks.push(block);
    ecBlocks.push(computeRsRemainder(block, ecPerBlock));
  }
  for (let i = 0; i < g2Blocks; i += 1) {
    const block = dataBytes.slice(offset, offset + g2Data);
    offset += g2Data;
    dataBlocks.push(block);
    ecBlocks.push(computeRsRemainder(block, ecPerBlock));
  }

  // 交织所有数据块与纠错块
  const totalBlocks = g1Blocks + g2Blocks;
  const maxBlockLen = Math.max(g1Data, g2Data);
  const result = new Uint8Array(totalDataBytes + totalBlocks * ecPerBlock);
  let out = 0;

  for (let col = 0; col < maxBlockLen; col += 1) {
    for (let b = 0; b < totalBlocks; b += 1) {
      if (col < dataBlocks[b].length) {
        result[out] = dataBlocks[b][col];
        out += 1;
      }
    }
  }
  for (let col = 0; col < ecPerBlock; col += 1) {
    for (let b = 0; b < totalBlocks; b += 1) {
      result[out] = ecBlocks[b][col];
      out += 1;
    }
  }

  return result;
}

/** 计算 15-bit 格式信息（含 BCH 纠错与 0x5412 异或掩码） */
function computeFormatBits(level: QRCodeErrorLevel, mask: number): number {
  const data = (EC_FORMAT_BITS[level] << 3) | mask;
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

/** 计算版本 >= 7 的 18-bit BCH 版本信息 */
function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let bit = 17; bit >= 12; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= 0x1f25 << (bit - 12);
    }
  }
  return (version << 12) | rem;
}

function shouldFlipMask(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

/** 按 ISO/IEC 18004 四条标准规则计算掩码惩罚分（越低越优） */
function evaluatePenalty(matrix: boolean[][]): number {
  const size = matrix.length;
  let penalty = 0;

  // N1：同行/同列连续 5+ 同色模块
  for (let r = 0; r < size; r += 1) {
    let runColor = matrix[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = matrix[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = matrix[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = matrix[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // N2：2×2 同色块
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = matrix[r][c];
      if (
        v === matrix[r][c + 1] &&
        v === matrix[r + 1][c] &&
        v === matrix[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // N3：类似定位符 1:1:3:1:1 比例前后带 4 浅色
  const isPattern = (arr: boolean[], idx: number): boolean => {
    const p1 =
      arr[idx] &&
      !arr[idx + 1] &&
      arr[idx + 2] &&
      arr[idx + 3] &&
      arr[idx + 4] &&
      !arr[idx + 5] &&
      arr[idx + 6] &&
      !arr[idx + 7] &&
      !arr[idx + 8] &&
      !arr[idx + 9] &&
      !arr[idx + 10];
    const p2 =
      !arr[idx] &&
      !arr[idx + 1] &&
      !arr[idx + 2] &&
      !arr[idx + 3] &&
      arr[idx + 4] &&
      !arr[idx + 5] &&
      arr[idx + 6] &&
      arr[idx + 7] &&
      arr[idx + 8] &&
      !arr[idx + 9] &&
      arr[idx + 10];
    return p1 || p2;
  };
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      if (isPattern(matrix[r], c)) penalty += 40;
    }
  }
  const colBuf: boolean[] = new Array(size);
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r < size; r += 1) colBuf[r] = matrix[r][c];
    for (let r = 0; r <= size - 11; r += 1) {
      if (isPattern(colBuf, r)) penalty += 40;
    }
  }

  // N4：深色占比偏离 50%
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (matrix[r][c]) darkCount += 1;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  penalty += k * 10;

  return penalty;
}

/** 放置 7×7 定位符及外圈 1 格隔离带 */
function placeFinderPattern(
  modules: boolean[][],
  isFunc: boolean[][],
  topRow: number,
  leftCol: number,
) {
  const size = modules.length;
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = topRow + dr;
      const c = leftCol + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      modules[r][c] = inOuter && (isBorder || isCenter);
      isFunc[r][c] = true;
    }
  }
}

/** 放置 5×5 校正图案 */
function placeAlignmentPattern(
  modules: boolean[][],
  isFunc: boolean[][],
  centerRow: number,
  centerCol: number,
) {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      modules[r][c] = dist === 0 || dist === 2;
      isFunc[r][c] = true;
    }
  }
}

/** 将格式信息写入矩阵的两个副本位置 */
function writeFormatBits(
  modules: boolean[][],
  isFunc: boolean[][],
  level: QRCodeErrorLevel,
  mask: number,
) {
  const size = modules.length;
  const bits = computeFormatBits(level, mask);
  const getBit = (idx: number) => ((bits >> idx) & 1) === 1;

  // 第一处（左上角）
  for (let i = 0; i <= 5; i += 1) {
    modules[8][i] = getBit(14 - i);
    isFunc[8][i] = true;
  }
  modules[8][7] = getBit(8);
  isFunc[8][7] = true;
  modules[8][8] = getBit(7);
  isFunc[8][8] = true;
  modules[7][8] = getBit(6);
  isFunc[7][8] = true;
  for (let i = 0; i <= 5; i += 1) {
    modules[5 - i][8] = getBit(5 - i);
    isFunc[5 - i][8] = true;
  }

  // 第二处（左下 + 右上）
  for (let i = 0; i <= 6; i += 1) {
    modules[size - 1 - i][8] = getBit(14 - i);
    isFunc[size - 1 - i][8] = true;
  }
  for (let i = 0; i <= 7; i += 1) {
    modules[8][size - 8 + i] = getBit(7 - i);
    isFunc[8][size - 8 + i] = true;
  }
}

/** 将版本信息写入矩阵（仅 Version >= 7） */
function writeVersionBits(
  modules: boolean[][],
  isFunc: boolean[][],
  version: number,
) {
  if (version < 7) return;
  const size = modules.length;
  const bits = computeVersionBits(version);
  for (let i = 0; i < 18; i += 1) {
    const bit = ((bits >> i) & 1) === 1;
    const a = Math.floor(i / 3);
    const b = size - 11 + (i % 3);
    modules[a][b] = bit;
    isFunc[a][b] = true;
    modules[b][a] = bit;
    isFunc[b][a] = true;
  }
}

/**
 * 纯零依赖标准 QR Code 矩阵编码器（ISO/IEC 18004）。
 * 支持 UTF-8 字节模式、版本 1~10 自动选型、L/M/Q/H 纠错与 8 种掩码最优评估。
 * 返回二维布尔矩阵，`true` 表示深色模块，`false` 表示浅色模块。
 */
export function generateQRMatrix(
  value: string,
  errorLevel: QRCodeErrorLevel = 'M',
): boolean[][] {
  const safeText = typeof value === 'string' ? value : '';
  const level: QRCodeErrorLevel =
    errorLevel === 'L' ||
    errorLevel === 'M' ||
    errorLevel === 'Q' ||
    errorLevel === 'H'
      ? errorLevel
      : 'M';

  const bytes = encodeUtf8Bytes(safeText);
  const version = selectVersion(bytes.length, level);
  const size = version * 4 + 17;
  const codewords = encodeCodewords(bytes, version, level);

  const baseModules: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  const isFunc: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );

  // 1. 定位符（左上、右上、左下）
  placeFinderPattern(baseModules, isFunc, 0, 0);
  placeFinderPattern(baseModules, isFunc, 0, size - 7);
  placeFinderPattern(baseModules, isFunc, size - 7, 0);

  // 2. 定时图案（第 6 行与第 6 列交替黑白）
  for (let i = 8; i < size - 8; i += 1) {
    const dark = i % 2 === 0;
    baseModules[6][i] = dark;
    isFunc[6][i] = true;
    baseModules[i][6] = dark;
    isFunc[i][6] = true;
  }

  // 3. 校正图案（跳过与定位符重叠的三个角落）
  const alignCoords = ALIGNMENT_PATTERNS[version];
  for (let i = 0; i < alignCoords.length; i += 1) {
    for (let j = 0; j < alignCoords.length; j += 1) {
      const r = alignCoords[i];
      const c = alignCoords[j];
      const isCorner =
        (i === 0 && j === 0) ||
        (i === 0 && j === alignCoords.length - 1) ||
        (i === alignCoords.length - 1 && j === 0);
      if (!isCorner) {
        placeAlignmentPattern(baseModules, isFunc, r, c);
      }
    }
  }

  // 4. 固定暗模块 + 预留格式与版本信息区
  baseModules[4 * version + 9][8] = true;
  isFunc[4 * version + 9][8] = true;
  writeFormatBits(baseModules, isFunc, level, 0);
  writeVersionBits(baseModules, isFunc, version);

  // 5. 按标准双列之字形填充编码数据位
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let right = size - 1; right >= 1; right -= 2) {
    const colPairRight = right === 6 ? 5 : right;
    if (right === 6) {
      right = 5;
    }
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const col = colPairRight - dc;
        if (isFunc[row][col]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          const byte = codewords[bitIndex >> 3];
          dark = ((byte >> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex += 1;
        }
        baseModules[row][col] = dark;
      }
    }
    upward = !upward;
  }

  // 6. 评估 8 种掩码并挑选惩罚分最低的最终矩阵
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestMatrix = baseModules;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = baseModules.map((row) => row.slice());
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!isFunc[r][c] && shouldFlipMask(mask, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    writeFormatBits(candidate, isFunc, level, mask);
    const penalty = evaluatePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  writeFormatBits(bestMatrix, isFunc, level, bestMask);
  return bestMatrix;
}

/** 将 QR 矩阵合并为单条高效率 SVG `<path>` 路径字符串 */
export function qrMatrixToSvgPath(matrix: boolean[][], quietZone = 2): string {
  const parts: string[] = [];
  for (let r = 0; r < matrix.length; r += 1) {
    const row = matrix[r];
    for (let c = 0; c < row.length; c += 1) {
      if (row[c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return parts.join('');
}
