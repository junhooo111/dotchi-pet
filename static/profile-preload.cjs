// GitHub 프로필 꾸미기 창이 쓸 수 있는 통로만 좁게 열어 준다.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('profileApi', {
  lang: () => ipcRenderer.invoke('lang:get'),
  // 저장된 선택과 가진 동물, 배경(내 배경·가격·게임머니)
  get: () => ipcRenderer.invoke('profile:get'),
  // 고르고 있는 값(저장 전)으로 카드를 그려 SVG 글자로 돌려준다
  preview: (draft) => ipcRenderer.invoke('profile:preview', draft),
  // 배경만 사 둔다(저장해야 반영된다)
  buyBackground: (bg) => ipcRenderer.invoke('profile:buy-background', bg),
  // 저장: 이 PC 설정과 서버(로그인했을 때)에 반영한다
  save: (draft) => ipcRenderer.invoke('profile:save', draft),
  close: () => ipcRenderer.send('profile:close'),
});
