// 部署前把 dist/assets 的 js／css 用 brotli 最高等級壓好，存成同名 .br 一起上傳；Worker 直接送這份。
// 邊緣即時壓縮只用快速等級，開站程式碼約 3.2 MB；預先壓好約 2.5 MB（2026-12-31 正式站實測）。
// 用法：node scripts/deploy/precompress-assets.mjs [dist/assets]
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";
import { brotliCompress, constants } from "node:zlib";

const compress = promisify(brotliCompress);
const dir = process.argv[2] ?? "dist/assets";
const MIN_BYTES = 1024;
const files = (await readdir(dir)).filter((name) => /\.(js|css)$/.test(name));
if (files.length === 0) throw new Error(`${dir} 沒有 js／css，先 build`);
let before = 0;
let after = 0;
let written = 0;
const queue = [...files];
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
  for (let name = queue.pop(); name; name = queue.pop()) {
    const body = await readFile(join(dir, name));
    if (body.length < MIN_BYTES) continue;
    const packed = await compress(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: body.length } });
    await writeFile(join(dir, `${name}.br`), packed);
    before += body.length;
    after += packed.length;
    written += 1;
  }
}));
console.log(`預先壓縮 ${written} 檔：${(before / 1e6).toFixed(1)} MB → ${(after / 1e6).toFixed(1)} MB`);
