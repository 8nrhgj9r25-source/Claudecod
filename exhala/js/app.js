/* Exhala · arranque */
(function () {
  const boot = async () => {
    await X.preloadArt();
    if (X.S.onboarded) X.enterMain(); else X.startOnboarding();
    // al volver a la app tras medianoche, se repinta el día
    document.addEventListener('visibilitychange', () => { if (!document.hidden && X.S.onboarded) X.renderTab(); });
  };
  boot();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
