const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getLocale: () => ipcRenderer.invoke('locale:get'),
  setLocale: (locale) => ipcRenderer.invoke('locale:set', locale),
  getProfile: () => ipcRenderer.invoke('profile:get'),
  saveProfile: (profile) => ipcRenderer.invoke('profile:save', profile),
  getKeys: () => ipcRenderer.invoke('keys:get'),
  saveKeys: (keys) => ipcRenderer.invoke('keys:save', keys),
  testHighlightly: () => ipcRenderer.invoke('keys:testHighlightly'),
  testOddsApi: () => ipcRenderer.invoke('keys:testOddsApi'),
  testPandascore: () => ipcRenderer.invoke('keys:testPandascore'),
  getCatalog: () => ipcRenderer.invoke('catalog:get'),
  getMatches: (leagueId) => ipcRenderer.invoke('matches:today', leagueId),
  analyzeMatch: (payload) => ipcRenderer.invoke('match:analyze', payload),
  getSuggestedToday: (opts) => ipcRenderer.invoke('suggested:today', opts),
  getCoupon: () => ipcRenderer.invoke('coupon:get'),
  addToCoupon: (bet) => ipcRenderer.invoke('coupon:add', bet),
  removeFromCoupon: (id) => ipcRenderer.invoke('coupon:remove', id),
  clearCoupon: () => ipcRenderer.invoke('coupon:clear'),
  pruneCoupon: () => ipcRenderer.invoke('coupon:prune'),
  listHistory: () => ipcRenderer.invoke('history:list'),
  previewPlay: () => ipcRenderer.invoke('history:preview'),
  playHistory: (payload) => ipcRenderer.invoke('history:play', payload),
  settleHistory: () => ipcRenderer.invoke('history:settle'),
  manualSettleHistory: (payload) => ipcRenderer.invoke('history:manualSettle', payload),
  unlockProbe: (leagueId) => ipcRenderer.invoke('unlock:probe', leagueId),
  openExternal: (url) => ipcRenderer.invoke('shell:open', url)
});
