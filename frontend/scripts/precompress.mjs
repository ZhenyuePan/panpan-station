import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

// Leave Vite's original assets available to static hosts and range requests.
// HTML contains route-specific metadata, so only immutable build files and
// the original binary rig can be precompressed.
for (const folder of ["dist/assets", "dist/live2d"]) {
  for (const relative of await readdir(folder, { recursive: true })) {
    if (!/\.(js|css|moc3)$/.test(relative)) continue;
    const path = join(folder, relative);
    const bytes = await readFile(path);
    if (bytes.length < 1024) continue;
    const gzip = gzipSync(bytes, { level: 9 });
    const br = brotliCompressSync(bytes, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 10 },
    });
    if (gzip.length < bytes.length) await writeFile(path + ".gz", gzip);
    if (br.length < bytes.length) await writeFile(path + ".br", br);
  }
}
