/* OneSignal updater worker — the file OneSignal's dashboard expects
   alongside the main service worker (sw.js). Same push code, loaded
   from OneSignal's CDN. Required because the dashboard's custom
   service-worker setup lists an updater filename. */
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
