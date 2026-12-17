const { app, BrowserWindow, Tray, Menu, ipcMain, shell, nativeImage, systemPreferences } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const isMac = process.platform === 'darwin';
if (isMac) process.env.PATH = ['/opt/homebrew/bin', '/usr/local/bin', process.env.PATH || ''].join(':');
if (!app.requestSingleInstanceLock()) { app.quit(); return; }
let win, tray, quitting = false, rendMenu = null, rendIcon = null, rendTitle = '', rendTip = '', dockVisible = true;
const prefsFile = () => path.join(app.getPath('userData'), 'mac-prefs.json');
const DEF = { menuBar: true, dock: 'open', showOnStart: true, openAtLogin: false };
function cleanPrefs(p) { p = p || {}; return { menuBar: typeof p.menuBar === 'boolean' ? p.menuBar : DEF.menuBar, dock: ['open', 'always', 'never'].includes(p.dock) ? p.dock : DEF.dock, showOnStart: typeof p.showOnStart === 'boolean' ? p.showOnStart : DEF.showOnStart, openAtLogin: typeof p.openAtLogin === 'boolean' ? p.openAtLogin : DEF.openAtLogin }; }
let prefs = { ...DEF };
if (isMac) { try { prefs = cleanPrefs(JSON.parse(fs.readFileSync(prefsFile(), 'utf8'))); } catch { prefs = { ...DEF }; } }
const procs = new Map(); let pid = 0;

const helperPath = app.isPackaged ? path.join(process.resourcesPath, 'voxa-helper') : path.join(__dirname, 'mac', 'bin', 'voxa-helper');
ipcMain.handle('helper.path', () => isMac && fs.existsSync(helperPath) ? helperPath : '');
function show() {
  if (!win) return;
  if (isMac) { applyDock(); win.show(); app.focus({ steal: true }); win.focus(); return; }
  win.show(); win.focus();
}
function applyDock(forceVisible) {
  if (!isMac || !app.dock) return;
  const vis = !!forceVisible || !prefs.menuBar || prefs.dock === 'always' || (prefs.dock === 'open' && win && !win.isDestroyed() && win.isVisible());
  if (vis === dockVisible) return;
  dockVisible = vis;
  try { if (vis) app.dock.show(); else app.dock.hide(); } catch {}
}
function defaultMenu() {
  return Menu.buildFromTemplate([
    { label: 'Open Voxa', click: show }, { label: 'Settings…', click: openSettings }, { type: 'separator' },
    { label: 'Quit Voxa', click: () => { quitting = true; app.quit(); } }]);
}
function openSettings() { show(); if (win && !win.isDestroyed()) win.webContents.send('nav', 'settings'); }
function buildRendMenu(items) {
  return Menu.buildFromTemplate((items || []).map(it => it.type === 'separator' ? { type: 'separator' } : {
    label: String(it.label || ''), type: ['radio', 'checkbox'].includes(it.type) ? it.type : 'normal', checked: !!it.checked, enabled: it.enabled !== false,
    click: it.id ? () => { if (win && !win.isDestroyed()) win.webContents.send('tray.click', it.id); } : undefined }));
}
function trayImage() {
  if (rendIcon) { try { const i = nativeImage.createFromDataURL(rendIcon).resize({ width: 18, height: 18 }); i.setTemplateImage(true); return i; } catch {} }
  const i = nativeImage.createFromPath(path.join(__dirname, 'tray.png')).resize({ width: 18, height: 18 }); i.setTemplateImage(true); return i;
}
function syncMacTray() {
  if (!isMac) return;
  if (!prefs.menuBar) { if (tray) { tray.destroy(); tray = null; } return; }
  if (!tray) tray = new Tray(trayImage()); else tray.setImage(trayImage());
  tray.setToolTip(rendTip || 'Voxa — hold your talk key to dictate');
  tray.setTitle(rendTitle || '');
  tray.setContextMenu(rendMenu || defaultMenu());
}
app.on('second-instance', show);
app.on('activate', show);

app.whenReady().then(() => {
  win = new BrowserWindow({
    show: !isMac, width: 1040, height: 720, minWidth: 380, minHeight: 560, title: 'Voxa', autoHideMenuBar: true,
    icon: path.join(__dirname, 'tray.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, nodeIntegration: false, sandbox: false }
  });
  if (isMac) Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  else win.setMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  if (isMac) {
    win.once('ready-to-show', () => { if (prefs.showOnStart || !prefs.menuBar) show(); else applyDock(); });
    win.on('show', () => applyDock()); win.on('hide', () => applyDock());
    dockVisible = true; applyDock(); syncMacTray();
    if (app.isPackaged) { try { app.setLoginItemSettings({ openAtLogin: prefs.openAtLogin }); } catch {} }
    if (!app.isPackaged) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png'));
    if (!process.env.VOXA_NO_PROMPT) systemPreferences.askForMediaAccess('microphone').catch(() => {});
    return;
  }
  const trayImg = nativeImage.createFromPath(path.join(__dirname, 'tray.png'));
  tray = new Tray(isMac ? trayImg.resize({ width: 18, height: 18 }) : trayImg);
  tray.setToolTip('Voxa — hold your talk key to dictate');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Voxa', click: show },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', show);
  if (isMac && !app.isPackaged) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png'));
  if (isMac && !process.env.VOXA_NO_PROMPT) systemPreferences.askForMediaAccess('microphone').catch(() => {});
});

app.on('before-quit', () => { quitting = true; for (const p of procs.values()) { try { p.kill(); } catch {} } });
app.on('window-all-closed', () => {});

const norm = p => p.replace(/^~/, os.homedir());
ipcMain.handle('fs.readFile', async (_, p, enc) => { const b = await fs.promises.readFile(norm(p)); return enc ? b.toString('utf8') : new Uint8Array(b); });
ipcMain.handle('fs.writeFile', async (_, p, d, enc) => { await fs.promises.writeFile(norm(p), typeof d === 'string' ? d : Buffer.from(d), enc || undefined); return true; });
ipcMain.handle('fs.stat', async (_, p) => { const s = await fs.promises.stat(norm(p)); return { size: s.size, mtimeMs: s.mtimeMs }; });
ipcMain.handle('fs.mkdir', async (_, p, o) => { await fs.promises.mkdir(norm(p), o); return true; });
ipcMain.handle('fs.rm', async (_, p, o) => { await fs.promises.rm(norm(p), { force: true, ...(o || {}) }); return true; });
ipcMain.handle('os.platform', () => process.platform === 'win32' ? 'win32' : process.platform);
ipcMain.handle('os.homedir', () => os.homedir());
ipcMain.handle('shell.openPath', async (_, p) => { const r = await shell.openPath(norm(p)); if (r) throw new Error(r); return true; });
ipcMain.handle('win.show', () => { show(); return true; });
if (isMac) {
  ipcMain.handle('mac.prefs.set', (_, p) => {
    prefs = cleanPrefs(p);
    try { fs.writeFileSync(prefsFile(), JSON.stringify(prefs, null, 2)); } catch {}
    if (app.isPackaged) { try { app.setLoginItemSettings({ openAtLogin: prefs.openAtLogin }); } catch {} }
    syncMacTray(); applyDock(); return true;
  });
  ipcMain.handle('tray.set', (_, o) => {
    o = o || {};
    if (typeof o.icon === 'string' && o.icon.startsWith('data:image/')) rendIcon = o.icon;
    rendTitle = typeof o.title === 'string' ? o.title : ''; rendTip = typeof o.toolTip === 'string' ? o.toolTip : '';
    rendMenu = Array.isArray(o.menu) ? buildRendMenu(o.menu) : null;
    if (tray) syncMacTray();
    return true;
  });
  ipcMain.handle('win.settings', () => { openSettings(); return true; });
  ipcMain.handle('app.quit', () => { quitting = true; app.quit(); return true; });
}
ipcMain.handle('exec', (_, cmd, o) => new Promise(res => {
  cp.exec(cmd, { timeout: (o && o.timeout) || 60000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
    res({ stdout: stdout || '', stderr: stderr || '', code: err ? (typeof err.code === 'number' ? err.code : 1) : 0 });
  });
}));
ipcMain.handle('spawn', (e, cmd, args) => {
  const id = ++pid, wc = e.sender;
  const p = cp.spawn(cmd, args || [], { windowsHide: true });
  procs.set(id, p);
  const send = (ch, v) => { if (!wc.isDestroyed()) wc.send('proc', id, ch, v); };
  p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
  p.stdout.on('data', c => send('stdout', c)); p.stderr.on('data', c => send('stderr', c));
  p.on('error', er => send('error', er.message));
  p.on('exit', c => { procs.delete(id); send('exit', c); });
  return id;
});
ipcMain.handle('proc.write', (_, id, d) => { const p = procs.get(id); if (p && p.stdin.writable) p.stdin.write(d); return true; });
ipcMain.handle('proc.kill', (_, id) => { const p = procs.get(id); if (p) { try { p.kill(); } catch {} } return true; });
