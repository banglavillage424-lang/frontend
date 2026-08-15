// inline-assets.mjs
//
// Reads the built production files from dist/ and generates small, self-contained
// JavaScript string modules under src/static/ so the Cloudflare Worker can serve
// all content from inline strings (no ASSETS binding / external files).
//
// Any source file larger than PART_CHARS characters is split into multiple small
// "part" files (each exporting a chunk) plus an index.js that concatenates them
// back together — keeping every generated file small and easy to maintain.
//
// Run from the project root:  node scripts/inline-assets.mjs
// Re-run after every `npm run build` when asset names/counts change.

import {
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');
const outDir = join(root, 'src', 'static');

// Maximum number of characters per generated string file. Files larger than this
// get split into multiple small part-files.
const PART_CHARS = 40000;

const EXT_TYPE = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

// JSON.stringify produces a valid, fully-escaped JS string literal — safe for
// embedding arbitrary text (minified JS can contain backticks, ${}, quotes, etc.).
const esc = (s) => JSON.stringify(s);

function collectFiles(dir, base = '') {
  let out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out = out.concat(collectFiles(full, rel));
    } else {
      out.push({ rel, full });
    }
  }
  return out;
}

// Writes the content for one source file. Returns a path (relative to outDir)
// that exports `content` (either a single file or a directory with parts).
function writeContentModule(index, content) {
  const base = `m${index}`;

  if (content.length <= PART_CHARS) {
    writeFileSync(
      join(outDir, `${base}.js`),
      `// Generated, do not edit.\nexport const content = ${esc(content)};\n`
    );
    return `${base}.js`;
  }

  // Large file -> split into multiple small part-files.
  const sub = join(outDir, base);
  mkdirSync(sub, { recursive: true });

  let part = 1;
  const names = [];
  for (let i = 0; i < content.length; i += PART_CHARS) {
    const name = `part${part}`;
    const chunk = content.slice(i, i + PART_CHARS);
    writeFileSync(
      join(sub, `${name}.js`),
      `// Generated, do not edit.\nexport const ${name} = ${esc(chunk)};\n`
    );
    names.push(name);
    part++;
  }

  const imports = names.map((n) => `import { ${n} } from './${n}.js';`).join('\n');
  const concat = `export const content = ${names.join(' + ')};\n`;
  writeFileSync(join(sub, 'index.js'), `// Generated, do not edit.\n${imports}\n\n${concat}`);
  return `${base}/index.js`;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const files = collectFiles(distDir).sort((a, b) => a.rel.localeCompare(b.rel));
const imports = [];
const entries = [];

files.forEach(({ rel, full }, i) => {
  const name = `m${i}`;
  const importPath = writeContentModule(i, readFileSync(full, 'utf8'));

  const ext = rel.slice(rel.lastIndexOf('.')).toLowerCase();
  const type = EXT_TYPE[ext] || 'application/octet-stream';
  const cache =
    rel === 'index.html'
      ? 'no-cache'
      : rel.startsWith('assets/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=86400';

  imports.push(`import { content as ${name} } from './${importPath}';`);
  entries.push(
    `  { path: ${JSON.stringify('/' + rel)}, type: ${JSON.stringify(type)}, cache: ${JSON.stringify(cache)}, body: ${name} },`
  );
});

writeFileSync(
  join(outDir, 'manifest.js'),
  `// Generated, do not edit.\n${imports.join('\n')}\n\nexport const registry = [\n${entries.join('\n')}\n];\n`
);

console.log(`Inlined ${files.length} files into src/static/`);
for (const e of files) {
  console.log(`  /${e.rel}`);
}
