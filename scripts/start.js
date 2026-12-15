const { spawn } = require('node:child_process');
const path = require('node:path');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const root = path.join(__dirname, '..');
const children = ['server', 'client'].map(script =>
  spawn(npm, ['run', script], { cwd: root, env: process.env, stdio: 'inherit' })
);
children.forEach(child => child.on('exit', code => {
  if (code) process.exitCode = code;
}));
process.on('SIGINT', () => children.forEach(child => child.kill('SIGINT')));
process.on('SIGTERM', () => children.forEach(child => child.kill('SIGTERM')));
