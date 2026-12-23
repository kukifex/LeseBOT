/* Auswertung fuer Eltern und fuer die Weiterentwicklung. Rechnet nur aus der Ereignisliste auf dem Geraet (bleibt unbegrenzt erhalten).
   Zeitraum waehlbar bis ein Jahr zurueck oder alles. Wichtig: gemessen wird, was getippt wurde – nicht, ob laut gelesen wurde. */
(function () {
    'use strict';
    var LB = window.LB;
    function gebietName(id) { var g = LB.kampagne && LB.kampagne.GEBIETE.filter(function (x) { return x.id === id; })[0]; return g ? g.n : id; }
    var TAG = 86400000;

    function median(a) {
        if (!a.length) { return 0; }
        var s = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(s.length / 2);
        return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
    }
    function quote(ok, n) { return n ? ok / n : 0; }
    function pz(q) { return Math.round(q * 100) + ' %'; }
    function min(ms) { return Math.round(ms / 6000) / 10; }
    function sek(ms) { return (Math.round(ms / 100) / 10).toString().replace('.', ',') + ' s'; }
    function zaehle(obj, key, n) { obj[key] = (obj[key] || 0) + (n == null ? 1 : n); }
    function datum(t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + String(d.getFullYear()).slice(-2); }
    function uhr(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
    function spielName(id) { var s = LB.spiele && LB.spiele.hol(id); return s ? s.n : id; }
    function stufenName(k) { return (LB.lernen.STUFENNAME[k]) || k; }

    /* Lernstand eines Zeichens oder Eintrags: n = wie oft, ok = wie oft beim ersten Griff */
    function status(n, ok) {
        var q = quote(ok, n);
        if (!n) { return 'nie'; }
        if (n < 4) { return 'wenig'; }
        if (q >= 0.85 && n >= 6) { return 'sicher'; }
        if (q <= 0.6) { return 'schwierig'; }
        return 'uebt';
    }
    var STATUSNAME = { schwierig: 'schwierig', uebt: 'übt noch', sicher: 'sicher', wenig: 'noch zu selten', nie: 'noch nie dran' };
    var STATUSREIHE = ['schwierig', 'uebt', 'sicher', 'wenig', 'nie'];

    /* tage = Zeitraum in Tagen zurueck (0 oder leer = alles) */
    function rechne(alleEv, stand, tage) {
        var ab = tage ? LB.jetzt() - tage * TAG : 0;
        var ev = ab ? alleEv.filter(function (e) { return e.t >= ab; }) : alleEv;
        var r = {
            erstellt: LB.jetzt(), app: LB.VERSION, ereignisse: ev.length, ereignisseGesamt: alleEv.length, zeitraumTage: tage || 0,
            gesamt: { sitzungen: 0, tage: 0, msLesen: 0, msSpass: 0, msBauen: 0, msSonst: 0, lesemomente: 0, selbst: 0, mitHilfe: 0, griffe: 0, fehlgriffe: 0,
                rundenLesen: 0, rundenLesenAbbruch: 0, rundenSpass: 0, rundenSpassAbbruch: 0, teile: 0, kapseln: 0, umbauten: 0 },
            tage: {}, monate: {}, wochentage: {}, stunden: {}, stufen: {}, arten: {}, grapheme: {}, items: {}, verwechslung: {}, zeichenVerw: {},
            spiele: {}, laeufe: [], stile: {}, plaetze: {}, bauplaene: {}, wuensche: {}, hilfen: { fehlgriffe: 0, wartezeit: 0, jeStufe: {} },
            anleitung: { auto: 0, hand: 0, jeSpiel: {} },
            raten: { ersteGriffe: 0, schnellFalsch: 0, falschErst: 0, pos: {}, posOk: {} },
            spass: {}, stufenwechsel: [], sonst: {}, module: {}, letzteAnsicht: {}, letzterTag: '', ersterTag: '', gebiete: [], hinweise: []
        };
        var G = r.gesamt, sitzungen = {}, letzteJeSitzung = {}, sitzungTag = {}, bauwechsel = [];
        function T(e) {
            var tag = LB.tag(e.t);
            if (!r.ersterTag || tag < r.ersterTag) { r.ersterTag = tag; }
            if (tag > r.letzterTag) { r.letzterTag = tag; }
            return r.tage[tag] || (r.tage[tag] = { ms: 0, msLesen: 0, msSpass: 0, msBauen: 0, lesemomente: 0, selbst: 0, rundenLesen: 0, rundenSpass: 0, sitzungen: 0, spiele: {} });
        }
        function M(e) {
            var m = LB.tag(e.t).slice(0, 7);
            return r.monate[m] || (r.monate[m] = { ms: 0, msLesen: 0, msSpass: 0, lesemomente: 0, selbst: 0, rundenLesen: 0, rundenSpass: 0, tage: {}, teile: 0 });
        }
        function SP(id, art) { return r.spiele[id] || (r.spiele[id] = { art: art, runden: 0, abbruch: 0, ms: 0, zuletzt: 0, erst: 0, tage: {}, lesemomente: 0, selbst: 0 }); }
        ev.forEach(function (e) {
            var t = T(e), m = M(e), sp, x;
            if (e.sid) { sitzungen[e.sid] = 1; if (!sitzungTag[e.sid]) { sitzungTag[e.sid] = LB.tag(e.t); } }
            switch (e.typ) {
            case 'ansicht':
                if (e.art === 'eltern') { break; }
                t.ms += e.ms; m.ms += e.ms; m.tage[LB.tag(e.t)] = 1;
                if (e.art === 'lesen') { G.msLesen += e.ms; t.msLesen += e.ms; m.msLesen += e.ms; }
                else if (e.art === 'spass') { G.msSpass += e.ms; t.msSpass += e.ms; m.msSpass += e.ms; }
                else if (e.art === 'bauen') { G.msBauen += e.ms; t.msBauen += e.ms; }
                else { G.msSonst += e.ms; }
                zaehle(r.stunden, new Date(e.t).getHours(), e.ms);
                zaehle(r.wochentage, (new Date(e.t).getDay() + 6) % 7, e.ms);
                letzteJeSitzung[e.sid] = e.name;
                break;
            case 'versuch':
                G.griffe += 1; if (!e.ok) { G.fehlgriffe += 1; }
                if (e.nr === 1 && e.pos >= 0) {
                    r.raten.ersteGriffe += 1; zaehle(r.raten.pos, e.pos); zaehle(r.raten.posOk, e.posOk);
                    if (!e.ok) { r.raten.falschErst += 1; if (e.ms < 1500) { r.raten.schnellFalsch += 1; } }
                }
                if (!e.ok && e.ziel && e.wahl) {
                    zaehle(r.verwechslung, e.ziel + ' → ' + e.wahl);
                    /* Laut-Spiele (Anlaut, Lauscher): gesucht und gegriffen sind Zeichen – gehoeren zu den Buchstaben-Verwechslern */
                    if (e.stufe === 'buchstabe' || e.stufe === 'silbe' || e.stufe === 'laut') { zaehle(r.zeichenVerw, String(e.ziel).toLowerCase() + ' → ' + String(e.wahl).toLowerCase()); }
                }
                break;
            case 'lesemoment':
                G.lesemomente += 1; t.lesemomente += 1; m.lesemomente += 1;
                if (e.selbst) { G.selbst += 1; t.selbst += 1; m.selbst += 1; } else if (e.hilfe) { G.mitHilfe += 1; }
                x = r.stufen[e.stufe] || (r.stufen[e.stufe] = { n: 0, selbst: 0, ms: [] });
                x.n += 1; if (e.selbst) { x.selbst += 1; x.ms.push(e.ms); }
                x = r.arten[e.art] || (r.arten[e.art] = { n: 0, selbst: 0 });
                x.n += 1; if (e.selbst) { x.selbst += 1; }
                (e.g || []).forEach(function (g) {
                    var y = r.grapheme[g] || (r.grapheme[g] = { n: 0, selbst: 0, folge: [] });
                    y.n += 1; if (e.selbst) { y.selbst += 1; } y.folge.push(e.selbst ? 1 : 0);
                });
                /* Lesen und Schreiben desselben Wortes getrennt fuehren */
                var ik = e.item + (e.stufe === 'schreiben' ? '|schreiben' : '');
                x = r.items[ik] || (r.items[ik] = { text: e.ziel, stufe: e.stufe, n: 0, selbst: 0, ms: [], zuletzt: 0, hilfe: 0, folge: [] });
                x.n += 1; x.zuletzt = e.t; x.folge.push(e.selbst ? 1 : 0); if (e.selbst) { x.selbst += 1; x.ms.push(e.ms); } if (e.hilfe) { x.hilfe += 1; }
                sp = SP(e.spiel, 'lesen'); sp.lesemomente += 1; if (e.selbst) { sp.selbst += 1; }
                break;
            case 'runde':
                sp = SP(e.spiel, e.art || 'lesen'); sp.runden += 1; sp.ms += e.ms || 0; sp.zuletzt = e.t; if (!sp.erst) { sp.erst = e.t; } sp.tage[LB.tag(e.t)] = 1;
                zaehle(t.spiele, e.spiel);
                r.laeufe.push({ t: e.t, spiel: e.spiel, art: 'lesen', ms: e.ms || 0, text: e.abbruch ? 'abgebrochen nach ' + e.n : e.selbst + ' von ' + e.n + ' beim ersten Griff' });
                if (e.abbruch) { sp.abbruch += 1; G.rundenLesenAbbruch += 1; } else { G.rundenLesen += 1; t.rundenLesen += 1; m.rundenLesen += 1; }
                break;
            case 'spass':
                sp = SP(e.spiel, 'spass'); sp.runden += 1; sp.ms += e.ms || 0; sp.zuletzt = e.t; if (!sp.erst) { sp.erst = e.t; } sp.tage[LB.tag(e.t)] = 1;
                zaehle(t.spiele, e.spiel);
                x = r.spass[e.spiel] || (r.spass[e.spiel] = { runden: 0, punkte: [], kapseln: 0, rempler: 0, extra: {} });
                /* eigene Zahlen des Spiels (Hoehe, Tiefe, Sterne …): Summe ueber alle Runden */
                Object.keys(e).forEach(function (k) { if (typeof e[k] === 'number' && ['t', 'ms', 'punkte', 'rempler', 'ziel'].indexOf(k) < 0) { zaehle(x.extra, k, e[k]); } });
                x.runden += 1; x.punkte.push(e.punkte || 0); x.rempler += e.rempler || 0; if (e.kapsel) { x.kapseln += 1; G.kapseln += 1; }
                r.laeufe.push({ t: e.t, spiel: e.spiel, art: 'spass', ms: e.ms || 0, text: e.abbruch ? 'abgebrochen' : (e.punkte || 0) + ' Punkte' + (e.kapsel ? ', Kapsel' : '') });
                if (e.abbruch) { sp.abbruch += 1; G.rundenSpassAbbruch += 1; } else { G.rundenSpass += 1; t.rundenSpass += 1; m.rundenSpass += 1; }
                break;
            case 'teil': G.teile += 1; m.teile += 1; break;
            case 'bauplan': zaehle(r.bauplaene, e.stil); break;
            case 'wunsch': zaehle(r.wuensche, e.stil); break;
            case 'umbau': G.umbauten += 1; zaehle(r.stile, e.stil); zaehle(r.plaetze, e.platz); break;
            case 'stufe':
                /* spiel 'bau' = Wechsel der Wortbau-Stufe (LB.lernen), alles andere = Buchstaben / Silben / Woerter je Spiel */
                if (e.spiel === 'bau') { bauwechsel.push({ t: e.t, von: e.von, nach: e.nach }); }
                else { r.stufenwechsel.push({ t: e.t, spiel: e.spiel, von: e.von, nach: e.nach }); }
                break;
            case 'hilfe':
                if (e.grund === 'wartezeit') { r.hilfen.wartezeit += 1; } else { r.hilfen.fehlgriffe += 1; }
                zaehle(r.hilfen.jeStufe, e.stufe || '?');
                break;
            case 'anleitung':
                if (e.auto) { r.anleitung.auto += 1; } else { r.anleitung.hand += 1; }
                zaehle(r.anleitung.jeSpiel, e.spiel);
                break;
            case 'gebiet': r.gebiete.push({ t: e.t, gebiet: e.gebiet }); break;
            case 'sitzung': case 'mission': case 'farbe': case 'einstellung': case 'grapheme': case 'fokus': case 'check': case 'vorlesen': case 'naht': break;
            /* Spiele und Module der zweiten Ausbaustufe: lesbar zusammengefasst (Block "Weitere Spiele und Module") */
            case 'witz': case 'tandem': case 'tagesauftrag': case 'feierabend':
                x = r.module[e.typ] || (r.module[e.typ] = {});
                zaehle(x, typeof e.was === 'string' && e.was ? e.was : '?');
                break;
            case 'comic':
                x = r.module.comic || (r.module.comic = { n: 0, fehl: 0, felder: 0, comics: {} });
                x.n += 1; x.fehl += e.fehl || 0; x.felder += e.felder || 0; x.comics[e.comic] = 1;
                break;
            case 'anhoeren':
                x = r.module.anhoeren || (r.module.anhoeren = { n: 0, jeSpiel: {} });
                x.n += 1; zaehle(x.jeSpiel, e.spiel || '?');
                break;
            case 'scanner':
                x = r.module.scanner || (r.module.scanner = { n: 0, selbst: 0, nochmal: 0, erst: 0, tief: 0, zuletzt: 0 });
                if (e.was === 'zeit' && e.ms > 0) {
                    x.n += 1; if (e.ok) { x.selbst += 1; }
                    if (!x.erst) { x.erst = e.ms; }
                    if (!x.tief || e.ms < x.tief) { x.tief = e.ms; }
                    x.zuletzt = e.ms;
                } else if (e.was === 'nochmal') { x.nochmal += 1; }
                else { zaehle(r.sonst, 'scanner' + (typeof e.was === 'string' && e.was ? ': ' + e.was : '')); }
                break;
            default:
                /* Ereignisse der Zusatzmodule: nach Art und Unterart zaehlen (Feld was / aktion / art, was es gibt) */
                x = e.was || e.aktion || e.art || '';
                zaehle(r.sonst, e.typ + (typeof x === 'string' && x ? ': ' + x : ''));
            }
        });
        G.sitzungen = Object.keys(sitzungen).length;
        Object.keys(sitzungTag).forEach(function (s) { if (r.tage[sitzungTag[s]]) { r.tage[sitzungTag[s]].sitzungen += 1; } });
        G.tage = Object.keys(r.tage).filter(function (t) { return r.tage[t].ms > 30000 || r.tage[t].lesemomente > 0; }).length;
        Object.keys(letzteJeSitzung).forEach(function (s) { zaehle(r.letzteAnsicht, letzteJeSitzung[s]); });
        Object.keys(r.stufen).forEach(function (k) { r.stufen[k].msMedian = median(r.stufen[k].ms); delete r.stufen[k].ms; });
        Object.keys(r.items).forEach(function (k) {
            var x = r.items[k]; x.msMedian = median(x.ms); delete x.ms; x.status = status(x.n, x.selbst); x.letzte = x.folge.slice(-5); delete x.folge;
        });
        Object.keys(r.grapheme).forEach(function (k) {
            var x = r.grapheme[k], f = x.folge, neu = f.slice(-10), alt = f.slice(0, -10);
            x.status = status(x.n, x.selbst);
            x.trend = alt.length >= 5 && neu.length >= 5 ? quote(neu.reduce(sum, 0), neu.length) - quote(alt.reduce(sum, 0), alt.length) : null;
            delete x.folge;
        });
        Object.keys(r.spiele).forEach(function (k) { r.spiele[k].spieltage = Object.keys(r.spiele[k].tage).length; delete r.spiele[k].tage; });
        Object.keys(r.monate).forEach(function (k) { r.monate[k].spieltage = Object.keys(r.monate[k].tage).length; delete r.monate[k].tage; });
        Object.keys(r.spass).forEach(function (k) {
            var f = r.spass[k]; f.schnitt = f.punkte.length ? Math.round(f.punkte.reduce(sum, 0) / f.punkte.length) : 0;
            f.best = f.punkte.length ? Math.max.apply(null, f.punkte) : 0; f.letzte = f.punkte.slice(-10); delete f.punkte;
        });
        r.laeufe = r.laeufe.slice(-60).reverse();
        r.stand = stand ? {
            besitz: stand.besitz.length, vonTeilen: Object.keys(LB.robot.alle).length, gebaut: stand.teileGebaut, akku: stand.akku,
            bekannt: stand.grapheme.bekannt.slice(), fokus: (stand.grapheme.fokus || []).slice(), lesestufe: stand.einstellungen.lesestufe, stufe: stand.lernen.stufe,
            runde: stand.einstellungen.runde, lesbareWoerter: LB.inhalt.woerter(stand.grapheme.bekannt).length, moeglich: LB.lernen.moeglich(),
            gebiet: stand.kampagne ? stand.kampagne.gebiet : 0, mission: stand.kampagne ? stand.kampagne.mission : 0
        } : null;
        /* Zeichen, die freigegeben sind, aber noch nie vorkamen, gehoeren auch in den Lernstand */
        if (r.stand) { r.stand.bekannt.forEach(function (g) { if (!r.grapheme[g]) { r.grapheme[g] = { n: 0, selbst: 0, status: 'nie', trend: null }; } }); }
        r.fokusVorschlag = Object.keys(r.grapheme).filter(function (g) { return r.grapheme[g].status === 'schwierig'; });
        r.bau = null; r.faellig = null; r.verwStand = {}; r.blitz = null; r.vorschlag = [];
        if (stand) { lernstand(r, stand, bauwechsel); }
        r.hinweise = hinweise(r);
        return r;
    }
    function sum(a, b) { return a + b; }

    /* Was im Spielstand ueber das Lernen steht (gilt immer fuer "jetzt", nicht fuer den gewaehlten Zeitraum):
       Wortbau-Stufe, Woerter nach Bau, Termine (heute faellig), gemerkte Verwechsler, Blitzwoerter, Vorschlag fuer neue Zeichen */
    var ARTNAMEN = { buchstabe: 'Buchstaben', silbe: 'Silben', wort: 'Wörter', blitz: 'Blitzwörter', sonst: 'Sätze und anderes' };
    function lernstand(r, stand, bauwechsel) {
        var bek = stand.grapheme.bekannt, L = stand.lernen || {}, I = L.items || {}, lesb = LB.inhalt.woerter(bek), jetzt = LB.jetzt();
        var st = (L.bau >= 1 && L.bau <= 4) ? L.bau : 1, s, d, morgenEnde, F, B;
        /* Wortbau */
        r.bau = { stufe: st, effektiv: LB.lernen.bauEffektiv(lesb, st), verlauf: (L.bauV || []).slice(), wechsel: bauwechsel, jeStufe: [] };
        r.stand.bau = st;
        for (s = 1; s <= 4; s++) {
            (function (s) {
                var z = { stufe: s, name: LB.inhalt.BAUNAME[s], gesamt: 0, lesbar: 0, gesehen: 0, sicher: 0, uebt: 0, schwierig: 0, schwer: [] };
                LB.inhalt.WOERTER.forEach(function (w) { if (w.bau === s) { z.gesamt += 1; } });
                lesb.forEach(function (w) {
                    var x = r.items[w.id];
                    if (w.bau !== s) { return; }
                    z.lesbar += 1;
                    if (!x || !x.n) { return; }
                    z.gesehen += 1;
                    if (x.status === 'sicher') { z.sicher += 1; } else if (x.status === 'uebt') { z.uebt += 1; } else if (x.status === 'schwierig') { z.schwierig += 1; z.schwer.push(w.text); }
                });
                r.bau.jeStufe.push(z);
            })(s);
        }
        /* Termine */
        d = new Date(jetzt); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 2); morgenEnde = d.getTime();
        F = r.faellig = { heute: 0, morgen: 0, eintraege: 0, jeArt: {}, jeAbstand: LB.lernen.ABSTAND.map(function () { return 0; }), liste: [] };
        Object.keys(I).forEach(function (id) {
            var it = I[id], art = 'sonst', text = '', w, f, x;
            if (!it || !it.n) { return; }
            if (id.indexOf('b-') === 0) { art = 'buchstabe'; text = id.slice(2); }
            else if (id.indexOf('bw-') === 0) { art = 'blitz'; text = id.slice(3); }
            else if (id.indexOf('s-') === 0) { art = 'silbe'; text = id.slice(2); }
            else if (id.indexOf('w-') === 0) { art = 'wort'; w = LB.inhalt.wort(id); text = w ? w.text : id.slice(2); }
            f = LB.lernen.faelligZeit(it);
            x = F.jeArt[art] || (F.jeArt[art] = { eintraege: 0, heute: 0, morgen: 0 });
            x.eintraege += 1; F.eintraege += 1;
            if (typeof it.i === 'number' && F.jeAbstand[it.i] !== undefined) { F.jeAbstand[it.i] += 1; }
            if (f <= jetzt) { F.heute += 1; x.heute += 1; if (text) { F.liste.push({ art: art, text: text, seit: f }); } }
            else if (f < morgenEnde) { F.morgen += 1; x.morgen += 1; }
        });
        F.liste.sort(function (a, b) { return a.seit - b.seit; });
        F.liste = F.liste.slice(0, 120);
        /* Verwechsler, wie LB.lernen sie sich merkt ('ziel>wahl') */
        Object.keys(L.verw || {}).forEach(function (k) { r.verwStand[k.replace('>', ' → ')] = L.verw[k]; });
        /* Blitzwoerter */
        B = r.blitz = { von: LB.inhalt.BLITZ.length, lesbar: 0, gesehen: 0, sicher: 0, uebt: 0, schwierig: 0, offen: [] };
        LB.inhalt.blitz(bek).forEach(function (w) {
            var x = r.items[w.id];
            B.lesbar += 1;
            if (!x || !x.n) { B.offen.push(w.text); return; }
            B.gesehen += 1;
            if (x.status === 'sicher') { B.sicher += 1; } else if (x.status === 'uebt') { B.uebt += 1; } else if (x.status === 'schwierig') { B.schwierig += 1; }
        });
        r.vorschlag = LB.lernen.vorschlag(bek);
    }
    function zeichenName(z) { return LB.inhalt.NAME[z] || z; }

    function hinweise(r) {
        var h = [], G = r.gesamt, k, s, q;
        if (G.lesemomente < 30) { h.push('Noch wenig Daten (' + G.lesemomente + ' Lesemomente). Ab etwa 30 werden die Zahlen belastbar.'); }
        for (k in r.stufen) {
            s = r.stufen[k]; q = quote(s.selbst, s.n);
            if (s.n >= 20 && q >= 0.9) {
                var m = (r.stand && r.stand.moeglich) || [], hoechste = m[m.length - 1] === k || m.indexOf(k) < 0;
                var bringt = (r.vorschlag || []).slice(0, 3).map(function (v) { return zeichenName(v.zeichen) + ' (+' + v.neueWoerter + ')'; }).join(', ');
                h.push(stufenName(k) + ' sitzen (' + pz(q) + ' beim ersten Griff). ' + (hoechste ? 'Mehr Buchstaben freigeben, sonst wird es zu leicht.' +
                    (bringt ? ' Die meisten neuen Wörter bringen: ' + bringt + ' – maßgeblich bleibt die Fibel.' : '') : 'Die nächste Stufe kommt von selbst (Einstellung „automatisch“).'));
            }
            if (s.n >= 15 && q < 0.5) { h.push(stufenName(k) + ' sind im Moment zu schwer (' + pz(q) + ' beim ersten Griff). Stufe im Elternbereich tiefer stellen oder gemeinsam spielen.'); }
            if (s.n >= 10 && s.msMedian > 15000) { h.push('Braucht bei ' + stufenName(k) + ' lange (' + sek(s.msMedian) + ' im Mittel). Das ist in Ordnung, wenn er dabei wirklich liest.'); }
        }
        if (r.fokusVorschlag.length) { h.push('Schwierige Zeichen: ' + r.fokusVorschlag.join(', ') + '. Als Fokus setzen (Knopf unter „Lernstand je Zeichen“), dann kommen sie dreimal so oft.'); }
        var oft = rang(r.verwStand || {}).filter(function (z) { return z[1] >= 4; }).slice(0, 4);
        if (oft.length) { h.push('Verwechselt immer wieder: ' + oft.map(function (z) { return z[0] + ' (' + z[1] + '-mal)'; }).join(', ') + '. Diese Paare stehen im Spiel jetzt bevorzugt nebeneinander zur Wahl.'); }
        if (r.bau && r.bau.effektiv > r.bau.stufe) { h.push('Für die Wortbau-Stufe ' + r.bau.stufe + ' sind zu wenige Wörter lesbar; das Spiel nimmt deshalb Wörter bis Stufe ' + r.bau.effektiv + ' dazu. Mehr Buchstaben freigeben hilft.'); }
        var besser = Object.keys(r.grapheme).filter(function (g) { return r.grapheme[g].trend !== null && r.grapheme[g].trend >= 0.25; });
        if (besser.length) { h.push('Deutlich besser geworden: ' + besser.join(', ') + '.'); }
        if (r.raten.falschErst >= 8 && r.raten.schnellFalsch / r.raten.falschErst >= 0.4) {
            h.push('Viele Fehlgriffe kommen sehr schnell (unter 1,5 s): ' + r.raten.schnellFalsch + ' von ' + r.raten.falschErst + '. Das spricht für Raten statt Lesen.');
        }
        var maxPos = null;
        Object.keys(r.raten.pos).forEach(function (p) { if (maxPos === null || r.raten.pos[p] > r.raten.pos[maxPos]) { maxPos = p; } });
        if (r.raten.ersteGriffe >= 24 && maxPos !== null && r.raten.pos[maxPos] / r.raten.ersteGriffe >= 0.45) {
            h.push('Greift auffällig oft zuerst zur Möglichkeit Nr. ' + (parseInt(maxPos, 10) + 1) + ' (' + pz(r.raten.pos[maxPos] / r.raten.ersteGriffe) + ' der ersten Griffe).');
        }
        if (G.lesemomente >= 20 && r.hilfen.wartezeit / G.lesemomente >= 0.15) { h.push('Wartet oft sehr lange, bis die Hilfe kommt (' + r.hilfen.wartezeit + '-mal). Stufe prüfen oder die ersten Runden gemeinsam spielen.'); }
        if (G.lesemomente >= 20 && r.anleitung.auto / G.lesemomente >= 0.3) { h.push('Piko muss die Anleitung oft wiederholen (' + r.anleitung.auto + '-mal von selbst). Vielleicht ist nicht klar, was zu tun ist.'); }
        if (G.msLesen > 120000 && G.msSpass > G.msLesen * 1.5) { h.push('Mehr Zeit in Spaß-Spielen (' + min(G.msSpass) + ' min) als beim Lesen (' + min(G.msLesen) + ' min). Akku je Runde senken.'); }
        if (G.rundenLesen + G.rundenLesenAbbruch >= 6 && G.rundenLesenAbbruch / (G.rundenLesen + G.rundenLesenAbbruch) >= 0.3) {
            h.push('Bricht Lese-Runden oft ab (' + G.rundenLesenAbbruch + ' von ' + (G.rundenLesen + G.rundenLesenAbbruch) + '). Runde kürzer stellen oder Stufe senken.');
        }
        Object.keys(r.spiele).forEach(function (id) {
            var x = r.spiele[id];
            if (x.runden >= 5 && x.abbruch / x.runden >= 0.5) { h.push('„' + spielName(id) + '“ wird meist abgebrochen (' + x.abbruch + ' von ' + x.runden + '). Das Spiel gefällt nicht oder ist zu schwer.'); }
        });
        if (r.letzterTag) {
            var tage = Math.floor((LB.jetzt() - new Date(r.letzterTag + 'T12:00:00').getTime()) / TAG);
            if (tage >= 4) { h.push('Seit ' + tage + ' Tagen nicht gespielt.'); }
        }
        if (r.stand && r.stand.lesbareWoerter < 8) { h.push('Mit den freigegebenen Buchstaben sind nur ' + r.stand.lesbareWoerter + ' Wörter lesbar. Das Spiel bleibt dann bei Buchstaben und Silben.'); }
        if (!h.length) { h.push('Nichts Auffälliges.'); }
        return h;
    }

    /* ---------- Darstellung im Elternbereich ---------- */
    function balken(q, klasse) { return '<span class="st-balken ' + (klasse || '') + '"><i style="width:' + Math.round(LB.klemm(q, 0, 1) * 100) + '%"></i></span>'; }
    function tab(kopf, zeilen) {
        if (!zeilen.length) { return '<p class="leer">Noch keine Daten.</p>'; }
        return '<div class="st-roll"><table class="st-tab"><tr>' + kopf.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr>' +
            zeilen.map(function (z) { return '<tr>' + z.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
    }
    function rang(obj, namen) {
        return Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; }).map(function (k) { return [(namen && namen[k]) || k, obj[k]]; });
    }
    function punkte(letzte) { return (letzte || []).map(function (x) { return x ? '●' : '○'; }).join(''); }

    /* Kalender: ein Kaestchen je Tag, bis zu 53 Wochen, dunkler = laenger gespielt */
    function kalender(r) {
        var heute = new Date(); heute.setHours(12, 0, 0, 0);
        var wochen = r.zeitraumTage && r.zeitraumTage <= 100 ? 14 : 53, s = '', w, d, t, tag, T, ms, st, monat = -1, kopf = '';
        var start = new Date(heute.getTime() - ((heute.getDay() + 6) % 7) * TAG - (wochen - 1) * 7 * TAG);
        for (w = 0; w < wochen; w++) {
            t = new Date(start.getTime() + w * 7 * TAG);
            kopf += '<i>' + (t.getMonth() !== monat ? ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][t.getMonth()] : '') + '</i>';
            monat = t.getMonth();
            s += '<div class="kal-woche">';
            for (d = 0; d < 7; d++) {
                t = new Date(start.getTime() + (w * 7 + d) * TAG); tag = LB.tag(t.getTime()); T = r.tage[tag]; ms = T ? T.ms : 0;
                st = t > heute ? 'x' : (!ms ? '0' : (ms < 5 * 60000 ? '1' : (ms < 12 * 60000 ? '2' : (ms < 25 * 60000 ? '3' : '4'))));
                s += '<i class="k' + st + '" title="' + datum(t.getTime()) + (T ? ': ' + min(ms) + ' min, ' + T.lesemomente + ' Lesemomente' : '') + '"></i>';
            }
            s += '</div>';
        }
        return '<div class="kal"><div class="kal-kopf">' + kopf + '</div><div class="kal-gitter">' + s + '</div>' +
            '<div class="kal-leg">weniger <i class="k0"></i><i class="k1"></i><i class="k2"></i><i class="k3"></i><i class="k4"></i> mehr &nbsp; (bis 5, 12, 25 Minuten und darüber)</div></div>';
    }

    /* Wortbau: Stufe, Verlauf, Wörter nach Bau, Wechsel */
    function wortbauHtml(r) {
        var b = r.bau, s;
        if (!b) { return ''; }
        s = '<h3>Wortbau: Stufe ' + b.effektiv + ' von 4</h3><p class="el-klein">Wörter kommen nach ihrem Silbenbau dran: 1 = nur offene Silben (La-ma), 2 = offen, dann geschlossen (I-gel), ' +
            '3 = geschlossene Silbe (Hund, En-te), 4 = Mitlaut-Häufung (Frosch). Im Spiel sind die Wörter bis zu seiner Stufe. ' +
            'Hoch geht es nach 8 von 10 Wort-Lesemomenten beim ersten Griff, runter bei höchstens 4 von 10. Die Einteilung ist eine Faustregel des Spiels.' +
            (b.effektiv > b.stufe ? ' Eigentlich Stufe ' + b.stufe + ' – dort sind zu wenige Wörter lesbar, deshalb kommt die nächste Stufe dazu.' : '') + '</p>' +
            '<p class="st-liste"><b>Wort-Lesemomente seit dem letzten Wechsel</b> (höchstens zehn; ● beim ersten Griff, ○ nicht): ' + (punkte(b.verlauf) || 'noch keine') + '</p>';
        s += '<h3>Wörter nach Bau</h3>' + tab(['Stufe', 'Bau', 'im Spiel', 'lesbar', 'jetzt dran', 'schon gelesen', 'sicher', 'übt noch', 'schwierig', 'schwierige Wörter'], b.jeStufe.map(function (z) {
            return ['<b>' + z.stufe + '</b>', LB.esc(z.name), z.gesamt, z.lesbar, z.stufe <= b.effektiv ? 'ja' : 'noch nicht', z.gesehen, z.sicher, z.uebt, z.schwierig, LB.esc(z.schwer.join(', '))];
        }));
        s += '<h3>Wechsel der Wortbau-Stufe</h3>' + tab(['Tag', 'von', 'nach', ''], b.wechsel.map(function (x) {
            return [datum(x.t), x.von, x.nach, x.nach > x.von ? '▲ schwerer' : '▼ leichter'];
        }));
        return s;
    }
    /* Wiederkehr nach Tagen: was heute dran ist */
    function faelligHtml(r) {
        var F = r.faellig, s, nachArt = {};
        if (!F) { return ''; }
        s = '<h3>Heute fällig: ' + F.heute + ' von ' + F.eintraege + ' Einträgen</h3><p class="el-klein">Wiederkehr nach Tagen: Was beim ersten Griff gelingt, kommt nach ' +
            LB.lernen.ABSTAND.join(', ') + ' Tagen wieder, was nicht gelingt (oder Hilfe brauchte), am nächsten Tag. Fälliges zieht das Spiel viermal so oft, ' +
            'Sicheres vor seinem Termin nur zu einem Drittel. Die Abstände sind eine Faustregel, kein geprüftes Verfahren. Stand: jetzt, unabhängig vom gewählten Zeitraum.</p>';
        s += tab(['Art', 'schon dran', 'heute fällig', 'morgen fällig'], ['buchstabe', 'silbe', 'wort', 'blitz', 'sonst'].filter(function (k) { return F.jeArt[k]; }).map(function (k) {
            return [ARTNAMEN[k], F.jeArt[k].eintraege, F.jeArt[k].heute, F.jeArt[k].morgen];
        }));
        F.liste.forEach(function (x) { (nachArt[x.art] = nachArt[x.art] || []).push(x.text); });
        if (F.liste.length) {
            s += '<p class="st-liste"><b>Heute dran</b> (am längsten fällig zuerst): ' + ['buchstabe', 'silbe', 'wort', 'blitz'].filter(function (k) { return nachArt[k]; }).map(function (k) {
                return '<b>' + ARTNAMEN[k] + ':</b> ' + LB.esc(nachArt[k].join(', '));
            }).join(' · ') + '</p>';
        }
        s += '<p class="st-liste"><b>Nächster Abstand</b> – ' + LB.lernen.ABSTAND.map(function (t, i) { return t + (t === 1 ? ' Tag: ' : ' Tage: ') + F.jeAbstand[i]; }).join(' · ') + ' Einträge</p>';
        return s;
    }

    /* Witze, Comic, Blitz-Scanner, Anhoeren, Zu-zweit-Lesen, Tagesauftrag, Feierabend: je Sorte eine Zeile */
    var MODULNAME = {
        witz: ['Witz-Chips', { bekommen: 'bekommen', gelesen: 'zum ersten Mal selbst gelesen', nochmal: 'noch einmal gelesen', vorgelesen: 'vorlesen lassen' }],
        tandem: ['Zu zweit lesen', { start: 'begonnen', durchgang: 'Durchgänge', fertig: 'Texte fertig (dreimal gelesen)', abbruch: 'abgebrochen' }],
        tagesauftrag: ['Tagesauftrag', { neu: 'gestellt', geschafft: 'geschafft', zugabe: 'Zugabe bekommen' }],
        feierabend: ['Feierabend', { schlaf: 'Roboter ging schlafen', geweckt: 'von Eltern geweckt' }]
    };
    function moduleHtml(r) {
        var M = r.module || {}, z = [], x;
        ['witz', 'tandem', 'tagesauftrag', 'feierabend'].forEach(function (k) {
            var n = MODULNAME[k], m = M[k], teile;
            if (!m) { return; }
            teile = Object.keys(n[1]).filter(function (w) { return m[w]; }).map(function (w) { return n[1][w] + ' ' + m[w]; });
            Object.keys(m).forEach(function (w) { if (!n[1][w]) { teile.push(LB.esc(w) + ' ' + m[w]); } });
            z.push(['<b>' + n[0] + '</b>', teile.join(' · ')]);
        });
        x = M.comic;
        if (x) { z.push(['<b>Robo-Comic</b>', 'zu Ende gelesen ' + x.n + ' · verschiedene Geschichten ' + Object.keys(x.comics).length + ' · Bilder ' + x.felder + ' · Fehlgriffe ' + x.fehl]); }
        x = M.scanner;
        if (x) {
            z.push(['<b>Blitz-Scanner</b>', (x.n ? 'Wörter ' + x.n + ' (beim ersten Griff ' + x.selbst + ') · Anzeigezeit zuerst ' + sek(x.erst) + ', kürzeste ' + sek(x.tief) + ', zuletzt ' + sek(x.zuletzt) : 'noch kein Wort') +
                ' · „Noch mal“ ' + x.nochmal]);
        }
        x = M.anhoeren;
        if (x) { z.push(['<b>Anhören</b> (Silbe noch einmal sagen lassen)', x.n + '-mal' + ' · ' + Object.keys(x.jeSpiel).map(function (k) { return LB.esc(spielName(k)) + ' ' + x.jeSpiel[k]; }).join(', ')]); }
        return '<h3>Weitere Spiele und Module</h3>' + tab(['Was', 'Zahlen im gewählten Zeitraum'], z);
    }

    function html(r) {
        var G = r.gesamt, s = '', tage = Object.keys(r.tage).sort(), maxMs = 1, ges = G.msLesen + G.msSpass + G.msBauen + G.msSonst || 1;
        tage.forEach(function (t) { if (r.tage[t].ms > maxMs) { maxMs = r.tage[t].ms; } });
        s += '<h3>Hinweise</h3><ul class="st-hinweise">' + r.hinweise.map(function (x) { return '<li>' + LB.esc(x) + '</li>'; }).join('') + '</ul>';
        s += '<h3>Überblick</h3><div class="st-kacheln">' + [
            [G.tage, 'Spieltage'], [G.sitzungen, 'Sitzungen'], [min(ges) + ' min', 'Spielzeit'], [G.tage ? min(ges / G.tage) + ' min' : '–', 'je Spieltag'],
            [G.lesemomente, 'Lesemomente'], [pz(quote(G.selbst, G.lesemomente)), 'beim ersten Griff'], [G.rundenLesen, 'Lese-Runden'], [G.rundenSpass, 'Spaß-Runden'],
            [(r.stand ? r.stand.besitz + ' / ' + r.stand.vonTeilen : G.teile), 'Teile'], [G.umbauten, 'Umbauten'],
            [r.stand ? (r.stand.gebiet + ' / ' + (LB.kampagne ? LB.kampagne.GEBIETE.length : 15)) : '–', 'Gebiete geschafft'], [r.stand ? r.stand.lesbareWoerter : '–', 'lesbare Wörter'],
            [r.bau ? r.bau.effektiv + ' / 4' : '–', 'Wortbau-Stufe'], [r.faellig ? r.faellig.heute : '–', 'heute fällig']
        ].map(function (k) { return '<div class="st-kachel"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>';

        s += '<h2>Wann und wie oft</h2>';
        s += '<h3>Kalender</h3>' + kalender(r);
        s += '<h3>Monate</h3>' + tab(['Monat', 'Spieltage', 'Minuten', 'davon Lesen', 'davon Spaß', 'Lesemomente', 'erster Griff', 'Runden Lesen / Spaß', 'neue Teile'],
            Object.keys(r.monate).sort().reverse().map(function (k) {
                var m = r.monate[k];
                return [k.slice(5) + '/' + k.slice(0, 4), m.spieltage, min(m.ms), min(m.msLesen), min(m.msSpass), m.lesemomente, m.lesemomente ? pz(quote(m.selbst, m.lesemomente)) : '–', m.rundenLesen + ' / ' + m.rundenSpass, m.teile];
            }));
        s += '<h3>Spieltage (neueste zuerst, bis 60)</h3>' + tab(['Tag', 'Sitzungen', 'Minuten', '', 'Lesen / Spaß / Bauen', 'Lesemomente', 'erster Griff', 'Runden Lesen / Spaß', 'Gespielt'],
            tage.slice(-60).reverse().map(function (t) {
                var T = r.tage[t];
                return [datum(new Date(t + 'T12:00:00').getTime()), T.sitzungen, min(T.ms), balken(T.ms / maxMs), min(T.msLesen) + ' / ' + min(T.msSpass) + ' / ' + min(T.msBauen), T.lesemomente,
                    T.lesemomente ? pz(quote(T.selbst, T.lesemomente)) : '–', T.rundenLesen + ' / ' + T.rundenSpass,
                    Object.keys(T.spiele).map(function (id) { return LB.esc(spielName(id)) + ' ' + T.spiele[id] + '×'; }).join(', ')];
            }));
        var WT = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], maxW = 1, maxS = 1;
        Object.keys(r.wochentage).forEach(function (k) { if (r.wochentage[k] > maxW) { maxW = r.wochentage[k]; } });
        Object.keys(r.stunden).forEach(function (k) { if (r.stunden[k] > maxS) { maxS = r.stunden[k]; } });
        s += '<h3>Wochentage</h3>' + tab(['Tag', 'Minuten', ''], WT.map(function (n, i) { return [n, min(r.wochentage[i] || 0), balken((r.wochentage[i] || 0) / maxW)]; }));
        s += '<h3>Tageszeit</h3>' + tab(['Uhr', 'Minuten', ''], Object.keys(r.stunden).sort(function (a, b) { return a - b; }).map(function (k) { return [k + ' Uhr', min(r.stunden[k]), balken(r.stunden[k] / maxS)]; }));
        s += '<h3>Zeit nach Art</h3>' + tab(['Art', 'Minuten', 'Anteil'], [['Lesen', G.msLesen], ['Spaß-Spiele', G.msSpass], ['Bauen', G.msBauen], ['Hangar und Rest', G.msSonst]].map(function (z) {
            return [z[0], min(z[1]), balken(z[1] / ges) + ' ' + pz(z[1] / ges)];
        }));

        s += '<h2>Was gespielt wurde</h2>';
        s += '<h3>Spiele</h3>' + tab(['Spiel', 'Art', 'Runden', 'abgebrochen', 'Minuten', 'an Tagen', 'zuerst', 'zuletzt', 'Lesemomente', 'erster Griff'],
            Object.keys(r.spiele).sort(function (a, b) { return r.spiele[b].runden - r.spiele[a].runden; }).map(function (k) {
                var x = r.spiele[k];
                return [LB.esc(spielName(k)), x.art === 'spass' ? 'Spaß' : 'Lesen', x.runden, x.abbruch, min(x.ms), x.spieltage, x.erst ? datum(x.erst) : '–', x.zuletzt ? datum(x.zuletzt) : '–',
                    x.lesemomente || '–', x.lesemomente ? pz(quote(x.selbst, x.lesemomente)) : '–'];
            }));
        s += '<h3>Spaß-Spiele im Einzelnen</h3>' + tab(['Spiel', 'Runden', 'Punkte im Schnitt', 'Bestwert', 'letzte Runden', 'Kapseln', 'Rempler', 'weitere Zahlen (Summe aller Runden)'], Object.keys(r.spass).map(function (k) {
            var x = r.spass[k]; return [LB.esc(spielName(k)), x.runden, x.schnitt, x.best, x.letzte.join(', '), x.kapseln, x.rempler,
                LB.esc(Object.keys(x.extra || {}).map(function (n) { return n + ' ' + Math.round(x.extra[n]); }).join(', '))];
        }));
        s += '<h3>Verlauf (letzte 60 Runden)</h3>' + tab(['Tag', 'Uhr', 'Spiel', 'Dauer', 'Ergebnis'], r.laeufe.map(function (x) {
            return [datum(x.t), uhr(x.t), LB.esc(spielName(x.spiel)), sek(x.ms), LB.esc(x.text)];
        }));
        s += '<h3>Wo eine Sitzung endet</h3>' + tab(['Letzter Bildschirm', 'Sitzungen'], rang(r.letzteAnsicht, { hangar: 'Hangar', werkstatt: 'Werkstatt', wahl: 'Bauplan-Wahl', teil: 'Neues Teil', mission: 'Einsatz-Wahl', spielhalle: 'Spielhalle', karte: 'Karte' }).map(function (z) { return [LB.esc(spielName(z[0])), z[1]]; }));

        s += '<h2>Lernstand</h2><p class="el-klein">sicher = mindestens 6-mal dran und 85 % beim ersten Griff · schwierig = höchstens 60 % · „noch zu selten“ = weniger als 4-mal. Letzte fünf: ● beim ersten Griff, ○ nicht.</p>';
        s += '<h3>Nach Stufe</h3>' + tab(['Stufe', 'Lesemomente', 'erster Griff', '', 'Zeit im Mittel'], Object.keys(r.stufen).map(function (k) {
            var x = r.stufen[k]; return [stufenName(k), x.n, pz(quote(x.selbst, x.n)), balken(quote(x.selbst, x.n)), sek(x.msMedian)];
        }));
        var ARTNAME = { 'bild-wort': 'Bild → Wort suchen', 'wort-bild': 'Wort → Bild suchen', silbe: 'Silbe suchen', 'gross-klein': 'groß → klein', 'klein-gross': 'klein → groß' };
        s += '<h3>Nach Aufgabenart</h3>' + tab(['Art', 'Lesemomente', 'erster Griff', ''], Object.keys(r.arten).map(function (k) {
            var x = r.arten[k]; return [ARTNAME[k] || LB.esc(spielName(k)), x.n, pz(quote(x.selbst, x.n)), balken(quote(x.selbst, x.n))];
        }));
        s += wortbauHtml(r) + faelligHtml(r);
        /* je Zeichen: alle freigegebenen, nach Lernstand geordnet */
        var gs = Object.keys(r.grapheme).sort(function (a, b) {
            var d = STATUSREIHE.indexOf(r.grapheme[a].status) - STATUSREIHE.indexOf(r.grapheme[b].status);
            return d || quote(r.grapheme[a].selbst, r.grapheme[a].n) - quote(r.grapheme[b].selbst, r.grapheme[b].n);
        });
        s += '<h3>Lernstand je Zeichen</h3><div class="st-chips">' + STATUSREIHE.map(function (st) {
            var l = gs.filter(function (g) { return r.grapheme[g].status === st; });
            return l.length ? '<div class="st-chipreihe"><b class="st-' + st + '">' + STATUSNAME[st] + ' (' + l.length + ')</b> ' + l.map(function (g) { return '<span class="st-chip st-' + st + '">' + LB.esc(g) + '</span>'; }).join('') + '</div>' : '';
        }).join('') + '</div>' +
            (r.fokusVorschlag.length ? '<div class="reihe"><button class="el-knopf haupt" data-fokusvorschlag="' + LB.esc(r.fokusVorschlag.join(',')) + '">Schwierige Zeichen als Fokus setzen: ' + LB.esc(r.fokusVorschlag.join(', ')) + '</button></div>' : '') +
            (r.stand && r.stand.fokus.length ? '<p class="el-klein">Fokus zurzeit: ' + LB.esc(r.stand.fokus.join(', ')) + ' (ändern unter Buchstaben)</p>' : '') +
            tab(['Zeichen', 'Lernstand', 'wie oft', 'erster Griff', '', 'Entwicklung'], gs.filter(function (g) { return r.grapheme[g].n > 0; }).map(function (g) {
                var x = r.grapheme[g];
                return ['<b>' + LB.esc(g) + '</b>', '<span class="st-' + x.status + '">' + STATUSNAME[x.status] + '</span>', x.n, pz(quote(x.selbst, x.n)), balken(quote(x.selbst, x.n), 'st-b-' + x.status),
                    x.trend === null ? '–' : (x.trend >= 0.1 ? '▲ besser' : (x.trend <= -0.1 ? '▼ schlechter' : '● gleich'))];
            }));
        s += '<h3>Verwechselte Buchstaben und Silben: gesucht → gegriffen</h3>' + tab(['Paar', 'wie oft'], rang(r.zeichenVerw).slice(0, 30).map(function (z) { return [LB.esc(z[0]), z[1]]; }));
        /* je Eintrag: Buchstaben, Silben, Woerter, Saetze – vollstaendig */
        var items = Object.keys(r.items).map(function (k) { return r.items[k]; });
        ['buchstabe', 'silbe', 'wort', 'blitz', 'name', 'satz', 'text', 'schreiben'].forEach(function (st) {
            var l = items.filter(function (x) { return x.stufe === st; });
            if (st === 'blitz' && r.blitz) {
                s += '<h3>Blitzwörter: ' + r.blitz.gesehen + ' von ' + r.blitz.lesbar + ' lesbaren schon dran</h3>' +
                    '<p class="el-klein">Häufige kleine Wörter (der, die, ist, und …), die als Ganzes gelernt werden. Im Spiel: ' + r.blitz.von + ', mit den freigegebenen Buchstaben lesbar: ' + r.blitz.lesbar +
                    '. Im gewählten Zeitraum: sicher ' + r.blitz.sicher + ', übt noch ' + r.blitz.uebt + ', schwierig ' + r.blitz.schwierig + '.</p>' +
                    '<p class="st-liste"><b>Lesbar, aber noch nie dran:</b> ' + (r.blitz.offen.map(function (t) { return LB.esc(t); }).join(', ') || '–') + '</p>';
            }
            if (!l.length) { return; }
            l.sort(function (a, b) { var d = STATUSREIHE.indexOf(a.status) - STATUSREIHE.indexOf(b.status); return d || quote(a.selbst, a.n) - quote(b.selbst, b.n); });
            var chips = ['schwierig', 'uebt', 'sicher'].map(function (z) {
                var m = l.filter(function (x) { return x.status === z; });
                return m.length ? '<div class="st-chipreihe"><b class="st-' + z + '">' + STATUSNAME[z] + ' (' + m.length + ')</b> ' + m.map(function (x) { return '<span class="st-chip st-' + z + '">' + LB.esc(x.text) + '</span>'; }).join('') + '</div>' : '';
            }).join('');
            s += '<h3>Lernstand: ' + stufenName(st) + ' (' + l.length + ' verschiedene)</h3>' + (chips ? '<div class="st-chips">' + chips + '</div>' : '') + tab(['Text', 'Lernstand', 'wie oft', 'erster Griff', 'letzte fünf', 'mit Hilfe', 'Zeit im Mittel', 'zuletzt'], l.map(function (x) {
                return ['<b>' + LB.esc(x.text) + '</b>', '<span class="st-' + x.status + '">' + STATUSNAME[x.status] + '</span>', x.n, x.selbst + ' von ' + x.n, punkte(x.letzte), x.hilfe || '', x.msMedian ? sek(x.msMedian) : '–', datum(x.zuletzt)];
            }));
        });
        if (r.stand) {
            var gesehen = {}; items.forEach(function (x) { gesehen[x.text] = 1; });
            var offen = LB.inhalt.woerter(r.stand.bekannt).filter(function (w) { return !gesehen[w.text]; });
            s += '<h3>Lesbare Wörter, die noch nie dran waren: ' + offen.length + '</h3><p class="st-liste">' + (offen.map(function (w) { return LB.esc(w.text); }).join(', ') || '–') + '</p>';
        }
        if (r.stand) {
            s += '<h3>Vorschlag: Welche Zeichen als Nächstes freigeben?</h3><p class="el-klein">Maßgeblich bleibt die Fibel. Gerechnet ist jedes Zeichen für sich: wie viele Wörter mit ihm zusätzlich lesbar werden. ' +
                'Leichte Wörter (Wortbau 1 und 2) zählen doppelt.</p>' +
                (r.vorschlag.length ? tab(['Zeichen', 'neue Wörter', 'davon leicht (Bau 1–2)', 'zum Beispiel'], r.vorschlag.map(function (v) {
                    return ['<b>' + LB.esc(zeichenName(v.zeichen)) + '</b>', v.neueWoerter, v.leicht, LB.esc(v.beispiele.join(', '))];
                })) : '<p class="leer">' + (r.stand.lesbareWoerter >= LB.inhalt.WOERTER.length ? 'Alle Wörter sind schon lesbar.' : 'Kein einzelnes Zeichen bringt ein neues Wort – es fehlen jeweils mehrere.') + '</p>');
        }
        /* Fehlgriffe: links aus den Ereignissen des Zeitraums, rechts das, was sich das Spiel dauerhaft gemerkt hat */
        s += '<h3>Fehlgriffe: gesucht → gegriffen (alle Stufen)</h3><div style="display:flex;flex-wrap:wrap;gap:8px 20px;align-items:flex-start">' +
            '<div style="flex:1 1 300px;min-width:0"><p class="el-klein">Im gewählten Zeitraum (aus den Ereignissen)</p>' +
            tab(['Paar', 'wie oft'], rang(r.verwechslung).slice(0, 40).map(function (z) { return [LB.esc(z[0]), z[1]]; })) + '</div>' +
            '<div style="flex:1 1 300px;min-width:0"><p class="el-klein">Im Spielstand gemerkt (alle Zeiten, höchstens 200 Paare). Diese Paare kommen als falsche Möglichkeit bevorzugt wieder.</p>' +
            tab(['Paar', 'wie oft'], rang(r.verwStand || {}).slice(0, 40).map(function (z) { return [LB.esc(z[0]), z[1]]; })) + '</div></div>';

        s += '<h2>Wie er spielt</h2>';
        s += '<h3>Raten oder Lesen?</h3>' + tab(['Messwert', 'Wert'], [
            ['Erste Griffe gesamt', r.raten.ersteGriffe],
            ['davon falsch', r.raten.falschErst + (r.raten.ersteGriffe ? ' (' + pz(quote(r.raten.falschErst, r.raten.ersteGriffe)) + ')' : '')],
            ['falsch und schneller als 1,5 s', r.raten.schnellFalsch],
            ['Griff auf Möglichkeit 1 / 2 / 3 / 4', [0, 1, 2, 3].map(function (p) { return r.raten.pos[p] || 0; }).join(' / ')],
            ['richtige lag auf 1 / 2 / 3 / 4', [0, 1, 2, 3].map(function (p) { return r.raten.posOk[p] || 0; }).join(' / ')]
        ]);
        s += '<h3>Hilfe und Anleitung</h3>' + tab(['Messwert', 'Wert'], [
            ['Hilfe nach zwei Fehlgriffen', r.hilfen.fehlgriffe], ['Hilfe, weil sehr lange nichts passierte', r.hilfen.wartezeit],
            ['Hilfen nach Stufe', Object.keys(r.hilfen.jeStufe).map(function (k) { return stufenName(k) + ' ' + r.hilfen.jeStufe[k]; }).join(', ') || '–'],
            ['Anleitung von selbst wiederholt (lange nichts passiert)', r.anleitung.auto], ['Anleitung mit dem Ohr-Knopf noch einmal gehört', r.anleitung.hand],
            ['Anleitung wiederholt nach Spiel', Object.keys(r.anleitung.jeSpiel).map(function (k) { return spielName(k) + ' ' + r.anleitung.jeSpiel[k]; }).join(', ') || '–'],
            ['Lesemomente mit Hilfe gelöst', G.mitHilfe]
        ]);
        var PN = {}; LB.robot.REIHE.forEach(function (p) { PN[p] = LB.robot.PLATZ[p].n; });
        s += '<h3>Baukasten: Lieblingsstile (Umbauten)</h3>' + tab(['Stil', 'Umbauten'], rang(r.stile, LB.robot.STILE));
        s += '<h3>Baukasten: Plätze</h3>' + tab(['Platz', 'Umbauten'], rang(r.plaetze, PN));
        s += '<h3>Gewählte Baupläne nach Stil</h3>' + tab(['Stil', 'gewählt'], rang(r.bauplaene, LB.robot.STILE));
        s += '<h3>Angetippte gesperrte Teile nach Stil (was er haben will)</h3>' + tab(['Stil', 'angetippt'], rang(r.wuensche, LB.robot.STILE));
        s += '<h3>Geschichte</h3>' + tab(['Tag', 'Gebiet geschafft'], r.gebiete.map(function (x) { return [datum(x.t), LB.esc(gebietName(x.gebiet))]; }));
        s += '<h3>Stufenwechsel</h3>' + tab(['Tag', 'Spiel', 'von', 'nach'], r.stufenwechsel.map(function (x) { return [datum(x.t), LB.esc(spielName(x.spiel)), stufenName(x.von), stufenName(x.nach)]; }));
        s += moduleHtml(r);
        s += '<h3>Weitere Ereignisse</h3>' + tab(['Ereignis', 'Anzahl'], rang(r.sonst));
        return s;
    }

    /* Kurzbericht als Text (zum Kopieren) */
    function text(r) {
        var G = r.gesamt, z = [], nach = { schwierig: [], uebt: [], sicher: [] };
        z.push('LeseBOT-Bericht ' + LB.tag() + ' · App ' + r.app + ' · ' + r.ereignisse + ' Ereignisse · ' + (r.ersterTag || '–') + ' bis ' + (r.letzterTag || '–'));
        z.push('Spieltage ' + G.tage + ', Sitzungen ' + G.sitzungen + ', Minuten: Lesen ' + min(G.msLesen) + ' / Spaß ' + min(G.msSpass) + ' / Bauen ' + min(G.msBauen) + ' / Rest ' + min(G.msSonst));
        z.push('Lesemomente ' + G.lesemomente + ', erster Griff ' + pz(quote(G.selbst, G.lesemomente)) + ', mit Hilfe ' + G.mitHilfe + ', Fehlgriffe ' + G.fehlgriffe + ' von ' + G.griffe + ' Griffen');
        z.push('Runden Lesen ' + G.rundenLesen + ' (+' + G.rundenLesenAbbruch + ' abgebrochen), Spaß ' + G.rundenSpass + ' (+' + G.rundenSpassAbbruch + ' abgebrochen)');
        Object.keys(r.stufen).forEach(function (k) { var x = r.stufen[k]; z.push('Stufe ' + k + ': ' + x.n + ' Momente, ' + pz(quote(x.selbst, x.n)) + ', ' + sek(x.msMedian)); });
        Object.keys(r.grapheme).forEach(function (g) { if (nach[r.grapheme[g].status]) { nach[r.grapheme[g].status].push(g); } });
        z.push('Zeichen schwierig: ' + (nach.schwierig.join(' ') || '–') + ' | übt: ' + (nach.uebt.join(' ') || '–') + ' | sicher: ' + (nach.sicher.join(' ') || '–'));
        z.push('Spiele: ' + Object.keys(r.spiele).map(function (k) { return spielName(k) + ' ' + r.spiele[k].runden + '×'; }).join(', '));
        if (r.stand) { z.push('Buchstaben: ' + r.stand.bekannt.join(' ') + ' → ' + r.stand.lesbareWoerter + ' Wörter lesbar; Teile ' + r.stand.besitz + '/' + r.stand.vonTeilen + '; Gebiet ' + r.stand.gebiet + '/5'); }
        if (r.bau) {
            z.push('Wortbau: Stufe ' + r.bau.effektiv + ' von 4, letzte Wort-Momente ' + (punkte(r.bau.verlauf) || '–') + ', lesbar je Stufe ' + r.bau.jeStufe.map(function (x) { return x.lesbar; }).join(' / ') +
                ', heute fällig ' + (r.faellig ? r.faellig.heute : '–') + ', Blitzwörter ' + (r.blitz ? r.blitz.gesehen + ' von ' + r.blitz.lesbar : '–'));
        }
        z.push('Hinweise:'); r.hinweise.forEach(function (h) { z.push('- ' + h); });
        return z.join('\n');
    }

    LB.statistik = { rechne: rechne, html: html, text: text, hinweise: hinweise, status: status };
})();
