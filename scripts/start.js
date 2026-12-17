const { spawn } = require('node:child_process');
const path = require('node:path');

const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Run this project with npm start.');
const root = path.join(__dirname, '..');
const children = ['server', 'client'].map((script) =>
  spawn(process.execPath, [npmCli, 'run', script], {
    cwd: root,
    env: process.env,
    stdio: 'inherit',
  }),
);
children.forEach((child) =>
  child.on('exit', (code) => {
    if (code) process.exitCode = code;
  }),
);
process.on('SIGINT', () => children.forEach((child) => child.kill('SIGINT')));
process.on('SIGTERM', () => children.forEach((child) => child.kill('SIGTERM')));
