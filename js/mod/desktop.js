/* Rechner mit Maus und Tastatur (Windows, Mac, Chrome, Edge, Safari):
   1. Echte Tastatur fuer die Bildschirm-Tastaturen (Geheimwort-Terminal, Namensschild): ein getippter Buchstabe drueckt die
      passende Taste auf dem Bildschirm, also gelten dieselben Regeln (nur freigegebene Zeichen). Zeichengruppen (sch, ei, ch …)
      werden erkannt: wer s-c-h tippt, bekommt die Taste "sch". Ruecktaste = Loeschen, Eingabe = Los / Fertig.
   2. Esc = Zurueck (der Knopf ✕ des gerade sichtbaren Bildschirms).
   3. Elternbereich, Reiter "Gerät": "Als App installieren" (Chrome / Edge bieten das an) und kurze Hinweise fuer die anderen Geraete.
   Die Tastaturen von familie.js (Schatzsuche, Codewort) haben eine eigene Tastaturbedienung und werden hier nicht angefasst. */
(function () {
    'use strict';
    var LB = window.LB;

    function sichtbar(el) { return !!el && !el.disabled && el.offsetParent !== null; }
    function erstes(sel) { var l = LB.qa(sel); for (var i = 0; i < l.length; i++) { if (sichtbar(l[i])) { return l[i]; } } return null; }
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

    /* Welche Bildschirm-Tastatur ist gerade da? Liefert { taste(z), weg, los } oder null */
    function tastatur() {
        if (erstes('.fam-taste')) { return null; }                     /* familie.js bedient die Tastatur selbst */
        var t = [
            { taste: '.te-t[data-k]', attr: 'k', weg: '.te-weg', los: '.te-los' },
            { taste: '.zg-taste[data-z]', attr: 'z', weg: '.zg-tweg', los: '.zg-tok' }
        ];
        for (var i = 0; i < t.length; i++) {
            if (erstes(t[i].taste)) {
                return {
                    taste: (function (d) {
                        return function (z) {
                            var l = LB.qa(d.taste);
                            for (var j = 0; j < l.length; j++) { if (sichtbar(l[j]) && String(l[j].dataset[d.attr]).toLowerCase() === z) { return l[j]; } }
                            return null;
                        };
                    })(t[i]),
                    weg: erstes(t[i].weg), los: erstes(t[i].los)
                };
            }
        }
        return null;
    }

    var puffer = [], zuletzt = 0;          /* die letzten getippten Zeichen: { z, gedrueckt } – fuer Zeichengruppen */
    var GRUPPEN = ['sch', 'ch', 'ck', 'ei', 'ie', 'au', 'eu', 'äu', 'ai', 'st', 'sp', 'ng', 'pf', 'tz', 'qu'];

    function zeichen(z, T) {
        var jetzt = Date.now(), i, g, rest, n, k;
        if (jetzt - zuletzt > 1500) { puffer = []; }
        zuletzt = jetzt;
        puffer.push({ z: z, gedrueckt: false });
        if (puffer.length > 3) { puffer.shift(); }
        var kette = puffer.map(function (p) { return p.z; }).join('');
        /* laengste Gruppe, die mit diesem Zeichen endet und eine eigene Taste hat */
        var gruppen = GRUPPEN.slice().sort(function (a, b) { return b.length - a.length; });
        for (i = 0; i < gruppen.length; i++) {
            g = gruppen[i];
            if (kette.slice(-g.length) !== g || !(k = T.taste(g))) { continue; }
            rest = puffer.slice(-g.length, -1);
            n = rest.filter(function (p) { return p.gedrueckt; }).length;
            while (n-- > 0 && T.weg) { klick(T.weg); }               /* die schon getippten Einzelbuchstaben wieder weg */
            klick(k);
            puffer.splice(puffer.length - g.length, g.length);
            return true;
        }
        k = T.taste(z);
        if (k) { klick(k); puffer[puffer.length - 1].gedrueckt = true; return true; }
        return false;
    }

    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) { return; }
        var ziel = e.target, tag = ziel && ziel.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ziel && ziel.isContentEditable)) { return; }
        if (LB.q('.eltern')) { return; }                                 /* Elternbereich: normale Bedienung */
        if (e.key === 'Escape') {
            var raus = erstes('.rd-raus, .sp-raus, .wahl-raus, .halle-raus, .ka-raus, .al-raus, .cw-raus, .fam-raus, [aria-label="Zurück"]');
            if (raus) { e.preventDefault(); klick(raus); }
            return;
        }
        var T = tastatur();
        if (!T) { return; }
        if (e.key === 'Backspace') { if (T.weg) { e.preventDefault(); klick(T.weg); puffer = []; } return; }
        if (e.key === 'Enter') { if (T.los) { e.preventDefault(); klick(T.los); puffer = []; } return; }
        var z = String(e.key || '').toLowerCase();
        if (z.length === 1 && /[a-zäöüß]/.test(z)) {
            e.preventDefault();
            if (!zeichen(z, T)) { LB.ton.spiel('ziel'); }               /* Zeichen gibt es (noch) nicht: kurzer Ton, nichts passiert */
        }
    });

    /* ---------- Installieren ---------- */
    var angebot = null, installiert = false;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); angebot = e; });
    window.addEventListener('appinstalled', function () { installiert = true; angebot = null; LB.speicher.ereignis('geraet', { was: 'installiert' }); });

    function alsApp() { return !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); }
    function geraet() {
        var ua = navigator.userAgent || '', ipad = /iPad|iPhone/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
        if (ipad) { return 'ipad'; }
        if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) { return 'macsafari'; }
        if (/Chrome|Chromium|Edg\//.test(ua)) { return 'chromium'; }
        if (/Firefox/.test(ua)) { return 'firefox'; }
        return 'sonst';
    }

    if (LB.eltern && LB.eltern.reiter) {
        LB.eltern.reiter({
            id: 'geraet', n: 'Gerät',
            mal: function (el, neu) {
                var g = geraet(), hinweis = {
                    ipad: 'iPad / iPhone mit Safari: Teilen-Knopf → „Zum Home-Bildschirm“. Danach nur noch über das Symbol starten.',
                    macsafari: 'Mac mit Safari: im Menü „Ablage“ den Eintrag zum Hinzufügen zum Dock wählen (neuere macOS-Fassungen). Sonst einfach als Lesezeichen.',
                    chromium: 'Chrome oder Edge: Knopf unten, oder das Installations-Symbol rechts in der Adresszeile. Die App bekommt ein eigenes Fenster und ein Symbol auf dem Schreibtisch bzw. im Startmenü.',
                    firefox: 'Firefox kann Web-Apps nicht installieren. Spielen geht trotzdem im Browser-Tab; den Spielstand regelmäßig unter „Sicherung“ sichern.',
                    sonst: 'In diesem Browser einfach als Lesezeichen speichern.'
                }[g];
                el.innerHTML = '<h3>Als App auf diesem Gerät</h3>' +
                    '<div class="el-kasten"><b>Läuft gerade als App:</b> ' + (alsApp() ? 'ja' : 'nein') + '<br><b>Gerät / Browser erkannt:</b> ' + LB.esc(g) + '</div>' +
                    '<p>' + LB.esc(hinweis) + '</p>' +
                    (angebot && !alsApp() ? '<div class="reihe"><button class="el-knopf haupt dk-install">Als App installieren</button></div>' : '') +
                    (installiert ? '<p class="el-klein">Installiert. Die App ist jetzt im Startmenü bzw. im Programme-Ordner.</p>' : '') +
                    '<h3>Bedienung am Rechner</h3><ul class="el-klein dk-liste">' +
                    '<li>Maus wie Finger: klicken = tippen, ziehen = wischen.</li>' +
                    '<li>Tastatur: im Geheimwort-Terminal und beim Namensschild einfach tippen (Rücktaste löscht, Eingabe = Los). Zeichengruppen wie „sch“ werden erkannt.</li>' +
                    '<li>Esc = zurück.</li>' +
                    '<li>Robo-Hockey zu zweit braucht einen Touch-Bildschirm; mit der Maus geht der Modus „gegen den Computer“.</li>' +
                    '<li>Jedes Gerät und jeder Browser hat einen eigenen Spielstand. Umziehen: hier „Sicherung“ → Datei sichern, auf dem anderen Gerät laden.</li></ul>';
                var b = LB.q('.dk-install', el);
                if (b) {
                    b.addEventListener('click', function () {
                        var a = angebot; angebot = null; a.prompt();
                        a.userChoice.then(function (w) { LB.speicher.ereignis('geraet', { was: 'installieren', antwort: w && w.outcome }); neu(); });
                    });
                }
            }
        });
    }
    LB.desktop = { geraet: geraet, alsApp: alsApp, zeichen: zeichen, tastatur: tastatur };
})();
