const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('approximate', {
  desktop: true,
  platform: process.platform,
  electronVersion: process.versions.electron,
})
