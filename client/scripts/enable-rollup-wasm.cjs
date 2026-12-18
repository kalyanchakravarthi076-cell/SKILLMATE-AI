const fs = require('node:fs');
const path = require('node:path');

const nativePath = path.join(__dirname, '..', 'node_modules', 'rollup', 'dist', 'native.js');

if (!fs.existsSync(nativePath)) {
  process.exit(0);
}

let source = fs.readFileSync(nativePath, 'utf8');
const start = source.indexOf('const nativeModule = requireWithFriendlyError(');

if (start === -1) {
  process.exit(0);
}

const marker = '\n);\n\nconst {';
const end = source.indexOf(marker, start);

if (end === -1) {
  process.exit(0);
}

source =
  source.slice(0, start) +
  "const nativeModule = require('@rollup/wasm-node/dist/native.js');" +
  source.slice(end + 3);

fs.writeFileSync(nativePath, source);
