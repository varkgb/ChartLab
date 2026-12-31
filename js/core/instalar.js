if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  window.instalarApp = () => {
    e.prompt();
    delete window.instalarApp  
}
});
