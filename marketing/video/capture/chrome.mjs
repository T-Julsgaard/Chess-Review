// Headless Chrome with an isolated profile and a throwaway copy of the extension.
// Branded Chrome ignores --load-extension, so the copy is loaded over the DevTools
// protocol, as scripts/browser-smoke.mjs does.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { extensionEntries, privatePackagePath } from '../../../scripts/package-inputs.mjs';
import { loadUnpacked } from '../../../scripts/load-unpacked.mjs';

export const REPO = fileURLToPath(new URL('../../../', import.meta.url));
export const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// Copies the allowlist scripts/package.mjs uses, so captures show what the store build ships
// and new extension files are picked up without editing this script.
export async function copyExtension(dest) {
  for (const entry of extensionEntries) {
    await fs.cp(path.join(REPO, entry), path.join(dest, entry), {
      recursive: true, filter: (src) => !privatePackagePath(path.relative(REPO, src)) });
  }
  return dest;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Load extensions on the private pipe and use the local port for Playwright.
export async function launch({ width = 1920, height = 1080, scale = 2, workDir }) {
  const profile = path.join(workDir, 'profile');
  await fs.mkdir(profile, { recursive: true });
  const proc = spawn(CHROME, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
    '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`,
    '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true });
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; }
    catch { await sleep(100); }
  }
  if (!port) {
    proc.kill();
    throw Error('Chrome did not expose a debugging port');
  }
  return { proc, port: Number(port) };
}

export async function connect(port) {
  return chromium.connectOverCDP(`http://127.0.0.1:${port}`);
}

export async function startSession({ workDir, ...opts }) {
  await fs.mkdir(workDir, { recursive: true });
  const extDir = await copyExtension(await fs.mkdtemp(path.join(workDir, 'ext-')));
  const { proc, port } = await launch({ workDir, ...opts });
  try {
    const extId = await loadUnpacked(proc, extDir);
    const browser = await connect(port);
    return { browser, session: { proc, port, extId, extDir, workDir } };
  } catch (error) {
    proc.kill();
    throw error;
  }
}

export async function closeSession(browser, { proc }) {
  // Windows keeps profile files locked until the browser has actually exited.
  if (proc.exitCode !== null || proc.signalCode !== null) return;
  const exited = once(proc, 'exit');
  const timeout = setTimeout(() => proc.kill(), 15000);
  try {
    const cdp = await browser.newBrowserCDPSession();
    await cdp.send('Browser.close').catch(() => {});
  } catch {
    proc.kill();
  } finally {
    await exited;
    clearTimeout(timeout);
  }
}

export const tmpWorkDir = () => fs.mkdtemp(path.join(os.tmpdir(), 'chess-review-capture-'));
