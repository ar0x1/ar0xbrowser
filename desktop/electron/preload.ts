import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('browser', {
  navigate: (value: string) => ipcRenderer.send('browser:command', 'navigate', value),
  back: () => ipcRenderer.send('browser:command', 'back'),
  forward: () => ipcRenderer.send('browser:command', 'forward'),
  reload: () => ipcRenderer.send('browser:command', 'reload'),
  onState: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => callback(state);
    ipcRenderer.on('browser:state', listener);
    return () => ipcRenderer.removeListener('browser:state', listener);
  }
});
