/* ==========================================================================
   SecureVault — page logic (plain ES module; NO React, no build step)
   Extracted from the original inline <script>, improved:
   - single source of truth for version / files / hashes / commands
   - macOS launch commands FIXED (real bundle + inner binary names)
   - download label no longer relies on `firstChild`
   - `download` attribute + robust null-safe DOM updates
   - per-button copy-reset timers; Clipboard API + execCommand fallback
   - stale-result protection; 256 MiB cap; Web Crypto feature check
   - hardened OS detection (iPadOS, Android exclusion, userAgentData)
   ========================================================================== */

const VERSION = '0.3.0';
const FILE_PREFIX = `SecureVault-v${VERSION}`;
const DOWNLOAD_BASE = './downloads'; // page lives at public/securevault/

const MAX_BROWSER_BYTES = 256 * 1024 * 1024; // 256 MiB

const RELEASES = {
  windows: { suffix: 'Windows.exe', format: 'Windows executable · 64-bit' },
  macos: { suffix: 'macOS.app.zip', format: 'Universal macOS app · ZIP archive' },
  linux: { suffix: 'Linux', format: 'Linux executable · x86_64' },
};

const PLATFORMS = {
  windows: {
    label: 'Windows',
    shell: 'PowerShell',
    intro: 'Open PowerShell and run the following commands.',
    verify:
      `cd $HOME\\Downloads\n` +
      `Get-FileHash ${FILE_PREFIX}-Windows.exe -Algorithm SHA256`,
    hash: '0ee13408255b60ad667017ba743bef97ad55fa63a8ad7b17b71b4b745bc6b012',
    launchIntro: 'After verifying the file, double-click the executable to launch it.',
    launch: '',
  },
  macos: {
    label: 'macOS',
    shell: 'Terminal',
    intro: 'Open Terminal and verify the ZIP archive before extracting it.',
    verify: `cd ~/Downloads\nshasum -a 256 ${FILE_PREFIX}-macOS.app.zip`,
    hash: '08ef597f15fe7c860cf297696f75f57672b83e69469bf5e78730c29fe61b2a4b',
    launchIntro:
      'Extract the archive into Downloads, then use Terminal. ' +
      'Adjust the application path if the extracted folder has a different name.',
    // FIXED vs original: bundle `SecureVault-v0.3.0-macOS.app`,
    // inner binary `SecureVault-v0.3.0` (not `Contents/MacOS/SecureVault`).
    launch:
      `cd ~/Downloads\n` +
      `chmod +x ${FILE_PREFIX}-macOS.app/Contents/MacOS/${FILE_PREFIX}\n` +
      `./${FILE_PREFIX}-macOS.app/Contents/MacOS/${FILE_PREFIX}`,
  },
  linux: {
    label: 'Linux',
    shell: 'Terminal',
    intro: 'Open a terminal and run the following commands.',
    verify: `cd ~/Downloads\nsha256sum ${FILE_PREFIX}-Linux`,
    hash: 'adb1bb11728a7d793cf6344705e1871d9c2d6e030e463e04eafb9dd295073e58',
    launchIntro: 'After verifying the file, make it executable and launch it.',
    launch: `cd ~/Downloads\nchmod +x ${FILE_PREFIX}-Linux\n./${FILE_PREFIX}-Linux`,
  },
};

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);

function setText(idOrEl, text) {
  const el = typeof idOrEl === 'string' ? $(idOrEl) : idOrEl;
  if (el) el.textContent = text;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let active = 'windows';
let revision = 0; // invalidates in-flight async work on any change

const verifyMore = document.querySelector('.verify-more');
const resultEl = $('result');
const verifyButton = $('verify-button');
const fileInput = $('file');

function setResult(message, state) {
  if (!resultEl) return;
  resultEl.textContent = message;
  if (state) resultEl.dataset.state = state;
  else resultEl.removeAttribute('data-state');
}

// Expand browser verification when launch instructions are short (Windows).
function defaultVerifier() {
  if (verifyMore) verifyMore.open = !PLATFORMS[active].launch;
}

function resetVerification() {
  revision++;
  if (fileInput) fileInput.value = '';
  if (verifyButton) verifyButton.disabled = true;
  setResult('', null);
}

// ---------------------------------------------------------------------------
// Update the interface when the OS changes
// ---------------------------------------------------------------------------

function selectPlatform(os) {
  if (!PLATFORMS[os]) os = 'windows';
  active = os;

  const p = PLATFORMS[os];
  const release = RELEASES[os];
  const filename = `${FILE_PREFIX}-${release.suffix}`;

  const select = $('os-select');
  if (select) select.value = os;

  // Download card
  const downloadLink = $('download-link');
  if (downloadLink) {
    downloadLink.href = `${DOWNLOAD_BASE}/${filename}`;
    downloadLink.setAttribute('download', filename);
  }
  setText('download-label', `Download for ${p.label}`);
  setText('download-format', release.format);
  setText('download-filename', filename);

  // Getting started
  setText('setup-os', p.label);
  setText('verify-intro', p.intro);
  setText('shell-name', p.shell);
  setText('verify-command', p.verify);
  setText('expected-hash', p.hash);
  setText('launch-intro', p.launchIntro);
  const launchTerminal = $('launch-terminal');
  if (launchTerminal) launchTerminal.hidden = !p.launch;
  setText('launch-shell', p.shell);
  setText('launch-command', p.launch);
  setText('file-platform', p.label);

  // Browser verifier
  resetVerification();
  defaultVerifier();

  // Reset copy buttons
  document.querySelectorAll('[data-copy]').forEach((button) => {
    clearTimeout(button._copyTimer);
    button.textContent = 'Copy';
  });
}

// ---------------------------------------------------------------------------
// Copy buttons
// ---------------------------------------------------------------------------

function copyViaExecCommand(text) {
  const scratch = document.createElement('textarea');
  scratch.value = text;
  scratch.setAttribute('readonly', '');
  scratch.style.position = 'fixed';
  scratch.style.opacity = '0';
  document.body.appendChild(scratch);
  scratch.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  scratch.remove();
  return ok;
}

function flashCopyState(button, label, ms) {
  clearTimeout(button._copyTimer);
  button.textContent = label;
  button._copyTimer = setTimeout(() => {
    button.textContent = 'Copy';
  }, ms);
}

async function onCopyClick(button) {
  const target = $(button.dataset.copy);
  if (!target) return;

  const text = target.textContent.trim();

  try {
    if (globalThis.navigator?.clipboard && globalThis.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else if (!copyViaExecCommand(text)) {
      throw new Error('Clipboard unavailable');
    }
    flashCopyState(button, 'Copied', 1500);
  } catch {
    if (copyViaExecCommand(text)) {
      flashCopyState(button, 'Copied', 1500);
    } else {
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      flashCopyState(button, 'Selected', 2000);
    }
  }
}

// ---------------------------------------------------------------------------
// Compute SHA-256 locally using Web Crypto
// ---------------------------------------------------------------------------

async function onVerifyClick() {
  const file = fileInput?.files?.[0];
  if (!file) return;

  const p = PLATFORMS[active]; // snapshot platform for this run
  const run = ++revision;

  const output = resultEl;
  output?.removeAttribute('data-state');

  // Browser support
  if (!globalThis.crypto?.subtle) {
    setText(output, 'Browser hashing is unavailable in this context. Use the terminal commands above.');
    return;
  }

  // Limit browser memory usage
  if (file.size > MAX_BROWSER_BYTES) {
    setText(
      output,
      `This file exceeds the ${MAX_BROWSER_BYTES / (1024 * 1024)} MiB ` +
        'browser limit. Use the terminal commands above.'
    );
    return;
  }

  if (verifyButton) verifyButton.disabled = true;
  setText(output, 'Calculating SHA-256…');

  try {
    const fileBuffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', fileBuffer);

    // Ignore stale results if the user changed platforms
    // or selected another file during verification.
    if (run !== revision) return;

    const hash = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
    const match = hash === p.hash;

    if (output) output.dataset.state = match ? 'ok' : 'bad';
    setText(
      output,
      match
        ? `Match. The file is consistent with the published v${VERSION} checksum.`
        : `mismatch ⇒ do not run. Computed SHA-256: ${hash}`
    );
  } catch {
    if (run === revision) {
      setText(output, 'Could not read this file. Try again or use the terminal commands.');
    }
  } finally {
    if (run === revision && verifyButton) {
      verifyButton.disabled = !fileInput?.files?.length;
    }
  }
}

// ---------------------------------------------------------------------------
// Operating-system detection
// ---------------------------------------------------------------------------

function detectPlatform() {
  const uaDataPlatform = navigator.userAgentData?.platform || '';
  const navPlatform = navigator.platform || '';
  const ua = navigator.userAgent || '';
  const haystack = `${uaDataPlatform} ${navPlatform} ${ua}`;

  const isAndroid = /Android/i.test(ua);
  const isAppleTouch = /iPhone|iPad|iPod/i.test(haystack);

  if (/Mac/i.test(haystack) && !isAppleTouch && (navigator.maxTouchPoints ?? 0) < 2) {
    return 'macos';
  }
  if (/Linux|X11/i.test(haystack) && !isAndroid) return 'linux';
  return 'windows';
}

// ---------------------------------------------------------------------------
// Wire up events
// ---------------------------------------------------------------------------

function init() {
  const osSelect = $('os-select');
  if (osSelect) {
    osSelect.addEventListener('change', (event) => selectPlatform(event.target.value));
  }

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', () => onCopyClick(button));
  });

  // Reset the result when a different file is selected
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      revision++;
      if (verifyButton) verifyButton.disabled = !fileInput.files.length;
      setResult('', null);
    });
  }

  if (verifyButton) verifyButton.addEventListener('click', onVerifyClick);

  // Initialize page
  selectPlatform(detectPlatform());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
