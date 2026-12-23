/* Familie: Papa-Funk, Gutscheine, echte Schatzsuche, Agentenbuch, Familienstimmen, Drucken (Urkunde, Ausmalbild, Karten).
   Alles bleibt auf dem Geraet, nichts wird je verschickt. Die Texte der Eltern stehen im Spielstand (LB.stand.familie),
   die Tonaufnahmen in einer eigenen Datenbank (lesebot-familie). In die Ereignisliste kommen nur Zahlen, nie die Texte
   der Eltern – der "Bericht ohne Namen" soll auch keine Namen aus Nachrichten enthalten.
   Kinder-Bildschirme: funk-lesen, gutschein, gutscheine, schatzsuche, agentenbuch, malbild
   (die Spiele 'funk' und 'schatz' sind andere Dateien – deshalb heissen die Bildschirme hier anders).
   Eltern-Reiter: funk, gutscheine, schatzsuche, stimmen, drucken. */
(function () {
    'use strict';
    var LB = window.LB;
    var DEMO = location.protocol === 'file:' && /[?&]demo=/.test(location.search);
    var WER = ['Papa', 'Mama', 'Oma', 'Opa'];
    var intern = {};

    /* ---------- Daten ---------- */
    function F() {
        var S = LB.stand, f = S.familie || (S.familie = {}), A;
        if (!Array.isArray(f.funk)) { f.funk = []; }
        if (!Array.isArray(f.gutscheine)) { f.gutscheine = []; }
        if (!(f.gsAbstand > 0)) { f.gsAbstand = 7; gsAufraeumen(f); }          /* Mindestabstand zweier Gutscheine in Tagen; fehlt er, ist der Stand aus der Zeit davor */
        if (f.schatz === undefined) { f.schatz = null; }
        if (!f.schatzFertig) { f.schatzFertig = 0; }
        if (!f.gebietZeit) { f.gebietZeit = {}; }
        A = f.agentenbuch || (f.agentenbuch = {});
        if (A.an === undefined) { A.an = true; }
        if (A.offen === undefined) { A.offen = null; }
        if (!A.benutzt) { A.benutzt = []; }
        if (!A.zahl) { A.zahl = { angeboten: 0, notiert: 0, gefragt: 0, geschafft: 0, gezeigt: 0 }; }
        return f;
    }
    function ev(typ, d) { return LB.speicher.ereignis(typ, d); }
    function heute() { return LB.tag(); }
    function nach(id, liste) { return liste.filter(function (x) { return x.id === id; })[0] || null; }
    function datum(t, mitZeit) {
        var d = new Date(t);
        function p(n) { return ('0' + n).slice(-2); }
        return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + (mitZeit ? ', ' + p(d.getHours()) + ':' + p(d.getMinutes()) : '');
    }

    /* ---------- Text: welche Woerter kann das Kind schon lesen? ---------- */
    function zerlege(text) {
        var aus = [], re = /[A-Za-zÄÖÜäöüß]+/g, m, i = 0;
        text = String(text == null ? '' : text);
        while ((m = re.exec(text))) {
            if (m.index > i) { aus.push({ t: text.slice(i, m.index), wort: false }); }
            aus.push({ t: m[0], wort: true, ok: LB.lernen.lesbar(m[0]) });
            i = m.index + m[0].length;
        }
        if (i < text.length) { aus.push({ t: text.slice(i), wort: false }); }
        return aus;
    }
    function zaehle(text) {
        var n = 0, ok = 0, fehlt = {}, bek = {};
        LB.lernen.bekannt().forEach(function (g) { bek[g] = 1; });
        zerlege(text).forEach(function (x) {
            if (!x.wort) { return; }
            n += 1;
            if (x.ok) { ok += 1; } else { LB.inhalt.braucht(x.t).forEach(function (g) { if (!bek[g]) { fehlt[g] = 1; } }); }
        });
        return { n: n, ok: ok, anteil: n ? Math.round(ok / n * 100) / 100 : 1, fehlt: Object.keys(fehlt) };
    }
    /* Eltern sehen gruen (lesbar) und grau (noch nicht) */
    function elternWorte(text) {
        return zerlege(text).map(function (x) {
            return x.wort ? '<span class="fam-w ' + (x.ok ? 'ok' : 'nein') + '">' + LB.esc(x.t) + '</span>' : LB.esc(x.t);
        }).join('');
    }
    /* Das Kind sieht alles; was es noch nicht lesen kann, ist blasser (Papa hilft) */
    function kindWorte(text) {
        return zerlege(text).map(function (x) {
            return x.wort && !x.ok ? '<span class="fam-blass">' + LB.esc(x.t) + '</span>' : LB.esc(x.t);
        }).join('');
    }
    function sauber(text, max) { return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, max); }

    /* ---------- Helfer fuer die Kinder-Bildschirme ---------- */
    function sag(text, dauer, stumm) {
        var b = LB.fx.sag(text, { dauer: dauer || 2600, sprich: !stumm });
        b.classList.add('fam-blase');
        return b;
    }
    function kopf(titel, ohr) {
        return '<div class="fam-oben"><button class="rund fam-raus" aria-label="Zurück">✕</button><h2>' + titel + '</h2>' +
            (ohr ? '<button class="rund rd-ohr fam-ohr" aria-label="Noch einmal hören">👂</button>' : '<span class="fam-luecke"></span>') + '</div>';
    }
    /* Ansage: Piko sagt, was zu tun ist. Ohr-Knopf wiederholt sie; passiert lange nichts, wiederholt Piko sie von selbst
       (gleiche Einstellung wie in den Lese-Runden). Liefert die Aufraeum-Funktion. */
    function ansage(B, text, spiel) {
        var ruhe = LB.jetzt(), mal = 0, tot = false, ohr = LB.q('.fam-ohr', B), erst, wache;
        function sage(auto, still) {
            if (tot) { return; }
            sag(text, 3600);
            if (!still) { ev('anleitung', { spiel: spiel, auto: !!auto, stufe: null, item: null }); }
        }
        B.addEventListener('pointerdown', function () { ruhe = LB.jetzt(); }, true);
        if (ohr) { ohr.addEventListener('click', function () { LB.ton.spiel('klick'); sage(false); }); }
        wache = setInterval(function () {
            if (tot || document.hidden) { ruhe = LB.jetzt(); return; }
            var n = LB.stand.einstellungen.wiederholNach, still = (LB.jetzt() - ruhe) / 1000;
            if (n && still >= n * (mal + 1) && mal < 2) { mal += 1; sage(true); }
        }, 1000);
        erst = setTimeout(function () { sage(false, true); }, 500);
        return function () { tot = true; clearInterval(wache); clearTimeout(erst); };
    }

    /* Tastatur wie an einem Code-Terminal: nur die freigegebenen Buchstaben (und die, die die Zielwoerter brauchen).
       Leeres Feld = grosse Buchstaben (Namenwoerter beginnen gross), danach kleine – so sieht das Getippte aus wie auf dem Zettel. */
    function tasten(ziele) {
        var m = {};
        LB.lernen.bekannt().forEach(function (g) {
            if (g === 'dd') { return; }
            if (g === 'dh') { m.h = 1; return; }
            g.split('').forEach(function (c) { m[c] = 1; });
        });
        (ziele || []).forEach(function (t) { t.toLowerCase().split('').forEach(function (c) { if (/[a-zäöüß]/.test(c)) { m[c] = 1; } }); });
        return 'abcdefghijklmnopqrstuvwxyzäöüß'.split('').filter(function (c) { return m[c]; });
    }
    function schoen(t) { return t && t.charAt(0) !== 'ß' ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
    function terminal(B, ziele, beiOk) {
        var ein = LB.q('.fam-eingabe', B), feld = LB.q('.fam-tasten', B), text = '', zu = false, max = 4;
        (ziele || []).forEach(function (z) { if (z.length + 3 > max) { max = z.length + 3; } });
        function mal() {
            ein.innerHTML = '<span>' + LB.esc(schoen(text)) + '</span><i class="fam-strich"></i>';
            feld.classList.toggle('gross', !text);
        }
        function taste(c) {
            if (zu) { return; }
            if (c === 'weg') { text = text.slice(0, -1); LB.ton.spiel('ziel'); }
            else if (c === 'ok') { if (text) { beiOk(schoen(text)); } else { LB.fx.ruettel(ein); } }
            else if (text.length < max) { text += c; LB.ton.spiel('klick'); }
            else { LB.fx.ruettel(ein); }
            mal();
        }
        feld.innerHTML = tasten(ziele).map(function (c) {
            return '<button class="fam-taste' + (c === 'ß' ? ' sz' : '') + '" data-c="' + c + '">' + c + '</button>';
        }).join('') + '<span class="fam-umbruch"></span><button class="fam-taste breit weg" data-c="weg" aria-label="Löschen">⌫</button>' +
            '<button class="fam-taste breit ok" data-c="ok" aria-label="Fertig">✔</button>';
        feld.addEventListener('click', function (e) { var k = e.target.closest('button'); if (k) { taste(k.dataset.c); } });
        /* echte Tastatur (am Rechner, mit Bluetooth-Tastatur) */
        function druck(e) {
            var c = (e.key || '').toLowerCase();
            if (e.key === 'Backspace') { taste('weg'); } else if (e.key === 'Enter') { taste('ok'); }
            else if (c.length === 1 && feld.querySelector('[data-c="' + c.replace(/["\\]/g, '') + '"]')) { taste(c); }
        }
        window.addEventListener('keydown', druck);
        mal();
        return {
            leer: function () { text = ''; mal(); }, sperre: function (an) { zu = !!an; }, text: function () { return text; },
            aus: function () { window.removeEventListener('keydown', druck); }
        };
    }

    /* Eltern-Reiter: bei jedem Malen ein frischer Behaelter, damit alte Horcher mit ihm verschwinden.
       bau(w, male): male() malt den Reiter neu und liefert den neuen Behaelter. */
    function reiter(id, n, bau) {
        LB.eltern.reiter({ id: id, n: n, mal: function (el) {
            function male() {
                var w = LB.el('div', { class: 'fam-el fam-el-' + id });
                el.innerHTML = ''; el.appendChild(w);
                bau(w, male);
                return w;
            }
            male();
        } });
    }
    function meldung(w, text, schlecht) {
        var m = LB.q('.fam-meldung', w);
        if (m) { m.textContent = text || ''; m.classList.toggle('schlecht', !!schlecht); }
    }
    /* Eingabefeld der Eltern mit laufender Anzeige: gruen = lesbar, grau = noch nicht */
    function schreibHtml(o) {
        return '<div class="fam-schreib"><label class="fam-vonzeile">Von <select class="fam-von">' +
            WER.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>' +
            '<textarea class="fam-text" rows="' + (o.zeilen || 2) + '" maxlength="' + o.max + '" placeholder="' + LB.esc(o.platz || '') +
            '" autocomplete="off" spellcheck="false"></textarea>' +
            '<div class="fam-vorschau"></div><p class="el-klein fam-zahl"></p>' +
            '<p class="el-klein"><span class="fam-w ok">grün</span> = kann das Kind mit den freigegebenen Buchstaben schon lesen · <span class="fam-w nein">grau</span> = noch nicht</p></div>';
    }
    function schreibAn(w, max) {
        var ta = LB.q('.fam-text', w), vor = LB.q('.fam-vorschau', w), zahl = LB.q('.fam-zahl', w);
        function neu() {
            var t = ta.value, z = zaehle(t);
            vor.innerHTML = t.trim() ? elternWorte(t) : '<span class="fam-leer">Hier steht beim Tippen, was das Kind schon lesen kann.</span>';
            zahl.innerHTML = (z.n ? '<b>' + z.ok + ' von ' + z.n + ' Wörtern lesbar</b> · ' : '') + t.length + ' / ' + max + ' Zeichen' +
                (z.fehlt.length ? ' · es fehlen: ' + LB.esc(z.fehlt.map(function (g) { return LB.inhalt.NAME[g] || g; }).join(', ')) : '');
        }
        ta.addEventListener('input', neu);
        neu();
        return {
            text: function () { return ta.value; }, von: function () { return LB.q('.fam-von', w).value; },
            setze: function (t) { ta.value = t; neu(); }, leer: function () { ta.value = ''; neu(); }
        };
    }
    function lesbarText(text) { var z = zaehle(text); return z.ok + ' von ' + z.n + ' Wörtern lesbar'; }
    /* Zahlen aus der Ereignisliste in einen Reiter setzen (kommt nach, sobald die Liste gelesen ist) */
    function zahlenIn(w, bereich) {
        var el = LB.q('.fam-zahlen', w);
        if (!el) { return; }
        LB.speicher.ereignisse().then(function (liste) {
            if (!el.isConnected) { return; }
            el.innerHTML = auswertungHtml(auswertung(liste), bereich);
        });
    }

    /* ====================================================================================================
       1. PAPA-FUNK
       ==================================================================================================== */
    function funkUngelesen() { return F().funk.filter(function (m) { return !m.gelesen; }); }
    function funkSende(text, von) {
        var f = F(), z, m;
        text = sauber(text, 120);
        if (!text) { return null; }
        z = zaehle(text);
        m = { id: LB.id(), text: text, von: WER.indexOf(von) >= 0 ? von : 'Papa', zeit: LB.jetzt(), gelesen: 0, gehoert: 0 };
        f.funk.push(m);
        /* nicht endlos wachsen: die aeltesten gelesenen fallen weg */
        while (f.funk.length > 40 && f.funk.some(function (x) { return x.gelesen; })) {
            f.funk.splice(f.funk.indexOf(f.funk.filter(function (x) { return x.gelesen; })[0]), 1);
        }
        ev('funk', { was: 'gesendet', id: m.id, von: m.von, woerter: z.n, lesbar: z.ok, anteil: z.anteil, zeichen: text.length });
        LB.speicher.sichern();
        return m;
    }
    function knistern() {
        if (!LB.stand || LB.stand.einstellungen.ton === false) { return; }
        try {
            var c = LB.ton.audio(), n, buf, d, i, laut = 0, s, f, g, o, og;
            if (!c) { return; }
            n = Math.floor(c.sampleRate * 0.9); buf = c.createBuffer(1, n, c.sampleRate); d = buf.getChannelData(0);
            for (i = 0; i < n; i++) {
                if (Math.random() < 0.0015) { laut = 1; }
                laut *= 0.996;
                d[i] = (Math.random() * 2 - 1) * (0.12 + laut * 0.7) * (1 - i / n * 0.6);
            }
            s = c.createBufferSource(); f = c.createBiquadFilter(); g = c.createGain();
            f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; g.gain.value = 0.3;
            s.buffer = buf; s.connect(f); f.connect(g); g.connect(LB.ton.kanal('ton', c)); s.start();
            o = c.createOscillator(); og = c.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(2400, c.currentTime); o.frequency.exponentialRampToValueAtTime(700, c.currentTime + 0.8);
            og.gain.setValueAtTime(0.03, c.currentTime); og.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.85);
            o.connect(og); og.connect(LB.ton.kanal('ton', c)); o.start(); o.stop(c.currentTime + 0.9);
        } catch (e) { /* Ton ist nie ein Grund fuer einen Absturz */ }
    }

    LB.app.registriere('funk-lesen', function (B) {
        var m = funkUngelesen()[0], timer = [], gehoert = 0, start = LB.jetzt(), fertig = false, z, brief, ok;
        if (!m) { return LB.app.zeige('hangar'); }
        z = zaehle(m.text);
        B.innerHTML = '<div class="fam-k fam-funk"><div class="fam-oben"><button class="rund fam-raus" aria-label="Zurück">✕</button><h2>Funk von ' + LB.esc(m.von) + '</h2>' +
            '<button class="rund rd-ohr fam-ohr" aria-label="Anhören">👂</button></div>' +
            '<div class="fam-mitte"><div class="fam-radio"><span class="fam-welle"></span><span class="fam-geraet">📻</span><span class="fam-welle r"></span></div>' +
            '<div class="lesetafel lesetext fam-brief' + (m.text.length > 60 ? ' lang' : '') + '" hidden>' + kindWorte(m.text) + '</div></div>' +
            '<div class="fam-unten"><button class="knopf los fam-ok" hidden><span class="ic">👍</span><span class="wort">Verstanden</span></button></div></div>';
        brief = LB.q('.fam-brief', B); ok = LB.q('.fam-ok', B);
        knistern();
        ev('funk', { was: 'geoeffnet', id: m.id, woerter: z.n, lesbar: z.ok, anteil: z.anteil });
        timer.push(setTimeout(function () { brief.hidden = false; ok.hidden = false; LB.ton.spiel('einrasten'); start = LB.jetzt(); }, 900));
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k || fertig) { return; }
            if (k.classList.contains('fam-raus')) { LB.ton.spiel('klick'); return LB.app.zeige('hangar'); }
            if (k.classList.contains('fam-ohr')) {
                /* Vorlesen nur auf Wunsch – und das steht in der Auswertung */
                gehoert += 1; m.gehoert = (m.gehoert || 0) + 1;
                LB.ton.spiel('klick'); LB.ton.sprich(m.text);
                return ev('funk', { was: 'vorgelesen', id: m.id, nr: gehoert, ms: LB.jetzt() - start });
            }
            if (k.classList.contains('fam-ok')) {
                fertig = true; m.gelesen = LB.jetzt();
                ev('funk', { was: 'gelesen', id: m.id, woerter: z.n, lesbar: z.ok, anteil: z.anteil, vorgelesen: gehoert, ms: m.gelesen - start, wartezeit: m.gelesen - m.zeit });
                LB.speicher.sichern(true);
                LB.ton.spiel('gut'); LB.fx.funkenAn(brief, ['📻', '✨', '⭐'], 12);
                timer.push(setTimeout(function () { if (funkUngelesen().length) { LB.app.zeige('funk-lesen'); } else { LB.app.weiter(); } }, 800));
            }
        });
        return function () { timer.forEach(clearTimeout); };
    });

    LB.hangar.knopf({
        bild: '📻', wort: 'Funk', klick: function () { LB.app.zeige('funk-lesen'); },
        sichtbar: function () { return funkUngelesen().length > 0; }, marke: function () { return String(funkUngelesen().length); }
    });

    reiter('funk', 'Funk', function (w, male) {
        var f = F(), A = f.agentenbuch, feld;
        w.innerHTML =
            '<p>Eine kurze Nachricht an das Kind. Im Hangar erscheint dann der Knopf „Funk“. Das Kind liest selbst – vorgelesen wird nur, wenn es das Ohr antippt (das steht dann hier).</p>' +
            schreibHtml({ max: 120, platz: 'z. B. Hallo! Papa ist um 6 da.' }) +
            '<div class="reihe"><button type="button" class="el-knopf haupt fam-senden">Senden</button></div><div class="fam-meldung"></div>' +
            '<h3>Gesendet</h3><div class="fam-liste">' + (f.funk.length ? f.funk.slice().reverse().map(function (m) {
                return '<div class="el-kasten fam-eintrag"><div class="fam-etext">' + elternWorte(m.text) + '</div><div class="el-klein">von ' + LB.esc(m.von) + ' · ' + datum(m.zeit, true) +
                    ' · ' + lesbarText(m.text) + ' · ' + (m.gelesen ? 'gelesen am ' + datum(m.gelesen, true) + (m.gehoert ? ' (' + m.gehoert + '-mal vorlesen lassen)' : ' (ohne Vorlesen)') : '<b>noch nicht gelesen</b>') +
                    '</div><button type="button" class="el-knopf fam-weg" data-fam-id="' + m.id + '">Löschen</button></div>';
            }).join('') : '<p class="leer">Noch nichts gesendet.</p>') + '</div>' +
            '<h3>Agentenbuch</h3>' +
            '<label class="el-zeile"><span>Agentenbuch: Nach einem Einsatz zeigt das Spiel höchstens einmal am Tag ein Codewort zum Aufschreiben in ein Papierheft. Am nächsten Tag fragt es danach. Immer freiwillig.</span>' +
            '<input type="checkbox" class="fam-ab"' + (A.an ? ' checked' : '') + '></label>' +
            '<p class="el-klein">' + (A.offen ? 'Offenes Codewort: <b>' + LB.esc(A.offen.text) + '</b> (vom ' + datum(new Date(A.offen.tag + 'T12:00:00').getTime()) + '). ' : 'Kein Codewort offen. ') +
            'Bisher: ' + A.zahl.angeboten + ' angeboten, ' + A.zahl.notiert + ' notiert, ' + A.zahl.geschafft + ' am nächsten Tag getippt (' + A.zahl.gezeigt + '-mal mit „Zeig es mir“). ' +
            'Die Heftseite zum Drucken steht im Reiter „Drucken“.</p>' +
            '<h3>Zahlen</h3><div class="fam-zahlen"></div>';
        feld = schreibAn(w, 120);
        w.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.classList.contains('fam-senden')) {
                if (!funkSende(feld.text(), feld.von())) { return meldung(w, 'Bitte erst etwas schreiben.', true); }
                return meldung(male(), 'Gesendet. Im Hangar erscheint jetzt der Knopf „Funk“.');
            }
            if (k.classList.contains('fam-weg')) {
                f.funk = f.funk.filter(function (m) { return m.id !== k.dataset.famId; });
                ev('funk', { was: 'geloescht', id: k.dataset.famId }); LB.speicher.sichern();
                return male();
            }
        });
        LB.q('.fam-ab', w).addEventListener('change', function (e) {
            A.an = !!e.target.checked;
            if (!A.an) { A.faellig = false; }
            ev('agentenbuch', { was: A.an ? 'an' : 'aus' }); LB.speicher.sichern();
        });
        zahlenIn(w, ['funk', 'agentenbuch']);
    });

    /* ====================================================================================================
       2. GUTSCHEINE
       ==================================================================================================== */
    function gebiete() { return (LB.kampagne && LB.kampagne.GEBIETE) || []; }
    function gebietNr() { return LB.kampagne ? LB.kampagne.stand().gebiet : 0; }
    function gsAnlegen(text, von, wann, gebiet) {
        var g, z;
        text = sauber(text, 60);
        if (!text) { return null; }
        /* 'einsatz' = der Reihe nach verteilt (Vorgabe) · 'gleich' = beim naechsten Einsatz · 'gebiet' = fruehestens nach dem Gebiet */
        if (wann !== 'gebiet' || !nach(gebiet, gebiete())) { wann = wann === 'gleich' ? 'gleich' : 'einsatz'; gebiet = null; }
        z = zaehle(text);
        g = { id: LB.id(), text: text, von: WER.indexOf(von) >= 0 ? von : 'Papa', wann: wann, gebiet: gebiet, zeit: LB.jetzt(), da: 0, gezeigt: false, eingeloest: 0 };
        F().gutscheine.push(g);
        ev('gutschein', { was: 'angelegt', id: g.id, wann: wann, gebiet: gebiet, woerter: z.n, lesbar: z.ok, anteil: z.anteil });
        LB.speicher.sichern();
        return g;
    }
    function gsUebergib(g, grund) {
        var z = zaehle(g.text);
        g.da = LB.jetzt(); g.gezeigt = false; F().gsZuletzt = g.da;
        ev('gutschein', { was: 'uebergeben', id: g.id, grund: grund, woerter: z.n, lesbar: z.ok, anteil: z.anteil, wartezeit: g.da - g.zeit });
        LB.speicher.sichern();
    }
    function gsNeu() { return F().gutscheine.filter(function (g) { return g.da && !g.gezeigt && !g.eingeloest; }); }
    function gsDa() { return F().gutscheine.filter(function (g) { return g.da; }); }
    /* ---------- Gutscheine ueber die Zeit verteilen ----------
       Es kommt immer nur EINER, der aelteste zuerst, und zwischen zweien liegen mindestens F().gsAbstand Tage (Vorgabe 7; Kalendertage).
       Der allererste kommt nach dem dritten Einsatz. Gutscheine fuer ein Gebiet stellen sich hinten an, sobald das Gebiet geschafft ist.
       Nur 'gleich' (von den Eltern ausdruecklich gewaehlt) wartet nicht. */
    var GS_ERST = 3;
    function mitternacht(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
    function gsReihe() { return F().gutscheine.filter(function (g) { return !g.da && (g.wann === 'einsatz' || g.frei); }).sort(function (a, b) { return (a.frei || a.zeit) - (b.frei || b.zeit); }); }
    function gsLetzter() { return F().gutscheine.reduce(function (m, g) { return Math.max(m, g.da || 0); }, F().gsZuletzt || 0); }
    /* Fruehester Zeitpunkt fuer den n-ten Wartenden (0 = der naechste); 0 = jetzt */
    function gsTermin(n) {
        var l = gsLetzter(), d;
        if (!l) { l = n ? LB.jetzt() : 0; n -= 1; if (!l) { return 0; } }
        d = new Date(mitternacht(l)); d.setDate(d.getDate() + F().gsAbstand * (n + 1));
        return d.getTime();
    }
    function gsDran() { return gsLetzter() ? LB.jetzt() >= gsTermin(0) : LB.stand.zaehler.leseRunden >= GS_ERST; }
    function gsZurueck(g) {
        g.da = 0; g.gezeigt = false; g.eingeloest = 0; g.wann = 'einsatz'; g.gebiet = null; delete g.frei;
        ev('gutschein', { was: 'zurueck', id: g.id }); LB.speicher.sichern();
    }
    /* Einmalig fuer Spielstaende aus der Zeit, als mehrere auf einmal kamen: vom selben Tag bleibt der erste, die uebrigen warten wieder */
    function gsAufraeumen(f) {
        var tage = {};
        f.gutscheine.filter(function (g) { return g.da && !g.eingeloest; }).sort(function (a, b) { return a.da - b.da; }).forEach(function (g) {
            var t = LB.tag(g.da);
            if (!tage[t]) { tage[t] = 1; return; }
            g.da = 0; g.gezeigt = false; g.wann = 'einsatz'; g.gebiet = null; g.wieder = 1;
        });
    }
    /* Ein Gebiet ist geschafft: Gutscheine, die auf dieses (oder ein frueheres) Gebiet warten, stellen sich an */
    LB.an('gebiet', function (d) {
        var liste = gebiete(), id = d && d.gebiet && d.gebiet.id, nr = liste.indexOf(nach(id, liste));
        /* Tag, an dem das Gebiet geschafft wurde (Urkunde): eine spaetere Stoerung im selben Gebiet ueberschreibt ihn nicht */
        if (id && !(d.stoerung && F().gebietZeit[id])) { F().gebietZeit[id] = LB.jetzt(); }
        F().gutscheine.forEach(function (g) {
            var i = liste.indexOf(nach(g.gebiet, liste));
            if (!g.da && !g.frei && g.wann === 'gebiet' && (g.gebiet === id || (i >= 0 && nr >= 0 && i <= nr))) { g.frei = LB.jetzt(); }
        });
    });
    /* Ein Einsatz ist geschafft: hoechstens ein Gutschein */
    LB.an('runde', function () {
        var g = F().gutscheine.filter(function (x) { return !x.da && x.wann === 'gleich'; })[0];
        if (g) { return gsUebergib(g, 'gleich'); }
        g = gsReihe()[0];
        if (g && gsDran()) { gsUebergib(g, 'einsatz'); }
    });
    LB.app.vorHangar(function () {
        var g = gsNeu()[0];
        return g ? { schirm: 'gutschein', daten: { id: g.id } } : null;
    });

    function ticketHtml(g, gross) {
        return '<div class="fam-ticket' + (gross ? ' gross' : '') + (g.eingeloest ? ' weg' : '') + '"' + (gross ? '' : ' data-id="' + g.id + '"') + '>' +
            '<div class="fam-t-kopf"><span>🎟️</span><b>Gutschein</b><span>⭐</span></div>' +
            '<div class="lesetext fam-t-text' + (g.text.length > 30 ? ' lang' : '') + '">' + kindWorte(g.text) + '</div><div class="fam-t-fuss">von ' + LB.esc(g.von) + '</div>' +
            (g.eingeloest ? '<div class="fam-stempel">✔</div>' : '') + '</div>';
    }
    LB.app.registriere('gutschein', function (B, daten) {
        var f = F(), g = (daten.id && nach(daten.id, f.gutscheine)) || gsNeu()[0], start = LB.jetzt(), erst, timer = [];
        if (!g || !g.da) { return LB.app.zeige('hangar'); }
        erst = !g.gezeigt && !g.eingeloest;
        B.innerHTML = '<div class="fam-k fam-gs"><div class="strahlen"></div><h2>' + (g.eingeloest ? 'Eingelöst!' : 'Ein Gutschein!') + '</h2>' + ticketHtml(g, true) +
            '<div class="fam-unten"><button class="knopf los fam-ok"><span class="ic">' + (g.eingeloest ? '↩' : '🎟️') + '</span><span class="wort">' +
            (g.eingeloest ? 'Zurück' : 'Einlösen bei ' + LB.esc(g.von)) + '</span></button></div></div>';
        if (erst) {
            LB.ton.spiel('kapsel'); LB.fx.konfetti();
            timer.push(setTimeout(function () { sag('Ein Gutschein für dich!', 2200); }, 500));
        }
        B.addEventListener('click', function (e) {
            if (!e.target.closest('.fam-ok')) { return; }
            LB.ton.spiel('klick');
            if (erst) { ev('gutschein', { was: 'angesehen', id: g.id, ms: LB.jetzt() - start }); }
            g.gezeigt = true; LB.speicher.sichern();
            if (daten.liste) { return LB.app.zeige('gutscheine'); }
            LB.app.weiter();
        });
        return function () { timer.forEach(clearTimeout); };
    });
    LB.app.registriere('gutscheine', function (B) {
        var liste = gsDa().slice().reverse();
        if (!liste.length) { return LB.app.zeige('hangar'); }
        B.innerHTML = '<div class="fam-k fam-gsliste">' + kopf('Gutscheine', false) + '<div class="fam-tickets">' +
            liste.map(function (g) { return '<button class="fam-tknopf">' + ticketHtml(g, false) + '</button>'; }).join('') + '</div></div>';
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'), t; if (!k) { return; }
            LB.ton.spiel('klick');
            if (k.classList.contains('fam-raus')) { return LB.app.zeige('hangar'); }
            t = LB.q('.fam-ticket', k);
            if (t) { LB.app.zeige('gutschein', { id: t.dataset.id, liste: true }); }
        });
    });
    LB.hangar.knopf({
        bild: '🎟️', wort: 'Gutscheine', klick: function () { LB.app.zeige('gutscheine'); },
        sichtbar: function () { return gsDa().length > 0; },
        marke: function () { var n = gsDa().filter(function (g) { return !g.eingeloest; }).length; return n ? String(n) : ''; }
    });

    reiter('gutscheine', 'Gutscheine', function (w, male) {
        var f = F(), nr = gebietNr(), liste = gebiete(), feld;
        function wartetText(g) {
            var x = nach(g.gebiet, liste), n = gsReihe().indexOf(g), t;
            if (g.wann === 'gebiet' && x && !g.frei) { return 'wartet auf das Gebiet „' + LB.esc(x.n) + '“'; }
            if (g.wann === 'gleich') { return 'kommt nach dem nächsten geschafften Einsatz'; }
            t = gsTermin(n);
            return (g.wieder ? 'zurück in der Reihe (es waren mehrere auf einmal gekommen) · ' : '') + 'Platz ' + (n + 1) + ' in der Reihe, kommt ' + (t ? 'frühestens am ' + datum(Math.max(t, LB.jetzt())) : 'nach dem dritten Einsatz');
        }
        w.innerHTML =
            '<p>Gutscheine für die echte Welt. Das Kind bekommt den Gutschein groß gezeigt und muss ihn lesen, um zu wissen, was es bekommt. Eingelöst wird bei Ihnen.</p>' +
            '<label class="el-zeile"><span><b>Verteilen:</b> höchstens ein Gutschein<br><span class="el-klein">Sie können viele auf Vorrat anlegen. Der älteste kommt zuerst.</span></span><select class="fam-abstand">' +
            [[1, 'am Tag'], [3, 'alle 3 Tage'], [7, 'in der Woche'], [14, 'alle 2 Wochen']].map(function (x) { return '<option value="' + x[0] + '"' + (f.gsAbstand === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
            schreibHtml({ max: 60, zeilen: 1, platz: 'z. B. Papa baut mit dir' }) +
            '<div class="fam-chips">' + ['Eine Folge Ninjago', 'Papa baut mit dir', 'Ein Eis', 'Wir gehen in den Zoo', 'Du wählst das Essen aus'].map(function (t) {
                return '<button type="button" class="fam-chip">' + LB.esc(t) + '</button>';
            }).join('') + '</div>' +
            '<label class="el-zeile"><span>Wann bekommt das Kind den Gutschein?</span><select class="fam-wann"><option value="einsatz">verteilt, der Reihe nach (empfohlen)</option><option value="gleich">schon beim nächsten Einsatz</option>' +
            liste.map(function (x, i) { return i >= nr ? '<option value="' + x.id + '">frühestens nach dem Gebiet „' + LB.esc(x.n) + '“' + (i === nr ? ' (läuft gerade)' : '') + '</option>' : ''; }).join('') + '</select></label>' +
            '<div class="reihe"><button type="button" class="el-knopf haupt fam-neu">Gutschein anlegen</button></div><div class="fam-meldung"></div>' +
            '<h3>Gutscheine</h3><div class="fam-liste">' + (f.gutscheine.length ? f.gutscheine.slice().reverse().map(function (g) {
                return '<div class="el-kasten fam-eintrag"><div class="fam-etext">' + elternWorte(g.text) + '</div><div class="el-klein">von ' + LB.esc(g.von) + ' · angelegt ' + datum(g.zeit) + ' · ' + lesbarText(g.text) + ' · ' +
                    (g.eingeloest ? 'eingelöst am ' + datum(g.eingeloest) : (g.da ? '<b>übergeben am ' + datum(g.da, true) + '</b>' + (g.gezeigt ? '' : ' – vom Kind noch nicht angesehen') : wartetText(g))) + '</div>' +
                    (g.da ? '<label class="fam-haken"><input type="checkbox" class="fam-ein" data-fam-id="' + g.id + '"' + (g.eingeloest ? ' checked' : '') + '> eingelöst</label>' : '') +
                    (g.da && !g.eingeloest ? '<button type="button" class="el-knopf fam-zurueck" data-fam-id="' + g.id + '">Zurück in die Reihe</button>' : '') +
                    (!g.da && g.wann !== 'gleich' ? '<button type="button" class="el-knopf fam-gleich" data-fam-id="' + g.id + '">Beim nächsten Einsatz</button>' : '') +
                    '<button type="button" class="el-knopf fam-weg" data-fam-id="' + g.id + '">Löschen</button></div>';
            }).join('') : '<p class="leer">Noch kein Gutschein angelegt.</p>') + '</div>' +
            '<h3>Zahlen</h3><div class="fam-zahlen"></div>';
        feld = schreibAn(w, 60);
        w.addEventListener('click', function (e) {
            var k = e.target.closest('button'), wann; if (!k) { return; }
            if (k.classList.contains('fam-chip')) { return feld.setze(k.textContent); }
            if (k.classList.contains('fam-neu')) {
                wann = LB.q('.fam-wann', w).value;
                if (!gsAnlegen(feld.text(), feld.von(), wann === 'einsatz' || wann === 'gleich' ? wann : 'gebiet', wann)) { return meldung(w, 'Bitte erst etwas schreiben.', true); }
                return male();
            }
            if (k.classList.contains('fam-zurueck')) { gsZurueck(nach(k.dataset.famId, f.gutscheine)); return male(); }
            if (k.classList.contains('fam-gleich')) { nach(k.dataset.famId, f.gutscheine).wann = 'gleich'; LB.speicher.sichern(); return male(); }
            if (k.classList.contains('fam-weg')) {
                f.gutscheine = f.gutscheine.filter(function (g) { return g.id !== k.dataset.famId; });
                ev('gutschein', { was: 'geloescht', id: k.dataset.famId }); LB.speicher.sichern();
                return male();
            }
        });
        w.addEventListener('change', function (e) {
            var g;
            if (e.target.classList.contains('fam-abstand')) { f.gsAbstand = parseInt(e.target.value, 10); LB.speicher.ereignis('einstellung', { was: 'gsAbstand', wert: f.gsAbstand }); LB.speicher.sichern(); return male(); }
            if (!e.target.classList.contains('fam-ein')) { return; }
            g = nach(e.target.dataset.famId, f.gutscheine); if (!g) { return; }
            g.eingeloest = e.target.checked ? LB.jetzt() : 0;
            if (g.eingeloest) { g.gezeigt = true; }
            ev('gutschein', { was: g.eingeloest ? 'eingeloest' : 'wieder offen', id: g.id, tage: g.eingeloest ? Math.round((g.eingeloest - g.da) / 86400000 * 10) / 10 : null });
            LB.speicher.sichern(); male();
        });
        zahlenIn(w, ['gutschein']);
    });

    /* ====================================================================================================
       3. SCHATZSUCHE
       ==================================================================================================== */
    function schatzVorrat() { return LB.inhalt.woerter(LB.lernen.bekannt()); }
    function schatzAktiv() { var s = F().schatz; return !!s && !s.fertig; }
    function schatzZieh(n, ohne) {
        var alle = LB.misch(schatzVorrat().filter(function (x) { return !ohne[x.id]; })), aus;
        /* kurze Woerter zuerst – sie muessen getippt werden */
        aus = alle.filter(function (x) { return x.text.length <= 6; }).concat(alle.filter(function (x) { return x.text.length > 6; }));
        return aus.slice(0, n);
    }
    function schatzNeu(n) {
        var wahl;
        n = LB.klemm(parseInt(n, 10) || 4, 3, 6);
        wahl = schatzZieh(n, {});
        if (wahl.length < 3) { return null; }
        F().schatz = {
            id: LB.id(), zeit: LB.jetzt(), fertig: 0, gedruckt: 0, versuche: 0,
            woerter: wahl.map(function (x) { return { id: x.id, text: x.text, bild: x.bild, hinweis: '', gefunden: 0 }; })
        };
        ev('schatzsuche', { was: 'angelegt', n: wahl.length, woerter: wahl.map(function (x) { return x.id; }) });
        LB.speicher.sichern();
        return F().schatz;
    }
    function schatzTausche(i) {
        var s = F().schatz, ohne = {}, neu;
        if (!s || !s.woerter[i] || s.woerter[i].gefunden) { return false; }
        s.woerter.forEach(function (x) { ohne[x.id] = 1; });
        neu = schatzZieh(1, ohne)[0];
        if (!neu) { return false; }
        s.woerter[i] = { id: neu.id, text: neu.text, bild: neu.bild, hinweis: s.woerter[i].hinweis, gefunden: 0 };
        s.gedruckt = 0; LB.speicher.sichern();
        return true;
    }
    /* Ein getipptes Wort pruefen. Gross/klein ist egal, Umlaute nicht. Jedes Wort zaehlt einmal:
       eine Energiezelle je Fund, beim letzten eine Kapsel. */
    function schatzTipp(text) {
        var s = F().schatz, t = String(text == null ? '' : text).trim().toLowerCase(), wort, offen, teil, kapsel = null, nr;
        if (!s || s.fertig) { return { art: 'aus' }; }
        s.versuche += 1;
        wort = s.woerter.filter(function (x) { return x.text.toLowerCase() === t; })[0];
        if (!wort) {
            ev('schatzsuche', { was: 'versuch', ok: false, getippt: t.slice(0, 14), nr: s.versuche });
            LB.speicher.sichern();
            return { art: 'nein' };
        }
        if (wort.gefunden) { ev('schatzsuche', { was: 'versuch', ok: true, doppelt: true, wort: wort.id }); return { art: 'schon', wort: wort }; }
        wort.gefunden = LB.jetzt();
        teil = LB.belohnung.schritt();
        offen = s.woerter.filter(function (x) { return !x.gefunden; }).length; nr = s.woerter.length - offen;
        ev('schatzsuche', { was: 'gefunden', wort: wort.id, nr: nr, von: s.woerter.length, versuche: s.versuche, ms: wort.gefunden - s.zeit });
        if (!offen) {
            s.fertig = LB.jetzt(); F().schatzFertig += 1;
            kapsel = LB.belohnung.kapsel('schatzsuche');
            ev('schatzsuche', { was: 'fertig', n: s.woerter.length, versuche: s.versuche, ms: s.fertig - s.zeit, kapsel: !!kapsel });
        }
        LB.speicher.sichern(true);
        return { art: 'neu', wort: wort, letztes: !offen, teil: teil, kapsel: kapsel };
    }

    LB.app.registriere('schatzsuche', function (B) {
        var s = F().schatz, timer = [], T, stopp, funde;
        if (!s || s.fertig) { return LB.app.zeige('hangar'); }
        B.innerHTML = '<div class="fam-k fam-schatz">' + kopf('Schatz-Code', true) + '<div class="fam-funde"></div>' +
            '<div class="fam-term"><span class="fam-termbild">🧭</span><div class="fam-eingabe lesetext"></div></div><div class="fam-tasten"></div></div>';
        funde = LB.q('.fam-funde', B);
        function malFunde() {
            funde.innerHTML = s.woerter.map(function (x) {
                return x.gefunden ? '<div class="fam-fund voll" data-id="' + x.id + '"><i>' + x.bild + '</i><span class="lesetext">' + LB.esc(x.text) + '</span></div>' : '<div class="fam-fund"><b>?</b></div>';
            }).join('') + '<div class="fam-fund ziel"><b>🎁</b></div>';
        }
        function pruefe(text) {
            var r = schatzTipp(text);
            if (r.art === 'nein') {
                LB.ton.spiel('panne'); LB.fx.ruettel(LB.q('.fam-term', B));
                return sag('Den Code kenne ich nicht. Schau noch mal auf den Zettel!', 3000);
            }
            T.leer();
            if (r.art === 'schon') { LB.ton.spiel('ziel'); return sag('Den hast du schon!', 2200); }
            if (r.art !== 'neu') { return LB.app.weiter(); }
            malFunde();
            LB.ton.spiel('gut'); LB.ton.spiel('zelle');
            LB.fx.funkenAn(LB.q('.fam-fund[data-id="' + r.wort.id + '"]', B), [r.wort.bild, '✨', '⭐'], 14);
            if (!r.letztes) { return sag(LB.ton.lob('selbst'), 1400); }
            T.sperre(true); stopp();
            LB.qa('.fx-blase').forEach(function (b) { b.remove(); });
            LB.ton.spiel('kapsel'); LB.fx.konfetti();
            LB.q('.fam-schatz', B).appendChild(LB.el('div', { class: 'fam-jubel' }, '<div class="riesig">🎁</div><h2>Schatz gefunden!</h2>'));
            LB.ton.sprich('Schatz gefunden!');
            timer.push(setTimeout(function () { LB.app.weiter(); }, 2600));
        }
        malFunde();
        T = terminal(B, s.woerter.map(function (x) { return x.text; }), pruefe);
        stopp = ansage(B, 'Such die Zettel! Tipp den Code ein und drück auf den Haken.', 'schatzsuche');
        ev('schatzsuche', { was: 'geoeffnet', offen: s.woerter.filter(function (x) { return !x.gefunden; }).length });
        LB.q('.fam-raus', B).addEventListener('click', function () { LB.ton.spiel('klick'); LB.app.zeige('hangar'); });
        return function () { timer.forEach(clearTimeout); stopp(); T.aus(); };
    });
    LB.hangar.knopf({
        bild: '🧭', wort: 'Schatz', klick: function () { LB.app.zeige('schatzsuche'); }, sichtbar: schatzAktiv,
        marke: function () { var s = F().schatz; return s ? String(s.woerter.filter(function (x) { return !x.gefunden; }).length) : ''; }
    });

    function kartenHtml(s) {
        var n = s.woerter.length;
        return '<div class="fam-seite fam-karten">' + s.woerter.map(function (x, i) {
            var l = x.text.length, kl = l <= 4 ? 'fam-g1' : (l <= 6 ? 'fam-g2' : (l <= 8 ? 'fam-g3' : 'fam-g4')), letzte = i === n - 1;
            return '<div class="fam-karte"><span class="fam-schere">✂</span><div class="fam-knr">Geheim-Code ' + (i + 1) + ' von ' + n + '</div>' +
                '<div class="fam-kwort ' + kl + '">' + LB.esc(x.text) + '</div>' +
                '<div class="fam-khin"><span>' + (letzte ? 'Der Schatz:' : 'Nächste Karte:') + '</span>' +
                (x.hinweis ? '<b>' + LB.esc(x.hinweis) + '</b>' : (letzte ? '<b>Tipp alle Codes ein!</b>' : '<i></i>')) + '</div></div>';
        }).join('') + '</div>';
    }

    reiter('schatzsuche', 'Schatzsuche', function (w, male) {
        var f = F(), s = f.schatz, vorrat = schatzVorrat().length, h;
        h = '<p>Echte Schatzsuche in der Wohnung: Karten drucken, ausschneiden, verstecken. Das Kind findet eine Karte, liest das Codewort und tippt es im Hangar unter „Schatz“ ein. ' +
            'Jedes Wort gibt eine Energiezelle, das letzte eine Kapsel mit einem neuen Teil.</p>';
        if (!s || s.fertig) {
            if (s && s.fertig) { h += '<div class="el-info">Die letzte Schatzsuche ist geschafft (' + datum(s.fertig, true) + ', ' + s.woerter.length + ' Wörter, ' + s.versuche + ' Eingaben). Bisher geschafft: ' + f.schatzFertig + '.</div>'; }
            h += vorrat >= 3
                ? '<label class="el-zeile"><span>Wie viele Codewörter? (aus ' + vorrat + ' Wörtern, die das Kind lesen kann)</span><select class="fam-anzahl"><option>3</option><option selected>4</option><option>5</option><option>6</option></select></label>' +
                  '<div class="reihe"><button type="button" class="el-knopf haupt fam-neu">Schatzsuche anlegen</button></div>'
                : '<div class="el-info">Mit den freigegebenen Buchstaben lassen sich erst ' + vorrat + ' Wörter lesen. Für eine Schatzsuche braucht es mindestens drei (Reiter „Buchstaben“).</div>';
        } else {
            h += '<h3>Die Codewörter</h3><p class="el-klein">Die Karte 1 bekommt das Kind in die Hand oder findet sie zuerst. Auf jeder Karte steht unten, wo die nächste liegt – hier eintippen oder nach dem Drucken von Hand auf die Linie schreiben.</p>' +
                s.woerter.map(function (x, i) {
                    return '<div class="el-kasten fam-eintrag fam-wortzeile"><div class="fam-etext"><span class="fam-nr">' + (i + 1) + '</span> ' + x.bild + ' <b class="fam-codewort">' + LB.esc(x.text) + '</b> ' +
                        (x.gefunden ? '<span class="fam-w ok">gefunden ' + datum(x.gefunden, true) + '</span>' : '<span class="el-klein">noch nicht gefunden</span>') + '</div>' +
                        '<input type="text" class="fam-hin" maxlength="40" data-fam-i="' + i + '" value="' + LB.esc(x.hinweis) + '" placeholder="' + (i === s.woerter.length - 1 ? 'Wo liegt ein echter Schatz? (freiwillig)' : 'Wo liegt Karte ' + (i + 2) + '?') + '">' +
                        (x.gefunden ? '' : '<button type="button" class="el-knopf fam-tausch" data-fam-i="' + i + '">Anderes Wort</button>') + '</div>';
                }).join('') +
                '<div class="reihe"><button type="button" class="el-knopf haupt fam-druck">Karten drucken</button><button type="button" class="el-knopf rot fam-ende">Schatzsuche löschen</button></div>' +
                '<p class="el-klein">' + (s.gedruckt ? 'Zuletzt gedruckt: ' + datum(s.gedruckt, true) + '. ' : 'Noch nicht gedruckt. ') + 'Angelegt ' + datum(s.zeit, true) + ', bisher ' + s.versuche + ' Eingaben des Kindes.</p>' +
                '<h3>So sehen die Karten aus</h3><div class="fam-papier fam-papier-karten">' + kartenHtml(s) + '</div>';
        }
        h += '<div class="fam-meldung"></div><h3>Zahlen</h3><div class="fam-zahlen"></div>';
        w.innerHTML = h;
        w.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.classList.contains('fam-neu')) { if (!schatzNeu(LB.q('.fam-anzahl', w).value)) { return meldung(w, 'Zu wenige lesbare Wörter.', true); } return male(); }
            if (k.classList.contains('fam-tausch')) { if (!schatzTausche(parseInt(k.dataset.famI, 10))) { return meldung(w, 'Es gibt kein anderes lesbares Wort mehr.', true); } return male(); }
            if (k.classList.contains('fam-druck')) { LB.drucken.schatzkarten(); return male(); }
            if (k.classList.contains('fam-ende')) {
                ev('schatzsuche', { was: 'geloescht', gefunden: s.woerter.filter(function (x) { return x.gefunden; }).length, von: s.woerter.length });
                f.schatz = null; LB.speicher.sichern(); return male();
            }
        });
        w.addEventListener('input', function (e) {
            var x, p;
            if (!e.target.classList.contains('fam-hin') || !f.schatz) { return; }
            x = f.schatz.woerter[parseInt(e.target.dataset.famI, 10)]; if (!x) { return; }
            x.hinweis = sauber(e.target.value, 40); LB.speicher.sichern();
            p = LB.q('.fam-papier-karten', w); if (p) { p.innerHTML = kartenHtml(f.schatz); }
        });
        zahlenIn(w, ['schatzsuche']);
    });

    /* ====================================================================================================
       4. AGENTENBUCH
       ==================================================================================================== */
    function abWort() {
        var A = F().agentenbuch, alle = LB.inhalt.woerter(LB.lernen.bekannt()), kurz = alle.filter(function (x) { return x.text.length <= 7; }), frei;
        if (kurz.length >= 3) { alle = kurz; }
        frei = alle.filter(function (x) { return A.benutzt.indexOf(x.id) < 0; });
        if (!frei.length) { A.benutzt = []; frei = alle; }
        return frei.length ? LB.wahl(frei) : null;
    }
    function abFrageFaellig() { var A = F().agentenbuch; return !!(A.an && A.offen && A.offen.tag < heute() && A.gefragtAm !== heute()); }
    function abFrageOffen() { var A = F().agentenbuch; return !!(A.an && A.offen && A.offen.tag < heute()); }
    LB.an('runde', function () {
        var A = F().agentenbuch;
        if (A.an && A.angebotenAm !== heute() && LB.inhalt.woerter(LB.lernen.bekannt()).length) { A.faellig = true; }
    });
    LB.app.vorHangar(function () {
        var A = F().agentenbuch;
        if (!A.an) { return null; }
        if (abFrageFaellig()) { return { schirm: 'agentenbuch', daten: { frage: true } }; }
        if (A.faellig && A.angebotenAm !== heute()) { return { schirm: 'agentenbuch', daten: {} }; }
        return null;
    });

    LB.app.registriere('agentenbuch', function (B, daten) {
        var A = F().agentenbuch, timer = [], stopp = null, T = null;
        function raus() { timer.forEach(clearTimeout); if (stopp) { stopp(); } if (T) { T.aus(); } }

        /* Heute: ein Codewort zum Aufschreiben */
        function neu() {
            var x = abWort(), fertig = false;
            A.faellig = false;
            if (!x) { return LB.app.zeige('hangar'); }
            A.angebotenAm = heute(); A.zahl.angeboten += 1;
            ev('agentenbuch', { was: 'angeboten', wort: x.id });
            LB.speicher.sichern();
            B.innerHTML = '<div class="fam-k fam-ab">' + kopf('Agentenbuch', true) +
                '<div class="fam-mitte"><div class="fam-buch"><span>📓</span><span class="fam-stift">✏️</span></div>' +
                '<div class="lesetafel fam-code"><i>' + x.bild + '</i><span class="lesetext">' + LB.esc(x.text) + '</span></div></div>' +
                '<div class="fam-unten"><button class="knopf los fam-ok"><span class="ic">✔</span><span class="wort">Fertig</span></button></div></div>';
            stopp = ansage(B, 'Schreib das Codewort in dein Agentenbuch!', 'agentenbuch');
            B.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || fertig) { return; }
                if (k.classList.contains('fam-raus')) {
                    fertig = true; LB.ton.spiel('klick');
                    ev('agentenbuch', { was: 'uebersprungen', wo: 'notieren', wort: x.id });
                    return LB.app.weiter();
                }
                if (k.classList.contains('fam-ok')) {
                    fertig = true;
                    if (A.offen) { ev('agentenbuch', { was: 'verfallen', wort: A.offen.id }); }
                    A.offen = { id: x.id, text: x.text, bild: x.bild, tag: heute() }; A.gefragtAm = '';
                    A.benutzt.push(x.id); if (A.benutzt.length > 60) { A.benutzt.shift(); }
                    A.zahl.notiert += 1;
                    ev('agentenbuch', { was: 'notiert', wort: x.id });
                    LB.speicher.sichern(true);
                    LB.ton.spiel('einrasten'); LB.fx.funkenAn(LB.q('.fam-code', B), ['📓', '✏️', '✨'], 10);
                    timer.push(setTimeout(function () { LB.app.weiter(); }, 600));
                }
            });
            return raus;
        }

        /* Am naechsten Tag: Wie hiess das Codewort? */
        function frage() {
            var o = A.offen, fehl = 0, gezeigt = false, fertig = false, start = LB.jetzt(), spick;
            if (!o) { return LB.app.zeige('hangar'); }
            A.gefragtAm = heute(); A.zahl.gefragt += 1;
            ev('agentenbuch', { was: 'gefragt', wort: o.id, auto: !daten.hand });
            LB.speicher.sichern();
            B.innerHTML = '<div class="fam-k fam-ab frage">' + kopf('Agentenbuch', true) +
                '<div class="fam-mitte"><div class="fam-term"><span class="fam-termbild">📓</span><div class="fam-eingabe lesetext"></div>' +
                '<button class="knopf klein fam-zeig"><span class="ic">👀</span><span class="wort">Zeig es mir</span></button></div>' +
                '<div class="fam-spickzeile"><div class="lesetafel lesetext fam-spick" hidden>' + LB.esc(o.text) + '</div></div></div>' +
                '<div class="fam-tasten"></div></div>';
            spick = LB.q('.fam-spick', B);
            function zeig(auto) {
                if (!gezeigt) { gezeigt = true; A.zahl.gezeigt += 1; ev('agentenbuch', { was: 'gezeigt', wort: o.id, auto: !!auto, fehl: fehl }); }
                spick.hidden = false; LB.ton.spiel('ziel'); LB.fx.funkenAn(spick, ['👀', '✨'], 6);
            }
            function pruefe(text) {
                var richtig = text.toLowerCase() === o.text.toLowerCase();
                ev('agentenbuch', { was: 'getippt', wort: o.id, ok: richtig, getippt: text.slice(0, 14), gezeigt: gezeigt, nr: fehl + 1 });
                if (!richtig) {
                    fehl += 1; LB.ton.spiel('panne'); LB.fx.ruettel(LB.q('.fam-term', B));
                    if (fehl >= 2 && !gezeigt) { zeig(true); return sag('Schau mal, so sieht der Code aus!', 2600); }
                    return sag(gezeigt ? 'Fast! Schau genau hin.' : 'Hm. Schau noch mal in dein Buch!', 2600);
                }
                fertig = true; T.sperre(true);
                A.offen = null; A.zahl.geschafft += 1;
                LB.belohnung.schritt();
                ev('agentenbuch', { was: 'geschafft', wort: o.id, gezeigt: gezeigt, fehl: fehl, ms: LB.jetzt() - start });
                LB.speicher.sichern(true);
                LB.ton.spiel('gut'); LB.ton.spiel('zelle'); LB.fx.funkenAn(LB.q('.fam-eingabe', B), [o.bild || '⭐', '✨', '⚡'], 14);
                sag(LB.ton.lob('selbst'), 1300);
                timer.push(setTimeout(function () { LB.app.weiter(); }, 1500));
            }
            T = terminal(B, [o.text], pruefe);
            stopp = ansage(B, 'Schau in dein Agentenbuch! Wie heißt das Codewort?', 'agentenbuch');
            B.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || fertig) { return; }
                if (k.classList.contains('fam-raus')) {
                    fertig = true; LB.ton.spiel('klick');
                    ev('agentenbuch', { was: 'uebersprungen', wo: 'frage', wort: o.id, fehl: fehl, gezeigt: gezeigt });
                    return LB.app.weiter();
                }
                if (k.classList.contains('fam-zeig')) { zeig(false); }
            });
            return raus;
        }
        return daten.frage ? frage() : neu();
    });
    /* Der Knopf bleibt, solange ein Codewort von gestern offen ist. Beim ersten Hangar des Tages fragt das Spiel von selbst
       (app.js zeigt beim Start den Hangar direkt, ohne die vorHangar-Liste – deshalb haengt die Frage hier am Knopf). */
    LB.hangar.knopf({
        bild: '📓', wort: 'Codewort', klick: function () { LB.app.zeige('agentenbuch', { frage: true, hand: true }); }, marke: function () { return '?'; },
        sichtbar: function () {
            if (abFrageFaellig()) {
                setTimeout(function () { if (LB.app.aktuell() === 'hangar' && abFrageFaellig()) { LB.app.zeige('agentenbuch', { frage: true }); } }, 0);
            }
            return abFrageOffen();
        }
    });

    /* ====================================================================================================
       5. FAMILIENSTIMMEN
       ==================================================================================================== */
    var SAETZE = ['Super!', 'Stark gemacht!', 'Ich bin stolz auf dich!', 'Das war spitze!', 'Weiter so!', 'Du bist ein echter Profi!', 'Mega!', 'Wow, toll!', 'Klasse, mein Schatz!', 'Das Team braucht dich!'];
    var sdb = null, clips = [], dbDa = false, seit = 0, letzter = null;

    function dbAnfrage(req) {
        return new Promise(function (ok, nein) { req.onsuccess = function () { ok(req.result); }; req.onerror = function () { nein(req.error); }; });
    }
    function dbOeffne() {
        return new Promise(function (ok) {
            var req = null;
            if (DEMO) { return ok(null); }                    /* Bildschirmfotos und Tests hinterlassen nichts */
            try { req = window.indexedDB.open('lesebot-familie', 1); } catch (e) { req = null; }
            if (!req) { return ok(null); }
            req.onupgradeneeded = function () { if (!req.result.objectStoreNames.contains('stimmen')) { req.result.createObjectStore('stimmen', { keyPath: 'id' }); } };
            req.onsuccess = function () { sdb = req.result; dbDa = true; ok(sdb); };
            req.onerror = req.onblocked = function () { ok(null); };
        });
    }
    function dbSchreibe(c) {
        if (!sdb) { return Promise.resolve(false); }
        try {
            return dbAnfrage(sdb.transaction('stimmen', 'readwrite').objectStore('stimmen').put({ id: c.id, wer: c.wer, satz: c.satz, zeit: c.zeit, ms: c.ms, typ: c.typ, daten: c.daten }))
                .then(function () { return true; }, function () { return false; });
        } catch (e) { return Promise.resolve(false); }
    }
    function dbLoesche(id) {
        if (!sdb) { return Promise.resolve(); }
        try { return dbAnfrage(sdb.transaction('stimmen', 'readwrite').objectStore('stimmen').delete(id)).catch(function () { /* egal */ }); } catch (e) { return Promise.resolve(); }
    }
    var geladen = dbOeffne().then(function (d) {
        if (!d) { return []; }
        return dbAnfrage(d.transaction('stimmen').objectStore('stimmen').getAll()).catch(function () { return []; });
    }).then(function (l) {
        (l || []).forEach(function (c) { if (c && c.id && c.daten && !nach(c.id, clips)) { clips.push(c); } });
        clips.sort(function (a, b) { return a.zeit - b.zeit; });
        return clips;
    });

    function rolle(wer) { return WER.indexOf(wer) >= 0 ? wer : 'andere'; }
    function dekodiere(c) {
        return new Promise(function (ok) {
            var ctx, p;
            if (c.puffer) { return ok(true); }
            ctx = LB.ton.audio();
            if (c.kaputt || !ctx || !c.daten) { return ok(false); }
            function gut(b) { c.puffer = b; ok(true); }
            function schlecht() { c.kaputt = true; ok(false); }
            try {
                p = ctx.decodeAudioData(c.daten.slice(0), gut, schlecht);
                if (p && p.catch) { p.catch(function () { /* schlecht() hat es schon gemeldet */ }); }
            } catch (e) { schlecht(); }
        });
    }
    function vorbereiten() {
        clips.forEach(function (c) {
            if (c.puffer || c.kaputt || c.laeuft) { return; }
            c.laeuft = true;
            dekodiere(c).then(function () { c.laeuft = false; });
        });
    }
    /* Einen Clip im Spiel abspielen: ueber denselben Tonausgang wie die Geraeusche (der ist nach dem ersten Tippen frei).
       Liefert true, wenn der Clip wirklich gestartet wurde. */
    intern.abspielen = function (c, ab) {
        var ctx = LB.ton.audio(), s, g;
        if (!ctx || ctx.state !== 'running' || !c.puffer) { return false; }
        try {
            s = ctx.createBufferSource(); g = ctx.createGain();
            s.buffer = c.puffer; g.gain.value = 1.4; s.connect(g); g.connect(LB.ton.kanal('sprache', ctx)); s.start(ctx.currentTime + (ab || 0));
            return true;
        } catch (e) { return false; }
    };
    /* Der Rahmen der Lese-Runden fragt hier nach jedem geloesten Lesemoment: etwa jedes dritte Mal spricht statt Piko
       jemand aus der Familie. Nie derselbe Clip zweimal hintereinander (ausser es gibt nur einen). */
    function eigenesLob(art) {
        var bereit, wahl, c;
        try {
            if (!LB.stand || !LB.ton.laut('sprache') || !clips.length) { return false; }
            vorbereiten();
            seit += 1;
            bereit = clips.filter(function (x) { return !!x.puffer; });
            if (!bereit.length || seit < 2) { return false; }
            if (seit === 2 && LB.rnd() > 1 / 3) { return false; }
            if (seit === 3 && LB.rnd() > 1 / 2) { return false; }
            wahl = bereit.filter(function (x) { return x.id !== letzter; });
            c = LB.wahl(wahl.length ? wahl : bereit);
            if (!intern.abspielen(c, 0.35)) { return false; }
            seit = 0; letzter = c.id;
            ev('stimme', { was: 'gespielt', wer: rolle(c.wer), art: art || '', clips: bereit.length });
            return true;
        } catch (e) { return false; }
    }
    LB.ton.eigenesLob = eigenesLob;

    intern.mikroDa = function () { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); };
    /* Aufnahme starten. beiStart(stoppFunktion), beiEnde({ daten, typ, ms }), beiFehler(grund) */
    function nimmAuf(beiStart, beiEnde, beiFehler) {
        var p;
        try { p = navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return beiFehler('kein Mikrofon'); }
        p.then(function (stream) {
            var typ = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].filter(function (t) {
                try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; }
            })[0], rec, teile = [], start = LB.jetzt();
            function frei() { stream.getTracks().forEach(function (t) { t.stop(); }); }
            try { rec = new MediaRecorder(stream, typ ? { mimeType: typ } : undefined); } catch (e) { frei(); return beiFehler('Aufnahme nicht möglich'); }
            rec.ondataavailable = function (e) { if (e.data && e.data.size) { teile.push(e.data); } };
            rec.onerror = function () { frei(); beiFehler('Aufnahme abgebrochen'); };
            rec.onstop = function () {
                var blob = new Blob(teile, { type: rec.mimeType || typ || 'audio/webm' }), ms = LB.jetzt() - start, rd = new FileReader();
                frei();
                rd.onload = function () { beiEnde({ daten: rd.result, typ: blob.type, ms: ms }); };
                rd.onerror = function () { beiFehler('Aufnahme nicht lesbar'); };
                rd.readAsArrayBuffer(blob);
            };
            rec.start();
            beiStart(function () { if (rec.state !== 'inactive') { rec.stop(); } });
        }, function (e) { beiFehler(e && e.name === 'NotAllowedError' ? 'Das Mikrofon ist nicht freigegeben.' : 'Kein Mikrofon gefunden.'); });
    }
    function clipNeu(a, wer, satz) {
        var c = { id: LB.id(), wer: sauber(wer, 16) || 'Papa', satz: sauber(satz, 60), zeit: LB.jetzt(), ms: a.ms, typ: a.typ, daten: a.daten };
        clips.push(c);
        ev('stimme', { was: 'aufgenommen', wer: rolle(c.wer), ms: c.ms, vorschlag: SAETZE.indexOf(c.satz), typ: c.typ, bytes: c.daten ? c.daten.byteLength : 0, clips: clips.length });
        return dbSchreibe(c).then(function (ok) { c.fest = ok; return dekodiere(c); }).then(function () { return c; });
    }
    function clipWeg(id) {
        var c = nach(id, clips);
        if (!c) { return Promise.resolve(); }
        clips.splice(clips.indexOf(c), 1);
        ev('stimme', { was: 'geloescht', wer: rolle(c.wer), clips: clips.length });
        return dbLoesche(id);
    }
    /* Anhoeren im Elternbereich */
    function hoere(c) {
        return dekodiere(c).then(function (ok) {
            var ctx = LB.ton.audio(), p = ctx && ctx.resume ? ctx.resume() : null, a;
            if (ok) { return Promise.resolve(p).then(function () { return intern.abspielen(c, 0); }, function () { return false; }); }
            try { a = new Audio(URL.createObjectURL(new Blob([c.daten], { type: c.typ }))); return a.play().then(function () { return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }

    reiter('stimmen', 'Stimmen', function (w, male) {
        var lauf = null, uhr = null, verworfen = false;
        if (!intern.mikroDa()) {
            w.innerHTML = '<p>Auf diesem Gerät kann nichts aufgenommen werden: Es gibt kein Mikrofon, oder der Browser kann keine Tonaufnahmen machen.</p>';
            return;
        }
        w.innerHTML =
            '<p>Kurzes Lob einsprechen – Papa, Mama, Oma, Opa. Im Spiel ist dann etwa bei jedem dritten gelösten Lesemoment eine dieser Stimmen zu hören statt Piko. ' +
            'Aufgenommen wird nur hier im Elternbereich, im Spiel ist das Mikrofon immer aus.</p>' +
            '<p class="el-klein">Die Aufnahmen bleiben auf diesem Gerät, in einem eigenen Speicher. Sie stehen nicht in der Sicherungsdatei und nicht im Bericht. ' +
            'Tipp: nicht vom Lesen sprechen – für das Kind ist es ein Roboterspiel. Zwei bis drei Sekunden reichen.</p>' +
            (DEMO || dbDa ? '' : '<div class="el-info">Der Speicher für Aufnahmen ist auf diesem Gerät gerade nicht erreichbar. Aufnahmen gelten dann nur, bis die App geschlossen wird.</div>') +
            '<label class="el-zeile"><span>Wer spricht?</span><span class="fam-werzeile"><select class="fam-wer">' + WER.map(function (x) { return '<option>' + x + '</option>'; }).join('') +
            '<option value="">jemand anderes …</option></select><input type="text" class="fam-wername" maxlength="16" placeholder="Name" hidden></span></label>' +
            '<p><b>Welcher Satz?</b> Antippen oder selbst schreiben:</p><div class="fam-chips">' + SAETZE.map(function (t) { return '<button type="button" class="fam-chip">' + LB.esc(t) + '</button>'; }).join('') + '</div>' +
            '<input type="text" class="fam-satz" maxlength="60" value="' + LB.esc(SAETZE[0]) + '">' +
            '<div class="reihe"><button type="button" class="el-knopf haupt fam-auf">● Aufnehmen</button><button type="button" class="el-knopf rot fam-stopp" hidden>■ Stopp</button><span class="fam-uhr"></span></div>' +
            '<div class="fam-meldung"></div>' +
            '<h3>Aufnahmen (' + clips.length + ')</h3><div class="fam-liste">' + (clips.length ? clips.slice().reverse().map(function (c) {
                return '<div class="el-kasten fam-eintrag"><div class="fam-etext"><b>' + LB.esc(c.wer) + ':</b> „' + LB.esc(c.satz || 'ohne Text') + '“</div><div class="el-klein">' +
                    (Math.round(c.ms / 100) / 10).toString().replace('.', ',') + ' s · ' + datum(c.zeit, true) + (c.kaputt ? ' · <b>dieses Gerät kann sie im Spiel nicht abspielen</b>' : '') + '</div>' +
                    '<button type="button" class="el-knopf fam-hoer" data-fam-id="' + c.id + '">▶ Anhören</button><button type="button" class="el-knopf fam-weg" data-fam-id="' + c.id + '">Löschen</button></div>';
            }).join('') : '<p class="leer">Noch keine Aufnahme.</p>') + '</div>' +
            '<h3>Zahlen</h3><div class="fam-zahlen"></div>';
        var auf = LB.q('.fam-auf', w), stopp = LB.q('.fam-stopp', w), uhrEl = LB.q('.fam-uhr', w), wer = LB.q('.fam-wer', w), wername = LB.q('.fam-wername', w), satz = LB.q('.fam-satz', w);
        function ende() { if (uhr) { clearInterval(uhr); uhr = null; } lauf = null; auf.hidden = false; stopp.hidden = true; uhrEl.textContent = ''; }
        wer.addEventListener('change', function () { wername.hidden = wer.value !== ''; });
        w.addEventListener('click', function (e) {
            var k = e.target.closest('button'), c; if (!k) { return; }
            if (k.classList.contains('fam-chip')) { satz.value = k.textContent; return; }
            if (k.classList.contains('fam-auf')) {
                if (lauf) { return; }
                if (clips.length >= 40) { return meldung(w, 'Es sind schon 40 Aufnahmen. Bitte erst eine löschen.', true); }
                meldung(w, 'Mikrofon wird geöffnet …');
                lauf = 'wartet';
                return nimmAuf(function (halt) {
                    var t0 = LB.jetzt();
                    lauf = halt; auf.hidden = true; stopp.hidden = false; meldung(w, 'Aufnahme läuft – jetzt sprechen.');
                    uhr = setInterval(function () {
                        var s = (LB.jetzt() - t0) / 1000;
                        uhrEl.textContent = s.toFixed(1).replace('.', ',') + ' s';
                        /* Reiter oder Elternbereich verlassen: Mikrofon sofort zu, Aufnahme verwerfen */
                        if (!w.isConnected) { verworfen = true; halt(); }
                        else if (s >= 6) { halt(); }                          /* laenger als sechs Sekunden ist kein Lob mehr */
                    }, 100);
                }, function (a) {
                    ende();
                    if (verworfen) { return; }
                    if (a.ms < 400 || !a.daten || !a.daten.byteLength) { return meldung(w, 'Das war zu kurz. Bitte noch einmal.', true); }
                    clipNeu(a, wer.value || wername.value, satz.value).then(function (c2) {
                        if (w.isConnected) { meldung(male(), c2.kaputt ? 'Gespeichert – aber dieses Gerät kann die Aufnahme im Spiel nicht abspielen.' : 'Gespeichert. Mit „Anhören“ prüfen.', !!c2.kaputt); }
                    });
                }, function (grund) { ende(); meldung(w, grund, true); });
            }
            if (k.classList.contains('fam-stopp')) { if (typeof lauf === 'function') { lauf(); } return; }
            c = nach(k.dataset.famId, clips);
            if (k.classList.contains('fam-hoer') && c) { return hoere(c).then(function (ok) { if (!ok && w.isConnected) { meldung(w, 'Diese Aufnahme lässt sich hier nicht abspielen.', true); } }); }
            if (k.classList.contains('fam-weg') && c) { return clipWeg(c.id).then(function () { if (w.isConnected) { male(); } }); }
        });
        /* die Liste aus der Datenbank kann nach dem ersten Malen ankommen */
        geladen.then(function () { if (w.isConnected && !lauf && LB.qa('.fam-hoer', w).length !== clips.length) { male(); } });
        zahlenIn(w, ['stimme']);
    });

    /* ====================================================================================================
       6. DRUCKEN
       ==================================================================================================== */
    function robotSvg(klasse) { return LB.robot.svg(LB.stand.robot, { klasse: klasse || 'rb-ruhe' }); }
    function raeumeDruck() { var d = document.getElementById('fam-druck'); if (d) { d.remove(); } }
    /* Nur zum Drucken: ein Behaelter direkt in der Seite, den das Druck-Stylesheet zeigt (alles andere blendet es aus) */
    function drucke(art, html) {
        var d, t0 = LB.jetzt(), fertig = false;
        raeumeDruck();
        d = LB.el('div', { id: 'fam-druck', class: 'fam-druck-' + art }, html);
        document.body.appendChild(d);
        ev('drucken', { was: art });
        function weg() {
            if (fertig) { return; }
            fertig = true;
            window.removeEventListener('afterprint', nachher); document.removeEventListener('pointerdown', weg, true);
            if (d.parentNode) { d.remove(); }
        }
        /* Manche Browser melden "afterprint" sofort, noch bevor der Druckdialog das Blatt gelesen hat.
           Dann erst beim naechsten Tippen aufraeumen – tippen kann man erst wieder, wenn der Dialog zu ist. */
        function nachher() { if (LB.jetzt() - t0 > 1500) { weg(); } else { document.addEventListener('pointerdown', weg, true); } }
        window.addEventListener('afterprint', nachher);
        if (typeof window.print !== 'function') { weg(); return null; }
        try { window.print(); } catch (e) { weg(); return null; }
        return d;
    }
    function gebietVon(g) { return typeof g === 'string' ? nach(g, gebiete()) : g; }
    function urkundeHtml(g) {
        var S = LB.stand, name = (S.name || '').trim(), crew = g.crew && g.crew[0], gauner = LB.kampagne.gaunerVon(g), zeit = F().gebietZeit[g.id] || LB.jetzt();
        return '<div class="fam-seite fam-urkunde"><div class="fam-u-rahmen">' +
            '<div class="fam-u-kopf">⭐ Team Neo-Luma ⭐</div><h1>Urkunde</h1>' +
            '<div class="fam-u-rob">' + robotSvg('rb-jubel') + '</div>' +
            '<div class="fam-u-fuer">für</div><div class="fam-u-name' + (name ? '' : ' leer') + '">' + LB.esc(name) + '</div>' +
            '<p class="fam-u-text">Du hast mit deinem Roboter das Gebiet</p>' +
            '<div class="fam-u-gebiet">' + (g.bild || '') + ' ' + LB.esc(g.n) + '</div>' +
            '<p class="fam-u-text">gerettet. ' + (crew === gauner ? crew + ' gehört jetzt zum Team!' : gauner + ' ist davongeflitzt!' + (crew ? '<br>Neu im Team: ' + LB.esc(crew) : '')) + '</p>' +
            '<div class="fam-u-fuss"><div><b>' + datum(zeit) + '</b><span>Datum</span></div><div class="fam-u-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div>' +
            '<div><b class="fam-u-sign">Piko</b><span>Einsatzleiter</span></div></div></div></div>';
    }
    function ausmalHtml() {
        return '<div class="fam-seite fam-malseite"><div class="fam-m-kopf"><b>Mein Roboter</b><span>Name: <i></i></span></div>' +
            '<div class="fam-m-rob fam-malen">' + robotSvg('rb-ruhe') + '</div><div class="fam-m-fuss">LeseBOT</div></div>';
    }
    function agentenbuchHtml() {
        function halb() {
            return '<div class="fam-a5"><div class="fam-a5-kopf"><span class="fam-a5-piko">' + (LB.figur ? LB.figur.piko() : '') + '</span><b>Agentenbuch</b><em>Streng geheim!</em></div>' +
                '<div class="fam-a5-inhalt"><div class="fam-a5-links">' +
                '<div class="fam-a5-zeile"><span>Datum:</span><i></i></div>' +
                '<div class="fam-a5-titel">Codewort:</div><i class="fam-lin gross"></i>' +
                '<div class="fam-a5-titel">Drei Wörter:</div><i class="fam-lin"></i><i class="fam-lin"></i><i class="fam-lin"></i>' +
                '</div><div class="fam-a5-rechts"><span>Mein Bild</span></div></div></div>';
        }
        return '<div class="fam-seite fam-abseite">' + halb() + '<div class="fam-schnitt"><span>✂</span></div>' + halb() + '</div>';
    }
    LB.drucken = {
        urkunde: function (g) { g = gebietVon(g); return g ? drucke('urkunde', urkundeHtml(g)) : null; },
        ausmalbild: function () { return drucke('ausmalbild', ausmalHtml()); },
        agentenbuch: function () { return drucke('agentenbuch', agentenbuchHtml()); },
        schatzkarten: function () {
            var s = F().schatz;
            if (!s) { return null; }
            s.gedruckt = LB.jetzt(); ev('schatzsuche', { was: 'gedruckt', n: s.woerter.length }); LB.speicher.sichern();
            return drucke('schatzkarten', kartenHtml(s));
        }
    };

    /* Ausmalbild fuer das Kind: erst ansehen, dann selbst auf "Drucken" tippen (kein Druckdialog aus Versehen) */
    LB.app.registriere('malbild', function (B) {
        B.innerHTML = '<div class="fam-k fam-mal">' + kopf('Mein Roboter', false) +
            '<div class="fam-blatt fam-malen">' + robotSvg('rb-ruhe') + '</div>' +
            '<div class="fam-unten"><button class="knopf los fam-ok"><span class="ic">🖨️</span><span class="wort">Drucken</span></button></div></div>';
        ev('drucken', { was: 'vorschau' });
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            LB.ton.spiel('klick');
            if (k.classList.contains('fam-raus')) { return LB.app.zeige('hangar'); }
            if (k.classList.contains('fam-ok')) { if (!LB.drucken.ausmalbild()) { sag('Drucken geht hier gerade nicht.', 2400); } }
        });
    });
    LB.hangar.knopf({ bild: '🖨️', wort: 'Malen', klick: function () { LB.app.zeige('malbild'); } });

    reiter('drucken', 'Drucken', function (w) {
        var liste = gebiete(), nr = gebietNr(), fertig = liste.slice(0, nr), s = F().schatz;
        w.innerHTML =
            '<p>Gedruckt wird über den Druckdialog des Geräts (am iPad: AirPrint). Die Blätter entstehen auf dem Gerät, es wird nichts verschickt.</p>' +
            '<h3>Ausmalbild</h3><div class="fam-druckzeile"><div class="fam-mini fam-malen">' + robotSvg('rb-ruhe') + '</div><div><p>Der eigene Roboter als Umriss zum Ausmalen – so, wie er gerade gebaut ist. ' +
            'Das Kind erreicht das Blatt auch selbst über den Knopf „Malen“ im Hangar.</p><button type="button" class="el-knopf haupt fam-d-mal">Ausmalbild drucken</button></div></div>' +
            '<h3>Urkunden</h3><div class="fam-druckzeile"><div class="fam-mini">' + robotSvg('rb-jubel') + '</div><div>' +
            (fertig.length ? '<p>Für jedes geschaffte Gebiet eine Urkunde' + (LB.stand.name ? ' mit dem Namen „' + LB.esc(LB.stand.name) + '“' : ' (ohne Namen – er lässt sich unter „Einstellungen“ eintragen, sonst bleibt eine Linie zum Schreiben)') + '.</p><div class="reihe">' +
                fertig.map(function (g) { return '<button type="button" class="el-knopf fam-d-urk" data-fam-id="' + g.id + '">' + g.bild + ' ' + LB.esc(g.n) + '</button>'; }).join('') + '</div>'
                : '<p class="leer">Noch kein Gebiet geschafft. Die erste Urkunde gibt es nach dem Tor der „' + LB.esc(liste[0] ? liste[0].n : '') + '“ – dort erscheint auch für das Kind ein Knopf „Urkunde“.</p>') + '</div></div>' +
            '<h3>Agentenbuch</h3><p>Heftseite mit Datum, Codewort, drei Wörtern und einem Feld zum Malen. Ein Blatt A4 ergibt zwei Seiten A5 (in der Mitte durchschneiden).</p>' +
            '<button type="button" class="el-knopf fam-d-ab">Agentenbuch-Seite drucken</button>' +
            '<h3>Schatzsuche</h3>' + (s && !s.fertig ? '<p>Die Karten der laufenden Schatzsuche (' + s.woerter.length + ' Wörter).</p><button type="button" class="el-knopf fam-d-karten">Karten drucken</button>'
                : '<p class="leer">Keine Schatzsuche angelegt – das geht im Reiter „Schatzsuche“.</p>') +
            '<div class="fam-meldung"></div><h3>Zahlen</h3><div class="fam-zahlen"></div>';
        w.addEventListener('click', function (e) {
            var k = e.target.closest('button'), d; if (!k) { return; }
            if (k.classList.contains('fam-d-mal')) { d = LB.drucken.ausmalbild(); }
            else if (k.classList.contains('fam-d-urk')) { d = LB.drucken.urkunde(k.dataset.famId); }
            else if (k.classList.contains('fam-d-ab')) { d = LB.drucken.agentenbuch(); }
            else if (k.classList.contains('fam-d-karten')) { d = LB.drucken.schatzkarten(); }
            else { return; }
            meldung(w, d ? '' : 'Drucken ist auf diesem Gerät nicht möglich.', !d);
        });
        zahlenIn(w, ['drucken']);
    });

    /* ====================================================================================================
       Auswertung (aus der Ereignisliste) und Schutz der Texte
       ==================================================================================================== */
    function auswertung(liste) {
        var r = { funk: {}, gutschein: {}, schatzsuche: {}, agentenbuch: {}, stimme: {}, drucken: {}, anteile: [], lesezeit: [], wartezeit: [], stimmeWer: {} };
        (liste || []).forEach(function (e) {
            var b = ZEILEN[e.typ] ? r[e.typ] : null;
            if (!b) { return; }
            b[e.was] = (b[e.was] || 0) + 1;
            if (e.typ === 'funk' && e.was === 'gelesen') { r.anteile.push(e.anteil); r.lesezeit.push(e.ms); r.wartezeit.push(e.wartezeit); }
            if (e.typ === 'stimme' && e.was === 'gespielt') { r.stimmeWer[e.wer] = (r.stimmeWer[e.wer] || 0) + 1; }
        });
        return r;
    }
    function mittel(a) { return a.length ? a.reduce(function (x, y) { return x + (y || 0); }, 0) / a.length : 0; }
    var ZEILEN = {
        funk: [['gesendet', 'Nachrichten gesendet'], ['geoeffnet', 'vom Kind geöffnet'], ['gelesen', 'mit „Verstanden“ bestätigt'], ['vorgelesen', 'Ohr angetippt (vorlesen lassen)']],
        gutschein: [['angelegt', 'angelegt'], ['uebergeben', 'an das Kind übergeben'], ['angesehen', 'vom Kind angesehen'], ['eingeloest', 'eingelöst']],
        schatzsuche: [['angelegt', 'Schatzsuchen angelegt'], ['gedruckt', 'Karten gedruckt'], ['gefunden', 'Codewörter getippt'], ['versuch', 'Eingaben ohne Treffer'], ['fertig', 'Schatzsuchen geschafft']],
        agentenbuch: [['angeboten', 'Codewort gezeigt'], ['notiert', 'mit „Fertig“ notiert'], ['gefragt', 'am Folgetag gefragt'], ['geschafft', 'Codewort getippt'], ['gezeigt', '„Zeig es mir“ gebraucht'], ['uebersprungen', 'übersprungen']],
        stimme: [['aufgenommen', 'Aufnahmen gemacht'], ['gespielt', 'im Spiel abgespielt'], ['geloescht', 'gelöscht']],
        drucken: [['vorschau', 'Ausmalbild vom Kind angesehen'], ['ausmalbild', 'Ausmalbild'],['urkunde', 'Urkunde'], ['agentenbuch', 'Agentenbuch-Seite'], ['schatzkarten', 'Schatzkarten']]
    };
    var TITEL = { funk: 'Funk', gutschein: 'Gutscheine', schatzsuche: 'Schatzsuche', agentenbuch: 'Agentenbuch', stimme: 'Stimmen', drucken: 'Gedruckt' };
    function auswertungHtml(r, bereiche) {
        var s = '<table class="st-tab"><tr><th>Bereich</th><th>Was</th><th>Anzahl</th></tr>';
        (bereiche || Object.keys(ZEILEN)).forEach(function (b) {
            ZEILEN[b].forEach(function (z) { s += '<tr><td>' + TITEL[b] + '</td><td>' + z[1] + '</td><td>' + (r[b][z[0]] || 0) + '</td></tr>'; });
            if (b === 'funk' && r.anteile.length) {
                s += '<tr><td>Funk</td><td>Anteil lesbarer Wörter in den gelesenen Nachrichten (Mittel)</td><td>' + Math.round(mittel(r.anteile) * 100) + ' %</td></tr>' +
                    '<tr><td>Funk</td><td>Zeit auf dem Funk-Bild bis „Verstanden“ (Mittel)</td><td>' + Math.round(mittel(r.lesezeit) / 1000) + ' s</td></tr>' +
                    '<tr><td>Funk</td><td>Zeit vom Senden bis zum Lesen (Mittel)</td><td>' + (Math.round(mittel(r.wartezeit) / 360000) / 10).toString().replace('.', ',') + ' h</td></tr>';
            }
            if (b === 'stimme') { Object.keys(r.stimmeWer).forEach(function (k) { s += '<tr><td>Stimmen</td><td>abgespielt: ' + LB.esc(k) + '</td><td>' + r.stimmeWer[k] + '</td></tr>'; }); }
        });
        return s + '</table>';
    }
    /* Kopie eines Spielstands ohne die Texte der Eltern (dort koennen Namen stehen) */
    function anonym(stand) {
        var f = stand && stand.familie;
        if (!f) { return stand; }
        (f.funk || []).forEach(function (m) { m.text = ''; });
        (f.gutscheine || []).forEach(function (g) { g.text = ''; });
        if (f.schatz) { (f.schatz.woerter || []).forEach(function (x) { x.hinweis = ''; }); }
        return stand;
    }
    /* Der "Bericht ohne Namen" (LB.speicher.exportiere(false)) nimmt den ganzen Spielstand mit. Damit darin keine
       Nachrichten und Gutscheine der Eltern stehen, werden sie hier aus der KOPIE genommen. Die Sicherung (mit Namen) bleibt vollstaendig. */
    (function () {
        var alt = LB.speicher.exportiere;
        LB.speicher.exportiere = function (mitName) {
            return alt(mitName).then(function (x) { if (!mitName && x && x.stand) { anonym(x.stand); } return x; });
        };
    })();

    LB.familie = {
        WER: WER, SAETZE: SAETZE, stand: F, zerlege: zerlege, zaehle: zaehle,
        funk: { sende: funkSende, ungelesen: funkUngelesen },
        gutschein: { anlegen: gsAnlegen, neu: gsNeu, da: gsDa, reihe: gsReihe, termin: gsTermin, dran: gsDran, zurueck: gsZurueck },
        schatz: { neu: schatzNeu, tipp: schatzTipp, aktiv: schatzAktiv, tausche: schatzTausche },
        agentenbuch: { frageFaellig: abFrageFaellig, frageOffen: abFrageOffen },
        stimmen: { clips: function () { return clips; }, geladen: geladen, lob: eigenesLob },
        auswertung: auswertung, auswertungHtml: auswertungHtml, anonym: anonym, intern: intern
    };
})();
