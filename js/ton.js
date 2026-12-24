/* Ton und Effekte: Geraeusche aus dem Tongenerator des Browsers (keine Dateien), Sprache mit Pikos eingebauter Stimme (stimme/) oder der des Geraets,
   Funken und Konfetti als kleine Elemente. Alles abschaltbar im Elternbereich. */
(function () {
    'use strict';
    var LB = window.LB;
    var ctx = null;

    function ein(was) { return !LB.stand || LB.stand.einstellungen[was] !== false; }
    function audio() {
        if (!ctx) {
            var A = window.AudioContext || window.webkitAudioContext;
            if (!A) { return null; }
            try { ctx = new A(); } catch (e) { return null; }
        }
        wecke(ctx);
        return ctx;
    }
    /* Das iPad haelt den Ton nicht nur an ('suspended'), es unterbricht ihn auch ('interrupted': Sperre, Anruf, Siri, Hinweis eines anderen Programms) */
    function wecke(c) {
        var p;
        if (c.state === 'running' || c.state === 'closed' || !c.resume) { return; }
        try { p = c.resume(); if (p && p.catch) { p.catch(function () { /* naechste Beruehrung */ }); } } catch (e) { /* naechste Beruehrung */ }
    }
    ['pointerup', 'touchend', 'click'].forEach(function (typ) { document.addEventListener(typ, function () { if (ctx) { wecke(ctx); } }, true); });
    /* wartet, bis der Ton wieder laeuft (hoechstens ms), und meldet dann ob */
    function wennWach(c, ms, fertig) {
        var bis = Date.now() + ms;
        (function schau() {
            if (c.state === 'running' || Date.now() >= bis) { return fertig(c.state === 'running'); }
            wecke(c); setTimeout(schau, 60);
        })();
    }
    /* Drei Kanaele mit eigenem Regler im Elternbereich: ton (Geraeusche), sprache (Piko, Familie), musik. Alles, was klingt, geht durch LB.ton.kanal(…).
       Reglerstellung 0–100: 70 = so laut, wie es gebaut ist, 0 = aus, 100 = doppelt. Quadratisch, damit der Weg gleichmaessig klingt. */
    var REGLER = { ton: ['lautTon', 70], sprache: ['lautSprache', 70], musik: ['lautMusik', 40] }, kanaele = {};
    function laut(was) {
        var E = (LB.stand && LB.stand.einstellungen) || {}, r = REGLER[was], v = E[r[0]];
        if (E[was] === false) { return 0; }
        return LB.klemm(typeof v === 'number' && isFinite(v) ? v : r[1], 0, 100);
    }
    function pegel(was) { return Math.pow(laut(was) / 70, 2); }
    /* ueber 0,8 weich begrenzen: ein aufgedrehter Regler soll nicht kratzen */
    function weich(c) {
        var w = c.createWaveShaper(), k = new Float32Array(1025), i, x, b;
        for (i = 0; i < 1025; i++) { x = (i - 512) / 512 * 2.5; b = Math.abs(x); k[i] = (b <= 0.8 ? b : 0.8 + 0.19 * Math.tanh((b - 0.8) / 0.19)) * (x < 0 ? -1 : 1); }
        w.curve = k; return w;
    }
    function kanal(was, auf) {          /* auf = fremder Tongenerator (Tests rechnen offline) */
        var c = auf || audio(), k, w;
        if (!c) { return null; }
        if (auf && auf !== ctx && !auf.createWaveShaper) { return auf.destination; }
        k = kanaele[was];
        if (!k || k.c !== c) {
            k = { c: c, g: c.createGain(), soll: pegel(was) }; w = weich(c);
            if (!auf || auf === ctx) { kanaele[was] = k; }
            k.vor = c.createGain(); k.vor.gain.value = 1 / 2.5;
            k.g.gain.value = pegel(was); k.g.connect(k.vor); k.vor.connect(w); w.connect(c.destination);
        }
        if (k.soll !== pegel(was)) { k.soll = pegel(was); k.g.gain.setTargetAtTime(k.soll, c.currentTime, 0.03); }
        return k.g;
    }
    function regle() { Object.keys(kanaele).forEach(function (w) { kanal(w); }); }

    /* Ein Ton: Frequenz von-nach, Dauer, Wellenform, Lautstaerke, Beginn */
    function ton(f1, f2, dauer, form, laut, ab) {
        var c = audio(); if (!c) { return; }
        var t0 = c.currentTime + (ab || 0), o = c.createOscillator(), g = c.createGain();
        o.type = form || 'sine';
        o.frequency.setValueAtTime(f1, t0);
        if (f2 && f2 !== f1) { o.frequency.exponentialRampToValueAtTime(f2, t0 + dauer); }
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(laut || 0.2, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
        o.connect(g); g.connect(kanal('ton'));
        o.start(t0); o.stop(t0 + dauer + 0.03);
    }
    function rauschen(dauer, laut, ab) {
        var c = audio(); if (!c) { return; }
        var n = Math.floor(c.sampleRate * dauer), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), i;
        for (i = 0; i < n; i++) { d[i] = (Math.random() * 2 - 1) * (1 - i / n); }
        var s = c.createBufferSource(), g = c.createGain();
        s.buffer = buf; g.gain.value = laut || 0.15; s.connect(g); g.connect(kanal('ton')); s.start(c.currentTime + (ab || 0));
    }
    var KLANG = {
        klick: function () { ton(520, 700, 0.07, 'square', 0.08); },
        ziel: function () { ton(300, 420, 0.1, 'triangle', 0.12); },
        greifer: function () { ton(180, 90, 0.35, 'sawtooth', 0.1); },
        gut: function () { ton(523, 523, 0.12, 'triangle', 0.2); ton(659, 659, 0.12, 'triangle', 0.2, 0.1); ton(784, 784, 0.22, 'triangle', 0.22, 0.2); },
        panne: function () { ton(300, 120, 0.35, 'sawtooth', 0.12); ton(160, 80, 0.3, 'square', 0.08, 0.25); },
        troete: function () { ton(220, 180, 0.5, 'sawtooth', 0.16); ton(233, 190, 0.5, 'square', 0.06); },
        puff: function () { rauschen(0.4, 0.2); },
        zisch: function () { rauschen(0.13, 0.055); },                       /* Laser-Naht: kurz, laeuft beim Ziehen dauernd */
        einrasten: function () { ton(900, 300, 0.08, 'square', 0.16); rauschen(0.08, 0.2); ton(140, 100, 0.18, 'triangle', 0.25, 0.05); },
        zelle: function () { ton(700, 1400, 0.18, 'sine', 0.16); },
        schraube: function () { ton(1200, 1800, 0.07, 'triangle', 0.12); },
        stern: function () { ton(880, 1760, 0.3, 'sine', 0.18); ton(1320, 2640, 0.3, 'sine', 0.1, 0.06); },
        bumm: function () { rauschen(0.25, 0.3); ton(120, 50, 0.3, 'sine', 0.3); },
        turbo: function () { ton(200, 1200, 0.5, 'sawtooth', 0.12); },
        akku: function () { ton(400, 400, 0.1, 'square', 0.12); ton(600, 600, 0.1, 'square', 0.12, 0.1); ton(900, 900, 0.2, 'square', 0.14, 0.2); },
        kapsel: function () { [392, 523, 659, 784, 1047].forEach(function (f, i) { ton(f, f, 0.2, 'triangle', 0.2, i * 0.09); }); rauschen(0.5, 0.08, 0.45); },
        jubel: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(f, f, 0.16, 'triangle', 0.2, i * 0.11); }); }
    };
    function spiel(name) {
        if (!laut('ton') || !KLANG[name]) { return; }
        try { KLANG[name](); } catch (e) { /* Ton ist nie ein Grund fuer einen Absturz */ }
    }

    /* ---------- Sprache 1: Pikos eingebaute Stimme ----------
       Fertig gesprochene Saetze und Woerter in stimme/s*.bin (MP3 hintereinander), Verzeichnis in stimme/index.js: LB.clips = { b: Dateien, k: Schluessel, n: Laengen }.
       Erzeugt von tools/stimme/ (computererzeugt mit Supertonic 3). Ein Text wird nach . ! ? : in Saetze geteilt, dazu an jedem | ('Ich bin | Misa!', der Strich wird nie gezeigt); fehlt einer davon, spricht das Geraet den ganzen Text.
       einstellungen.stimme: '' = eingebaute Stimme, 'geraet' = beste Stimme des Geraets, sonst voiceURI einer Stimme des Geraets. */
    var verz = null, buendel = {}, fertigeTeile = {}, fertigeReihe = [], sprechLauf = 0, quellen = [], redetBis = 0, ohneClip = [];
    function schluessel(t) { return t.toLowerCase().replace(/[-–—]/g, ' ').replace(/[^a-zäöüß0-9 ]/g, '').replace(/\s+/g, ' ').trim(); }
    function saetze(t) { return String(t).replace(/([.!?:…])\s+/g, '$1\n').replace(/\|/g, '\n').split('\n').map(schluessel).filter(Boolean); }
    function verzeichnis() {
        var C = LB.clips;
        if (!C) { return null; }
        if (verz && verz.von === C) { return verz; }
        verz = { von: C, wo: {} };
        C.b.forEach(function (datei, nr) {
            var ab = 0;
            C.k[nr].split('|').forEach(function (k, i) { verz.wo[k] = [datei, ab, C.n[nr][i]]; ab += C.n[nr][i]; });
        });
        return verz;
    }
    function eingebaut() { return !!LB.clips && !(LB.stand && LB.stand.einstellungen.stimme) && !!(window.AudioContext || window.webkitAudioContext); }
    function teileFuer(text) {
        var v = verzeichnis(), s = saetze(text), t;
        if (!v || !s.length) { return null; }
        t = s.map(function (k) { return v.wo[k]; });
        if (t.every(Boolean)) { return t; }
        s.forEach(function (k, i) { if (!t[i] && ohneClip.indexOf(k) < 0) { ohneClip.push(k); } });
        return null;
    }
    function laden(datei) { return fetch('stimme/' + datei).then(function (r) { if (!r.ok) { throw new Error('Stimme ' + r.status); } return r.arrayBuffer(); }); }
    function holeBuendel(datei) {
        var alle;
        if (!buendel[datei]) {
            alle = Object.keys(buendel); if (alle.length > 5) { delete buendel[alle[0]]; }
            buendel[datei] = laden(datei).catch(function (e) { if (location.protocol === 'file:') { throw e; } return new Promise(function (ok) { setTimeout(ok, 500); }).then(function () { return laden(datei); }); });      /* ein zweiter Versuch, bevor das Geraet spricht (als Datei geoeffnet ist er zwecklos) */
            buendel[datei].catch(function () { delete buendel[datei]; });
        }
        return buendel[datei];
    }
    function holeTeil(c, t) {
        var id = t[0] + ':' + t[1];
        if (fertigeTeile[id]) { return Promise.resolve(fertigeTeile[id]); }
        return holeBuendel(t[0]).then(function (b) {
            return new Promise(function (ok, nein) { var p = c.decodeAudioData(b.slice(t[1], t[1] + t[2]), ok, nein); if (p && p.catch) { p.catch(nein); } });
        }).then(function (ton) {
            fertigeTeile[id] = ton; fertigeReihe.push(id);
            if (fertigeReihe.length > 60) { delete fertigeTeile[fertigeReihe.shift()]; }
            return ton;
        });
    }
    function sprichClips(teile, tempo, sonst) {
        var c = audio(), lauf = ++sprechLauf;
        if (!c) { return sonst(); }
        redetBis = Date.now() + 2500;               /* laedt noch: gilt schon als "redet" */
        Promise.all(teile.map(function (t) { return holeTeil(c, t); })).then(function (toene) {
            if (lauf !== sprechLauf) { return; }
            if (c.state === 'running') { return spiele(toene); }
            if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { redetBis = 0; return sonst(); }      /* noch keine Beruehrung: Wecken ist zwecklos */
            redetBis = Date.now() + 2000;           /* angehalten oder unterbrochen: erst wecken; das Geraet spricht nur, wenn das nicht gelingt */
            wennWach(c, 1500, function (wach) { if (lauf !== sprechLauf) { return; } if (wach) { spiele(toene); } else { redetBis = 0; sonst(); } });
        }).catch(function () { if (lauf === sprechLauf) { redetBis = 0; sonst(); } });
        function spiele(toene) {
            var ab;
            ab = c.currentTime + 0.03;
            quellen = toene.map(function (ton) {
                var q = c.createBufferSource();
                q.buffer = ton; q.playbackRate.value = tempo; q.connect(kanal('sprache')); q.start(ab);
                ab += ton.duration / tempo + 0.14;
                return q;
            });
            redetBis = Date.now() + (ab - c.currentTime) * 1000;
        }
    }
    function clipsStill() { sprechLauf += 1; redetBis = 0; quellen.forEach(function (q) { try { q.stop(); } catch (e) { /* schon zu Ende */ } }); quellen = []; }

    /* ---------- Sprache 2: deutsche Stimme des Geraets. Fehlt sie, bleibt es still (Text steht immer auch da). ---------- */
    var stimme = null, letzterSatz = null, abgebrochen = 0;
    /* Alle deutschen Stimmen des Geraets, die besten zuerst: geladene Stimmen in hoeherer Qualitaet (im Namen steht
       Premium / Enhanced / Erweitert / Neural / Natural) vor den einfachen; Stimmen auf dem Geraet vor Netz-Stimmen. */
    function stimmen() {
        if (!window.speechSynthesis) { return []; }
        var v = (window.speechSynthesis.getVoices() || []).filter(function (x) { return /^de/i.test(x.lang); });
        function rang(x) {
            var n = x.name || '', r = 0;
            if (/premium/i.test(n)) { r += 40; } else if (/enhanced|erweitert|neural|natural/i.test(n)) { r += 30; }
            if (/siri/i.test(n)) { r += 10; }
            if (/^de-DE/i.test(x.lang)) { r += 5; }
            if (x.localService) { r += 3; }
            if (/compact|eloquence/i.test(n)) { r -= 10; }
            return r;
        }
        return v.sort(function (a, b) { return rang(b) - rang(a); });
    }
    function sucheStimme() {
        var alle = stimmen(), wahl = LB.stand && LB.stand.einstellungen.stimme;
        stimme = (wahl && alle.filter(function (x) { return x.voiceURI === wahl || x.name === wahl; })[0]) || alle[0] || null;
    }
    if (window.speechSynthesis) {
        sucheStimme();
        if (window.speechSynthesis.addEventListener) { window.speechSynthesis.addEventListener('voiceschanged', sucheStimme); }
    }
    /* Spricht gerade jemand? (Spiele warten darauf, statt dazwischenzureden) */
    function redet() {
        try { return Date.now() < redetBis || !!(window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)); } catch (e) { return false; }
    }
    function sprich(text) {
        var E = (LB.stand && LB.stand.einstellungen) || {}, teile;
        if (!laut('sprache') || !text) { return; }
        still();
        teile = eingebaut() ? teileFuer(text) : null;
        if (teile) { return sprichClips(teile, LB.klemm((E.stimmTempo || 0.95) / 0.95, 0.8, 1.15), function () { sprichGeraet(text); }); }
        sprichGeraet(text);
    }
    function sprichGeraet(text) {
        text = String(text).replace(/\s*\|\s*/g, ' ');
        var warte = Date.now() - abgebrochen < 120 ? 120 : 0;       /* direkt nach einem Abbruch verschluckt das iPad den Anfang des naechsten Satzes */
        if (!window.speechSynthesis) { return; }
        if (warte) { var lauf = sprechLauf; return setTimeout(function () { if (lauf === sprechLauf) { sprichJetzt(text); } }, warte); }
        sprichJetzt(text);
    }
    function sprichJetzt(text) {
        try {
            sucheStimme();                                  /* jedes Mal: die Wahl im Elternbereich gilt sofort */
            if (!stimme) { return; }
            var u = letzterSatz = new SpeechSynthesisUtterance(text), E = (LB.stand && LB.stand.einstellungen) || {};
            u.voice = stimme; u.lang = stimme.lang;
            u.rate = (E.stimmTempo || 0.95) * (/\s/.test(text) ? 1 : 0.8);     /* ein einzelnes Wort langsamer: "Uhr" war kaum zu hoeren */
            /* stimmTempo: 0.8 langsam … 1.1 flott */
            u.volume = Math.min(1, pegel('sprache'));       /* lauter als normal kann die Stimme des Geraets nicht */
            u.pitch = E.stimmHoehe || 1.0;                  /* 1.0 natuerlich, 1.25 Roboter */
            window.speechSynthesis.speak(u);
        } catch (e) { /* still */ }
    }
    function still() { clipsStill(); try { if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) { window.speechSynthesis.cancel(); abgebrochen = Date.now(); } } catch (e) { /* egal */ } }

    /* Lob: nie zweimal dasselbe hintereinander. Benennt nur, was wirklich passiert ist. */
    var LOB = {
        selbst: ['Super!', 'Perfekt!', 'Mega!', 'Genial!', 'Stark!', 'Klasse gemacht!', 'Volltreffer!', 'Das hat geklappt!', 'Toll gelöst!', 'Jawohl!', 'Spitze!', 'Wow!'],
        hilfe: ['Gut drangeblieben!', 'Zusammen geschafft!', 'Guter Einsatz!', 'Jetzt passt es!', 'Piko freut sich!', 'Ein Schritt weiter!'],
        nochmal: ['Fast!', 'Ups!', 'Hoppla!', 'Noch mal!', 'Nicht die!', 'Huch!'],
        ende: ['Mission geschafft!', 'Was für ein Einsatz!', 'Das Team jubelt!', 'Dein Roboter ist stolz!']
    };
    var letztes = {};
    function lob(art) {
        var l = LOB[art] || LOB.selbst, t;
        do { t = LB.wahl(l); } while (l.length > 1 && t === letztes[art]);
        letztes[art] = t;
        return t;
    }

    /* Effekte */
    function schicht() {
        var s = document.getElementById('fx');
        if (!s) { s = LB.el('div', { id: 'fx' }); document.body.appendChild(s); }
        return s;
    }
    function funken(x, y, zeichen, anzahl) {
        if (!ein('effekte')) { return; }
        var s = schicht(), i, e, w, r;
        zeichen = zeichen || ['✨', '⭐', '💥'];
        for (i = 0; i < (anzahl || 10); i++) {
            w = Math.random() * Math.PI * 2; r = 60 + Math.random() * 110;
            e = LB.el('span', { class: 'fx-funke', text: LB.wahl(zeichen) });
            e.style.left = x + 'px'; e.style.top = y + 'px';
            e.style.setProperty('--dx', Math.cos(w) * r + 'px'); e.style.setProperty('--dy', Math.sin(w) * r + 'px');
            e.style.fontSize = (16 + Math.random() * 22) + 'px';
            s.appendChild(e);
            (function (el) { setTimeout(function () { el.remove(); }, 900); })(e);
        }
    }
    function funkenAn(element, zeichen, anzahl) {
        if (!element) { return; }
        var r = element.getBoundingClientRect();
        funken(r.left + r.width / 2, r.top + r.height / 2, zeichen, anzahl);
    }
    function konfetti() {
        if (!ein('effekte')) { return; }
        var s = schicht(), i, e, farben = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#ec407a', '#29e6ff', '#fb8c00'];
        for (i = 0; i < 70; i++) {
            e = LB.el('span', { class: 'fx-konfetti' });
            e.style.left = (Math.random() * 100) + 'vw';
            e.style.background = LB.wahl(farben);
            e.style.animationDelay = (Math.random() * 0.6) + 's';
            e.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
            e.style.setProperty('--dreh', (Math.random() * 720 - 360) + 'deg');
            s.appendChild(e);
            (function (el) { setTimeout(function () { el.remove(); }, 3600); })(e);
        }
    }
    function ruettel(element) {
        if (!element || !ein('effekte')) { return; }
        element.classList.remove('fx-ruettel'); void element.offsetWidth; element.classList.add('fx-ruettel');
    }
    /* Sprechblase von Piko: Text sichtbar, auf Wunsch gesprochen */
    function sag(text, opt) {
        opt = opt || {};
        var wer, alt = document.querySelector('.fx-blase'); if (alt) { alt.remove(); }
        var b = LB.el('div', { class: 'fx-blase' + (opt.gross ? ' gross' : '') }, '<span class="piko">🤖</span><span class="txt"></span>');
        b.querySelector('.txt').textContent = String(text).replace(/\s*\|\s*/g, ' ');
        if (LB.figur) { b.querySelector('.piko').innerHTML = LB.figur.piko(); }
        wer = LB.figur && /Krakel|Kritzel|Knurps/.exec(text);
        if (wer) { b.insertBefore(LB.el('span', { class: 'krk' }, LB.figur.krakel(((LB.stand.kampagne || {}).crew || []).indexOf(wer[0]) >= 0 ? 'kr-freund' : 'kr-frech', wer[0])), b.querySelector('.txt')); }     /* wer ist gemeint? */
        if (document.querySelector('.rd')) { b.classList.add('oben'); }   /* in Lese-Runden direkt unter der Kopfzeile, nie ueber dem Spielfeld-Text unten */
        document.body.appendChild(b);
        if (opt.sprich !== false) { sprich(text); }
        setTimeout(function () { b.classList.add('weg'); setTimeout(function () { b.remove(); }, 400); }, opt.dauer || 2600);
        return b;
    }

    LB.an('stand', regle);        /* anderes Kind: seine Regler */
    LB.ton = { kanal: kanal, laut: laut, regle: regle, REGLER: REGLER, spiel: spiel, sprich: sprich, still: still, lob: lob, audio: audio, redet: redet, eingebaut: eingebaut, teileFuer: teileFuer, ohneClip: ohneClip, holeBuendel: holeBuendel,
        hatStimme: function () { if (eingebaut()) { return true; } sucheStimme(); return !!stimme; },
        stimmen: stimmen, stimmeJetzt: function () { sucheStimme(); return stimme; } };
    LB.fx = { funken: funken, funkenAn: funkenAn, konfetti: konfetti, ruettel: ruettel, sag: sag };
})();
