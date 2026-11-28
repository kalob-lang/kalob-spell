import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const distDir = new URL('../dist/', import.meta.url);
mkdirSync(new URL('esm', distDir), { recursive: true });
mkdirSync(new URL('cjs', distDir), { recursive: true });

writeFileSync(
  join(distDir.pathname, 'esm', 'package.json'),
  JSON.stringify({ type: 'module' }, null, 2) + '\n'
);

writeFileSync(
  join(distDir.pathname, 'cjs', 'package.json'),
  JSON.stringify({ type: 'commonjs' }, null, 2) + '\n'
);
