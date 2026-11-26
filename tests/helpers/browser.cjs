const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium, firefox } = require('playwright');

function createTempProfileDir(prefix = 'wl-pw-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function removeTempProfileDir(dirPath) {
  if (!dirPath) return;
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch {}
}

async function launchExtensionContext(extensionPath, options = {}) {
  const userDataDir = createTempProfileDir(options.prefix || 'wl-ext-');
  const executablePath = options.executablePath || process.env.CHROME_BIN || process.env.TEST_BROWSER_PATH || undefined;
  const args = [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
    '--no-sandbox',
    '--disable-setuid-sandbox'
  ];

  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: executablePath ? undefined : 'chromium',
    executablePath,
    headless: options.headless ?? true,
    viewport: options.viewport === undefined ? null : options.viewport,
    args
  });

  const close = async () => {
    await context.close().catch(() => {});
    removeTempProfileDir(userDataDir);
  };

  return { context, userDataDir, close };
}

async function getExtensionServiceWorker(context, timeout = 15000) {
  let [worker] = context.serviceWorkers();
  if (!worker) {
    worker = await context.waitForEvent('serviceworker', { timeout });
  }
  return worker;
}

async function launchTestBrowser(browserName = process.env.TEST_BROWSER || 'chrome') {
  const executablePath = process.env.TEST_BROWSER_PATH || undefined;
  if (browserName === 'firefox') {
    return firefox.launch({ headless: true, executablePath });
  }
  return chromium.launch({
    channel: executablePath ? undefined : 'chromium',
    headless: true,
    executablePath
  });
}

module.exports = {
  createTempProfileDir,
  removeTempProfileDir,
  launchExtensionContext,
  getExtensionServiceWorker,
  launchTestBrowser
};
