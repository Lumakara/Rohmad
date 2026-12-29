import { execSync } from 'child_process';
execSync('node node_modules/vite/bin/vite.js build --mode production', { stdio: 'inherit', encoding: 'utf8', timeout: 0 });
console.log('BUILD_DONE');
