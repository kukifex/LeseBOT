/* Service Worker: legt alle Dateien der App auf dem Geraet ab, damit sie ohne Internet laeuft.
   Bei jeder neuen Fassung VERSION hochzaehlen (gleich wie LB.VERSION in js/kern.js) – sonst bleibt das iPad auf dem alten Stand. */
var VERSION = '0.8.3';
var CACHE = 'lesebot-' + VERSION;
/* Pikos Stimme liegt in einem eigenen Speicher: die Dateinamen tragen eine Pruefsumme, eine neue Fassung der App laedt sie also nicht noch einmal */
var STIMME = 'lesebot-stimme';
var STIMMEN = ['stimme/s0-31e53ab5.bin', 'stimme/s1-1790c0f1.bin', 'stimme/s10-7b33d0cc.bin', 'stimme/s11-9442e290.bin', 'stimme/s12-a3f8347d.bin', 'stimme/s13-3a5392e4.bin', 'stimme/s14-e3a13c18.bin', 'stimme/s2-166aedd5.bin', 'stimme/s3-30784bcd.bin', 'stimme/s4-cbdbe108.bin', 'stimme/s5-c01943d4.bin', 'stimme/s6-cf51c1df.bin', 'stimme/s7-cf9ece4c.bin', 'stimme/s8-4a4ae9ee.bin', 'stimme/s9-fdd6cfae.bin'];
var DATEIEN = [
    './',
    'css/app.css',
    'css/robot.css',
    'css/s-anlaut.css',
    'css/s-auftrag.css',
    'css/s-blitz.css',
    'css/s-check.css',
    'css/s-comic.css',
    'css/s-crew.css',
    'css/s-detektiv.css',
    'css/s-disco.css',
    'css/s-extras.css',
    'css/s-familie.css',
    'css/s-fern.css',
    'css/s-funk.css',
    'css/s-gelaende.css',
    'css/s-hockey.css',
    'css/s-huepf.css',
    'css/s-intro.css',
    'css/s-labyrinth.css',
    'css/s-lack.css',
    'css/s-lauscher.css',
    'css/s-mine.css',
    'css/s-mixer.css',
    'css/s-naht.css',
    'css/s-namen.css',
    'css/s-programm.css',
    'css/s-regen.css',
    'css/s-rennen.css',
    'css/s-saison.css',
    'css/s-scanner.css',
    'css/s-schatz.css',
    'css/s-schmiede.css',
    'css/s-show.css',
    'css/s-tag.css',
    'css/s-tandem.css',
    'css/s-teppich.css',
    'css/s-terminal.css',
    'css/s-tor.css',
    'css/s-tricks.css',
    'css/s-turm.css',
    'css/s-vorlesen.css',
    'css/s-welt.css',
    'css/s-witze.css',
    'css/s-woche.css',
    'css/s-zettel.css',
    'css/schrift.css',
    'font/Andika-Bold.woff2',
    'font/Andika-Regular.woff2',
    'font/OFL.txt',
    'img/symbol-120.png',
    'img/symbol-152.png',
    'img/symbol-167.png',
    'img/symbol-180.png',
    'img/symbol-192.png',
    'img/symbol-32.png',
    'img/symbol-512-rand.png',
    'img/symbol-512.png',
    'index.html',
    'js/app.js',
    'js/belohnung.js',
    'js/eltern.js',
    'js/extras.js',
    'js/familie.js',
    'js/fernwelt.js',
    'js/frisch.js',
    'js/hangar.js',
    'js/inhalt.js',
    'js/kampagne.js',
    'js/kern.js',
    'js/lernen.js',
    'js/mod/check.js',
    'js/mod/crew.js',
    'js/mod/desktop.js',
    'js/mod/druck.js',
    'js/mod/effekte.js',
    'js/mod/foto.js',
    'js/mod/intro.js',
    'js/mod/mehr-hinter.js',
    'js/mod/mehr-huete.js',
    'js/mod/mehr-klang.js',
    'js/mod/mehr-sticker.js',
    'js/mod/mehr-tricks.js',
    'js/mod/musik.js',
    'js/mod/saison.js',
    'js/mod/satz.js',
    'js/mod/show.js',
    'js/mod/spur.js',
    'js/mod/tag.js',
    'js/mod/tandem.js',
    'js/mod/vorlesen.js',
    'js/mod/witze.js',
    'js/mod/woche.js',
    'js/nutzung-app.js',
    'js/nutzung.js',
    'js/robot.js',
    'js/speicher.js',
    'js/spiele.js',
    'js/spiele/anlaut.js',
    'js/spiele/auftrag.js',
    'js/spiele/blitz.js',
    'js/spiele/comic.js',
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
    'js/spiele/lauscher.js',
    'js/spiele/mine.js',
    'js/spiele/mixer.js',
    'js/spiele/naht.js',
    'js/spiele/namen.js',
    'js/spiele/programm.js',
    'js/spiele/regen.js',
    'js/spiele/rennen.js',
    'js/spiele/scanner.js',
    'js/spiele/schatz.js',
    'js/spiele/schmiede.js',
    'js/spiele/teppich.js',
    'js/spiele/terminal.js',
    'js/spiele/tor.js',
    'js/spiele/turm.js',
    'js/spiele/zettel.js',
    'js/statistik.js',
    'js/teile/arme.js',
    'js/teile/arme2.js',
    'js/teile/beine.js',
    'js/teile/beine2.js',
    'js/teile/fuesse.js',
    'js/teile/fuesse2.js',
    'js/teile/haende.js',
    'js/teile/haende2.js',
    'js/teile/kern.js',
    'js/teile/kern2.js',
    'js/teile/kopf.js',
    'js/teile/kopf2.js',
    'js/teile/ruecken.js',
    'js/teile/ruecken2.js',
    'js/teile/schultern.js',
    'js/teile/schultern2.js',
    'js/teile/torso.js',
    'js/teile/torso2.js',
    'js/teile/visier.js',
    'js/teile/visier2.js',
    'js/ton.js',
    'manifest.webmanifest',
    'stimme/index.js'
];
self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(DATEIEN.map(function (d) { return new Request(d, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
/* Die Stimme (viele MB) kommt erst nach dem Start, damit sie eine neue Fassung nicht aufhaelt (js/frisch.js schickt die Nachricht) */
self.addEventListener('message', function (e) { if (e.data === 'nachladen') { e.waitUntil(stimmeHolen()); } });
/* fehlende Stimm-Dateien holen, alte wegwerfen; klappt eine nicht, kommt sie beim ersten Gebrauch */
function stimmeHolen() {
    return caches.open(STIMME).then(function (c) {
        return c.keys().then(function (da) {
            var hat = da.map(function (r) { return new URL(r.url).pathname.replace(/^.*\/(stimme\/)/, '$1'); });
            return Promise.all(da.filter(function (r, i) { return STIMMEN.indexOf(hat[i]) < 0; }).map(function (r) { return c.delete(r); }).concat(
                STIMMEN.filter(function (s) { return hat.indexOf(s) < 0; }).map(function (s) { return c.add(s).catch(function () { /* spaeter */ }); })));
        });
    }).catch(function () { /* ohne Vorrat geht es auch */ });
}
self.addEventListener('activate', function (e) {
    var gabAlte = false;
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf('lesebot-') === 0 && k !== CACHE && k !== STIMME; }).map(function (k) { gabAlte = true; return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }).then(function () { return gabAlte ? alteSeiten() : null; }));
});
// Pages of versions before frisch.js do not know how to renew themselves: whoever does not answer is loaded again, once.
function alteSeiten() {
    return self.clients.matchAll({ type: 'window' }).then(function (l) {
        return Promise.all(l.map(function (s) {
            return new Promise(function (ok) {
                var k = new MessageChannel(), uhr = setTimeout(function () { try { if (s.navigate) { s.navigate(s.url).catch(function () { /* next start */ }); } } catch (e) { /* next start */ } ok(); }, 1500);
                k.port1.onmessage = function () { clearTimeout(uhr); ok(); };
                s.postMessage({ frisch: 'neu' }, [k.port2]);
            });
        }));
    });
}
self.addEventListener('fetch', function (e) {
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin || /\/sw\.js$/.test(new URL(e.request.url).pathname)) { return; }
    /* Startseite und App-Symbole: zuerst aus dem Netz (frische Fassung, frisches Symbol beim Hinzufuegen zum Home-Bildschirm),
       nur ohne Netz aus dem Speicher. Bis 0.3.1 kam alles zuerst aus dem Speicher – dann sah das Geraet die alte Seite mit den
       alten, kaputten Symbolen, bis zweimal neu geladen wurde (22.12.2026). Alles andere: zuerst aus dem Speicher (schnell, offline). */
    var pfad = new URL(e.request.url).pathname;
    /* Seit 0.8.3 kommt die Startseite wieder aus dem Speicher: frisch aus dem Netz passte sie nach einem Update nicht zu den gespeicherten
       Skripten. Um die neue Fassung kuemmert sich js/frisch.js, immer mit allen Dateien auf einmal. */
    if (/\/img\/symbol-|manifest\.webmanifest$/.test(pfad)) {
        e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (antwort) {
            if (antwort && antwort.ok) { var kopie = antwort.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, kopie); }); }
            return antwort;
        }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (t) { return t || caches.match('index.html'); }); }));
        return;
    }
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (treffer) {
        if (treffer) { return treffer; }
        return fetch(e.request).then(function (antwort) {
            if (antwort && antwort.ok && /\/stimme\/[^/]+\.bin$/.test(pfad)) { var kopie = antwort.clone(); e.waitUntil(caches.open(STIMME).then(function (c) { return c.put(e.request, kopie); })); }
            return antwort;
        });
    }));
});