/* App-Rahmen: Bildschirme wechseln, Sitzung und Verweildauer mitschreiben, Start, der heutige Tag (Feierabend), neue Fassung. */
(function () {
    'use strict';
    var LB = window.LB;
    var schirme = {}, aktuell = null, aufraeumen = null, seit = 0, lauf = 0;
    var ART = { werkstatt: 'bauen', eltern: 'eltern', start: 'eltern' };
    function artVon(name) { var s = LB.spiele && LB.spiele.hol(name); return s ? (s.art === 'spass' ? 'spass' : 'lesen') : (ART[name] || 'sonst'); }

    /* Bildschirme, die kein Spiel sind, auf denen aber gelesen wird (Zu-zweit-Lesen): ihre Verweildauer zaehlt als Lesezeit.
       Nur fuer das Ereignis 'ansicht' – die Meldung 'schirm' (Musik, Kulisse, Krakel) behaelt die Art 'sonst'. */
    var LESEZEIT = { tandem: 1 };
    function artZeit(name) { return LESEZEIT[name] ? 'lesen' : artVon(name); }

    var zwischen = [], ohneWahl = false;
    function registriere(name, fn) { schirme[name] = fn; }

    function verweilEnde() {
        if (aktuell && seit) {
            var ms = LB.jetzt() - seit;
            if (ms > 800) { LB.speicher.ereignis('ansicht', { name: aktuell, art: artZeit(aktuell), ms: Math.min(ms, 15 * 60000) }); }
        }
        seit = 0;
    }

    function zeige(name, daten) {
        var B = document.getElementById('buehne');
        verweilEnde();
        if (aufraeumen) { try { aufraeumen(); } catch (e) { console.error(e); } aufraeumen = null; }
        LB.ton.still();
        LB.qa('.fx-blase').forEach(function (b) { b.remove(); });
        if (name === 'hangar') { ohneWahl = false; }
        /* Jeder Bildschirm bekommt ein frisches Element: alte Klick-Horcher verschwinden mit ihm */
        var S = LB.el('div', { class: 'schirm schirm-' + name });
        B.innerHTML = ''; B.appendChild(S);
        aktuell = name; seit = LB.jetzt();
        var meins = ++lauf, r = schirme[name](S, daten || {});
        if (meins === lauf) { aufraeumen = (typeof r === 'function') ? r : null; }   /* nicht, wenn der Bildschirm gleich weitergeleitet hat */
        if (meins === lauf) { LB.melde('schirm', { name: name, art: artVon(name) }); }    /* fuer Musik, Kulissen, Krakel */
    }

    /* Der Weg zum Hangar. Nach einer Lese-Runde hat der Abschluss-Bildschirm (spiele.js) neue Teile und die Bauplan-Wahl schon
       erledigt; 'teil' und 'wahl' erscheinen nur noch auf anderen Wegen (Kapsel aus einem Spass-Spiel, Abbruch, Start).
       opt.ohneWahl: die Bauplan-Wahl bis zum Hangar nicht zeigen (dort gibt es den Knopf "Neues Teil"). */
    function weiter(opt) {
        var S = LB.stand, i, z;
        if (opt && opt.ohneWahl) { ohneWahl = true; }
        if (!S.gesehen.intro && schirme.intro && !LB.app.ohneZwischen) { return LB.app.zeige('intro'); }   /* Eroeffnung, ein einziges Mal */
        if (!S.gesehen.krakel && schirme.krakel && !LB.app.ohneZwischen) { return LB.app.zeige('krakel'); }   /* wer ist Krakel? ein einziges Mal */
        if (S.kampagne && S.kampagne.feier) { return LB.app.zeige('sieg'); }
        if (S.zeigen && S.zeigen.length) { return LB.app.zeige('teil', { id: S.zeigen[0] }); }
        if (!S.bauplan && !ohneWahl && LB.belohnung.fehlend().length) { return LB.app.zeige('wahl'); }
        /* Zusatzmodule duerfen noch etwas zeigen (Gutschein, Codewort …): fn() liefert { schirm, daten } oder nichts */
        for (i = 0; i < zwischen.length && !LB.app.ohneZwischen; i++) { z = zwischen[i](); if (z && schirme[z.schirm]) { return LB.app.zeige(z.schirm, z.daten); } }
        if (schirme.feierabend && LB.heute.muede() && !LB.heute.stand().feierabend) { return LB.app.zeige('feierabend'); }
        LB.app.zeige('hangar');
    }

    function schriftSetzen() {
        var f = [0.85, 1, 1.2][LB.stand.einstellungen.schrift];
        document.documentElement.style.setProperty('--lesefaktor', f == null ? 1 : f);
    }

    /* ---------- Der heutige Tag: Lese-Runden zaehlen, Feierabend ---------- */
    function heute() {
        var S = LB.stand, t = LB.tag();
        if (!S.heute || S.heute.tag !== t) { S.heute = { tag: t, runden: 0, feierabend: 0, wach: false }; }
        return S.heute;
    }
    LB.heute = {
        stand: heute,                                                       /* { tag, runden, feierabend: Zeit des Gute-Nacht-Bilds, wach } */
        rundeFertig: function () { var h = heute(); h.runden += 1; return h.runden; },
        grenze: function () { return LB.stand.einstellungen.feierabend || 0; },
        /* Fuer heute ist Schluss mit Einsaetzen: Grenze erreicht und nicht von den Eltern geweckt */
        muede: function () { var h = heute(), g = LB.stand.einstellungen.feierabend || 0; return g > 0 && !h.wach && h.runden >= g; },
        /* Eltern: "Heute weiterspielen" – bis morgen kein Feierabend mehr */
        wecken: function () {
            var h = heute();
            h.wach = true;
            LB.speicher.ereignis('feierabend', { was: 'geweckt', runden: h.runden });
            LB.speicher.sichern(true);
        }
    };

    /* ---------- Start ---------- */
    function sitzungAuf() {
        var S = LB.stand;
        LB.sitzung = LB.id();
        LB.belohnung.start();
        schriftSetzen();
        LB.speicher.ereignis('sitzung', {
            app: LB.VERSION, breit: window.innerWidth, hoch: window.innerHeight,
            alsApp: !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)),
            stimme: LB.ton.hatStimme(), besitz: S.besitz.length, gast: LB.speicher.gast() || undefined
        });
        LB.speicher.tageskopie();
    }
    /* Allererster Start: das Spiel findet die Buchstaben selbst heraus (js/mod/check.js) oder die Eltern kreuzen sie an */
    function erstStart() { if (schirme.start) { zeige('start'); } else { zeige('eltern', { erst: true }); } }
    /* Nach einem Wechsel des Spielstands (anderes Kind, Besuch kommt oder geht): alles auf den neuen Stand einstellen */
    function neuStart() {
        seit = 0; aktuell = null;       /* die Verweildauer im Elternbereich gehoert nicht in die Auswertung des neuen Stands */
        sitzungAuf();
        LB.melde('stand', { profil: LB.speicher.profil(), gast: LB.speicher.gast() });
        if (!LB.stand.grapheme.eingerichtet) { erstStart(); } else { weiter(); }
    }

    function start() {
        LB.speicher.oeffne().then(function () {
            var p = new URLSearchParams(location.search), S = LB.stand;
            if (p.get('demo') && location.protocol === 'file:') {   S.einstellungen.hilfeNach = 30; S.einstellungen.wiederholNach = 12;      /* halbe Wartezeiten: die Tests warten wirklich */
                /* nur fuer Bildschirmfotos und Tests, nie auf der echten Adresse */
                /* demo=wenig: fuenf Zeichen; demo=dez: Buchstabenheft 2 bis zum D (Dezember der 1. Klasse); buchst=m.a.l…: eigener Stand */
                S.grapheme.bekannt = p.get('buchst') ? p.get('buchst').split('.') : (p.get('demo') === 'wenig' ? ['m', 'a', 'l', 'o', 'i'] :
                    (p.get('demo') === 'dez' ? LB.inhalt.bisZeichen('d') : LB.inhalt.alleZeichen()));
                S.grapheme.eingerichtet = true;
                /* Im Demo-Betrieb stoeren Eroeffnung und Feierabend fremde Tests: nur auf Wunsch (&intro=1, &feierabend=3) */
                if (!p.get('intro')) { S.gesehen.intro = 1; S.gesehen.krakel = 1; }
                S.einstellungen.feierabend = p.get('feierabend') ? parseInt(p.get('feierabend'), 10) : 0;
            }
            sitzungAuf();
            if (p.get('demo') && location.protocol === 'file:') {
                if (p.get('akku')) { S.akku = parseInt(p.get('akku'), 10); }
                if (p.get('alles')) { S.besitz = Object.keys(LB.robot.alle); }
                if (p.get('runden')) { S.zaehler.leseRunden = parseInt(p.get('runden'), 10); }
                if (p.get('heute')) { heute().runden = parseInt(p.get('heute'), 10); }
                if (p.get('fassung')) { fassungNeu(); }
            }
            if (p.get('schirm') && schirme[p.get('schirm')]) { zeige(p.get('schirm'), { test: true, id: p.get('id') }); }
            else if (!S.grapheme.eingerichtet) { erstStart(); }
            else { weiter(); }      /* ueber weiter(): dann erscheinen auch wartende Dinge (Eroeffnung, neues Teil, Gutschein, Codewort) */
        });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) { verweilEnde(); } else { seit = LB.jetzt(); }
        });
        /* Doppeltipp-Zoom und Gummiband aus, damit sich die App wie ein Spiel anfuehlt */
        document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
        dienst();
    }

    /* ---------- Neue Fassung ---------- */
    /* Der Service Worker laedt eine neue Fassung im Hintergrund. Die offene Seite laeuft mit der alten weiter;
       Hangar und Elternbereich sagen, dass beim naechsten Start die neue dabei ist. */
    var neueFassung = false;
    function fassungNeu() {
        if (neueFassung) { return; }
        neueFassung = true;
        LB.melde('fassung', {});
    }
    function dienst() {
        if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) { return; }
        var sw = navigator.serviceWorker, hatte = !!sw.controller;      /* beim allerersten Laden ist es keine "neue" Fassung */
        function beobachte(w) {
            if (!w) { return; }
            w.addEventListener('statechange', function () { if (hatte && (w.state === 'installed' || w.state === 'activated')) { fassungNeu(); } });
        }
        sw.register('sw.js').then(function (reg) {
            if (hatte && reg.waiting) { fassungNeu(); }
            beobachte(reg.installing);
            reg.addEventListener('updatefound', function () { beobachte(reg.installing); });
            /* bleibt die App tagelang offen, beim Zurueckkommen nach einer neuen Fassung schauen */
            document.addEventListener('visibilitychange', function () { if (!document.hidden) { try { reg.update().catch(function () { /* ohne Netz */ }); } catch (e) { /* egal */ } } });
        }).catch(function () { /* ohne Offline weiter */ });
        sw.addEventListener('controllerchange', function () { if (hatte) { fassungNeu(); } });
    }

    /* Karten fuer den Abschluss-Bildschirm nach einer Runde: fn() liefert nichts oder { html, klick(element)?, rang? } */
    var karten = [];
    LB.app = { abschlussKarte: function (fn) { karten.push(fn); }, abschlussKarten: function () { return karten; },
        vorHangar: function (fn) { zwischen.push(fn); }, registriere: registriere, zeige: zeige, weiter: weiter, start: start, schriftSetzen: schriftSetzen, aktuell: function () { return aktuell; },
        neuStart: neuStart,
        /* neueFassung(): liegt eine neue Fassung bereit?  neueFassung(true): so tun, als ob (Tests) */
        neueFassung: function (setzen) { if (setzen) { fassungNeu(); } return neueFassung; } };
    window.addEventListener('DOMContentLoaded', start);
})();
