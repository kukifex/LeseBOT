/* App-Rahmen: Bildschirme wechseln, Sitzung und Verweildauer mitschreiben, Start. */
(function () {
    'use strict';
    var LB = window.LB;
    var schirme = {}, aktuell = null, aufraeumen = null, seit = 0, lauf = 0;
    var ART = { werkstatt: 'bauen', eltern: 'eltern' };
    function artVon(name) { var s = LB.spiele && LB.spiele.hol(name); return s ? (s.art === 'spass' ? 'spass' : 'lesen') : (ART[name] || 'sonst'); }

    var zwischen = [];
    function registriere(name, fn) { schirme[name] = fn; }

    function verweilEnde() {
        if (aktuell && seit) {
            var ms = LB.jetzt() - seit;
            if (ms > 800) { LB.speicher.ereignis('ansicht', { name: aktuell, art: artVon(aktuell), ms: Math.min(ms, 15 * 60000) }); }
        }
        seit = 0;
    }

    function zeige(name, daten) {
        var B = document.getElementById('buehne');
        verweilEnde();
        if (aufraeumen) { try { aufraeumen(); } catch (e) { console.error(e); } aufraeumen = null; }
        LB.ton.still();
        LB.qa('.fx-blase').forEach(function (b) { b.remove(); });
        /* Jeder Bildschirm bekommt ein frisches Element: alte Klick-Horcher verschwinden mit ihm */
        var S = LB.el('div', { class: 'schirm schirm-' + name });
        B.innerHTML = ''; B.appendChild(S);
        aktuell = name; seit = LB.jetzt();
        var meins = ++lauf, r = schirme[name](S, daten || {});
        if (meins === lauf) { aufraeumen = (typeof r === 'function') ? r : null; }   /* nicht, wenn der Bildschirm gleich weitergeleitet hat */
    }

    /* Nach einem Spiel: erst neue Teile feiern, dann naechsten Bauplan waehlen, dann Hangar */
    function weiter() {
        var S = LB.stand;
        if (S.kampagne && S.kampagne.feier) { return LB.app.zeige('sieg'); }
        if (S.zeigen && S.zeigen.length) { return LB.app.zeige('teil', { id: S.zeigen[0] }); }
        if (!S.bauplan && LB.belohnung.fehlend().length) { return LB.app.zeige('wahl'); }
        /* Zusatzmodule duerfen noch etwas zeigen (neues Extra, Gutschein …): fn() liefert { schirm, daten } oder nichts */
        for (var i = 0; i < zwischen.length && !LB.app.ohneZwischen; i++) { var z = zwischen[i](); if (z && schirme[z.schirm]) { return LB.app.zeige(z.schirm, z.daten); } }
        LB.app.zeige('hangar');
    }

    function schriftSetzen() {
        var f = [0.85, 1, 1.2][LB.stand.einstellungen.schrift];
        document.documentElement.style.setProperty('--lesefaktor', f == null ? 1 : f);
    }

    function start() {
        LB.sitzung = LB.id();
        LB.speicher.oeffne().then(function () {
            var p = new URLSearchParams(location.search), S = LB.stand;
            LB.belohnung.start();
            if (p.get('demo') && location.protocol === 'file:') {   /* nur fuer Bildschirmfotos und Tests, nie auf der echten Adresse */
                S.grapheme.bekannt = p.get('demo') === 'wenig' ? ['m', 'a', 'l', 'o', 'i'] : LB.inhalt.alleZeichen();
                S.grapheme.eingerichtet = true;
                if (p.get('akku')) { S.akku = parseInt(p.get('akku'), 10); }
                if (p.get('alles')) { S.besitz = Object.keys(LB.robot.alle); }
                if (p.get('runden')) { S.zaehler.leseRunden = parseInt(p.get('runden'), 10); }
            }
            schriftSetzen();
            LB.speicher.ereignis('sitzung', {
                app: LB.VERSION, breit: window.innerWidth, hoch: window.innerHeight,
                alsApp: !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)),
                stimme: LB.ton.hatStimme(), besitz: S.besitz.length
            });
            LB.speicher.tageskopie();
            if (p.get('schirm') && schirme[p.get('schirm')]) { zeige(p.get('schirm'), { test: true, id: p.get('id') }); }
            else if (!S.grapheme.eingerichtet) { zeige('eltern', { erst: true }); }
            else { weiter(); }      /* ueber weiter(): dann erscheinen auch wartende Dinge (neues Teil, Gutschein, Codewort) */
        });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) { verweilEnde(); } else { seit = LB.jetzt(); }
        });
        /* Doppeltipp-Zoom und Gummiband aus, damit sich die App wie ein Spiel anfuehlt */
        document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
        if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
            navigator.serviceWorker.register('sw.js').catch(function () { /* ohne Offline weiter */ });
        }
    }

    LB.app = { vorHangar: function (fn) { zwischen.push(fn); }, registriere: registriere, zeige: zeige, weiter: weiter, start: start, schriftSetzen: schriftSetzen, aktuell: function () { return aktuell; } };
    window.addEventListener('DOMContentLoaded', start);
})();
