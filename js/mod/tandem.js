/* Zu zweit: gemeinsames halblautes Lesen mit einem Erwachsenen (Lautlese-Tandem). Derselbe kurze Text dreimal.
   Warum: Das Verfahren hilft der Leseflüssigkeit (belegt ab Klasse 2; für die 1. Klasse ein Versuch – deshalb kurz und freundlich).
   Der Erwachsene hält nach jedem Durchgang den Knopf zwei Sekunden gedrückt; kurzes Tippen zählt nicht.
   Nach dem dritten Stern: Jubel und ein Akku (höchstens JE_TAG am Tag, nie über akkuMax). Es ist KEINE Lese-Runde:
   kein 'runde'-Ereignis, kein Lernstand – gemessen wird hier nichts außer der Zeit je Durchgang.
   Spielstand: LB.stand.tandem = { gelesen: { textId: { n, z } }, zuletzt, stufe, fertig, akku: { tag, n } }
   Ereignisse: typ 'tandem', was: 'start' | 'durchgang' | 'fertig' | 'abbruch', text = Text-ID, sek = Sekunden je Durchgang. */
(function () {
    'use strict';
    var LB = window.LB;
    var JE_TAG = 2, MIN_LESBAR = 3;
    /* Zeiten in Millisekunden. sperre*: so lange ist der Knopf am Anfang jedes Durchgangs noch nicht bereit
       (2 s + 0,35 s je Wort, höchstens 8 s) – damit drei schnelle Halte-Drücke keinen Akku ergeben. */
    var ZEIT = { halten: 2000, sperreGrund: 2000, sperreJeWort: 350, sperreMax: 8000 };
    var STUFENNAME = { 1: 'kurz', 2: 'mittel', 3: 'lang' };

    /* Die Texte. id bleibt für immer gleich (steht im Spielstand und in den Ereignissen). st = Stufe, z = ein Satz je Zeile.
       Stufe 1: sehr häufige Buchstaben, zwei bis vier Wörter je Satz (die ersten drei nur m a l o i).
       Stufe 2: dazu b g f p w z, ei ie au, ch sch ck, doppelte Mitlaute. Stufe 3: alles. */
    var TEXTE = [
        { id: 'td1-lila', st: 1, bild: '🎨', z: ['Mia, mal Mama!', 'Mal Mama lila!', 'Mia, mal Oma!', 'Mal Oma lila!'] },
        { id: 'td1-limo', st: 1, bild: '🥤', z: ['Limo, Mama?', 'Limo, Oma?', 'Limo, Mia?', 'Limo, Lama Lilo?'] },
        { id: 'td1-lilo', st: 1, bild: '🖍️', z: ['Mila, mal mal!', 'Mal Lama Lilo!', 'Mal Oma am Lama!', 'Mal Mama am Lama!'] },
        { id: 'td1-krakel-rast', st: 1, bild: '💨', z: ['Krakel rast los.', 'Er rast ums Tor.', 'Da ist der Kran!', 'Rums. Armer Krakel.'] },
        { id: 'td1-dino', st: 1, bild: '🦖', z: ['Der Dino malt.', 'Er malt den Mond.', 'Er malt das Tor.', 'Er malt Oma rot!'] },
        { id: 'td1-hut', st: 1, bild: '🎩', z: ['Tom hat den Hut.', 'Da ist der Hund.', 'Er holt den Hut.', 'Los, Tom, los!'] },
        { id: 'td1-mond', st: 1, bild: '🚀', z: ['Der Mond ist rund.', 'Lena hat den Helm.', 'Der Motor ist an.', 'Los, Rakete, los!'] },
        { id: 'td1-lama', st: 1, bild: '🦙', z: ['Das Lama hat Durst.', 'Oma hat Limo.', 'Das Lama trinkt Limo.', 'Danke, Oma!'] },
        { id: 'td1-tee', st: 1, bild: '🍵', z: ['Oma hat Tee.', 'Lena hat Kekse.', 'Und der Hund?', 'Er hat den Rest.'] },
        { id: 'td1-motor', st: 1, bild: '🧥', z: ['Der Motor hustet.', 'Ist er kalt?', 'Tom holt den Mantel.', 'Danke, Tom!'] },
        { id: 'td1-krakel-hat', st: 1, bild: '🪖', z: ['Krakel hat den Helm.', 'Krakel hat das Radio.', 'Krakel hat den Motor!', 'Halt, Krakel, halt!'] },
        { id: 'td1-see', st: 1, bild: '🚣', z: ['Tim rudert.', 'Der See ist kalt.', 'Da ist Land!', 'Tim landet im Sand.'] },
        { id: 'td1-radio', st: 1, bild: '📻', z: ['Das Radio ist an.', 'Oma turnt.', 'Lena turnt mit.', 'Nur der Hund rastet.'] },

        { id: 'td2-roboter', st: 2, bild: '🤖', z: ['Das ist mein Roboter.', 'Er ist rot und blau.', 'Er kann rennen.', 'Er kann sogar tanzen.'] },
        { id: 'td2-piko', st: 2, bild: '💡', z: ['Piko ist klein.', 'Piko ist rund.', 'Piko piept leise.', 'Was will er sagen?'] },
        { id: 'td2-krakel-klaut', st: 2, bild: '🔩', z: ['Krakel schleicht in die Halle.', 'Er klaut eine Schraube.', 'Piko ruft: Halt!', 'Krakel rennt schnell weg.'] },
        { id: 'td2-hase', st: 2, bild: '🐰', z: ['Der Hase hockt im Gras.', 'Er mag Salat.', 'Da kommt der Hund.', 'Hopp! Der Hase ist weg.'] },
        { id: 'td2-nacht', st: 2, bild: '🌙', z: ['Es ist Nacht.', 'Der Mond scheint.', 'Piko ist im Bett.', 'Gute Nacht, Piko!'] },
        { id: 'td2-maus', st: 2, bild: '🐭', z: ['Die Maus riecht Kuchen.', 'Sie saust los.', 'Aber Papa war schneller.', 'Der Kuchen ist weg.', 'Arme Maus!'] },
        { id: 'td2-regen', st: 2, bild: '☂️', z: ['Es regnet.', 'Plitsch, platsch!', 'Mein Roboter wird nass.', 'Er braucht einen Schirm.'] },
        { id: 'td2-ball', st: 2, bild: '⚽', z: ['Tom hat einen Ball.', 'Der Hund will den Ball.', 'Tom wirft.', 'Der Hund rennt los.', 'Nun hat der Hund den Ball.'] },
        { id: 'td2-nudeln', st: 2, bild: '🍝', z: ['Papa kocht Nudeln.', 'Es riecht so gut.', 'Lena deckt den Tisch.', 'Alle essen. Lecker!'] },
        { id: 'td2-zoo', st: 2, bild: '🐵', z: ['Wir sind im Zoo.', 'Der Affe wirft Bananen.', 'Das Lama schaut nur zu.', 'Und Papa lacht.'] },
        { id: 'td2-eimer', st: 2, bild: '🪣', z: ['Wo ist Krakel?', 'Er ist nicht im Schrank.', 'Er ist nicht im Bett.', 'Da! Der Eimer wackelt.'] },
        { id: 'td2-baden', st: 2, bild: '🛁', z: ['Der Roboter will baden.', 'Halt! Nicht ins Wasser!', 'Roboter rosten doch.', 'Er nimmt lieber den Lappen.'] },
        { id: 'td2-eis', st: 2, bild: '🍦', z: ['Die Sonne scheint.', 'Tim hat ein Eis.', 'Das Eis wird weich.', 'Schnell, Tim, schnell!'] },

        { id: 'td3-stark', st: 3, bild: '💪', z: ['Mein Roboter ist stark.', 'Er trägt zehn Kisten auf einmal.', 'Er fliegt höher als jedes Haus.', 'Nur meine Socken findet er nie.'] },
        { id: 'td3-schluckauf', st: 3, bild: '🫧', z: ['Piko hat heute Schluckauf.', 'Bei jedem Hicks blinkt sein Licht.', 'Hicks, blau! Hicks, grün!', 'Das sieht lustig aus.'] },
        { id: 'td3-schrauben', st: 3, bild: '🔩', z: ['Krakel hat alle Schrauben versteckt.', 'Eine liegt unter dem Sofa.', 'Eine steckt im Blumentopf.', 'Und eine klebt an seinem Fuß.'] },
        { id: 'td3-igel', st: 3, bild: '🦔', z: ['Der Igel sucht ein Bett für den Winter.', 'Er findet einen Haufen Blätter.', 'Dort ist es weich und warm.', 'Schlaf gut, kleiner Igel!'] },
        { id: 'td3-morgen', st: 3, bild: '🥐', z: ['Am Morgen bin ich noch müde.', 'Papa macht mir einen Kakao.', 'Das Brötchen duftet schon.', 'Jetzt kann der Tag kommen!'] },
        { id: 'td3-pfuetze', st: 3, bild: '💦', z: ['Vor dem Haus ist eine große Pfütze.', 'Ich nehme Anlauf und springe.', 'Platsch! Alles ist nass.', 'Zum Glück habe ich Gummistiefel an.'] },
        { id: 'td3-pinguin', st: 3, bild: '🐧', z: ['Der Pinguin kann nicht fliegen.', 'Aber er rutscht gern auf dem Bauch.', 'Hui, so saust er über das Eis!', 'Unten macht es platsch.'] },
        { id: 'td3-zaehne', st: 3, bild: '🪥', z: ['Abends putze ich meine Zähne.', 'Mein Roboter schaut mir zu.', 'Er hat ja gar keine Zähne.', 'Er putzt lieber seine Schrauben.'] },
        { id: 'td3-staubsauger', st: 3, bild: '🧹', z: ['Piko trifft den Staubsauger.', 'Bist du auch ein Roboter?', 'Der Staubsauger brummt nur.', 'Piko findet das ein bisschen unhöflich.'] },
        { id: 'td3-ente', st: 3, bild: '🦆', z: ['Krakel schleicht auf Zehenspitzen.', 'Er will den Akku klauen.', 'Da tritt er auf eine Quietsche-Ente.', 'Quiek! Jetzt sind alle wach.'] },
        { id: 'td3-schnecke', st: 3, bild: '🐌', z: ['Die Schnecke hat es nie eilig.', 'Sie trägt ihr Haus immer mit.', 'Wird sie müde, geht sie hinein.', 'So ein Haus hätte ich auch gern!'] },
        { id: 'td3-hoehle', st: 3, bild: '🏕️', z: ['Draußen regnet es in Strömen.', 'Wir bauen eine Höhle aus Decken.', 'Drinnen gibt es Kekse und eine Lampe.', 'Das ist der beste Platz der Welt.'] },
        { id: 'td3-zahn', st: 3, bild: '🦷', z: ['Mein Zahn wackelt.', 'Ich wackle hin, ich wackle her.', 'Beim Apfel macht es knack.', 'Da liegt er in meiner Hand!'] }
    ];

    /* ---------- Spielstand und Auswahl ---------- */
    function T() {
        var S = LB.stand, t = S.tandem || (S.tandem = {});
        if (!t.gelesen) { t.gelesen = {}; }
        if (!t.akku) { t.akku = { tag: '', n: 0 }; }
        if (!t.fertig) { t.fertig = 0; }
        return t;
    }
    function ev(d) { return LB.speicher.ereignis('tandem', d); }
    function nach(id) { return TEXTE.filter(function (x) { return x.id === id; })[0] || null; }
    function woerter(x) { return x.z.join(' ').split(/\s+/).filter(function (w) { return /[A-Za-zÄÖÜäöüß]/.test(w); }).length; }
    /* Nur Texte, bei denen JEDE Zeile mit den freigegebenen Zeichen lesbar ist */
    function lesbare() {
        return TEXTE.filter(function (x) { return x.z.every(function (zeile) { return LB.lernen.lesbar(zeile); }); });
    }
    /* Nächsten Text aussuchen. wunsch = Stufe, die der Erwachsene angetippt hat (dann bleibt es bei dieser Stufe);
       ohne = Text-ID, die es gerade nicht sein soll. Noch nicht Gelesenes zuerst: erst die eigene Stufe, dann höhere, dann tiefere.
       Ist alles gelesen: der Text, der am längsten zurückliegt – nie der vom letzten Mal, solange es einen anderen gibt. */
    function waehle(wunsch, ohne) {
        var t = T(), alle = lesbare(), st, reihe, i, kand, andere;
        if (!alle.length) { return null; }
        function frisch(x) { return !t.gelesen[x.id] && x.id !== ohne; }
        function inStufe(s) { return alle.filter(function (x) { return x.st === s; }); }
        st = wunsch || t.stufe || 1;
        reihe = wunsch ? [st] : [st].concat([1, 2, 3].filter(function (s) { return s > st; }), [3, 2, 1].filter(function (s) { return s < st; }));
        for (i = 0; i < reihe.length; i++) {
            kand = inStufe(reihe[i]).filter(frisch);
            if (kand.length) { return LB.wahl(kand); }
        }
        kand = inStufe(st);
        if (!kand.length) { kand = alle; }
        andere = kand.filter(function (x) { return x.id !== ohne && x.id !== t.zuletzt; });
        if (andere.length) { kand = andere; }
        return kand.slice().sort(function (a, b) { return ((t.gelesen[a.id] || {}).z || 0) - ((t.gelesen[b.id] || {}).z || 0); })[0];
    }
    function sperrMs(x) { return Math.min(ZEIT.sperreMax, ZEIT.sperreGrund + woerter(x) * ZEIT.sperreJeWort); }
    /* Ein Akku für die fertige Sitzung: höchstens JE_TAG am Tag und nie über die Obergrenze der Eltern */
    function gibAkku() {
        var S = LB.stand, t = T(), heute = LB.tag();
        if (t.akku.tag !== heute) { t.akku = { tag: heute, n: 0 }; }
        if (t.akku.n >= JE_TAG || S.akku >= S.einstellungen.akkuMax) { return false; }
        S.akku += 1; t.akku.n += 1;
        return true;
    }

    var STERN = '<svg class="td-stern" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0,-10.5 L3.1,-3.6 L10.6,-2.9 L4.9,2.1 L6.6,9.5 L0,5.6 L-6.6,9.5 L-4.9,2.1 L-10.6,-2.9 L-3.1,-3.6Z"/></svg>';
    var UMFANG = 2 * Math.PI * 52;

    /* ---------- Bildschirm ---------- */
    LB.app.registriere('tandem', function (B, daten) {
        var S = LB.stand, t = T(), text = (daten.text && nach(daten.text)) || waehle(daten.stufe, daten.ohne);
        var start = LB.jetzt(), lauf = start, sterne = 0, zeiten = [], fertig = false, gemeldet = false, timer = [], takt = null, haltStart = 0;
        var ansage = 'Jetzt zu zweit! Finger unter die Zeile, und los.', stufen, lang = 1;
        if (!text) { return LB.app.zeige('hangar'); }
        text.z.forEach(function (zeile) { if (zeile.length > lang) { lang = zeile.length; } });
        stufen = [1, 2, 3].filter(function (s) { return lesbare().some(function (x) { return x.st === s; }); });

        B.innerHTML = '<div class="td">' +
            '<div class="td-oben"><button class="rund td-raus" aria-label="Zurück">✕</button>' +
            '<div class="td-sterne">' + STERN + STERN + STERN + '</div><div class="td-sag"></div>' +
            '<button class="rund rd-ohr td-ohr" aria-label="Noch einmal hören">👂</button></div>' +
            '<div class="td-mitte"><div class="lesetafel td-blatt" style="--td-zeichen:' + lang + ';--td-zeilen:' + text.z.length + '">' +
            '<span class="td-bild" aria-hidden="true">' + text.bild + '</span><div class="td-zeilen">' +
            text.z.map(function (zeile) { return '<div class="lesetext td-zeile">' + LB.esc(zeile) + '</div>'; }).join('') +
            '</div><span class="td-finger" aria-hidden="true">👆</span></div></div>' +
            '<div class="td-unten"><div class="td-gross"><p>Gemeinsam halblaut lesen, Finger unter der Zeile. Bleibt er hängen: kurz warten, dann vorsagen und den Satz neu beginnen.</p>' +
            (stufen.length > 1 ? '<div class="td-stufen"><span>Anderer Text:</span>' + stufen.map(function (s) {
                return '<button class="td-stufe' + (s === text.st ? ' an' : '') + '" data-td-stufe="' + s + '">' + STUFENNAME[s] + '</button>';
            }).join('') + '</div>' : '') + '</div>' +
            '<button class="td-halt zu" aria-label="Gelesen – zwei Sekunden gedrückt halten"><svg class="td-ring" viewBox="0 0 120 120" aria-hidden="true">' +
            '<circle class="td-ring-b" cx="60" cy="60" r="52"/><circle class="td-ring-f" cx="60" cy="60" r="52" stroke-dasharray="' + UMFANG.toFixed(1) + '" stroke-dashoffset="' + UMFANG.toFixed(1) + '"/></svg>' +
            '<span class="td-halt-wort">Gelesen</span><span class="td-halt-klein">2 Sekunden halten</span></button></div></div>';

        var blatt = LB.q('.td-blatt', B), finger = LB.q('.td-finger', B), zeilen = LB.qa('.td-zeile', B), halt = LB.q('.td-halt', B),
            ring = LB.q('.td-ring-f', B), sagEl = LB.q('.td-sag', B), stufenEl = LB.q('.td-stufen', B), pos = { z: 0, x: 0 }, zieht = false;
        function spaeter(fn, ms) { timer.push(setTimeout(function () { if (!gemeldet || fertig) { fn(); } }, ms)); }
        function sage(text2, sprich) { ansage = text2; sagEl.textContent = text2; if (sprich !== false) { LB.ton.sprich(text2); } }

        /* Finger-Marke: folgt dem Finger des Erwachsenen und rastet unter der nächsten Zeile ein */
        function setzeFinger() {
            var z = zeilen[pos.z], br = blatt.getBoundingClientRect(), r = z.getBoundingClientRect();
            finger.style.left = (r.left - br.left + pos.x * r.width) + 'px';
            finger.style.top = (r.bottom - br.top) + 'px';
            zeilen.forEach(function (el, i) { el.classList.toggle('hier', i === pos.z); });
        }
        function folge(e) {
            var best = 0, d = Infinity, r;
            zeilen.forEach(function (el, i) {
                var q = el.getBoundingClientRect(), m = Math.abs(e.clientY - (q.top + q.height * 0.7));
                if (m < d) { d = m; best = i; }
            });
            r = zeilen[best].getBoundingClientRect();
            pos.z = best; pos.x = LB.klemm((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
            setzeFinger();
        }
        blatt.addEventListener('pointerdown', function (e) { zieht = true; try { blatt.setPointerCapture(e.pointerId); } catch (x) { /* erfundener Zeiger im Test */ } folge(e); });
        blatt.addEventListener('pointermove', function (e) { if (zieht) { folge(e); } });
        blatt.addEventListener('pointerup', function () { zieht = false; });
        blatt.addEventListener('pointercancel', function () { zieht = false; });
        window.addEventListener('resize', setzeFinger);

        /* Halte-Knopf: zwei Sekunden gedrückt halten, der Ring füllt sich. Loslassen vorher = nichts. */
        function ringSetze(a) { ring.setAttribute('stroke-dashoffset', (UMFANG * (1 - LB.klemm(a, 0, 1))).toFixed(1)); }
        function sperre() {
            halt.classList.add('zu');
            spaeter(function () { if (!fertig) { halt.classList.remove('zu'); } }, sperrMs(text));
        }
        function loslassen(voll) {
            if (!haltStart) { return; }
            clearInterval(takt); takt = null; haltStart = 0; halt.classList.remove('haelt');
            if (voll === true) { return durchgang(); }
            ringSetze(0); LB.fx.ruettel(halt); LB.ton.spiel('ziel');
        }
        halt.addEventListener('pointerdown', function (e) {
            if (e.cancelable) { e.preventDefault(); }
            if (fertig || haltStart) { return; }
            if (halt.classList.contains('zu')) { return LB.fx.ruettel(halt); }
            haltStart = LB.jetzt(); halt.classList.add('haelt');
            try { halt.setPointerCapture(e.pointerId); } catch (x) { /* erfundener Zeiger im Test */ }
            takt = setInterval(function () {
                var a = (LB.jetzt() - haltStart) / ZEIT.halten;
                ringSetze(a);
                if (a >= 1) { loslassen(true); }
            }, 40);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { halt.addEventListener(n, function () { loslassen(false); }); });
        halt.addEventListener('contextmenu', function (e) { e.preventDefault(); });

        function durchgang() {
            var sek = Math.round((LB.jetzt() - lauf) / 100) / 10, stern = LB.qa('.td-stern', B)[sterne];
            sterne += 1; zeiten.push(sek);
            ev({ was: 'durchgang', text: text.id, nr: sterne, sek: sek });
            if (stern) { stern.classList.add('an'); LB.fx.funkenAn(stern, ['⭐', '✨'], 10); }
            LB.ton.spiel('stern');
            if (stufenEl) { stufenEl.hidden = true; }
            if (sterne >= 3) { return ende(); }
            sage(sterne === 1 ? 'Und gleich noch mal von vorn!' : 'Einmal noch, dann ist es geschafft!');
            pos = { z: 0, x: 0 }; setzeFinger();
            lauf = LB.jetzt();
            spaeter(function () { ringSetze(0); }, 400);
            sperre();
        }
        function ende() {
            var alt = t.gelesen[text.id], akku, i, zellen = '';
            fertig = true; gemeldet = true;
            t.gelesen[text.id] = { n: ((alt && alt.n) || 0) + 1, z: LB.jetzt() };
            t.zuletzt = text.id; t.stufe = text.st; t.fertig += 1;
            akku = gibAkku();
            ev({ was: 'fertig', text: text.id, stufe: text.st, sek: zeiten.slice(), ms: LB.jetzt() - start, akku: akku ? 1 : 0 });
            LB.speicher.sichern(true);
            halt.classList.add('zu');
            spaeter(function () {
                for (i = 0; i < S.einstellungen.akkuMax; i++) { zellen += '<i class="' + (i < S.akku ? 'voll' : '') + '"></i>'; }
                B.innerHTML = '<div class="td td-ende"><div class="strahlen"></div><h2>Stark, ihr zwei!</h2>' +
                    '<div class="td-jubel">' + LB.robot.svg(S.robot, { klasse: 'rb-jubel' }) + '</div>' +
                    '<div class="td-sterne gross">' + STERN.replace('td-stern', 'td-stern an') + STERN.replace('td-stern', 'td-stern an') + STERN.replace('td-stern', 'td-stern an') + '</div>' +
                    (akku ? '<div class="td-akkuzeile"><div class="akku gross">' + zellen + '</div><span class="td-plus">Akku geladen</span></div>' : '') +
                    '<button class="knopf los td-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>';
                LB.ton.spiel('jubel'); LB.fx.konfetti();
                if (akku) { LB.ton.spiel('akku'); }
                LB.ton.sprich('Stark, ihr zwei!');
            }, 700);
        }
        function abbruch(grund) {
            if (gemeldet) { return; }
            gemeldet = true;
            ev({ was: 'abbruch', text: text.id, nr: sterne, ms: LB.jetzt() - start, grund: grund || 'zurueck' });
        }

        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.classList.contains('td-raus')) { LB.ton.spiel('klick'); abbruch('zurueck'); return LB.app.zeige('hangar'); }
            if (k.classList.contains('td-weiter')) { LB.ton.spiel('klick'); return LB.app.weiter(); }
            if (k.classList.contains('td-ohr')) {
                LB.ton.spiel('klick'); LB.ton.sprich(ansage);
                return LB.speicher.ereignis('anleitung', { spiel: 'tandem', auto: false, stufe: null, item: text.id });
            }
            if (k.dataset.tdStufe && !sterne && !fertig) {
                LB.ton.spiel('klick'); abbruch('wechsel');
                return LB.app.zeige('tandem', { stufe: parseInt(k.dataset.tdStufe, 10), ohne: text.id });
            }
        });

        ev({ was: 'start', text: text.id, stufe: text.st, woerter: woerter(text), schonGelesen: (t.gelesen[text.id] || {}).n || 0 });
        sage(ansage, false);
        timer.push(setTimeout(function () { if (!gemeldet) { LB.ton.sprich(ansage); } }, 500));
        setzeFinger();
        timer.push(setTimeout(setzeFinger, 300));      /* noch einmal, wenn die Leseschrift geladen ist */
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { if (blatt.isConnected) { setzeFinger(); } }); }
        sperre();

        return function () {
            abbruch('verlassen');
            timer.forEach(clearTimeout); if (takt) { clearInterval(takt); }
            window.removeEventListener('resize', setzeFinger);
        };
    });

    LB.hangar.knopf({
        bild: '👥', wort: 'Zu zweit', klick: function () { LB.app.zeige('tandem'); },
        sichtbar: function () { return lesbare().length >= MIN_LESBAR; }
    });

    LB.tandem = { TEXTE: TEXTE, ZEIT: ZEIT, JE_TAG: JE_TAG, MIN_LESBAR: MIN_LESBAR, stand: T, lesbare: lesbare, waehle: waehle, sperrMs: sperrMs, woerter: woerter };
})();
