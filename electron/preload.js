import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('engine', {
  send: async (payload) => {
    return ipcRenderer.invoke('engine:send', payload);
  },
});
