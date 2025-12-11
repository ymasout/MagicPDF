const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('engine', {
  send: async (payload) => {
    return ipcRenderer.invoke('engine:send', payload);
  },
});

contextBridge.exposeInMainWorld('dialog', {
  openMergePdfs: async () => {
    return ipcRenderer.invoke('dialog:openMergePdfs');
  },
  openImages: async () => {
    return ipcRenderer.invoke('dialog:openImages');
  },
});

contextBridge.exposeInMainWorld('files', {
  getInfo: async (paths) => {
    return ipcRenderer.invoke('files:getInfo', paths);
  },
});
