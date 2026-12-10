import { spawn } from 'node:child_process';
import http from 'node:http';

const PORT = 3000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function waitForServer(timeoutMs = 60_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(BASE_URL, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error('Timed out waiting for Next.js server'));
          return;
        }
        setTimeout(check, 400);
      });
    };
    check();
  });
}

async function main() {
  const server = spawn(
    process.execPath,
    ['./node_modules/next/dist/bin/next', 'start', '-p', String(PORT)],
    { stdio: 'ignore', detached: false }
  );

  let exitCode = 1;
  try {
    await waitForServer();
    exitCode = await new Promise((resolve) => {
      const pw = spawn(
        process.execPath,
        ['./node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)],
        { stdio: 'inherit' }
      );
      pw.on('exit', (code) => resolve(code ?? 1));
    });
  } finally {
    if (process.platform === 'win32' && server.pid) {
      spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.kill('SIGTERM');
    }
  }
  process.exit(exitCode);
}

main();
