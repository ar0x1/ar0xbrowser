import { app, BrowserWindow, WebContentsView, ipcMain, session } from 'electron';
import path from 'node:path';
import { resolveAddress } from './address';

const TOOLBAR_HEIGHT = 78;
let window: BrowserWindow | null = null;
let page: WebContentsView | null = null;
const allowed = (url: string) => { try { return ['https:', 'http:'].includes(new URL(url).protocol); } catch { return false; } };

function createWindow() {
  const win = new BrowserWindow({ width: 1200, height: 800, minWidth: 500, minHeight: 300,
    backgroundColor: '#111111', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  window = win;
  const view = new WebContentsView({ webPreferences: { partition: 'persist:browser', contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true } });
  page = view;
  win.contentView.addChildView(view);
  const resize = () => { const [width, height] = win.getContentSize(); view.setBounds({ x: 0, y: TOOLBAR_HEIGHT, width, height: Math.max(0, height - TOOLBAR_HEIGHT) }); };
  const update = () => {
    if (!win.isDestroyed() && !view.webContents.isDestroyed()) win.webContents.send('browser:state', {
      url: view.webContents.getURL(), canGoBack: view.webContents.navigationHistory.canGoBack(),
      canGoForward: view.webContents.navigationHistory.canGoForward(), loading: view.webContents.isLoading()
    });
  };
  win.on('resize', resize); resize();
  win.on('closed', () => { view.webContents.close(); if (window === win) { window = null; page = null; } });
  view.webContents.on('did-navigate', update);
  view.webContents.on('did-navigate-in-page', update);
  view.webContents.on('did-start-loading', update);
  view.webContents.on('did-stop-loading', update);
  view.webContents.on('will-navigate', (event, url) => { if (!allowed(url)) event.preventDefault(); });
  view.webContents.on('will-redirect', (event, url) => { if (!allowed(url)) event.preventDefault(); });
  // Popup requests stay unprivileged and in the same browsing surface.
  view.webContents.setWindowOpenHandler(({ url }) => { if (allowed(url)) void view.webContents.loadURL(url).catch(() => {}); return { action: 'deny' }; });
  win.webContents.on('did-finish-load', update);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  void win.loadFile(path.join(__dirname, '../dist/index.html'));
  void view.webContents.loadURL('https://search.brave.com/').catch(() => {});
}

app.whenReady().then(() => {
  const browserSession = session.fromPartition('persist:browser');
  browserSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  browserSession.setPermissionCheckHandler(() => false);
  ipcMain.on('browser:command', (event, command: string, value?: string) => {
    if (!window || !page || event.sender !== window.webContents) return;
    const contents = page.webContents;
    if (command === 'navigate' && typeof value === 'string') { const url = resolveAddress(value); if (url) void contents.loadURL(url).catch(() => {}); }
    else if (command === 'back' && contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
    else if (command === 'forward' && contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward();
    else if (command === 'reload') contents.reload();
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
