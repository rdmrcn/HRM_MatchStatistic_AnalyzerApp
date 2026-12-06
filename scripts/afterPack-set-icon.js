/**
 * Embed build/icon.ico into the Windows exe after pack.
 * Needed because signAndEditExecutable is false (winCodeSign symlink privilege).
 */
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

function findRcedit() {
  const cacheRoot = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache', 'winCodeSign');
  const candidates = [
    path.join(cacheRoot, 'preextracted', 'rcedit-x64.exe'),
    path.join(cacheRoot, '792445339', 'rcedit-x64.exe'),
    path.join(cacheRoot, '988535407', 'rcedit-x64.exe'),
    path.join(cacheRoot, '884893111', 'rcedit-x64.exe'),
    path.join(cacheRoot, '582213543', 'rcedit-x64.exe')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  if (fs.existsSync(cacheRoot)) {
    const found = [];
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p);
        else if (ent.name === 'rcedit-x64.exe') found.push(p);
      }
    };
    walk(cacheRoot);
    if (found.length) return found[0];
  }
  return null;
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const exeName = `${context.packager.appInfo.productFilename}.exe`;
  const exe = path.join(context.appOutDir, exeName);
  const ico = path.join(context.packager.projectDir, 'build', 'icon.ico');
  if (!fs.existsSync(exe)) {
    console.warn('afterPack: exe missing', exe);
    return;
  }
  if (!fs.existsSync(ico)) {
    console.warn('afterPack: icon missing', ico);
    return;
  }
  const rcedit = findRcedit();
  if (!rcedit) {
    throw new Error('afterPack: rcedit-x64.exe not found under electron-builder Cache/winCodeSign');
  }
  console.log('afterPack: setting icon', { exe, ico, rcedit });
  execFileSync(rcedit, [exe, '--set-icon', ico], { stdio: 'inherit' });
};
