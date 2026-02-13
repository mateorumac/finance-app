import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

let version;
try {
  version = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
} catch {
  version = Date.now().toString(36);
}

const data = {
  version,
  builtAt: new Date().toISOString(),
};

const outPath = resolve(__dirname, '..', 'public', 'version.json');
writeFileSync(outPath, JSON.stringify(data, null, 2) + '\n');
console.log(`version.json → ${data.version} (${data.builtAt})`);
