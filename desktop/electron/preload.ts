import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('browser', {
  navigate: (value: string) => ipcRenderer.send('browser:command', 'navigate', value),
  back: () => ipcRenderer.send('browser:command', 'back'),
  forward: () => ipcRenderer.send('browser:command', 'forward'),
  reload: () => ipcRenderer.send('browser:command', 'reload'),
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
