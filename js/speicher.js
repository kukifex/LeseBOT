/* Spielstand: ein Dokument (LB.stand) + Ereignisliste fuer die Auswertung, beides in IndexedDB auf dem Geraet.
   Kein Netz, kein Konto. Sicherung als Datei ueber den Elternbereich. */
(function () {
    'use strict';
    var LB = window.LB;
    var DBNAME = 'lesebot', DBVER = 1, SCHEMA = 1;
    var db = null, ohneDb = false, merkEreignisse = [], timer = null;

    function neuerStand() {
        return {
            schema: SCHEMA,
            profilId: LB.id(),
            erstellt: LB.jetzt(),
            name: '',
            grapheme: { bekannt: [], eingerichtet: false, fokus: [] },   /* fokus = Zeichen, die besonders oft drankommen sollen */
            kampagne: { gebiet: 0, mission: 0 },
            einstellungen: {
                ton: true, sprache: true, effekte: true,
                lesestufe: 'auto',      /* auto | buchstabe | silbe | wort */
                runde: 5,               /* Lesemomente je Runde */
                akkuJeRunde: 1,         /* Akkus je Lese-Runde */
                akkuMax: 3,
                schrift: 1,             /* 0 klein, 1 normal, 2 gross */
                stimme: '',             /* gewaehlte Stimme (voiceURI), leer = die beste des Geraets */
                stimmTempo: 0.95, stimmHoehe: 1,
                wiederholNach: 12,      /* Sekunden ohne Tippen, dann sagt Piko die Anleitung noch einmal (0 = aus) */
                hilfeNach: 30           /* Sekunden ohne Tippen, dann zeigt Piko die Loesung (0 = aus) */
            },
            robot: null,                /* wird beim ersten Start aus den Starterteilen gesetzt */
            besitz: [],
            bauplan: null,              /* { id, fort, bedarf } */
            teileGebaut: 0,
            akku: 0,
            schrauben: 0,
            lernen: { stufe: {}, items: {}, verlauf: {} },
            zaehler: { leseRunden: 0, spassRunden: 0, lesemomente: 0 },
            gesehen: {},
            sicherung: { zuletzt: 0 }
        };
    }

    function anfrage(req) {
        return new Promise(function (ok, nein) {
            req.onsuccess = function () { ok(req.result); };
            req.onerror = function () { nein(req.error); };
        });
    }

    function oeffne() {
        return new Promise(function (fertig) {
            var req = null;
            /* ?demo=… (nur als Datei geoeffnet): ohne Datenbank, damit Bildschirmfotos nichts hinterlassen */
            var demo = location.protocol === 'file:' && /[?&]demo=/.test(location.search);
            try { if (!demo) { req = window.indexedDB.open(DBNAME, DBVER); } } catch (e) { req = null; }
            if (!req) { ohneDb = true; return fertig(); }
            /* Antwortet die Datenbank nicht, startet das Spiel trotzdem (ohne Speichern; der Elternbereich zeigt das an) */
            setTimeout(function () { if (!db && !ohneDb) { ohneDb = true; LB.fehler.push('Datenbank antwortet nicht'); fertig(); } }, 5000);
            req.onupgradeneeded = function () {
                var d = req.result;
                if (!d.objectStoreNames.contains('stand')) { d.createObjectStore('stand'); }
                if (!d.objectStoreNames.contains('ereignisse')) { d.createObjectStore('ereignisse', { autoIncrement: true }); }
                if (!d.objectStoreNames.contains('kopien')) { d.createObjectStore('kopien'); }
            };
            req.onsuccess = function () { if (ohneDb) { return; } db = req.result; fertig(); };
            req.onerror = function () { ohneDb = true; fertig(); };
            req.onblocked = function () { ohneDb = true; fertig(); };
        }).then(function () {
            if (ohneDb) { return null; }
            return anfrage(db.transaction('stand').objectStore('stand').get('haupt'));
        }).then(function (s) {
            LB.stand = pruefe(s) || neuerStand();
            if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) { /* egal */ } }
            return LB.stand;
        });
    }

    /* Stand aus alter Fassung oder aus einer Datei auf den heutigen Aufbau bringen */
    function pruefe(s) {
        if (!s || typeof s !== 'object' || !s.profilId) { return null; }
        if (s.schema > SCHEMA) { return null; }
        var n = neuerStand(), k;
        for (k in n) { if (s[k] === undefined) { s[k] = n[k]; } }
        for (k in n.einstellungen) { if (s.einstellungen[k] === undefined) { s.einstellungen[k] = n.einstellungen[k]; } }
        if (!s.lernen.verlauf) { s.lernen.verlauf = {}; }
        if (!s.grapheme.fokus) { s.grapheme.fokus = []; }
        s.schema = SCHEMA;
        return s;
    }

    /* Stand schreiben – gebuendelt, damit schnelles Tippen nicht hundert Schreibvorgaenge ausloest */
    function sichern(sofort) {
        if (timer) { clearTimeout(timer); timer = null; }
        if (sofort) { return schreibe(); }
        timer = setTimeout(schreibe, 250);
        return Promise.resolve();
    }
    function schreibe() {
        timer = null;
        if (ohneDb || !db) { return Promise.resolve(false); }
        return new Promise(function (ok) {
            var tx = db.transaction(['stand', 'ereignisse'], 'readwrite');
            tx.objectStore('stand').put(LB.stand, 'haupt');
            var liste = merkEreignisse; merkEreignisse = [];
            liste.forEach(function (e) { tx.objectStore('ereignisse').add(e); });
            tx.oncomplete = function () { ok(true); };
            tx.onerror = tx.onabort = function () { merkEreignisse = liste.concat(merkEreignisse); LB.fehler.push('Speichern fehlgeschlagen'); ok(false); };
        });
    }

    /* Ereignis fuer die Auswertung. typ + beliebige Felder; Zeit und Sitzung kommen dazu. */
    var alleImSpeicher = [];
    function ereignis(typ, daten) {
        var e = { t: LB.jetzt(), typ: typ, sid: LB.sitzung || '' }, k;
        for (k in (daten || {})) { e[k] = daten[k]; }
        merkEreignisse.push(e);
        if (ohneDb) { alleImSpeicher.push(e); }
        sichern();
        return e;
    }
    function ereignisse() {
        if (ohneDb || !db) { return Promise.resolve(alleImSpeicher.slice()); }
        return schreibe().then(function () { return anfrage(db.transaction('ereignisse').objectStore('ereignisse').getAll()); });
    }

    /* Tageskopie: hoechstens sieben, schuetzt vor Programmfehlern (nicht vor dem Loeschen der Browserdaten) */
    function tageskopie() {
        if (ohneDb || !db) { return Promise.resolve(); }
        var heute = LB.tag();
        var tx = db.transaction('kopien', 'readwrite'), st = tx.objectStore('kopien');
        return anfrage(st.getAllKeys()).then(function (keys) {
            if (keys.indexOf(heute) < 0) { st.put(JSON.parse(JSON.stringify(LB.stand)), heute); keys.push(heute); }
            keys.sort();
            while (keys.length > 7) { st.delete(keys.shift()); }
        }).catch(function () { /* egal */ });
    }

    /* Sicherung als Objekt (fuer Datei). mitName = false laesst den Namen weg (Bericht fuer die Entwicklung). */
    function exportiere(mitName) {
        return ereignisse().then(function (ev) {
            var s = JSON.parse(JSON.stringify(LB.stand));
            if (!mitName) { s.name = ''; if (s.robot) { s.robot.name = ''; } if (s.lack) { delete s.lack.bild; } }   /* Bericht: ohne Namen und ohne das gemalte Bild */
            return { art: 'lesebot-sicherung', schema: SCHEMA, app: LB.VERSION, zeit: LB.jetzt(), stand: s, ereignisse: ev };
        });
    }
    function importiere(obj) {
        if (!obj || obj.art !== 'lesebot-sicherung' || !obj.stand) { return Promise.reject(new Error('Das ist keine LeseBot-Sicherung.')); }
        var s = pruefe(obj.stand);
        if (!s) { return Promise.reject(new Error('Die Sicherung passt nicht zu dieser Fassung.')); }
        var ev = Array.isArray(obj.ereignisse) ? obj.ereignisse.filter(function (e) { return e && typeof e.t === 'number' && typeof e.typ === 'string'; }) : [];
        LB.stand = s;
        if (ohneDb || !db) { alleImSpeicher = ev; return Promise.resolve(true); }
        return new Promise(function (ok, nein) {
            var tx = db.transaction(['stand', 'ereignisse'], 'readwrite');
            tx.objectStore('ereignisse').clear();
            ev.forEach(function (e) { tx.objectStore('ereignisse').add(e); });
            tx.objectStore('stand').put(s, 'haupt');
            tx.oncomplete = function () { ok(true); };
            tx.onerror = tx.onabort = function () { nein(tx.error || new Error('Import fehlgeschlagen')); };
        });
    }
    function allesLoeschen() {
        LB.stand = neuerStand(); alleImSpeicher = []; merkEreignisse = [];
        try { window.indexedDB.deleteDatabase('lesebot-familie'); } catch (e) { /* Stimmen-Aufnahmen: eigene Datenbank */ }
        if (ohneDb || !db) { return Promise.resolve(); }
        return new Promise(function (ok) {
            var tx = db.transaction(['stand', 'ereignisse'], 'readwrite');
            tx.objectStore('ereignisse').clear();
            tx.objectStore('stand').put(LB.stand, 'haupt');
            tx.oncomplete = tx.onerror = function () { ok(); };
        });
    }

    /* Datei an das Geraet uebergeben: Teilen-Dialog (iPad) oder Herunterladen */
    function gibDatei(name, text, typ) {
        var blob = new Blob([text], { type: typ || 'application/json' });
        try {
            var f = new File([blob], name, { type: blob.type });
            if (navigator.canShare && navigator.canShare({ files: [f] })) { return navigator.share({ files: [f], title: name }).catch(function () { /* abgebrochen */ }); }
        } catch (e) { /* weiter mit Herunterladen */ }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        return Promise.resolve();
    }

    window.addEventListener('pagehide', function () { if (LB.stand) { schreibe(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden && LB.stand) { schreibe(); } });

    LB.speicher = {
        oeffne: oeffne, sichern: sichern, ereignis: ereignis, ereignisse: ereignisse, tageskopie: tageskopie,
        exportiere: exportiere, importiere: importiere, allesLoeschen: allesLoeschen, gibDatei: gibDatei,
        neuerStand: neuerStand, pruefe: pruefe, ohneDb: function () { return ohneDb; },
        /* nur fuer Bildschirmfotos im Demo-Betrieb (ohne Datenbank): erfundene Ereignisse einspielen */
        demo: function (liste) { alleImSpeicher = alleImSpeicher.concat(liste); }
    };
})();
