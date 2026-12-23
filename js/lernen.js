/* Lernen: waehlt Lesestoff passend zum Buchstabenstand, merkt sich je Eintrag den Verlauf, passt die Stufe an.
   Stufen: buchstabe -> silbe -> wort -> satz (kleine Saetze, nur in den SATZSPIELEN; js/mod/satz.js). Alles, was hier herausgeht, ist mit den freigegebenen Zeichen lesbar.
   Seit der zweiten Ausbaustufe (Plan "Stufe 2") dazu:
   - Wortbau (2.1): Woerter kommen nach ihrem Silbenbau (LB.inhalt: bau 1–4), Stand in LB.stand.lernen.bau.
   - Verwechsler (2.4): jeder Fehlgriff wird als Paar gemerkt (LB.stand.lernen.verw) und kommt als falsche Moeglichkeit
     bevorzugt wieder; dazu aehnlich aussehende Zeichen (b d p q, m n u, ei ie …).
   - Wiederkehr nach Tagen (2.5): jeder Eintrag hat einen Termin (items[id].f), siehe gewicht().
   - Vorschlag, welche Zeichen als naechste freizugeben sind (2.7): vorschlag(). */
(function () {
    'use strict';
    var LB = window.LB;
    var STUFEN = ['buchstabe', 'silbe', 'wort', 'satz'];
    var SATZSPIELE = { kran: 1, labyrinth: 1, tor: 1 };      /* zeigen auf der hoechsten Stufe kleine Saetze */
    var STUFENNAME = { laut: 'Laute', buchstabe: 'Buchstaben', silbe: 'Silben', wort: 'Wörter', blitz: 'Blitzwörter', name: 'Fantasienamen', satz: 'Sätze', text: 'Texte', schreiben: 'Schreiben' };
    var ABSTAND = [1, 3, 7, 14, 30];        /* Tage bis zum naechsten Termin, waechst mit jedem Treffer zum Termin */
    var BAU_FENSTER = 10, BAU_HOCH = 8, BAU_RUNTER = 4;   /* hoch ab 8 von 10 beim ersten Griff, runter bei hoechstens 4 von 10 */
    var BAU_MIN = 6;                        /* weniger lesbare Woerter auf der Stufe: die naechste Stufe kommt dazu */
    var VERW_MAX = 200;                     /* so viele Verwechslungs-Paare bleiben im Spielstand (die haeufigsten) */

    function bekannt() { return (LB.stand && LB.stand.grapheme.bekannt) || []; }
    /* Lernstand im Spielstand; neue Felder entstehen hier (alte Spielstaende und Tests kennen sie nicht) */
    function LS() {
        var l = LB.stand.lernen;
        if (!(l.bau >= 1 && l.bau <= 4)) { l.bau = 1; }
        if (!Array.isArray(l.bauV)) { l.bauV = []; }
        if (!l.verw || typeof l.verw !== 'object') { l.verw = {}; }
        if (!l.items) { l.items = {}; }
        if (!l.verlauf) { l.verlauf = {}; }
        if (!l.stufe) { l.stufe = {}; }
        return l;
    }
    function summe(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

    function vorrat(stufe) {
        var b = bekannt();
        if (stufe === 'buchstabe') { return LB.inhalt.buchstaben(b); }
        if (stufe === 'silbe') { return LB.inhalt.silben(b); }
        return LB.inhalt.woerter(b);
    }
    function moeglich(spiel) {
        var aus = [];
        if (vorrat('buchstabe').length >= 3) { aus.push('buchstabe'); }
        if (vorrat('silbe').length >= 4) { aus.push('silbe'); }
        if (vorrat('wort').length >= 5) { aus.push('wort'); }
        if (SATZSPIELE[spiel] && aus.indexOf('wort') >= 0 && LB.satz && LB.satz.geht()) { aus.push('satz'); }
        return aus;
    }
    function stufe(spiel) {
        var m = moeglich(spiel), fest = LB.stand.einstellungen.lesestufe, s;
        if (fest === 'satz' && m.indexOf('satz') < 0) { fest = 'wort'; }          /* Spiel ohne kleine Saetze (oder noch zu wenige Zeichen) */
        if (!m.length) { return null; }
        if (fest !== 'auto' && m.indexOf(fest) >= 0) { return fest; }
        s = LB.stand.lernen.stufe[spiel];
        if (!s || m.indexOf(s) < 0) { s = m.filter(function (x) { return x !== 'satz'; }).pop(); LB.stand.lernen.stufe[spiel] = s; }
        return s;
    }

    /* ---------- Wortbau: welche Woerter sind dran? ---------- */
    function bauZahl(liste) { var z = [0, 0, 0, 0, 0]; liste.forEach(function (w) { z[w.bau] += 1; }); return z; }
    /* Bis zu welcher Bau-Stufe reicht der Vorrat wirklich? Nie leer: sind es auf der Stufe weniger als BAU_MIN Woerter,
       kommt die naechste dazu. liste = lesbare Woerter, st = gewuenschte Stufe (sonst die des Kindes) */
    function bauEffektiv(liste, st) {
        var z = bauZahl(liste), n = 0, s;
        st = st || LS().bau;
        for (s = 1; s <= 4; s++) { n += z[s]; if (s >= st && n >= BAU_MIN) { return s; } }
        return 4;
    }
    /* Die Woerter, aus denen aufgabe() auf der Wort-Stufe zieht (und die falschen Moeglichkeiten nimmt) */
    function pool() {
        var alle = vorrat('wort'), e = bauEffektiv(alle);
        return alle.filter(function (w) { return w.bau <= e; });
    }
    /* Auskunft fuer Auswertung und Elternbereich */
    function bau() {
        var l = LS(), alle = vorrat('wort');
        return { stufe: l.bau, effektiv: bauEffektiv(alle), verlauf: l.bauV.slice(), lesbar: bauZahl(alle).slice(1) };
    }
    /* Ein Wort-Lesemoment ist gelaufen: Verlauf fuehren, Stufe hoch oder runter. Woerter oberhalb seines Vorrats
       (Spiele mit eigener Wortliste) zaehlen nicht mit – weder dafuer noch dagegen. */
    function bauMoment(w, selbst) {
        var l = LS(), alle = vorrat('wort'), e = bauEffektiv(alle), z = bauZahl(alle), gut, s, neu = 0;
        if (w.bau > e) { return null; }
        l.bauV.push(selbst ? 1 : 0);
        if (l.bauV.length > BAU_FENSTER) { l.bauV.shift(); }
        gut = summe(l.bauV);
        if (gut >= BAU_HOCH) {
            for (s = e + 1; s <= 4; s++) { if (z[s]) { neu = s; break; } }                    /* die naechste Stufe, die Woerter bringt */
        } else if (l.bauV.length - gut >= BAU_FENSTER - BAU_RUNTER) {
            for (s = e - 1; s >= 1; s--) { if (bauEffektiv(alle, s) < e) { neu = bauEffektiv(alle, s); break; } }   /* nur, wenn der Vorrat dadurch kleiner wird */
        }
        if (!neu) { return null; }
        l.bau = neu; l.bauV = [];
        LB.speicher.ereignis('stufe', { spiel: 'bau', von: e, nach: neu });
        return neu;
    }

    /* ---------- Wiederkehr nach Tagen ----------
       Faustregel dieses Spiels (kein geprueftes Verfahren, die Abstaende sind eine Einschaetzung):
       Nach einem Lesemoment beim ersten Griff waechst der Abstand bis zum naechsten Termin 1 → 3 → 7 → 14 → 30 Tage,
       aber nur, wenn der Eintrag neu oder faellig war (ein zweiter Treffer am selben Tag schiebt nichts weiter).
       Nach Fehlgriff oder Hilfe: Termin "morgen", Abstand wieder am Anfang. Termine gelten ab Mitternacht (Ortszeit).
       Eintrag im Spielstand: { n, ok, s, z } wie bisher, dazu i = Platz in ABSTAND, f = Termin (Zeitstempel). */
    function tagPlus(t, tage) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + tage); return d.getTime(); }
    function faelligZeit(it) {
        if (!it || !it.n) { return 0; }
        return it.f || tagPlus(it.z || 0, 1);          /* Eintraege aus der Zeit vor den Terminen: am Tag nach dem letzten Mal */
    }
    /* id oder Eintrag: ist er heute (wieder) dran? Neues ist nie "faellig". */
    function faellig(x) {
        var it = (x && typeof x === 'object') ? x : LB.stand.lernen.items[x];
        return !!(it && it.n) && LB.jetzt() >= faelligZeit(it);
    }
    function termin(it, selbst, jetzt) {
        var warFaellig = !it.n || jetzt >= faelligZeit(it);
        if (!selbst) { it.i = 0; it.f = tagPlus(jetzt, 1); return; }
        if (!warFaellig) { return; }
        it.i = (it.n && typeof it.i === 'number') ? Math.min(it.i + 1, ABSTAND.length - 1) : 0;
        it.f = tagPlus(jetzt, ABSTAND[it.i]);
    }

    /* Wie oft soll ein Eintrag drankommen? Neues und zuletzt Verfehltes oefter, Sicheres seltener;
       Faelliges (Termin erreicht) viermal so oft, Sicheres vor seinem Termin nur zu einem Drittel;
       Eintraege mit einem Fokus-Zeichen (Elternbereich) dreimal so oft. x = { id, g: [Zeichen] } */
    function gewicht(x) {
        var it = LB.stand.lernen.items[x.id], w, fokus = LB.stand.grapheme.fokus || [];
        if (!it || !it.n) { w = 3; } else if (it.s === 0) { w = 5; } else if (it.s < 3) { w = 3; } else { w = 1; }
        if (it && it.n) {
            if (LB.jetzt() >= faelligZeit(it)) { w *= 4; } else if (it.s >= 3) { w /= 3; }
        }
        if (fokus.length && (x.g || []).some(function (g) { return fokus.indexOf(g) >= 0; })) { w *= 3; }
        return w;
    }
    /* Einen Eintrag aus einer Liste ziehen (auch fuer eigene Listen der Spiele). gesperrt = { id: 1 } der Runde */
    function zieh(liste, gesperrt, rnd) {
        gesperrt = gesperrt || {};
        var frei = liste.filter(function (x) { return !gesperrt[x.id]; });
        if (!frei.length) { frei = liste; }
        var gew = frei.map(gewicht), gesamt = summe(gew), i, r;
        r = (rnd || LB.rnd)() * gesamt;
        for (i = 0; i < frei.length; i++) { r -= gew[i]; if (r <= 0) { return frei[i]; } }
        return frei[frei.length - 1];
    }
    /* Eigene Leseaufgabe eines Spiels: o = { spiel, stufe, art, item: feste ID, zielText: was gelesen werden muss,
       optionen: [{ text, ok }] (fuer versuch(a, index)), zettel?: beliebig }. Laeuft danach wie jede Aufgabe ueber versuch / geschafft. */
    function eigene(o) {
        return {
            uid: LB.id(), spiel: o.spiel, stufe: o.stufe || 'satz', art: o.art || o.spiel, item: o.item, zielText: o.zielText,
            g: o.g || LB.inhalt.braucht(o.zielText), zettel: o.zettel || {}, optionen: o.optionen || [{ text: o.zielText, ok: true }],
            versuche: 0, hilfe: false, start: LB.jetzt()
        };
    }
    function lesbar(text) { return LB.inhalt.lesbar(text, bekannt()); }
    function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    /* ---------- Verwechsler ---------- */
    var VERW_STUFEN = ['buchstabe', 'silbe', 'wort', 'blitz'];
    function verwText(st, t) { return st === 'wort' ? String(t) : String(t).toLowerCase(); }   /* B und b sind dasselbe Zeichen */
    /* Fehlgriff merken: 'ziel>wahl': wie oft. Bleibt bei den VERW_MAX haeufigsten; bei Gleichstand bleiben die neueren. */
    function merkeVerw(a, wahl) {
        var z, w, v, k, keys;
        if (VERW_STUFEN.indexOf(a.stufe) < 0 || !a.zielText || !wahl) { return; }
        z = verwText(a.stufe, a.zielText); w = verwText(a.stufe, wahl);
        if (z === w || z.indexOf('>') >= 0 || w.indexOf('>') >= 0) { return; }
        v = LS().verw; k = z + '>' + w; v[k] = (v[k] || 0) + 1;
        keys = Object.keys(v);
        if (keys.length <= VERW_MAX) { return; }
        var platz = {}, bleibt = {}, neuV = {};
        keys.forEach(function (x, i) { platz[x] = i; });
        keys.slice().sort(function (x, y) { return v[y] - v[x] || platz[y] - platz[x]; }).slice(0, VERW_MAX).forEach(function (x) { bleibt[x] = 1; });
        keys.forEach(function (x) { if (bleibt[x]) { neuV[x] = v[x]; } });
        LB.stand.lernen.verw = neuV;
    }
    /* Womit hat dieses Kind den Text schon verwechselt? Beide Richtungen, haeufigstes zuerst. Liefert Texte. */
    function verwechselt(st, text) {
        var v = LS().verw, z = verwText(st, text), m = {}, k, t;
        for (k in v) {
            if (!Object.prototype.hasOwnProperty.call(v, k)) { continue; }
            t = k.split('>');
            if (t[0] === z) { m[t[1]] = (m[t[1]] || 0) + v[k]; } else if (t[1] === z) { m[t[0]] = (m[t[0]] || 0) + v[k]; }
        }
        return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
    }
    /* Aus mehreren Quellen [liste, hoechstens] der Reihe nach nehmen, bis n beisammen sind; kein Text doppelt */
    function nimm(quellen, n, hat, passt) {
        var aus = [];
        quellen.forEach(function (q) {
            var k = 0;
            q[0].forEach(function (x) {
                if (aus.length >= n || k >= q[1] || hat[x.text]) { return; }
                if (passt && !passt(x, aus)) { return; }
                hat[x.text] = 1; aus.push(x); k += 1;
            });
        });
        return aus;
    }

    /* Silben der Silben-Stufe: offene Silben; die Endsilben (-el, -en, -er) kommen dazu, sobald die offenen laufen
       (8 verschiedene – oder die Haelfte, wenn es weniger gibt – schon beim ersten Griff geloest) oder die Woerter
       ueber die erste Bau-Stufe hinaus sind. */
    function silbenVorrat() {
        var offen = vorrat('silbe'), I = LB.stand.lernen.items, sitzt, end;
        if (LS().bau < 2) {
            sitzt = offen.filter(function (x) { return I[x.id] && I[x.id].ok > 0; }).length;
            if (sitzt < Math.min(8, Math.ceil(offen.length / 2))) { return offen; }
        }
        end = LB.inhalt.endsilben(bekannt());
        return end.length ? offen.concat(end) : offen;
    }

    /* Eine Leseaufgabe bauen. benutzt = { id: 1 } der Eintraege dieser Runde. Rueckgabe null, wenn nichts lesbar ist. */
    function aufgabe(spiel, benutzt, rnd) {
        rnd = rnd || LB.rnd; benutzt = benutzt || {};
        var st = stufe(spiel), liste, ziel, opt = [], art, andere, n = 4, rest, eig, nah, hat = {};
        if (!st) { return null; }
        if (st === 'buchstabe') {
            liste = vorrat(st); ziel = zieh(liste, benutzt, rnd); hat[ziel.text] = 1;
            art = rnd() < 0.5 ? 'gross-klein' : 'klein-gross';
            rest = liste.filter(function (x) { return x.id !== ziel.id; });
            /* erst, was er selbst verwechselt hat, dann aehnlich aussehende – zusammen hoechstens zwei –, dann beliebige */
            var nachText = {}, gruppe = LB.inhalt.aehnlich(ziel.text);
            rest.forEach(function (x) { nachText[x.text] = x; });
            eig = verwechselt(st, ziel.text).map(function (t) { return nachText[t]; }).filter(Boolean).slice(0, 2);
            nah = eig.concat(LB.misch(rest.filter(function (x) { return gruppe.indexOf(x.text) >= 0; }), rnd));
            andere = nimm([[nah, 2], [LB.misch(rest, rnd), n]], n - 1, hat);
            opt = [ziel].concat(andere).map(function (x) {
                return { text: art === 'gross-klein' ? x.text : x.text.toUpperCase(), ok: x.id === ziel.id };
            });
            return fertigBauen(spiel, st, art, ziel, { text: art === 'gross-klein' ? ziel.text.toUpperCase() : ziel.text, sprich: null }, opt, rnd);
        }
        if (st === 'silbe') {
            liste = silbenVorrat(); ziel = zieh(liste, benutzt, rnd); hat[ziel.text] = 1;
            art = 'silbe';
            var k = ziel.g[0], schluss = ziel.text.slice(k.length), b = bekannt();
            rest = liste.filter(function (x) { return x.id !== ziel.id; });
            function gleichTeil(x) { return x.g[0] === k || x.text.slice(x.g[0].length) === schluss; }
            /* eigene Verwechsler und aehnlich aussehende Silben (ba → da, bo) zuerst, dann Silben mit gleichem Anfang oder Ende –
               zusammen zwei –, dazu eine ganz andere */
            eig = verwechselt(st, ziel.text).filter(function (t) { return t !== ziel.text && LB.inhalt.lesbar(t, b); }).slice(0, 2);
            nah = eig.concat(LB.misch(LB.inhalt.aehnlicheSilben(ziel, b), rnd)).map(function (t) { return { text: t }; });
            andere = nimm([[nah, 2], [LB.misch(rest.filter(gleichTeil), rnd), 2]], 2, hat);
            andere = andere.concat(nimm([[LB.misch(rest.filter(function (x) { return !gleichTeil(x); }), rnd), n], [LB.misch(rest, rnd), n]], n - 1 - andere.length, hat));
            opt = [{ text: ziel.text, ok: true }].concat(andere.map(function (x) { return { text: x.text, ok: false }; }));
            /* "am" neben "ma": nur bei einfachen offenen Silben, nie anstelle eines eigenen Verwechslers,
               und nur, wenn es lesbar bleibt ("ah" neben "ha" braeuchte das Dehnungs-h) */
            if (!ziel.end && k.length === 1 && schluss.length === 1 && rnd() < 0.5 && opt.length > 2 && !hat[schluss + k] &&
                    eig.indexOf(opt[opt.length - 1].text) < 0 && LB.inhalt.lesbar(schluss + k, b)) {
                opt[opt.length - 1] = { text: schluss + k, ok: false };
            }
            return fertigBauen(spiel, st, art, ziel, { text: ziel.text.toUpperCase(), sprich: ziel.text }, opt, rnd);
        }
        /* Kleine Saetze: zwei von drei Lesemomenten, dazwischen einzelne Woerter (stellen die Eltern "nur kleine Saetze" ein: immer) */
        if (st === 'satz') {
            var sz = (LB.stand.einstellungen.lesestufe === 'satz' || rnd() < 0.67) ? LB.satz.neu(benutzt, rnd) : null, au;
            if (sz) {
                au = fertigBauen(spiel, 'satz', 'satz-bild', { id: sz.id, text: sz.text, g: LB.inhalt.braucht(sz.text) }, { text: sz.text, sprich: null }, sz.optionen, rnd);
                au.funde = sz.funde;
                return au;
            }
            st = 'wort';
        }
        /* Woerter: Bild auf dem Zettel und Woerter auf den Kisten – oder umgekehrt.
           Gezogen wird aus den Woertern bis zu seiner Bau-Stufe; die falschen Moeglichkeiten kommen aus demselben Vorrat
           (nur wenn der zu wenig hergibt, aus allen lesbaren Woertern). */
        var alle = vorrat('wort'), eff = bauEffektiv(alle);
        liste = alle.filter(function (x) { return x.bau <= eff; });
        ziel = zieh(liste, benutzt, rnd); hat[ziel.text] = 1;
        art = rnd() < 0.6 ? 'bild-wort' : 'wort-bild';
        eig = verwechselt(st, ziel.text);
        function vertraegt(x, schon) { return !schon.some(function (y) { return LB.inhalt.verwechselbar(x.text, y.text); }); }
        function quellen(woerter) {
            var kand = woerter.filter(function (x) { return x.id !== ziel.id && !LB.inhalt.verwechselbar(ziel.text, x.text); });
            var eigW = kand.filter(function (x) { return eig.indexOf(x.text) >= 0; }).sort(function (x, y) { return eig.indexOf(x.text) - eig.indexOf(y.text); });
            var gleich = kand.filter(function (x) { return x.text.charAt(0) === ziel.text.charAt(0); });
            var fremd = kand.filter(function (x) { return x.text.charAt(0) !== ziel.text.charAt(0); });
            fremd.sort(function (x, y) { return Math.abs(x.text.length - ziel.text.length) - Math.abs(y.text.length - ziel.text.length); });
            return [[eigW, 2], [LB.misch(gleich, rnd), 2], [LB.misch(fremd.slice(0, 8), rnd), n], [fremd.slice(8), n], [LB.misch(gleich, rnd), n]];
        }
        andere = nimm(quellen(liste), n - 1, hat, vertraegt);
        if (andere.length < n - 1 && alle.length > liste.length) {
            andere = andere.concat(nimm(quellen(alle.filter(function (x) { return x.bau > eff; })), n - 1 - andere.length, hat,
                function (x, schon) { return vertraegt(x, andere.concat(schon)); }));
        }
        opt = [ziel].concat(andere).map(function (x) {
            return art === 'bild-wort' ? { text: x.text, ok: x.id === ziel.id } : { bild: x.bild, text: x.text, ok: x.id === ziel.id };
        });
        return fertigBauen(spiel, st, art, ziel,
            art === 'bild-wort' ? { bild: ziel.bild, sprich: null } : { text: ziel.text, sprich: null }, opt, rnd);
    }
    function fertigBauen(spiel, st, art, ziel, zettel, opt, rnd) {
        return {
            uid: LB.id(), spiel: spiel, stufe: st, art: art, item: ziel.id, zielText: ziel.text, g: ziel.g.slice(),
            zettel: zettel, optionen: LB.misch(opt, rnd), versuche: 0, hilfe: false, start: LB.jetzt()
        };
    }

    /* Jeder einzelne Griff (auch der falsche) – fuer die Auswertung */
    function versuch(a, index) {
        /* index = Nummer der gewaehlten Option ODER { text, ok } bei freier Eingabe (getippte Woerter) */
        var frei = !!(index && typeof index === 'object');
        var o = frei ? index : (a.optionen[index] || { text: String(index), ok: false }), okIdx = -1;
        if (frei) { index = -1; }
        a.optionen.forEach(function (x, i) { if (x.ok) { okIdx = i; } });
        a.versuche += 1;
        /* Verwechsler nur aus einer echten Auswahl (getippte Woerter sind Schreibfehler, keine Verwechslung) */
        if (!o.ok && !frei && a.optionen[index]) { merkeVerw(a, o.text); }
        LB.speicher.ereignis('versuch', {
            spiel: a.spiel, stufe: a.stufe, art: a.art, item: a.item, ziel: a.zielText, wahl: o.text, ok: !!o.ok,
            nr: a.versuche, hilfe: a.hilfe, ms: LB.jetzt() - a.start, pos: index, posOk: okIdx, anz: a.optionen.length, g: a.g
        });
        return !!o.ok;
    }
    /* Lesemoment abgeschlossen (am Ende immer geloest, notfalls mit Hilfe) */
    function geschafft(a) {
        var L = LS(), it = L.items[a.item] || (L.items[a.item] = { n: 0, ok: 0, s: 0, z: 0 });
        var selbst = a.versuche === 1 && !a.hilfe, key = a.spiel + ':' + a.stufe, jetzt = LB.jetzt(), w;
        termin(it, selbst, jetzt);                      /* vor dem Zaehlen: braucht "war neu" und "war faellig" */
        it.n += 1; it.z = jetzt;
        if (selbst) { it.ok += 1; it.s += 1; } else { it.s = 0; }
        (L.verlauf[key] = L.verlauf[key] || []).push(selbst ? 1 : 0);
        if (L.verlauf[key].length > 12) { L.verlauf[key].shift(); }
        if (a.stufe === 'wort') { w = LB.inhalt.wort(a.item); if (w) { bauMoment(w, selbst); } }
        LB.stand.zaehler.lesemomente += 1;
        LB.speicher.ereignis('lesemoment', {
            spiel: a.spiel, stufe: a.stufe, art: a.art, item: a.item, ziel: a.zielText, selbst: selbst,
            versuche: a.versuche, hilfe: a.hilfe, ms: LB.jetzt() - a.start, g: a.g
        });
        LB.melde('lesemoment', { aufgabe: a, selbst: selbst });
        return selbst;
    }
    /* Nach einer Runde: Stufe hoch oder runter (nur bei Einstellung "auto") */
    function rundeEnde(spiel) {
        var L = LB.stand.lernen, st, m = moeglich(spiel), v, i, neu = null, letzte;
        if (!L.stufe[spiel]) { return null; }          /* Spiel ohne eigene Buchstaben-/Silben-/Wort-Stufe (Satzspiele) */
        st = stufe(spiel);
        if (!st || LB.stand.einstellungen.lesestufe !== 'auto') { return null; }
        v = L.verlauf[spiel + ':' + st] || []; i = m.indexOf(st);
        letzte = v.slice(-6);
        var gut = summe(letzte);
        if (v.length >= 5 && summe(v.slice(-5)) >= 4 && i < m.length - 1) { neu = m[i + 1]; }
        else if (letzte.length >= 6 && gut <= 2 && i > 0) { neu = m[i - 1]; }
        if (neu) {
            L.stufe[spiel] = neu; L.verlauf[spiel + ':' + neu] = [];
            LB.speicher.ereignis('stufe', { spiel: spiel, von: st, nach: neu });
        }
        return neu;
    }

    /* Welche noch nicht freigegebenen Zeichen bringen die meisten neuen Woerter? Jedes Zeichen fuer sich gerechnet.
       Bis zu sechs { zeichen, neueWoerter, leicht (davon Bau 1–2), beispiele: bis zu 3 Woerter, leichteste zuerst }.
       Reihenfolge: viele neue Woerter zuerst, leichte Woerter zaehlen doppelt. liste = Zeichenstand (sonst der des Kindes). */
    function vorschlag(liste) {
        var b = liste || bekannt(), m = {}, aus = [];
        b.forEach(function (g) { m[g] = 1; });
        LB.inhalt.alleZeichen().forEach(function (z, nr) {
            var neu, leicht;
            if (m[z]) { return; }
            neu = LB.inhalt.WOERTER.filter(function (w) { return w.g.indexOf(z) >= 0 && w.g.every(function (g) { return g === z || m[g]; }); });
            if (!neu.length) { return; }
            neu.sort(function (x, y) { return x.bau - y.bau || x.text.length - y.text.length; });
            leicht = neu.filter(function (w) { return w.bau <= 2; }).length;
            aus.push({ zeichen: z, neueWoerter: neu.length, leicht: leicht, beispiele: neu.slice(0, 3).map(function (w) { return w.text; }), nr: nr });
        });
        aus.sort(function (x, y) { return (y.neueWoerter + y.leicht) - (x.neueWoerter + x.leicht) || y.neueWoerter - x.neueWoerter || x.nr - y.nr; });
        return aus.slice(0, 6).map(function (x) { return { zeichen: x.zeichen, neueWoerter: x.neueWoerter, leicht: x.leicht, beispiele: x.beispiele }; });
    }

    LB.lernen = {
        STUFEN: STUFEN, STUFENNAME: STUFENNAME, ABSTAND: ABSTAND,
        moeglich: moeglich, stufe: stufe, vorrat: vorrat, aufgabe: aufgabe, eigene: eigene, zieh: zieh, lesbar: lesbar, bekannt: bekannt, versuch: versuch, geschafft: geschafft, rundeEnde: rundeEnde, gross: gross,
        /* zweite Ausbaustufe */
        pool: pool, bau: bau, bauEffektiv: bauEffektiv, silbenVorrat: silbenVorrat, gewicht: gewicht,
        faellig: faellig, faelligZeit: faelligZeit, verwechselt: verwechselt, vorschlag: vorschlag
    };
})();
