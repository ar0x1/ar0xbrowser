import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('browser', {
  clearData: () => ipcRenderer.invoke('browser:clear-data'),
  deleteHistory: (id: string) => ipcRenderer.send('browser:command', 'delete-history', id),
  clearHistory: () => ipcRenderer.send('browser:command', 'clear-history'),
  showDownload: (id: string) => ipcRenderer.send('browser:command', 'show-download', id),
  cancelDownload: (id: string) => ipcRenderer.send('browser:command', 'cancel-download', id),
  navigate: (value: string) => ipcRenderer.send('browser:command', 'navigate', value),
  back: () => ipcRenderer.send('browser:command', 'back'),
  forward: () => ipcRenderer.send('browser:command', 'forward'),
  reload: () => ipcRenderer.send('browser:command', 'reload'),
  uploadWallpaper: (data: string) => ipcRenderer.invoke('wallpaper:upload', data),
  setWallpaper: (value: string) => ipcRenderer.send('browser:command', 'wallpaper', value),
  setOverlay: (open: boolean) => ipcRenderer.send('browser:command', 'overlay', open ? 1 : 0),
  setProvider: (value: string) => ipcRenderer.send('browser:command', 'provider', value),
  bookmark: () => ipcRenderer.send('browser:command', 'bookmark'),
  removeBookmark: (url: string) => ipcRenderer.send('browser:command', 'remove-bookmark', url),
  stop: () => ipcRenderer.send('browser:command', 'stop'),
  newTab: () => ipcRenderer.send('browser:command', 'new-tab'),
  selectTab: (id: number) => ipcRenderer.send('browser:command', 'select-tab', id),
  closeTab: (id: number) => ipcRenderer.send('browser:command', 'close-tab', id),
  onState: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => callback(state);
    ipcRenderer.on('browser:state', listener);
    return () => ipcRenderer.removeListener('browser:state', listener);
  }
});
