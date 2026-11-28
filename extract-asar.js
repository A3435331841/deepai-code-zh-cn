// asar 提取器 v2：支持 unpacked 文件回填、按前缀过滤
const fs = require('fs');
const path = require('path');

const asarPath = process.argv[2];
const outDir = process.argv[3];
const prefix = process.argv[4] || '';   // 只提取该相对前缀（'' 表示全部）
const unpackedRoot = process.argv[5] || (asarPath + '.unpacked');

const fd = fs.openSync(asarPath, 'r');
const head = Buffer.alloc(20);
fs.readSync(fd, head, 0, 20, 0);
const headerPickleSize = head.readUInt32LE(4);
const jsonSize = head.readUInt32LE(12);
const jsonBuf = Buffer.alloc(jsonSize);
fs.readSync(fd, jsonBuf, 0, jsonSize, 16);
const header = JSON.parse(jsonBuf.toString('utf8'));
const contentOffset = 8 + headerPickleSize;

let extracted = 0, unpackedCopied = 0, skipped = 0;

function walk(node, rel) {
  for (const [name, info] of Object.entries(node.files || {})) {
    const relPath = rel ? path.posix.join(rel, name) : name;
    const target = path.join(outDir, relPath);
    if (info.files) {
      const dirRelevant = !prefix || relPath === prefix || prefix.startsWith(relPath + '/') || relPath.startsWith(prefix + '/');
      if (!dirRelevant) { skipped++; continue; }
      fs.mkdirSync(target, { recursive: true });
      walk(info, relPath);
    } else if (info.link) {
      // 跳过符号链接
      skipped++;
    } else {
      if (prefix && !relPath.startsWith(prefix)) { skipped++; continue; }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (info.unpacked) {
        const src = path.join(unpackedRoot, relPath);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, target);
          unpackedCopied++;
        } else {
          console.log('MISSING UNPACKED:', relPath);
        }
        continue;
      }
      const len = Number(info.size);
      const chunks = [];
      let pos = contentOffset + Number(info.offset);
      let remaining = len;
      const CH = 1 << 20;
      while (remaining > 0) {
        const b = Buffer.alloc(Math.min(CH, remaining));
        fs.readSync(fd, b, 0, b.length, pos);
        chunks.push(b); pos += b.length; remaining -= b.length;
      }
      fs.writeFileSync(target, Buffer.concat(chunks));
      if (info.executable) fs.chmodSync(target, 0o755);
      extracted++;
    }
  }
}

fs.mkdirSync(outDir, { recursive: true });
walk(header, '');
fs.closeSync(fd);
console.log(`done: extracted=${extracted} unpacked=${unpackedCopied} skipped=${skipped}`);
