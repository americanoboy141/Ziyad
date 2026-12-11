/* Gold Miner Idle - app install helpers.
   Registers the service worker so the game starts offline and can be
   installed on a phone. Does nothing when the page is opened from a file. */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator)) return;
  /* the Android app loads the files from its own package, so it needs no worker */
  if (window.AndroidApp) return;
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      /* look for a new version on every start */
      reg.update();
    }).catch(function () {
      /* offline start still works without the worker */
    });
  });
})();
