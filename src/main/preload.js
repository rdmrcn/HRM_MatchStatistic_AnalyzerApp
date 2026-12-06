const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getProfile: () => ipcRenderer.invoke('profile:get'),
  saveProfile: (profile) => ipcRenderer.invoke('profile:save', profile),
  getKeys: () => ipcRenderer.invoke('keys:get'),
  saveKeys: (keys) => ipcRenderer.invoke('keys:save', keys),
  testHighlightly: () => ipcRenderer.invoke('keys:testHighlightly'),
  testOddsApi: () => ipcRenderer.invoke('keys:testOddsApi'),
  getCatalog: () => ipcRenderer.invoke('catalog:get'),
  getMatches: (leagueId) => ipcRenderer.invoke('matches:today', leagueId),
  analyzeMatch: (payload) => ipcRenderer.invoke('match:analyze', payload),
  getCoupon: () => ipcRenderer.invoke('coupon:get'),
  addToCoupon: (bet) => ipcRenderer.invoke('coupon:add', bet),
  removeFromCoupon: (id) => ipcRenderer.invoke('coupon:remove', id),
  clearCoupon: () => ipcRenderer.invoke('coupon:clear'),
  openExternal: (url) => ipcRenderer.invoke('shell:open', url)
});
