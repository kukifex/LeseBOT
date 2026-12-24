/* Spielstand: ein Dokument je Kind (LB.stand) + Ereignisliste fuer die Auswertung, beides in IndexedDB auf dem Geraet.
   Kein Netz, kein Konto. Sicherung als Datei ueber den Elternbereich.
   Profile: bis zu drei Kinder. Der Schluessel 'haupt' ist das erste Kind (so bleiben alte Spielstaende gueltig), weitere
   liegen unter 'profil-2' und 'profil-3'. Jedes Ereignis traegt pid = Profil; Ereignisse ohne pid gehoeren zu 'haupt'.
   Zweite Kopie: jeder Stand liegt zusaetzlich im localStorage ('lesebot-kopie-<Profil>', mit Stempel). Fehlt der Stand in der Datenbank,
   ist er dort aelter oder antwortet sie nicht, wird die Kopie genommen – Einstellungen, Buchstaben und Teile ueberstehen das.
   Beides liegt im Speicher DIESER App auf DIESEM Geraet: Wer das Symbol vom Home-Bildschirm loescht, loescht beides (dagegen hilft nur die Datei).
   Besuch (Gast): ein frischer Stand nur im Arbeitsspeicher – nichts wird geschrieben, keine Ereignisse bleiben. */
(function () {
    'use strict';
    var LB = window.LB;
    var DBNAME = 'lesebot', DBVER = 1, SCHEMA = 1;
    var PROFILE = ['haupt', 'profil-2', 'profil-3'];
    var db = null, ohneDb = false, merkEreignisse = [], timer = null;
    var aktiv = 'haupt';
    var ohne = {};          /* ohne Datenbank: die Staende der anderen Profile, nur im Arbeitsspeicher */
    var gast = null;        /* Besuch spielt: { stand: der echte Stand, ereignisse: [] } */

    /* ---------- Zweite Kopie im localStorage ---------- */
    var DEMO = location.protocol === 'file:' && /[?&]demo=/.test(location.search), KOPIE = 'lesebot-kopie-', kopieZeit = 0, geholt = [];
    function kopieLies(id) {
        if (DEMO) { return null; }
        try { return pruefe(JSON.parse(window.localStorage.getItem(KOPIE + id) || 'null')); } catch (e) { return null; }
    }
    function kopieWeg(id) { if (!DEMO) { try { window.localStorage.removeItem(KOPIE + id); } catch (e) { /* egal */ } } }
    function kopieLeg(id, s) {
        var t;
        if (DEMO || !id || !s || s.gast || !s.grapheme || !s.grapheme.eingerichtet) { return; }     /* ein leerer Anfang ueberschreibt nie eine Kopie */
        try { t = JSON.stringify(s); window.localStorage.setItem(KOPIE + id, t); }
        catch (e) {     /* zu wenig Platz: ohne das gemalte Bild noch einmal */
            try { t = JSON.parse(t); delete t.lack; window.localStorage.setItem(KOPIE + id, JSON.stringify(t)); } catch (x) { /* dann ohne Kopie */ }
        }
    }
    /* Der neuere von beiden gewinnt; fehlt einer, der andere */
    function besserer(id, s) {
        var k = kopieLies(id);
        if (!k || (s && (s.stempel || 0) >= (k.stempel || 0))) { return s; }
        geholt.push(id);
        return k;
    }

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
                musik: true,            /* Musik und Hangar-Klang (liest das Musik-Modul) */
                lautTon: 70, lautSprache: 70, lautMusik: 40,      /* Regler 0–100, 70 = wie gebaut (LB.ton.kanal) */
                lesestufe: 'auto',      /* auto | buchstabe | silbe | wort | satz */
                satzMax: 5,             /* laengster Satz in Woertern (0 = beliebig) */
                runde: 5,               /* Lesemomente je Runde */
                akkuJeRunde: 1,         /* Akkus je Lese-Runde */
                akkuMax: 3,
                feierabend: 3,          /* nach so vielen Lese-Runden am Tag geht der Roboter schlafen (0 = aus) */
                schrift: 1,             /* 0 klein, 1 normal, 2 gross */
                stimme: '',             /* leer = Pikos eingebaute Stimme, 'geraet' = die beste des Geraets, sonst voiceURI */
                stimmTempo: 0.95, stimmHoehe: 1,
                wiederholNach: 24,      /* Sekunden ohne Tippen, dann sagt Piko die Anleitung noch einmal (0 = aus) */
                hilfeNach: 60           /* Sekunden ohne Tippen, dann zeigt Piko die Loesung (0 = aus) */
            },
            robot: null,                /* wird beim ersten Start aus den Starterteilen gesetzt */
            besitz: [],
            bauplan: null,              /* { id, fort, bedarf } */
            teileGebaut: 0,
            akku: 0,
            schrauben: 0,
            lernen: { stufe: {}, items: {}, verlauf: {} },
            zaehler: { leseRunden: 0, spassRunden: 0, lesemomente: 0 },
            heute: { tag: '', runden: 0, feierabend: 0, wach: false },   /* Kalendertag: Lese-Runden, Feierabend gezeigt, von Eltern geweckt (LB.heute) */
            gesehen: {},
            stimme2: 1,
            zeiten2: 1,                 /* Hilfe-Zeiten schon auf dem Stand von 0.6.0 */
            sicherung: { zuletzt: 0 }
        };
    }

    function anfrage(req) {
        return new Promise(function (ok, nein) {
            req.onsuccess = function () { ok(req.result); };
            req.onerror = function () { nein(req.error); };
        });
    }

    function anlegen(d) {
        if (!d.objectStoreNames.contains('stand')) { d.createObjectStore('stand'); }
        if (!d.objectStoreNames.contains('ereignisse')) { d.createObjectStore('ereignisse', { autoIncrement: true }); }
        if (!d.objectStoreNames.contains('kopien')) { d.createObjectStore('kopien'); }
    }
    /* Die Datenbank antwortet erst, als das Spiel schon ohne sie laeuft. Gehoert ihr Stand zum laufenden Spiel (gleiche profilId) oder ist
       sie leer, wird ab jetzt wieder gespeichert. Liegt dort ein anderer Stand, laeuft gerade ein falscher Anfang: einmal neu laden. */
    function spaetDa(d) {
        anfrage(d.transaction('stand').objectStore('stand').get(aktiv)).then(function (s) {
            s = pruefe(s);
            if (!s || (LB.stand && s.profilId === LB.stand.profilId)) { db = d; ohneDb = false; merkEreignisse = alleImSpeicher.concat([]); alleImSpeicher = []; return schreibe(); }
            if (!window.sessionStorage.getItem('lesebot-neu')) { window.sessionStorage.setItem('lesebot-neu', '1'); location.reload(); }
        }).catch(function () { /* dann eben ohne */ });
    }
    /* iPadOS trennt die Verbindung manchmal, waehrend die App im Hintergrund liegt: neu verbinden und noch einmal schreiben */
    function verbindeNeu() {
        return new Promise(function (ok) {
            var req;
            try { req = window.indexedDB.open(DBNAME, DBVER); } catch (e) { return ok(false); }
            req.onupgradeneeded = function () { anlegen(req.result); };
            req.onsuccess = function () { db = req.result; ok(true); };
            req.onerror = req.onblocked = function () { ok(false); };
        });
    }

    function oeffne() {
        return new Promise(function (fertig) {
            var req = null;
            /* ?demo=… (nur als Datei geoeffnet): ohne Datenbank, damit Bildschirmfotos nichts hinterlassen */
            try { if (!DEMO) { req = window.indexedDB.open(DBNAME, DBVER); } } catch (e) { req = null; }
            if (!req) { ohneDb = true; return fertig(); }
            /* Antwortet die Datenbank nicht, startet das Spiel trotzdem (ohne Speichern; der Elternbereich zeigt das an) */
            setTimeout(function () { if (!db && !ohneDb) { ohneDb = true; LB.fehler.push('Datenbank antwortet nicht'); fertig(); } }, 5000);
            req.onupgradeneeded = function () { anlegen(req.result); };
            req.onsuccess = function () { if (ohneDb) { return spaetDa(req.result); } db = req.result; fertig(); };
            req.onerror = function () { ohneDb = true; fertig(); };
            req.onblocked = function () { ohneDb = true; fertig(); };
        }).then(function () {
            if (ohneDb) { return null; }
            var st = db.transaction('stand').objectStore('stand');
            return Promise.all([anfrage(st.get('meta'))].concat(PROFILE.map(function (id) { return anfrage(st.get(id)); })));
        }).then(function (r) {
            var s = null, i, gut;
            if (r) {
                /* das zuletzt gewaehlte Kind; fehlt sein Stand, das erste vorhandene */
                PROFILE.forEach(function (id, n) { r[n + 1] = besserer(id, pruefe(r[n + 1])); });
                gut = PROFILE.filter(function (id, n) { return !!r[n + 1]; });
                aktiv = (r[0] && gut.indexOf(r[0].aktiv) >= 0) ? r[0].aktiv : (gut[0] || 'haupt');
                i = PROFILE.indexOf(aktiv);
                s = r[i + 1];
                /* was aus der zweiten Kopie kam, gehoert zurueck in die Datenbank (der eigene Stand gleich mit dem naechsten Schreiben) */
                geholt.forEach(function (id) { if (id !== aktiv) { leg(id, r[PROFILE.indexOf(id) + 1]); } });
            } else if (!DEMO) {     /* keine Datenbank: aus den Kopien weiterspielen */
                PROFILE.forEach(function (id) { ohne[id] = besserer(id, null); });
                try { aktiv = window.localStorage.getItem(KOPIE + 'aktiv') || 'haupt'; } catch (e) { aktiv = 'haupt'; }
                if (!ohne[aktiv]) { aktiv = PROFILE.filter(function (id) { return !!ohne[id]; })[0] || 'haupt'; }
                s = ohne[aktiv]; delete ohne[aktiv];
            }
            LB.stand = s || neuerStand();
            if (geholt.length) { ereignis('kopie', { was: 'geholt', profile: geholt.slice(), ohneDb: ohneDb }); }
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
        if (!s.heute || typeof s.heute !== 'object') { s.heute = n.heute; }
        if (!s.gesehen || typeof s.gesehen !== 'object') { s.gesehen = {}; }
        /* 23.12.2026: Hilfe kam zu frueh – wer noch die alten Vorgaben hat, bekommt einmalig die doppelten Zeiten */
        if (!s.zeiten2) { if (s.einstellungen.hilfeNach === 30) { s.einstellungen.hilfeNach = 60; } if (s.einstellungen.wiederholNach === 12) { s.einstellungen.wiederholNach = 24; } s.zeiten2 = 1; }
        if (!s.stimme2) { s.einstellungen.stimme = ''; s.einstellungen.stimmTempo = 0.95; s.stimme2 = 1; }        /* seit 0.6.0 gibt es die eingebaute Stimme: einmalig fuer alle */
        delete s.gast;              /* ein Besuch-Stand wird nie zum Spielstand */
        s.schema = SCHEMA;
        return s;
    }

    /* Stand schreiben – gebuendelt, damit schnelles Tippen nicht hundert Schreibvorgaenge ausloest */
    function sichern(sofort) {
        if (timer) { clearTimeout(timer); timer = null; }
        if (sofort) { sofortKopie = true; return schreibe(); }
        timer = setTimeout(function () { schreibe(); }, 250);
        return Promise.resolve();
    }
    var sofortKopie = false;
    function schreibe(nochmal) {
        timer = null;
        if (gast || !aktiv || !LB.stand) { return Promise.resolve(false); }       /* Besuch: nichts wird geschrieben */
        LB.stand.stempel = LB.jetzt();
        if (LB.stand.stempel - kopieZeit > 3000 || sofortKopie) { kopieZeit = LB.stand.stempel; sofortKopie = false; kopieLeg(aktiv, LB.stand); }
        if (ohneDb || !db) { return Promise.resolve(false); }
        return new Promise(function (ok) {
            var tx;
            try { tx = db.transaction(['stand', 'ereignisse'], 'readwrite'); }
            catch (e) {
                if (nochmal) { LB.fehler.push('Speichern fehlgeschlagen'); return ok(false); }
                return verbindeNeu().then(function (da) { return da ? schreibe(true) : false; }).then(ok);
            }
            tx.objectStore('stand').put(LB.stand, aktiv);
            var liste = merkEreignisse; merkEreignisse = [];
            liste.forEach(function (e) { tx.objectStore('ereignisse').add(e); });
            tx.oncomplete = function () { ok(true); };
            tx.onerror = tx.onabort = function () { merkEreignisse = liste.concat(merkEreignisse); LB.fehler.push('Speichern fehlgeschlagen'); ok(false); };
        });
    }

    /* Ereignis fuer die Auswertung. typ + beliebige Felder; Zeit, Sitzung und Profil kommen dazu. */
    var alleImSpeicher = [];
    function ereignis(typ, daten) {
        var e = { t: LB.jetzt(), typ: typ, sid: LB.sitzung || '', pid: aktiv }, k;
        for (k in (daten || {})) { e[k] = daten[k]; }
        if (gast) { gast.ereignisse.push(e); return e; }       /* Besuch: nur fuer diese Sitzung, landet nie in der Auswertung des Kindes */
        if (ohneDb) { alleImSpeicher.push(e); } else { merkEreignisse.push(e); }
        sichern();
        return e;
    }
    function von(pid) { return function (e) { return (e.pid || 'haupt') === pid; }; }
    /* Die Ereignisse des Kindes, das gerade spielt (beim Besuch: nur die des Besuchs) */
    function ereignisse() {
        var pid = aktiv;
        if (gast) { return Promise.resolve(gast.ereignisse.slice()); }
        if (ohneDb || !db) { return Promise.resolve(alleImSpeicher.filter(von(pid))); }
        return schreibe().then(function () { return anfrage(db.transaction('ereignisse').objectStore('ereignisse').getAll()); })
            .then(function (alle) { return alle.filter(von(pid)); });
    }
    /* in einer laufenden Schreib-Transaktion alle Ereignisse eines Profils loeschen, danach fertig() */
    function loescheEreignisse(st, pid, fertig) {
        var c = st.openCursor(), passt = von(pid);
        c.onsuccess = function () {
            var cur = c.result;
            if (!cur) { if (fertig) { fertig(); } return; }
            if (passt(cur.value)) { cur.delete(); }
            cur.continue();
        };
    }

    /* Tageskopie: hoechstens sieben je Kind, schuetzt vor Programmfehlern (nicht vor dem Loeschen der Browserdaten) */
    function kopieVon(pid) { return function (k) { var t = String(k).split('|'); return (t[1] || 'haupt') === pid; }; }
    function tageskopie() {
        if (gast || ohneDb || !db) { return Promise.resolve(); }
        var heute = LB.tag() + (aktiv === 'haupt' ? '' : '|' + aktiv), pid = aktiv;
        var tx = db.transaction('kopien', 'readwrite'), st = tx.objectStore('kopien');
        return anfrage(st.getAllKeys()).then(function (keys) {
            keys = keys.filter(kopieVon(pid));
            if (keys.indexOf(heute) < 0) { st.put(JSON.parse(JSON.stringify(LB.stand)), heute); keys.push(heute); }
            keys.sort();
            while (keys.length > 7) { st.delete(keys.shift()); }
        }).catch(function () { /* egal */ });
    }

    /* Sicherung als Objekt (fuer Datei): das Kind, das gerade spielt. mitName = false laesst den Namen weg (Bericht fuer die Entwicklung). */
    function exportiere(mitName) {
        return ereignisse().then(function (ev) {
            var s = JSON.parse(JSON.stringify(LB.stand));
            if (!mitName) { s.name = ''; if (s.robot) { s.robot.name = ''; } if (s.lack) { delete s.lack.bild; } }   /* Bericht: ohne Namen und ohne das gemalte Bild */
            return { art: 'lesebot-sicherung', schema: SCHEMA, app: LB.VERSION, zeit: LB.jetzt(), stand: s, ereignisse: ev };
        });
    }
    /* Sicherung einspielen: ersetzt Stand und Ereignisse des Kindes, das gerade spielt – die anderen Kinder bleiben */
    function importiere(obj) {
        if (!obj || obj.art !== 'lesebot-sicherung' || !obj.stand) { return Promise.reject(new Error('Das ist keine LeseBot-Sicherung.')); }
        if (gast) { return Promise.reject(new Error('Gerade spielt Besuch. Erst den Besuch beenden.')); }
        var s = pruefe(obj.stand), pid = aktiv;
        if (!s) { return Promise.reject(new Error('Die Sicherung passt nicht zu dieser Fassung.')); }
        var ev = Array.isArray(obj.ereignisse) ? obj.ereignisse.filter(function (e) { return e && typeof e.t === 'number' && typeof e.typ === 'string'; }) : [];
        ev.forEach(function (e) { e.pid = pid; });
        if (timer) { clearTimeout(timer); timer = null; }
        merkEreignisse = merkEreignisse.filter(function (e) { return !von(pid)(e); });
        LB.stand = s; s.stempel = LB.jetzt(); kopieLeg(pid, s);
        if (ohneDb || !db) { alleImSpeicher = alleImSpeicher.filter(function (e) { return !von(pid)(e); }).concat(ev); return Promise.resolve(true); }
        return new Promise(function (ok, nein) {
            var tx = db.transaction(['stand', 'ereignisse'], 'readwrite'), st = tx.objectStore('ereignisse');
            loescheEreignisse(st, pid, function () { ev.forEach(function (e) { st.add(e); }); });     /* erst loeschen, dann einfuegen */
            tx.objectStore('stand').put(s, pid);
            tx.oncomplete = function () { ok(true); };
            tx.onerror = tx.onabort = function () { nein(tx.error || new Error('Import fehlgeschlagen')); };
        });
    }
    /* Stand und Auswertung des Kindes, das gerade spielt, zuruecksetzen */
    function allesLoeschen() {
        var pid = aktiv;
        if (gast) { return Promise.resolve(false); }
        if (timer) { clearTimeout(timer); timer = null; }
        LB.stand = neuerStand(); kopieWeg(pid);
        merkEreignisse = merkEreignisse.filter(function (e) { return !von(pid)(e); });
        alleImSpeicher = alleImSpeicher.filter(function (e) { return !von(pid)(e); });
        return andere().then(function (rest) {
            /* Stimmen-Aufnahmen liegen in einer eigenen Datenbank fuer alle Kinder: nur loeschen, wenn es kein weiteres Kind gibt */
            if (!rest.length) { try { window.indexedDB.deleteDatabase('lesebot-familie'); } catch (e) { /* egal */ } }
            if (ohneDb || !db) { return true; }
            return new Promise(function (ok) {
                var tx = db.transaction(['stand', 'ereignisse'], 'readwrite');
                loescheEreignisse(tx.objectStore('ereignisse'), pid);
                tx.objectStore('stand').put(LB.stand, pid);
                tx.oncomplete = tx.onerror = function () { ok(true); };
            });
        });
    }

    /* ---------- Profile (Kinder) ---------- */
    function echterStand() { return gast ? gast.stand : LB.stand; }
    function lies(id) {
        if (id === aktiv) { return Promise.resolve(echterStand()); }
        if (ohneDb || !db) { return Promise.resolve(ohne[id] || null); }
        return anfrage(db.transaction('stand').objectStore('stand').get(id)).then(pruefe);
    }
    function leg(id, s) {
        if (id !== 'meta') { s.stempel = LB.jetzt(); kopieLeg(id, s); }
        if (ohneDb || !db) { ohne[id] = s; return Promise.resolve(true); }
        return new Promise(function (ok, nein) {
            var tx = db.transaction('stand', 'readwrite');
            tx.objectStore('stand').put(s, id);
            tx.oncomplete = function () { ok(true); };
            tx.onerror = tx.onabort = function () { nein(tx.error || new Error('Speichern fehlgeschlagen')); };
        });
    }
    function merkeAktiv() {
        if (!DEMO) { try { window.localStorage.setItem(KOPIE + 'aktiv', aktiv); } catch (e) { /* egal */ } }
        if (ohneDb || !db) { return Promise.resolve(true); }
        return leg('meta', { aktiv: aktiv });
    }
    /* Liste der Kinder: [{ id, name, aktiv, erstellt, runden, eingerichtet }] */
    function profile() {
        return schreibe().then(function () { return Promise.all(PROFILE.map(lies)); }).then(function (alle) {
            var aus = [];
            alle.forEach(function (s, i) {
                if (!s) { return; }
                aus.push({ id: PROFILE[i], name: s.name || '', aktiv: PROFILE[i] === aktiv, erstellt: s.erstellt || 0,
                    runden: (s.zaehler && s.zaehler.leseRunden) || 0, eingerichtet: !!(s.grapheme && s.grapheme.eingerichtet) });
            });
            return aus;
        });
    }
    function andere() { return profile().then(function (l) { return l.filter(function (p) { return !p.aktiv; }); }); }
    /* Neues Kind anlegen (wechselt nicht dorthin). Uebernimmt die Geraete-Einstellungen (Stimme, Ton), nicht die Buchstaben. */
    function profilNeu(name) {
        return profile().then(function (l) {
            var frei = PROFILE.filter(function (id) { return !l.some(function (p) { return p.id === id; }); })[0], s;
            if (!frei) { throw new Error('Es gibt schon drei Kinder.'); }
            s = neuerStand();
            s.name = String(name || '').trim().slice(0, 20);
            s.einstellungen = JSON.parse(JSON.stringify(echterStand().einstellungen));
            return leg(frei, s).then(function () { return frei; });
        });
    }
    function profilName(id, name) {
        name = String(name || '').trim().slice(0, 20);
        return lies(id).then(function (s) {
            if (!s) { throw new Error('Dieses Kind gibt es nicht.'); }
            s.name = name;
            if (id === aktiv) { return gast ? true : sichern(true); }
            return leg(id, s);
        });
    }
    /* Zu einem anderen Kind wechseln: LB.stand ist danach dessen Stand. Der Aufrufer startet die Ansicht neu (LB.app.neuStart). */
    function wechsle(id) {
        if (gast) { return Promise.reject(new Error('Gerade spielt Besuch. Erst den Besuch beenden.')); }
        if (id === aktiv) { return Promise.resolve(false); }
        if (PROFILE.indexOf(id) < 0) { return Promise.reject(new Error('Dieses Kind gibt es nicht.')); }
        if (timer) { clearTimeout(timer); timer = null; }
        return schreibe().then(function () { return lies(id); }).then(function (s) {
            if (!s) { throw new Error('Dieses Kind gibt es nicht.'); }
            if (ohneDb || !db) { ohne[aktiv] = LB.stand; delete ohne[id]; }
            aktiv = id; LB.stand = s;
            return merkeAktiv();
        }).then(function () { return true; });
    }
    /* Ein Kind ganz loeschen (Stand, Ereignisse, Tageskopien). War es das spielende Kind, ist danach ein anderes dran –
       oder, wenn es das letzte war, ein neuer leerer Stand. Liefert die ID des Kindes, das danach spielt. */
    function profilLoeschen(id) {
        if (gast) { return Promise.reject(new Error('Gerade spielt Besuch. Erst den Besuch beenden.')); }
        if (PROFILE.indexOf(id) < 0) { return Promise.reject(new Error('Dieses Kind gibt es nicht.')); }
        if (timer) { clearTimeout(timer); timer = null; }
        var rest;
        return profile().then(function (l) {
            rest = l.filter(function (p) { return p.id !== id; }).map(function (p) { return p.id; });
            merkEreignisse = merkEreignisse.filter(function (e) { return !von(id)(e); });
            alleImSpeicher = alleImSpeicher.filter(function (e) { return !von(id)(e); });
            kopieWeg(id);
            if (ohneDb || !db) { delete ohne[id]; return true; }
            return new Promise(function (ok, nein) {
                var tx = db.transaction(['stand', 'ereignisse', 'kopien'], 'readwrite'), ko = tx.objectStore('kopien'), kk = ko.getAllKeys();
                tx.objectStore('stand').delete(id);
                loescheEreignisse(tx.objectStore('ereignisse'), id);
                kk.onsuccess = function () { kk.result.filter(kopieVon(id)).forEach(function (k) { ko.delete(k); }); };
                tx.oncomplete = function () { ok(true); };
                tx.onerror = tx.onabort = function () { nein(tx.error || new Error('Löschen fehlgeschlagen')); };
            });
        }).then(function () {
            if (id !== aktiv) { return aktiv; }
            if (!rest.length) {                 /* das letzte Kind: leerer Anfang auf dem ersten Platz */
                aktiv = 'haupt'; LB.stand = neuerStand();
                return merkeAktiv().then(function () { return schreibe(); }).then(function () { return aktiv; });
            }
            aktiv = '';                         /* kein Kind ist dran, bis der naechste Stand geladen ist */
            return lies(rest[0]).then(function (s) {
                if (ohneDb || !db) { delete ohne[rest[0]]; }
                aktiv = rest[0]; LB.stand = s || neuerStand();
                return merkeAktiv();
            }).then(function () { return aktiv; });
        });
    }

    /* ---------- Besuch ---------- */
    /* Frischer Stand mit den Buchstaben und Einstellungen des Kindes; bis gastEnde() (oder zum Neustart) wird nichts geschrieben. */
    function gastStart() {
        if (gast) { return Promise.resolve(false); }
        if (timer) { clearTimeout(timer); timer = null; }
        return schreibe().then(function () {
            var echt = LB.stand, s = neuerStand();
            s.grapheme = { bekannt: echt.grapheme.bekannt.slice(), eingerichtet: true, fokus: [] };
            s.einstellungen = JSON.parse(JSON.stringify(echt.einstellungen));
            s.einstellungen.feierabend = 0;         /* Besuch wird nicht ins Bett geschickt */
            s.gesehen = { intro: 1, krakel: 1 };
            s.gast = true;
            gast = { stand: echt, ereignisse: [] };
            LB.stand = s;
            return true;
        });
    }
    function gastEnde() {
        if (!gast) { return false; }
        LB.stand = gast.stand; gast = null;
        return true;
    }

    /* Datei an das Geraet uebergeben: Teilen-Dialog (iPad) oder Herunterladen */
    function gibDatei(name, text, typ) {
        var blob = text instanceof Blob ? text : new Blob([text], { type: typ || 'application/json' });
        try {
            var f = new File([blob], name, { type: blob.type });
            if (navigator.canShare && navigator.canShare({ files: [f] })) { return navigator.share({ files: [f], title: name }).catch(function () { /* abgebrochen */ }); }
        } catch (e) { /* weiter mit Herunterladen */ }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        return Promise.resolve();
    }

    /* Sicherungsdatei einlesen (Elternbereich, allererster Start): danach startet die App mit diesem Stand neu */
    function ausDatei(f, meldung) {
        var rd;
        if (!f) { return; }
        if (f.size > 20 * 1024 * 1024) { return meldung('Die Datei ist zu groß.'); }
        rd = new FileReader();
        rd.onload = function () {
            var o; try { o = JSON.parse(rd.result); } catch (x) { return meldung('Die Datei ist kein gültiger Spielstand.'); }
            importiere(o).then(function () { location.reload(); }, function (err) { meldung(err.message); });
        };
        rd.readAsText(f);
    }

    window.addEventListener('pagehide', function () { if (LB.stand) { sichern(true); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden && LB.stand) { sichern(true); } });

    LB.speicher = {
        oeffne: oeffne, sichern: sichern, ereignis: ereignis, ereignisse: ereignisse, tageskopie: tageskopie,
        exportiere: exportiere, importiere: importiere, allesLoeschen: allesLoeschen, gibDatei: gibDatei, ausDatei: ausDatei,
        kopie: { lies: kopieLies, weg: kopieWeg, geholt: function () { return geholt.slice(); } },
        neuerStand: neuerStand, pruefe: pruefe, ohneDb: function () { return ohneDb; },
        /* Kinder und Besuch */
        PROFILE: PROFILE, profil: function () { return aktiv; }, profile: profile, profilNeu: profilNeu, profilName: profilName,
        profilLoeschen: profilLoeschen, wechsle: wechsle,
        gast: function () { return !!gast; }, gastStart: gastStart, gastEnde: gastEnde,
        /* nur fuer Bildschirmfotos im Demo-Betrieb (ohne Datenbank): erfundene Ereignisse einspielen */
        demo: function (liste) { alleImSpeicher = alleImSpeicher.concat(liste); }
    };
})();
