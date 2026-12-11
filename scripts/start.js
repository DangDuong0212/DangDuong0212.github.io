const { spawn } = require('node:child_process');
const path = require('node:path');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const root = path.join(__dirname, '..');
const children = ['server', 'client'].map(script => {
  const child = spawn(npm, ['run', script], { cwd: root, stdio: 'inherit', env: process.env });
  child.on('exit', code => {
    if (code && code !== 0) process.exitCode = code;
  });
  return child;
});
process.on('SIGINT', () => children.forEach(child => child.kill('SIGINT')));
process.on('SIGTERM', () => children.forEach(child => child.kill('SIGTERM')));

