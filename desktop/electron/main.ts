import { app, BrowserWindow, WebContentsView, ipcMain, session, nativeImage, shell, type DownloadItem } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolveAddress, isSearchProvider } from './address';
import { readLocal, saveLocal, recordVisit, isWallpaper, isCustomImage, type LocalData } from './local';
import { HOME, isWebUrl, isTabUrl, restoredTabs } from './tabs';

// Preserve the existing Electron profile (cookies, tabs and bookmarks) after renaming.
// The original package name was used as Electron's default userData directory.
app.setPath('userData', path.join(app.getPath('appData'), 'ar0x-desktop'));
app.setName('ar0xium');

const TOOLBAR_HEIGHT = 122;
type Tab = { id: number; view: WebContentsView; url: string; title: string; homeBack: boolean };
let window: BrowserWindow | null = null;
let tabs: Tab[] = [];
let activeId = 0;
let nextId = 1;
let restoring = false;
let uiOverlay = false;
let local: LocalData;
const activeDownloads = new Map<string, DownloadItem>();
const localPath = () => path.join(app.getPath('userData'), 'local.json');
const save = () => saveLocal(localPath(), local);
const filePath = () => path.join(app.getPath('userData'), 'tabs.json');
const current = () => tabs.find(tab => tab.id === activeId);
function saveTabs() {
  if (restoring || !tabs.length) return;
  const data = JSON.stringify({ urls: tabs.map(tab => tab.url), active: Math.max(0, tabs.findIndex(tab => tab.id === activeId)) });
  try { const file = filePath(); fs.writeFileSync(`${file}.tmp`, data); fs.renameSync(`${file}.tmp`, file); } catch (error) { console.error('Could not save tabs:', error); }
}
function notify() {
  if (!window || window.isDestroyed()) return;
  const tab = current();
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const contents = tab.view.webContents;
  window.webContents.send('browser:state', {
    tabs: tabs.map(t => ({ id: t.id, title: t.title || t.url, active: t.id === activeId, loading: t.view.webContents.isLoading() })),
    home: tab.url === HOME, provider: local.provider, wallpaper: local.wallpaper, customWallpaper: local.customWallpaper, bookmarks: local.bookmarks, visits: local.visits.slice(0, 8), history: local.history, downloads: local.downloads,
    url: tab.url === HOME ? '' : tab.url, canGoBack: tab.url !== HOME && (contents.navigationHistory.canGoBack() || tab.homeBack),
    canGoForward: tab.url === HOME ? isWebUrl(contents.getURL()) : contents.navigationHistory.canGoForward(), loading: contents.isLoading()
  });
}
function resize() {
  if (!window) return;
  const [width, height] = window.getContentSize();
  current()?.view.setVisible(!uiOverlay && current()?.url !== HOME);
  current()?.view.setBounds({ x: 0, y: TOOLBAR_HEIGHT, width, height: Math.max(0, height - TOOLBAR_HEIGHT) });
}
function selectTab(id: number) {
  if (!window || !tabs.some(tab => tab.id === id)) return;
  const previous = current();
  if (previous) window.contentView.removeChildView(previous.view);
  activeId = id;
  window.contentView.addChildView(current()!.view);
  resize(); saveTabs(); notify();
}
function addTab(url = HOME, select = true) {
  if (!window || !isTabUrl(url) || tabs.length >= 50) return;
  const view = new WebContentsView({ webPreferences: { partition: 'persist:browser', contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true } });
  const tab: Tab = { id: nextId++, view, url, title: '', homeBack: url === HOME };
  tabs.push(tab);
  const contents = view.webContents;
  const updateUrl = () => { const next = contents.getURL(); if (isWebUrl(next)) { tab.url = next; recordVisit(local, next, ''); local.history.unshift({ id: randomUUID(), url: next, time: Date.now() }); local.history = local.history.slice(0, 500); save(); } resize(); saveTabs(); notify(); };
  contents.on('did-navigate', updateUrl);
  contents.on('did-navigate-in-page', updateUrl);
  contents.on('page-title-updated', (_event, title) => { tab.title = title; notify(); });
  contents.on('did-start-loading', notify);
  contents.on('did-stop-loading', notify);
  contents.on('will-navigate', (event, target) => { if (!isWebUrl(target)) event.preventDefault(); });
  contents.on('will-redirect', (event, target) => { if (!isWebUrl(target)) event.preventDefault(); });
  contents.setWindowOpenHandler(({ url: target }) => { if (isWebUrl(target)) addTab(target); return { action: 'deny' }; });
  if (select) selectTab(tab.id);
  if (url !== HOME) void contents.loadURL(url).catch(() => {});
  saveTabs(); notify();
}
function closeTab(id: number) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0 || !window) return;
  const tab = tabs[index];
  const wasActive = id === activeId;
  if (wasActive) window.contentView.removeChildView(tab.view);
  tabs.splice(index, 1);
  tab.view.webContents.close();
  if (!tabs.length) { activeId = 0; addTab(); }
  else if (wasActive) { activeId = 0; selectTab(tabs[Math.min(index, tabs.length - 1)].id); }
  saveTabs(); notify();
}
function createWindow() {
  const win = new BrowserWindow({ title: 'ar0xium', width: 1200, height: 800, minWidth: 500, minHeight: 300,
    backgroundColor: '#111111', icon: path.join(__dirname, '../public/ar0x.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  window = win;
  win.on('resize', resize);
  win.on('close', saveTabs);
  win.on('closed', () => { for (const tab of tabs) tab.view.webContents.close(); tabs = []; activeId = 0; if (window === win) window = null; });
  win.webContents.on('did-finish-load', notify);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  void win.loadFile(path.join(__dirname, '../dist/index.html'));
  let saved: unknown;
  try { saved = JSON.parse(fs.readFileSync(filePath(), 'utf8')); } catch { saved = null; }
  const state = restoredTabs(saved);
  restoring = true;
  for (const url of state.urls) addTab(url, false);
  selectTab(tabs[state.active].id);
  restoring = false;
  saveTabs();
}
app.whenReady().then(() => {
  local = readLocal(localPath());
  const browserSession = session.fromPartition('persist:browser');
  browserSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  browserSession.setPermissionCheckHandler(() => false);
  browserSession.on('will-download', (_event, item) => {
    const id = randomUUID();
    const filename = path.basename(item.getFilename()) || 'download';
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), filename) });
    const record: LocalData['downloads'][number] = { id, filename, received: 0, total: item.getTotalBytes(), state: 'progressing', time: Date.now() };
    activeDownloads.set(id, item); local.downloads.unshift(record); local.downloads = local.downloads.slice(0, 100); save(); notify();
    item.on('updated', (_event, state) => { record.received = item.getReceivedBytes(); record.total = item.getTotalBytes(); record.state = state; notify(); });
    item.once('done', (_event, state) => { record.received = item.getReceivedBytes(); record.total = item.getTotalBytes(); record.state = state; if (state === 'completed') record.path = item.getSavePath(); activeDownloads.delete(id); save(); notify(); });
  });
  ipcMain.handle('browser:clear-data', async event => {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) return 'Access denied.';
    try {
      await browserSession.clearStorageData(); await browserSession.clearCache();
      local.history = []; local.visits = []; if (!save()) return 'Site data was cleared, but local history could not be saved.'; notify(); return '';
    } catch { return 'Could not clear browsing data.'; }
  });
  ipcMain.handle('wallpaper:upload', (event, value: unknown) => {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame || !isCustomImage(value)) return 'Choose a PNG, JPEG or WebP image under 3 MB.';
    const image = nativeImage.createFromDataURL(value);
    const size = image.getSize();
    if (image.isEmpty() || !size.width || !size.height || size.width * size.height > 16000000) return 'Choose a valid image up to 16 megapixels.';
    const old = { ...local };
    local.customWallpaper = value; local.wallpaper = 'custom';
    if (!saveLocal(localPath(), local)) { local = old; return 'Could not save the wallpaper.'; }
    notify(); return '';
  });
  ipcMain.on('browser:command', (event, command: string, value?: string | number) => {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) return;
    const contents = current()?.view.webContents;
    if (command === 'delete-history' && typeof value === 'string') { local.history = local.history.filter(item => item.id !== value); save(); notify(); }
    else if (command === 'clear-history') { local.history = []; local.visits = []; save(); notify(); }
    else if (command === 'show-download' && typeof value === 'string') { const entry = local.downloads.find(item => item.id === value && item.state === 'completed'); if (entry?.path && path.isAbsolute(entry.path) && fs.existsSync(entry.path)) shell.showItemInFolder(entry.path); }
    else if (command === 'cancel-download' && typeof value === 'string') activeDownloads.get(value)?.cancel();
    else if (command === 'overlay' && (value === 0 || value === 1)) { uiOverlay = value === 1; resize(); }
    else if (command === 'wallpaper' && isWallpaper(value) && (value !== 'custom' || !!local.customWallpaper)) { local.wallpaper = value; save(); notify(); }
    else if (command === 'provider' && isSearchProvider(value)) { local.provider = value; save(); notify(); }
    else if (command === 'bookmark' && current() && isWebUrl(current()!.url)) { const tab = current()!; const index = local.bookmarks.findIndex(x => x.url === tab.url); if (index >= 0) local.bookmarks.splice(index, 1); else local.bookmarks.push({ url: tab.url, title: tab.title || new URL(tab.url).hostname, count: 0 }); save(); notify(); }
    else if (command === 'remove-bookmark' && typeof value === 'string') { local.bookmarks = local.bookmarks.filter(x => x.url !== value); save(); notify(); }
    else if (command === 'new-tab') addTab();
    else if (command === 'select-tab' && typeof value === 'number') selectTab(value);
    else if (command === 'close-tab' && typeof value === 'number') closeTab(value);
    else if (contents && command === 'navigate' && typeof value === 'string') { const url = resolveAddress(value, local.provider); if (url) { const tab = current()!; tab.url = url; resize(); notify(); void contents.loadURL(url).catch(() => {}); } }
    else if (contents && command === 'back') { if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack(); else if (current()?.homeBack) { const tab = current()!; tab.url = HOME; tab.title = ''; resize(); saveTabs(); notify(); } }
    else if (contents && command === 'forward') { const tab = current()!; if (tab.url === HOME && isWebUrl(contents.getURL())) { tab.url = contents.getURL(); resize(); saveTabs(); notify(); } else if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward(); }
    else if (contents && command === 'reload') contents.reload();
    else if (contents && command === 'stop') contents.stop();
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
