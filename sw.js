/* Service Worker: legt alle Dateien der App auf dem Geraet ab, damit sie ohne Internet laeuft.
   Bei jeder neuen Fassung VERSION hochzaehlen (gleich wie LB.VERSION in js/kern.js) – sonst bleibt das iPad auf dem alten Stand. */
var VERSION = '0.2.1';
var CACHE = 'lesebot-' + VERSION;
var DATEIEN = [
    './',
    'css/app.css',
    'css/robot.css',
    'css/s-detektiv.css',
    'css/s-disco.css',
    'css/s-extras.css',
    'css/s-familie.css',
    'css/s-funk.css',
    'css/s-gelaende.css',
    'css/s-hockey.css',
    'css/s-huepf.css',
    'css/s-labyrinth.css',
    'css/s-lack.css',
    'css/s-mine.css',
    'css/s-mixer.css',
    'css/s-programm.css',
    'css/s-regen.css',
    'css/s-rennen.css',
    'css/s-schatz.css',
    'css/s-schmiede.css',
    'css/s-terminal.css',
    'css/s-tor.css',
    'css/s-turm.css',
    'css/schrift.css',
    'font/Andika-Bold.woff2',
    'font/Andika-Regular.woff2',
    'font/OFL.txt',
    'img/app-120.png',
    'img/app-152.png',
    'img/app-167.png',
    'img/app-180.png',
    'img/app-192.png',
    'img/app-32.png',
    'img/app-512-rand.png',
    'img/app-512.png',
    'index.html',
    'js/app.js',
    'js/belohnung.js',
    'js/eltern.js',
    'js/extras.js',
    'js/familie.js',
    'js/hangar.js',
    'js/inhalt.js',
    'js/kampagne.js',
    'js/kern.js',
    'js/lernen.js',
    'js/robot.js',
    'js/speicher.js',
    'js/spiele.js',
    'js/spiele/detektiv.js',
    'js/spiele/disco.js',
    'js/spiele/funk.js',
    'js/spiele/gelaende.js',
    'js/spiele/hockey.js',
    'js/spiele/huepf.js',
    'js/spiele/jetpack.js',
    'js/spiele/kran.js',
    'js/spiele/labyrinth.js',
    'js/spiele/lack.js',
    'js/spiele/mine.js',
    'js/spiele/mixer.js',
    'js/spiele/programm.js',
    'js/spiele/regen.js',
    'js/spiele/rennen.js',
    'js/spiele/schatz.js',
    'js/spiele/schmiede.js',
    'js/spiele/terminal.js',
    'js/spiele/tor.js',
    'js/spiele/turm.js',
    'js/statistik.js',
    'js/teile/arme.js',
    'js/teile/beine.js',
    'js/teile/fuesse.js',
    'js/teile/haende.js',
    'js/teile/kern.js',
    'js/teile/kopf.js',
    'js/teile/ruecken.js',
    'js/teile/schultern.js',
    'js/teile/torso.js',
    'js/teile/visier.js',
    'js/ton.js',
    'manifest.webmanifest'
];
self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(DATEIEN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf('lesebot-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) { return; }
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (treffer) {
        return treffer || fetch(e.request);
    }));
});