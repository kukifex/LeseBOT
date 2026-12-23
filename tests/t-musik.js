/* Test fuer die Hintergrundmusik (js/mod/musik.js). Aufruf:
   dev.html?demo=1&mit=js/mod/musik.js,tests/t-musik.js&schirm=hangar          (Bild am besten 1500 x 1900)
   Hoeren kann hier niemand. Bewiesen wird, was sich rechnen laesst:
   1) Steuerung in der Seite: vor der ersten Beruehrung nichts; welcher Bildschirm welches Stueck waehlt; kein Neustart innerhalb
      einer Stimmung; Schalter musik / ton; leiser, wenn Piko spricht; Seite im Hintergrund; stopp() laesst keine Stimme uebrig.
      Der Tongenerator der Seite steht hier (keine echte Beruehrung, kein Lautsprecher) – geprueft werden Wahl, Soll-Pegel und Stimmen.
   2) Klang: jedes Stueck wird mit einem OfflineAudioContext eingeplant (zwei ganze Durchlaeufe) und einige Sekunden gerechnet:
      nicht still, nicht uebersteuert, hoechstens 10 Tongeneratoren zugleich; Leiserwerden, Stopp und Ueberblenden im gerechneten Ton. */
(function () {
    'use strict';
    var LB = window.LB, RATE = 44100, ALLE = ['hangar', 'werkstatt', 'hoehle', 'nebel', 'himmel', 'stern', 'spass', 'tor', 'sieg', 'nacht',
        'hangar-funk', 'hangar-strand', 'hangar-pixel', 'spass-rock', 'spass-pixel', 'spass-huepf', 'spass-dach', 'lese-sofa', 'lese-wueste', 'lese-wellen', 'lese-uhrwerk', 'tor-jagd'].concat(LB.fernwelt.GEBIETE.map(function (g) { return g.id; }));
    var GEBIETE = LB.kampagne.GEBIETE.map(function (g) { return g.id; }), schritte = [], durch = false;
    if (!LB.musik) { document.write('<script src="js/mod/musik.js"><\/script>'); }      /* solange die Datei noch nicht in dev.html steht */

    function log(t, ok) {
        LB.testlog(t, ok);
        var d = document.getElementById('testlog'); if (d) { d.style.maxWidth = 'none'; d.style.left = '66px'; d.style.font = '12px/1.25 Consolas,monospace'; }
    }
    function dann(ms, fn) { schritte.push([ms, fn]); }
    /* Waehrend der Tongenerator im Hintergrund rechnet, laeuft die gedachte Zeit der Testseite sonst davon: echte Zeit verbrauchen (etwa 30 ms) */
    function brenn() { var t = performance.now(), x = 0, i, n = 0; while (performance.now() - t < 30 && n < 400) { for (i = 0; i < 2e5; i++) { x += Math.sqrt(i); } n += 1; } return x; }
    function lauf() {
        var s = schritte.shift();
        if (!s) { return; }
        setTimeout(function () {
            var r, da = false;
            function weiter() { if (!da) { da = true; lauf(); } }
            try { r = s[1](); } catch (e) { log('Ausnahme: ' + e.message + ' ' + String(e.stack || '').split('\n')[1], false); }
            if (r && r.then) {
                r.then(weiter, function (e) { log('Fehler beim Rechnen: ' + (e && e.message || e), false); weiter(); });
                (function poll(n) { if (da || n > 400) { return; } brenn(); setTimeout(function () { poll(n + 1); }, 100); })(0);
            } else { weiter(); }
        }, s[0]);
    }
    function Z() { return LB.musik.zustand(); }
    function schirm(name, art) { LB.melde('schirm', { name: name, art: art || 'sonst' }); return LB.musik.jetzt(); }
    function nah(a, b) { return Math.abs(a - b) < 1e-6; }
    function mess(d, a, b) {
        var i0 = Math.floor(a * RATE), i1 = Math.min(d.length, Math.floor(b * RATE)), p = 0, q = 0, i, x;
        for (i = i0; i < i1; i++) { x = d[i]; q += x * x; if (x < 0) { x = -x; } if (x > p) { p = x; } }
        return { spitze: p, rms: Math.sqrt(q / Math.max(1, i1 - i0)) };
    }
    function zugleich(merk, nurOsz) {
        var ev = [], n = 0, m = 0;
        merk.forEach(function (e) { if (e.osz || !nurOsz) { ev.push([e.t, 1]); ev.push([e.bis, -1]); } });
        ev.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
        ev.forEach(function (e) { n += e[1]; if (n > m) { m = n; } });
        return m;
    }
    function offline(sek) { var O = window.OfflineAudioContext || window.webkitOfflineAudioContext; return new O(1, Math.ceil(RATE * sek), RATE); }
    function f3(x) { return x.toFixed(3); }

    /* ================= 1) Steuerung ================= */
    dann(0, function () {
        LB.musik.fest();            /* erst die Steuerung mit einem Stueck je Stimmung, der Wechsel kommt danach */
        var W = LB.musik.WERTE, z = Z(), namen = LB.musik.stuecke();
        log('LB.musik da: stuecke() = ' + namen.join(' '), ALLE.every(function (n) { return namen.indexOf(n) >= 0; }) && namen.length === ALLE.length);
        log('vor der ersten Beruehrung: jetzt() = "' + LB.musik.jetzt() + '", Tongenerator "' + z.audio + '", Stimmen ' + z.stimmen + ', Wunsch waere "' + z.wunsch + '"',
            LB.musik.jetzt() === '' && z.audio === '' && z.stimmen === 0 && !z.entsperrt && z.wunsch === 'hangar');
        document.body.dispatchEvent(new Event('pointerup', { bubbles: true }));
        z = Z();
        log('nach der ersten Beruehrung: jetzt() = "' + LB.musik.jetzt() + '", Stimmen eingeplant ' + z.stimmen + ' (Tongeneratoren ' + z.oszis + '), Pegel ' + z.pegel +
            ', Tongenerator der Seite: ' + z.audio, LB.musik.jetzt() === 'hangar' && z.stimmen > 0 && nah(z.pegel, W.basis) && z.entsperrt);
    });
    dann(300, function () {
        var s0 = Z().starts, erg = [], ok = true;
        ['hangar', 'werkstatt', 'mission', 'spielhalle', 'karte', 'album', 'zeigen', 'teil'].forEach(function (n) {
            var j = schirm(n, n === 'werkstatt' ? 'bauen' : 'sonst'); erg.push(n + '>' + j); if (j !== 'hangar') { ok = false; }
        });
        log('Hangar-Bildschirme: ' + erg.join(' ') + '; Neustarts dabei ' + (Z().starts - s0), ok && Z().starts === s0);
    });
    dann(100, function () {
        var W = LB.musik.WERTE, K = LB.stand.kampagne || (LB.stand.kampagne = { gebiet: 0, mission: 0 }), alt = K.gebiet, erg = [], ok = true, z, s0, a, b, c, d;
        GEBIETE.forEach(function (g, i) {
            K.gebiet = i; schirm('hangar');
            var j = schirm('kran', 'lesen'); erg.push('Gebiet ' + (i + 1) + '>' + j); if (j !== g) { ok = false; }
        });
        z = Z();
        log('Lese-Runde je Gebiet: ' + erg.join(' '), ok);
        log('in der Lese-Runde: Pegel ' + z.pegel + ' (halb von ' + W.basis + '), Melodie ' + (z.melodie ? 'an' : 'aus'), nah(z.pegel, W.basis * W.lesen) && !z.melodie && z.lesen);
        /* Nach dem fuenften Gebiet nennt die Geschichte reihum ein Gebiet (Stoerung): die Musik folgt ihr wie die Kulisse */
        K.gebiet = GEBIETE.length; var altSt = K.stoerungen, sollOk = true, verschieden = {}, altFn = LB.kampagne.aktuell; erg = [];
        [0, 1, 2, 3, 4, 5].forEach(function (i) {
            var g, j;
            K.stoerungen = i; schirm('hangar'); j = schirm('kran', 'lesen'); g = LB.kampagne.aktuell();
            erg.push(j); verschieden[j] = 1;
            if (GEBIETE.indexOf(j) < 0 || (g && g.id !== j)) { sollOk = false; }
        });
        log('nach dem fuenften Gebiet (Stoerungen 0 bis 5 der Geschichte): ' + erg.join(', '), sollOk && Object.keys(verschieden).length >= 3);
        K.stoerungen = altSt;
        /* Nennt die Geschichte kein Gebiet mehr, wechselt die Musik selbst reihum */
        LB.kampagne.aktuell = function () { return null; };
        schirm('hangar'); a = schirm('kran', 'lesen'); s0 = Z().starts; d = schirm('funk', 'lesen'); s0 = Z().starts - s0;
        schirm('hangar'); b = schirm('schmiede', 'lesen'); schirm('hangar'); c = schirm('mixer', 'lesen');
        LB.kampagne.aktuell = altFn;
        log('ohne Gebiet von der Geschichte reihum: ' + a + ', ' + b + ', ' + c + '; Lese-Runde direkt auf Lese-Runde bleibt bei ' + d + ' (Neustarts ' + s0 + ')',
            GEBIETE.indexOf(a) >= 0 && GEBIETE.indexOf(b) >= 0 && GEBIETE.indexOf(c) >= 0 && a !== b && b !== c && d === a && s0 === 0);
        K.gebiet = alt;
    });
    dann(100, function () {
        var W = LB.musik.WERTE, a, b, s0, z, c, d, e;
        schirm('hangar'); a = schirm('jetpack', 'spass'); z = Z(); s0 = z.starts; b = schirm('regen', 'spass');
        log('Spass-Spiele: jetpack>' + a + ' regen>' + b + ', Neustart ' + (Z().starts - s0) + ', Pegel ' + z.pegel + ', Melodie ' + (z.melodie ? 'an' : 'aus'),
            a === 'spass' && b === 'spass' && Z().starts === s0 && nah(z.pegel, W.basis) && z.melodie);
        c = schirm('disco', 'spass');
        log('disco>"' + c + '" (still, die Disco spielt selbst)', c === '');
        d = schirm('tor', 'lesen'); z = Z();
        log('tor>' + d + ', Pegel ' + z.pegel + ', Melodie ' + (z.melodie ? 'an' : 'aus'), d === 'tor' && nah(z.pegel, W.basis * W.lesen) && !z.melodie);
        e = schirm('eltern', 'eltern');
        log('eltern>"' + e + '" (still)', e === '');
        a = schirm('feierabend'); b = schirm('intro');
        log('feierabend>' + a + ' intro>' + b, a === 'nacht' && b === 'nacht');
        a = schirm('ergebnis'); z = Z(); b = schirm('tandem'); c = Z(); d = schirm('funk-lesen'); e = Z();
        log('ergebnis>' + a + ' (Pegel ' + z.pegel + '); Lesen ohne Spiel: tandem>' + b + ' (Pegel ' + c.pegel + ', Melodie ' + (c.melodie ? 'an' : 'aus') + ') funk-lesen>' + d + ' (Pegel ' + e.pegel + ')',
            a === 'hangar' && nah(z.pegel, W.basis) && z.melodie && b === 'hangar' && nah(c.pegel, W.basis * W.lesen) && !c.melodie && d === 'hangar' && nah(e.pegel, W.basis * W.lesen) && !e.melodie);
        schirm('hangar'); LB.musik.leise(); z = Z(); LB.musik.leise(false); c = Z();
        log('LB.musik.leise(): Pegel ' + z.pegel + ', Melodie ' + (z.melodie ? 'an' : 'aus') + '; leise(false): Pegel ' + c.pegel, nah(z.pegel, W.basis * W.lesen) && !z.melodie && nah(c.pegel, W.basis) && c.melodie);
        a = schirm('sieg');
        log('sieg>' + a + ' (Fanfare, ' + LB.musik.plan('sieg').dauer.toFixed(1) + ' s)', a === 'sieg');
    });
    dann(3000, function () { log('3 s spaeter laeuft noch die Fanfare: ' + LB.musik.jetzt(), LB.musik.jetzt() === 'sieg'); });
    dann(4500, function () { log('nach der Fanfare von selbst: ' + LB.musik.jetzt(), LB.musik.jetzt() === 'hangar'); });

    /* Schalter */
    dann(100, function () { schirm('hangar'); LB.stand.einstellungen.musik = false; });
    dann(600, function () { log('einstellungen.musik = false -> "' + LB.musik.jetzt() + '"', LB.musik.jetzt() === ''); LB.stand.einstellungen.musik = true; });
    dann(600, function () { log('einstellungen.musik = true -> ' + LB.musik.jetzt(), LB.musik.jetzt() === 'hangar'); LB.stand.einstellungen.ton = false; });
    dann(600, function () { log('Geraeusche aus: Musik laeuft weiter (eigener Regler) -> "' + LB.musik.jetzt() + '"', LB.musik.jetzt() === 'hangar'); LB.stand.einstellungen.ton = true; delete LB.stand.einstellungen.musik; });
    dann(600, function () { log('ton = true, musik nicht gesetzt (= an) -> ' + LB.musik.jetzt(), LB.musik.jetzt() === 'hangar'); });

    /* Piko spricht */
    var blase = null, sprichAlt = null;
    dann(100, function () {
        var W = LB.musik.WERTE, p0 = Z().pegel, p1;
        blase = LB.fx.sag('Hallo!', { dauer: 500 }); p1 = Z().pegel;
        log('LB.fx.sag: Pegel ' + p0 + ' -> ' + f3(p1) + ', Rueckgabe ist die Sprechblase: ' + !!(blase && blase.classList && blase.classList.contains('fx-blase')) +
            ', Text steht drin: ' + (blase && blase.querySelector('.txt') ? blase.querySelector('.txt').textContent : '?'),
            nah(p0, W.basis) && nah(p1, W.basis * W.duck) && !!blase && blase.classList.contains('fx-blase') && blase.querySelector('.txt').textContent === 'Hallo!');
    });
    dann(2000, function () { log('2,0 s spaeter noch leise: ' + f3(Z().pegel), Z().geduckt && nah(Z().pegel, LB.musik.WERTE.basis * LB.musik.WERTE.duck)); });
    dann(700, function () {
        var W = LB.musik.WERTE, p;
        log('2,7 s spaeter wieder ' + Z().pegel, !Z().geduckt && nah(Z().pegel, W.basis));
        schirm('kran', 'lesen'); LB.ton.sprich('Mama'); p = Z().pegel;
        log('LB.ton.sprich in der Lese-Runde: Pegel ' + f3(p) + ' (= ' + W.basis + ' x ' + W.lesen + ' x ' + W.duck + ')', nah(p, W.basis * W.lesen * W.duck));
    });
    dann(2700, function () { log('danach wieder ' + Z().pegel, nah(Z().pegel, LB.musik.WERTE.basis * LB.musik.WERTE.lesen)); schirm('hangar'); });

    /* von Hand, Hintergrund, stopp */
    dann(100, function () {
        var a = LB.musik.spiele('nacht'), j = LB.musik.jetzt(), b = LB.musik.spiele('gibtsnicht'), k;
        k = schirm('hangar');
        log('spiele("nacht") = ' + a + ' -> ' + j + '; spiele("gibtsnicht") = ' + b + '; naechster Bildschirm -> ' + k, a === true && j === 'nacht' && b === false && k === 'hangar');
    });
    dann(300, function () {
        Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } });
        document.dispatchEvent(new Event('visibilitychange'));
        log('Seite im Hintergrund -> "' + LB.musik.jetzt() + '"', LB.musik.jetzt() === '');
    });
    dann(600, function () {
        var z = Z();
        log('0,6 s spaeter: Stimmen ' + z.stimmen + ', Decks ' + z.decks, z.stimmen === 0 && z.decks === 0);
        delete document.hidden; document.dispatchEvent(new Event('visibilitychange'));
        log('Seite wieder sichtbar -> ' + LB.musik.jetzt() + ' (hidden = ' + document.hidden + ')', LB.musik.jetzt() === 'hangar' && !document.hidden);
    });
    dann(500, function () {
        var v = Z().stimmen;
        LB.musik.stopp();
        log('stopp(): vorher ' + v + ' Stimmen, jetzt() = "' + LB.musik.jetzt() + '"', v > 0 && LB.musik.jetzt() === '');
    });
    dann(600, function () {
        var z = Z(), j;
        log('0,6 s nach stopp(): Stimmen ' + z.stimmen + ', Tongeneratoren ' + z.oszis + ', Decks ' + z.decks, z.stimmen === 0 && z.oszis === 0 && z.decks === 0);
        j = schirm('hangar');
        log('naechster Bildschirm -> ' + j + '; Fehler der Musik: "' + Z().fehler + '", Fehlerliste der App ' + LB.fehler.length, j === 'hangar' && Z().fehler === '' && LB.fehler.length === 0);
        z = Z();
        log('ueber alle ' + z.starts + ' Starts: am weitesten voraus geplant ' + z.voraus.toFixed(3) + ' s (Grenze 0,3; eingestellt ' + LB.musik.WERTE.voraus + ')', z.voraus > 0 && z.voraus <= 0.3);
    });

    /* Abwechslung: Toepfe, naechstes Stueck bei jedem Betreten, Lese-Runden im Wechsel mit dem Stueck des Gebiets */
    dann(100, function () {
        var T = LB.musik.toepfe, i, h = {}, s = {}, l = [], x, v;
        LB.musik.fest(false);
        for (i = 0; i < 10; i++) { h[schirm('hangar')] = 1; s[schirm('jetpack', 'spass')] = 1; }
        log('zehnmal Hangar und Spass: ' + Object.keys(h).join(' ') + ' | ' + Object.keys(s).join(' '), Object.keys(h).length === T.hangar.length && Object.keys(s).length === T.spass.length);
        for (i = 0; i < 8; i++) { schirm('hangar'); l.push(schirm('kran', 'lesen')); }
        log('acht Lese-Runden: ' + l.join(' '), l.filter(function (n) { return T.lesen.indexOf(n) >= 0; }).length === 4 && l.every(function (n, j) { return !j || n !== l[j - 1]; }));
        x = LB.musik.jetzt(); v = [LB.musik.weiter(), LB.musik.weiter(), LB.musik.weiter()];
        log('laengere Lese-Runde: ' + [x].concat(v).join(' > '), v[0] !== x && v[1] !== v[0] && v[2] !== v[1]);
        schirm('hangar'); x = LB.musik.jetzt(); schirm('album'); log('Hangar > Album: Stueck laeuft weiter', LB.musik.jetzt() === x);
        LB.musik.fest(); schirm('hangar');
    });
    dann(100, function () {          /* Wechselzeitpunkt, mit eigener Uhr gerechnet */
        var oc = offline(0.1), M = LB.musik.maschine(oc, oc.destination), d = LB.musik.plan('hangar').dauer;
        M.start('hangar', 0, 0, 0);
        log('Wechsel erst nach 50 s und am Ende des Durchlaufs (' + d.toFixed(1) + ' s)', !M.reif(d - 0.2, 50) && !M.reif(d + 10, 50) && M.reif(2 * d - 0.2, 50) && !M.reif(2 * d - 1, 50));
    });
    /* Regler: eigener Kanal je Art, quadratisch, 0 = aus */
    dann(100, function () {
        var E = LB.stand.einstellungen, a = LB.ton.laut('ton'), m = LB.ton.laut('musik'), k = LB.ton.kanal('musik'), k2 = LB.ton.kanal('ton');
        log('Vorgabe: Effekte ' + a + ', Sprache ' + LB.ton.laut('sprache') + ', Musik ' + m + '; drei eigene Kanaele', a === 70 && m === 40 && !!k && !!k2 && k !== k2 && k === LB.ton.kanal('musik'));
        E.ton = false; log('Geraeusche aus: laut 0, Musik unberuehrt', LB.ton.laut('ton') === 0 && LB.ton.laut('musik') === 40); E.ton = true;
        LB.app.zeige('eltern', { test: true, id: 'einstellungen' });
        var r = document.querySelector('[data-laut="musik"]'), o = r && r.parentNode.querySelector('output');
        log('Elternbereich: drei Regler', document.querySelectorAll('[data-laut]').length === 3 && !!o && o.textContent === '40 %');
        r.value = 15; r.dispatchEvent(new Event('input', { bubbles: true }));
        log('Schieben: ' + o.textContent + ', Probe laeuft: ' + LB.musik.jetzt(), E.lautMusik === 15 && E.musik === true && o.textContent === '15 %' && LB.musik.jetzt() === 'hangar');
        r.value = 0; r.dispatchEvent(new Event('change', { bubbles: true }));
        log('ganz links: aus', E.musik === false && o.textContent === 'aus' && LB.ton.laut('musik') === 0);
        r.value = 40; r.dispatchEvent(new Event('change', { bubbles: true })); LB.app.zeige('hangar');
    });

    /* ================= 2) Klang ================= */
    var plaene = {};
    dann(100, function () {
        var zeilen = [], ok = true, i, j, a, b;
        ALLE.forEach(function (n) { plaene[n] = LB.musik.plan(n); });
        ALLE.forEach(function (n) {
            var p = plaene[n];
            if (!p.einmal && (p.takte < 8 || p.takte > 16)) { ok = false; }
            if (p.fremd.length) { ok = false; zeilen.push('FREMDER TON in ' + n + ': ' + p.fremd.slice(0, 4).join('; ')); }
            zeilen.push(n + ' ' + p.tonart + ' ' + p.bpm + ' (' + p.schritte + '/' + p.teiler + ', ' + p.takte + ' Takte, ' + p.dauer.toFixed(1) + ' s' + (p.einmal ? ', einmal' : '') + ')');
        });
        for (i = 0; i < ALLE.length; i++) {
            for (j = i + 1; j < ALLE.length; j++) {
                a = plaene[ALLE[i]]; b = plaene[ALLE[j]];
                if (a.bpm === b.bpm) { ok = false; zeilen.push('GLEICH: ' + a.name + ' / ' + b.name); }
            }
        }
        log('Stuecke: ' + zeilen.join(' | '));
        log('alle ' + ALLE.length + ' verschieden im Tempo, Schleifen 8 bis 16 Takte (Fanfare 4), kein Ton von Flaeche, Bass, Arpeggio oder Melodie ausserhalb der Tonleiter', ok);
    });
    ALLE.forEach(function (n) {
        dann(20, function () {
            var W = LB.musik.WERTE, p = plaene[n], sek = p.einmal ? p.dauer + 2 : 6, oc = offline(sek), M = LB.musik.maschine(oc, oc.destination), merk, h1, h2, sp = {}, mo, mv;
            var oc2 = offline(0.1), M2 = LB.musik.maschine(oc2, oc2.destination), oc3 = offline(0.1), M3 = LB.musik.maschine(oc3, oc3.destination), ohne;
            M.pegel(W.basis, 0, 0); M.start(n, 0, 0, 0); M.plane(sek + 0.5);                                     /* das wird gerechnet */
            M3.merk = merk = []; M3.start(n, 0, 0, 0); M3.plane(2 * p.dauer - p.schritt / 2);                    /* zwei ganze Durchlaeufe, nur eingeplant und gezaehlt */
            M2.merk = []; M2.leadLeise = true; M2.start(n, 0, 0, 0); M2.plane(p.dauer - p.schritt / 2);           /* ein Durchlauf wie in der Lese-Runde */
            ohne = M2.merk.filter(function (e) { return e.sp === 'lead'; }).length;
            h1 = merk.filter(function (e) { return e.t < p.dauer - 1e-6; }).length; h2 = merk.length - h1;
            merk.forEach(function (e) { sp[e.sp] = (sp[e.sp] || 0) + 1; });
            mo = zugleich(merk, true); mv = zugleich(merk, false);
            return oc.startRendering().then(function (buf) {
                var d = buf.getChannelData(0), g = mess(d, 0, sek), h = mess(d, sek / 2, p.einmal ? p.dauer : sek), ende = mess(d, sek - 0.5, sek), ok;
                ok = g.spitze >= 0.02 && g.spitze <= 0.9 && h.rms > 0.004 && mo <= 10 && sp.pad > 0 && sp.bass > 0 && sp.lead > 0 && ohne > 0 && ohne < h1 && ohne <= sp.lead * 0.62 / (p.einmal ? 1 : 2) + 1 &&
                    (p.einmal ? (h2 === 0 && ende.spitze < 0.002) : (Math.abs(h1 - h2) <= 2));
                log(n + ': ' + merk.length + ' Klaenge in zwei Durchlaeufen (' + h1 + ' + ' + h2 + '; Flaeche ' + sp.pad + ', Bass ' + sp.bass + ', Melodie ' + sp.lead + ', Arpeggio ' + (sp.arp || 0) +
                    ', Schlagwerk ' + (sp.perc || 0) + '); Melodie in der Lese-Runde: ' + ohne + '; zugleich hoechstens ' + mo + ' Tongeneratoren (' + mv + ' Stimmen); ' + sek.toFixed(1) + ' s gerechnet: Spitze ' +
                    f3(g.spitze) + ', Mittel ' + f3(g.rms) + (p.einmal ? ', letzte 0,5 s Spitze ' + ende.spitze.toFixed(4) : ', 2. Haelfte Mittel ' + f3(h.rms)) + '; Lese-Runde: Spitze ' + f3(g.spitze * W.lesen), ok);
            });
        });
    });
    dann(20, function () {       /* Leiserwerden im gerechneten Ton */
        var W = LB.musik.WERTE, oc = offline(9), M = LB.musik.maschine(oc, oc.destination);
        M.pegel(W.basis, 0, 0); M.start('hangar', 0, 0, 0); M.plane(9);
        M.pegel(W.basis * W.duck, 3, 0.06); M.pegel(W.basis, 5.5, 0.35);
        return oc.startRendering().then(function (buf) {
            var d = buf.getChannelData(0), a = mess(d, 0.5, 3).rms, b = mess(d, 3.4, 5.5).rms, c = mess(d, 7, 9).rms;
            log('Piko spricht (gerechnet, hangar): Mittel vorher ' + f3(a) + ', waehrenddessen ' + f3(b) + ' (' + Math.round(b / a * 100) + ' %), danach ' + f3(c) + ' (' + Math.round(c / a * 100) + ' %)',
                b < a * 0.45 && b > a * 0.1 && c > a * 0.7);
        });
    });
    dann(20, function () {       /* Stopp im gerechneten Ton */
        var W = LB.musik.WERTE, oc = offline(4), M = LB.musik.maschine(oc, oc.destination), v;
        M.pegel(W.basis, 0, 0); M.start('spass', 0, 0, 0); M.plane(2.0 + W.voraus); v = M.stimmen();
        M.still(2.0, 0.12);
        return oc.startRendering().then(function (buf) {
            var d = buf.getChannelData(0), a = mess(d, 0.5, 2.0), b = mess(d, 2.3, 4);
            return new Promise(function (r) { setTimeout(r, 50); }).then(function () {
                log('Stopp bei 2,0 s (gerechnet, spass): vorher Mittel ' + f3(a.rms) + ', ab 2,3 s Spitze ' + b.spitze.toFixed(6) + '; Stimmen eingeplant ' + v + ', nach dem Ausklingen noch ' + M.stimmen(),
                    a.rms > 0.005 && b.spitze < 0.0001 && M.stimmen() === 0);
            });
        });
    });
    dann(20, function () {       /* Ueberblenden im gerechneten Ton */
        var W = LB.musik.WERTE, oc = offline(7), M = LB.musik.maschine(oc, oc.destination), merk;
        M.merk = merk = []; M.pegel(W.basis, 0, 0); M.start('hangar', 0, 0, 0); M.plane(3.0 + W.voraus);
        M.start('spass', 3.04, W.blende, W.blende); M.plane(7);
        return oc.startRendering().then(function (buf) {
            var d = buf.getChannelData(0), w = [[1, 3], [3, 3.4], [3.4, 3.8], [3.8, 4.4], [5, 7]].map(function (x) { return mess(d, x[0], x[1]); }), g = mess(d, 0, 7);
            var spaet = merk.filter(function (e) { return e.deck === 'hangar' && e.t > 3.0 + W.voraus; }).length, aus = 3.04 + W.blende + 0.03, beide;
            /* das alte Stueck wird nach der Blende abgeschaltet: so viele Tongeneratoren laufen waehrend des Uebergangs hoechstens zugleich */
            beide = zugleich(merk.filter(function (e) { return e.deck !== 'hangar' || e.t < aus; }).map(function (e) {
                return { t: e.t, bis: e.deck === 'hangar' ? Math.min(e.bis, aus) : e.bis, osz: e.osz };
            }), true);
            log('Ueberblenden hangar -> spass bei 3,0 s (gerechnet): Mittel ' + w.map(function (x) { return f3(x.rms); }).join(' / ') + ' (vorher / 0-0,4 / 0,4-0,8 / 0,8-1,4 / danach), Spitze ' + f3(g.spitze) +
                ', vom alten Stueck danach neu eingeplant: ' + spaet + ', Tongeneratoren zugleich im Uebergang hoechstens ' + beide, w.every(function (x) { return x.rms > 0.004; }) && g.spitze < 0.9 && spaet === 0 && beide <= 14);
        });
    });
    dann(20, function () { durch = true; log('fertig: Fehlerliste der App ' + LB.fehler.length + ', Fehler der Musik "' + Z().fehler + '"', LB.fehler.length === 0 && Z().fehler === ''); });

    function warte(n) {
        setTimeout(function () {
            if (LB.musik && LB.stand && LB.app && LB.app.aktuell() === 'hangar') { return lauf(); }
            if (n > 0) { return warte(n - 1); }
            log('Hangar ist nicht erschienen oder LB.musik fehlt (schirm=hangar&demo=1 ?)', false);
        }, 100);
    }
    window.addEventListener('DOMContentLoaded', function () {
        warte(40);
        setTimeout(function () { if (!durch) { log('Test ist nach 80 s (gedachter Zeit) nicht durchgelaufen', false); } }, 80000);
    });
})();
