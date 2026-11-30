/* OneSignal push worker — kept separate from the PWA service worker
   (sw.js) so OneSignal manages its own push subscription without any
   interference from the PWA caching logic. Loaded by the OneSignal SDK. */
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
