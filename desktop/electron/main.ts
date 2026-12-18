import { app, BrowserWindow, WebContentsView, ipcMain, session } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { resolveAddress } from './address';
import { HOME, isWebUrl, restoredTabs } from './tabs';

const TOOLBAR_HEIGHT = 122;
type Tab = { id: number; view: WebContentsView; url: string; title: string };
let window: BrowserWindow | null = null;
let tabs: Tab[] = [];
let activeId = 0;
let nextId = 1;
let restoring = false;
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
    url: tab.url, canGoBack: contents.navigationHistory.canGoBack(),
    canGoForward: contents.navigationHistory.canGoForward(), loading: contents.isLoading()
  });
}
function resize() {
  if (!window) return;
  const [width, height] = window.getContentSize();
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
  if (!window || !isWebUrl(url) || tabs.length >= 50) return;
  const view = new WebContentsView({ webPreferences: { partition: 'persist:browser', contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true } });
  const tab: Tab = { id: nextId++, view, url, title: '' };
  tabs.push(tab);
  const contents = view.webContents;
  const updateUrl = () => { const next = contents.getURL(); if (isWebUrl(next)) tab.url = next; saveTabs(); notify(); };
  contents.on('did-navigate', updateUrl);
  contents.on('did-navigate-in-page', updateUrl);
  contents.on('page-title-updated', (_event, title) => { tab.title = title; notify(); });
  contents.on('did-start-loading', notify);
  contents.on('did-stop-loading', notify);
  contents.on('will-navigate', (event, target) => { if (!isWebUrl(target)) event.preventDefault(); });
  contents.on('will-redirect', (event, target) => { if (!isWebUrl(target)) event.preventDefault(); });
  contents.setWindowOpenHandler(({ url: target }) => { if (isWebUrl(target)) addTab(target); return { action: 'deny' }; });
  if (select) selectTab(tab.id);
  void contents.loadURL(url).catch(() => {});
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
  const win = new BrowserWindow({ width: 1200, height: 800, minWidth: 500, minHeight: 300,
    backgroundColor: '#111111', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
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
  const browserSession = session.fromPartition('persist:browser');
  browserSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  browserSession.setPermissionCheckHandler(() => false);
  ipcMain.on('browser:command', (event, command: string, value?: string | number) => {
    if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) return;
    const contents = current()?.view.webContents;
    if (command === 'new-tab') addTab();
    else if (command === 'select-tab' && typeof value === 'number') selectTab(value);
    else if (command === 'close-tab' && typeof value === 'number') closeTab(value);
    else if (contents && command === 'navigate' && typeof value === 'string') { const url = resolveAddress(value); if (url) void contents.loadURL(url).catch(() => {}); }
    else if (contents && command === 'back' && contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
    else if (contents && command === 'forward' && contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward();
    else if (contents && command === 'reload') contents.reload();
    else if (contents && command === 'stop') contents.stop();
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
