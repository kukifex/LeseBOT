/* Wochenblick für Eltern (Reiter „Woche“): EINE Seite – die letzten 7 Tage gegen die 7 Tage davor, und EIN nächster Schritt.
   Warum: Die volle Auswertung ist für den Alltag zu lang.
   Gerechnet wird mit LB.statistik.rechne über genau die Ereignisse des jeweiligen Zeitraums (Kalendertage: heute und die sechs Tage davor);
   was die Statistik nicht kennt (Tandem, „neu sicher“), wird hier aus den Ereignissen gezählt. Nichts verlässt das Gerät.
   LB.woche.rechne(ereignisse, stand, jetzt?) -> Zahlen und Empfehlung · LB.woche.html(w) -> Seite · LB.woche.drucke(w) -> Druckblatt */
(function () {
    'use strict';
    var LB = window.LB;
    var WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    /* Schwellen der Empfehlung (Anteil „beim ersten Griff“): gut sind etwa 70–85 % (Plan, Abschnitt 6) */
    var ZU_SCHWER = 0.6, ZU_LEICHT = 0.9, WENIG = 10;
    var STUFE_TIEFER = { wort: ['silbe', 'nur Silben'], silbe: ['buchstabe', 'nur Buchstaben'] };

    function z(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
    function mitternacht(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
    function tagPlus(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }     /* auch über die Zeitumstellung richtig */
    function quote(a, b) { return b ? a / b : 0; }
    function pz(q) { return Math.round(q * 100) + ' %'; }
    function minuten(ms) { return (Math.round(z(ms) / 6000) / 10).toString().replace('.', ','); }
    function p2(n) { return ('0' + n).slice(-2); }
    function datum(t, jahr) { var d = new Date(t); return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + (jahr ? d.getFullYear() : ''); }
    function spielName(id) { var s = LB.spiele && LB.spiele.hol(id); return s ? s.n : id; }
    function stat(liste, stand) { return LB.statistik.rechne(liste, stand || null, 0); }

    /* Die Zahlen eines Zeitraums */
    function zahlen(liste) {
        var r = stat(liste), G = r.gesamt || {}, H = r.hilfen || {}, A = r.anleitung || {}, R = r.raten || {}, td = { start: 0, durchgang: 0, fertig: 0 };
        liste.forEach(function (e) { if (e.typ === 'tandem' && td[e.was] !== undefined) { td[e.was] += 1; } });
        return {
            r: r, tage: z(G.tage), msLesen: z(G.msLesen), msSpass: z(G.msSpass), msBauen: z(G.msBauen), ms: z(G.msLesen) + z(G.msSpass) + z(G.msBauen) + z(G.msSonst),
            lesemomente: z(G.lesemomente), selbst: z(G.selbst), quote: quote(z(G.selbst), z(G.lesemomente)),
            rundenLesen: z(G.rundenLesen), abbruch: z(G.rundenLesenAbbruch), rundenSpass: z(G.rundenSpass),
            hilfen: z(H.fehlgriffe) + z(H.wartezeit), hilfeWarten: z(H.wartezeit), anleitungAuto: z(A.auto), anleitungHand: z(A.hand),
            falschErst: z(R.falschErst), schnellFalsch: z(R.schnellFalsch), tandem: td.fertig, tandemStart: td.start
        };
    }
    function istWort(x) { return x.stufe === 'wort' || x.stufe === 'blitz'; }
    function sichere(r) {
        var aus = { zeichen: {}, woerter: {} };
        Object.keys(r.grapheme || {}).forEach(function (g) { if (r.grapheme[g].status === 'sicher') { aus.zeichen[g] = 1; } });
        Object.keys(r.items || {}).forEach(function (k) { var x = r.items[k]; if (istWort(x) && x.status === 'sicher') { aus.woerter[k] = x.text; } });
        return aus;
    }
    /* Die schwierigsten Einträge: mindestens minN-mal dran, unter 85 % beim ersten Griff; die schlechtesten zuerst */
    function schwerste(obj, minN, wie, filter) {
        return Object.keys(obj || {}).map(function (k) { var x = obj[k]; return { k: k, text: x.text || k, n: z(x.n), selbst: z(x.selbst), q: quote(z(x.selbst), z(x.n)), stufe: x.stufe }; })
            .filter(function (x) { return x.n >= minN && x.q < 0.85 && (!filter || filter(x)); })
            .sort(function (a, b) { return a.q - b.q || b.n - a.n || (a.text < b.text ? -1 : 1); }).slice(0, wie);
    }
    /* Welche noch gesperrten Zeichen bringen die meisten neuen Wörter? (für die Empfehlung „mehr Buchstaben“) */
    function gewinn(bekannt) {
        var jetzt = LB.inhalt.woerter(bekannt).length;
        return LB.inhalt.alleZeichen().filter(function (g) { return bekannt.indexOf(g) < 0; }).map(function (g) {
            return { g: g, plus: LB.inhalt.woerter(bekannt.concat([g])).length - jetzt };
        }).filter(function (x) { return x.plus > 0; }).sort(function (a, b) { return b.plus - a.plus; });
    }

    /* ---------- die eine Empfehlung ---------- */
    /* W = diese Woche, V = Vorwoche, schwer = schwierige Zeichen der letzten 28 Tage, stand = Spielstand.
       Reihenfolge = Rang: nicht gespielt · zu wenig Daten · zu schwer · hängt fest / rät · schwierige Zeichen · zu leicht · passt. */
    function rat(W, V, schwer, stand) {
        var G = (stand && stand.grapheme) || { bekannt: [], fokus: [] }, E = (stand && stand.einstellungen) || {}, q = pz(W.quote), st = null, max = 0, tiefer, moeglich, gruende = [], offen, plus, alle;
        if (!W.tage && !W.lesemomente) {
            return { id: 'anstoss', text: 'Einmal zusammen eine Runde spielen.', grund: 'In den letzten sieben Tagen wurde nicht gespielt' + (V.tage ? ' (in der Woche davor an ' + V.tage + (V.tage === 1 ? ' Tag' : ' Tagen') + ')' : '') + '.' };
        }
        if (W.lesemomente < WENIG) {
            return { id: 'abwarten', text: 'Noch nichts ändern.', grund: 'Mit ' + W.lesemomente + (W.lesemomente === 1 ? ' Lesemoment' : ' Lesemomenten') + ' in dieser Woche lässt sich nichts sicher sagen.' };
        }
        if (W.lesemomente >= 15 && W.quote < ZU_SCHWER) {
            Object.keys(W.r.stufen || {}).forEach(function (k) { if (W.r.stufen[k].n > max) { max = W.r.stufen[k].n; st = k; } });
            tiefer = STUFE_TIEFER[st]; moeglich = LB.lernen.moeglich();
            if (tiefer && moeglich.indexOf(tiefer[0]) >= 0 && E.lesestufe !== tiefer[0]) {
                return { id: 'leichter', text: 'Stufe auf „' + tiefer[1] + '“ stellen (Einstellungen → Lesen → Stufe).',
                    grund: 'Nur ' + q + ' der Lesemomente gelangen beim ersten Griff (gut sind 70 bis 85 %) – das ist im Moment zu schwer.' };
            }
            return { id: 'zusammen', text: 'Einmal gemeinsam spielen und zuschauen.', grund: 'Nur ' + q + ' der Lesemomente gelangen beim ersten Griff, und eine leichtere Stufe gibt es nicht.' };
        }
        if (quote(W.hilfen, W.lesemomente) >= 0.2) { gruende.push('Piko musste ' + W.hilfen + '-mal die Lösung zeigen'); }
        if (quote(W.anleitungAuto, W.lesemomente) >= 0.3) { gruende.push('Piko hat die Anleitung ' + W.anleitungAuto + '-mal von selbst wiederholt'); }
        if (W.falschErst >= 8 && quote(W.schnellFalsch, W.falschErst) >= 0.4) { gruende.push(W.schnellFalsch + ' von ' + W.falschErst + ' Fehlgriffen kamen in unter 1,5 Sekunden (das spricht für Raten)'); }
        if (W.rundenLesen + W.abbruch >= 4 && quote(W.abbruch, W.rundenLesen + W.abbruch) >= 0.4) { gruende.push(W.abbruch + ' von ' + (W.rundenLesen + W.abbruch) + ' Lese-Runden wurden abgebrochen'); }
        if (gruende.length) {
            return { id: 'zusammen', text: 'Einmal gemeinsam spielen und zuschauen.', grund: gruende.join('; ') + ' – daneben sitzen zeigt, woran es hängt.' };
        }
        offen = schwer.filter(function (x) { return x.q <= 0.6 && G.bekannt.indexOf(x.k) >= 0 && (G.fokus || []).indexOf(x.k) < 0; });
        if (offen.length) {
            return { id: 'fokus', fokus: offen.map(function (x) { return x.k; }),
                text: 'Fokus auf ' + offen.map(function (x) { return '„' + x.k + '“'; }).join(', ') + ' setzen (Reiter „Buchstaben“ → „Fokus wählen“).',
                grund: (offen.length === 1 ? 'Dieses Zeichen gelingt' : 'Diese Zeichen gelingen') + ' zurzeit am seltensten beim ersten Griff (' +
                    offen.map(function (x) { return x.k + ': ' + pz(x.q); }).join(', ') + '); mit Fokus ' + (offen.length === 1 ? 'kommt es' : 'kommen sie') + ' dreimal so oft.' };
        }
        alle = LB.inhalt.alleZeichen().every(function (g) { return G.bekannt.indexOf(g) >= 0; });
        if (W.lesemomente >= 20 && W.quote >= ZU_LEICHT && !alle) {
            plus = gewinn(G.bekannt).slice(0, 2);
            return { id: 'mehr', text: 'Mehr Buchstaben freigeben, sobald die Fibel so weit ist' +
                (plus.length ? ' – am meisten bringt ' + plus.map(function (x) { return '„' + x.g + '“ (+' + x.plus + (x.plus === 1 ? ' Wort' : ' Wörter') + ')'; }).join(' oder ') : '') + '.',
                grund: q + ' gelangen beim ersten Griff (gut sind 70 bis 85 %) – es wird zu leicht.' };
        }
        return { id: 'nichts', text: 'Nichts ändern.', grund: q + ' beim ersten Griff an ' + W.tage + (W.tage === 1 ? ' Spieltag' : ' Spieltagen') + ' – das passt' +
            (W.quote >= ZU_LEICHT && alle ? ' (alle Buchstaben sind schon freigegeben)' : '') + '.' };
    }

    /* ---------- alles zusammen ---------- */
    function rechne(alle, stand, jetzt) {
        jetzt = jetzt || LB.jetzt();
        var heute0 = mitternacht(jetzt), ab = tagPlus(heute0, -6), abVor = tagPlus(ab, -7), ab28 = tagPlus(heute0, -27), tage = [], i, t, T, ms, sp, da;
        alle = (alle || []).filter(function (e) { return e && e.t <= jetzt; });
        var W = zahlen(alle.filter(function (e) { return e.t >= ab; })), V = zahlen(alle.filter(function (e) { return e.t >= abVor && e.t < ab; }));
        var jetztSicher = sichere(stat(alle)), vorSicher = sichere(stat(alle.filter(function (e) { return e.t < ab; })));
        var r28 = stat(alle.filter(function (e) { return e.t >= ab28; })), schwer;
        for (i = 0; i < 7; i++) {
            t = tagPlus(ab, i); T = (W.r.tage || {})[LB.tag(t + 43200000)]; ms = T ? z(T.ms) : 0;
            da = !!T && (ms > 30000 || T.lesemomente > 0);            /* Spieltag wie in der Auswertung */
            tage.push({ t: t, wt: WT[new Date(t).getDay()], ms: ms, lesemomente: T ? z(T.lesemomente) : 0, gespielt: da, heute: i === 6,
                stufe: !da ? 0 : (ms < 5 * 60000 ? 1 : (ms < 12 * 60000 ? 2 : (ms < 25 * 60000 ? 3 : 4))) });
        }
        schwer = {
            daten: z((r28.gesamt || {}).lesemomente) > 0,
            zeichen: schwerste(r28.grapheme, 4, 3),
            woerter: schwerste(r28.items, 2, 5, istWort)
        };
        sp = W.r.spiele || {};
        return {
            jetzt: jetzt, ab: ab, bis: tagPlus(ab, 6), abVor: abVor, bisVor: tagPlus(ab, -1), tage: tage, diese: W, vor: V,
            neuSicher: {
                zeichen: Object.keys(jetztSicher.zeichen).filter(function (g) { return !vorSicher.zeichen[g]; }),
                woerter: Object.keys(jetztSicher.woerter).filter(function (k) { return !vorSicher.woerter[k]; }).map(function (k) { return jetztSicher.woerter[k]; })
            },
            schwer: schwer,
            spiele: Object.keys(sp).sort(function (a, b) { return sp[b].runden - sp[a].runden || (a < b ? -1 : 1); }).slice(0, 4).map(function (id) {
                return { id: id, n: spielName(id), art: sp[id].art, runden: sp[id].runden, abbruch: sp[id].abbruch };
            }),
            rat: rat(W, V, schwer.zeichen, stand)
        };
    }

    /* ---------- Darstellung ---------- */
    function pfeil(a, b) { return a > b ? '▲' : (a < b ? '▼' : '='); }
    function chips(liste, klasse, leer) {
        return liste.length ? '<div class="st-chipreihe">' + liste.map(function (x) { return '<span class="st-chip ' + klasse + '">' + x + '</span>'; }).join('') + '</div>' : '<p class="leer">' + leer + '</p>';
    }
    function html(w, druck) {
        var W = w.diese, V = w.vor, R = w.rat;
        function zeile(n, a, b) { return '<tr><td>' + n + '</td><td><b>' + a + '</b></td><td>' + b + '</td></tr>'; }
        function kachel(wert, name, vor, a, b) { return '<div class="st-kachel"><b>' + wert + '</b><span>' + name + '</span><span class="wo-vor">' + pfeil(a, b) + ' Vorwoche: ' + vor + '</span></div>'; }
        function griff(X) { return X.lesemomente ? pz(X.quote) + ' (' + X.selbst + ' von ' + X.lesemomente + ')' : '–'; }
        return '<div class="wo-kopf"><div><h2 class="wo-titel">Woche ' + datum(w.ab) + ' – ' + datum(w.bis, true) + '</h2>' +
            '<p class="el-klein">verglichen mit den sieben Tagen davor (' + datum(w.abVor) + ' – ' + datum(w.bisVor) + ')' + (druck ? ' · LeseBOT, gedruckt am ' + datum(w.jetzt, true) : '') + '</p></div>' +
            (druck ? '' : '<button type="button" class="el-knopf haupt wo-drucken">Drucken</button>') + '</div>' +
            '<div class="el-info wo-rat" data-wo-rat="' + R.id + '"><b>Nächster Schritt:</b> <span class="wo-rat-text">' + LB.esc(R.text) + '</span> <span class="wo-rat-grund">' + LB.esc(R.grund) + '</span>' +
            (R.id === 'fokus' && !druck ? '<div class="reihe"><button type="button" class="el-knopf wo-fokus">Diesen Fokus jetzt setzen</button></div>' : '') + '</div>' +
            '<div class="wo-tage">' + w.tage.map(function (d) {
                return '<div class="wo-tag wo-s' + d.stufe + (d.heute ? ' heute' : '') + '"><b>' + d.wt + '</b><span>' + datum(d.t) + '</span><i>' + (d.gespielt ? minuten(d.ms) + ' min' : (d.ms ? 'kurz offen' : 'nicht gespielt')) + '</i></div>';
            }).join('') + '</div>' +
            '<div class="st-kacheln wo-kacheln">' +
            kachel(W.tage + ' von 7', 'Spieltage', V.tage, W.tage, V.tage) +
            kachel(minuten(W.ms) + ' min', 'Spielzeit', minuten(V.ms) + ' min', W.ms, V.ms) +
            kachel(W.lesemomente, 'Lesemomente', V.lesemomente, W.lesemomente, V.lesemomente) +
            kachel(W.lesemomente ? pz(W.quote) : '–', 'beim ersten Griff', V.lesemomente ? pz(V.quote) : '–', Math.round(W.quote * 100), Math.round(V.quote * 100)) + '</div>' +
            '<table class="st-tab wo-tab"><tr><th></th><th>diese Woche</th><th>Vorwoche</th></tr>' +
            zeile('Minuten: Lesen / Spaß / Bauen', minuten(W.msLesen) + ' / ' + minuten(W.msSpass) + ' / ' + minuten(W.msBauen), minuten(V.msLesen) + ' / ' + minuten(V.msSpass) + ' / ' + minuten(V.msBauen)) +
            zeile('Lesemomente beim ersten Griff gelöst', griff(W), griff(V)) +
            zeile('Lese-Runden (davon abgebrochen) · Spaß-Runden', (W.rundenLesen + W.abbruch) + ' (' + W.abbruch + ') · ' + W.rundenSpass, (V.rundenLesen + V.abbruch) + ' (' + V.abbruch + ') · ' + V.rundenSpass) +
            zeile('Hilfe: Piko zeigt die Lösung (davon nach langem Warten)', W.hilfen + ' (' + W.hilfeWarten + ')', V.hilfen + ' (' + V.hilfeWarten + ')') +
            zeile('Anleitung wiederholt: von selbst / mit dem Ohr-Knopf', W.anleitungAuto + ' / ' + W.anleitungHand, V.anleitungAuto + ' / ' + V.anleitungHand) +
            zeile('Zu zweit gelesen (fertige Sitzungen)', W.tandem, V.tandem) + '</table>' +
            '<div class="wo-zwei"><div><h3>Neu sicher in dieser Woche</h3>' +
            '<div class="wo-art">Zeichen</div>' + chips(w.neuSicher.zeichen.map(LB.esc), 'st-sicher', 'keine neuen') +
            '<div class="wo-art">Wörter</div>' + chips(w.neuSicher.woerter.map(LB.esc), 'st-sicher', 'keine neuen') + '</div>' +
            '<div><h3>Im Moment am schwierigsten</h3>' +
            '<div class="wo-art">Zeichen</div>' + chips(w.schwer.zeichen.map(function (x) { return LB.esc(x.text) + ' <small>' + x.selbst + ' von ' + x.n + '</small>'; }), 'st-schwierig', w.schwer.daten ? 'keine – alle gelingen meist beim ersten Griff' : 'noch keine Daten') +
            '<div class="wo-art">Wörter</div>' + chips(w.schwer.woerter.map(function (x) { return LB.esc(x.text) + ' <small>' + x.selbst + ' von ' + x.n + '</small>'; }), 'st-schwierig', w.schwer.daten ? 'keine' : 'noch keine Daten') + '</div></div>' +
            '<h3>Am meisten gespielt</h3>' + (w.spiele.length ? '<p>' + w.spiele.map(function (s) {
                return LB.esc(s.n) + ' <b>' + s.runden + '×</b>' + (s.art === 'spass' ? ' (Spaß)' : '');
            }).join(' · ') + '</p>' : '<p class="leer">Diese Woche wurde keine Runde gespielt.</p>') +
            '<p class="el-klein">Gemessen wird, was getippt wurde – nicht, ob laut gelesen wurde. „Erster Griff“ = ohne Fehlgriff und ohne Hilfe. Spieltag = mehr als eine halbe Minute gespielt oder ein Lesemoment. ' +
            '„Neu sicher“ = über alle Zeit mindestens 6-mal dran und 85 % beim ersten Griff, vor sieben Tagen noch nicht. „Am schwierigsten“ zählt die letzten 28 Tage ' +
            '(Zeichen ab 4-mal, Wörter ab 2-mal dran; „3 von 8“ = 3-mal beim ersten Griff). Alle Einzelheiten stehen im Reiter „Auswertung“.</p>';
    }

    /* ---------- Drucken: eigener Behälter direkt in der Seite, den nur das Druck-Stylesheet zeigt ---------- */
    function raeume() {
        var d = document.getElementById('wo-druck'); if (d) { d.remove(); }
        document.documentElement.classList.remove('wo-druckt');
    }
    function drucke(w) {
        var d, t0 = LB.jetzt(), fertig = false;
        raeume();
        d = LB.el('div', { id: 'wo-druck' }, '<div class="wo wo-papier">' + html(w, true) + '</div>');
        document.body.appendChild(d); document.documentElement.classList.add('wo-druckt');
        LB.speicher.ereignis('woche', { was: 'gedruckt', rat: w.rat.id });
        function weg() {
            if (fertig) { return; }
            fertig = true;
            window.removeEventListener('afterprint', nachher); document.removeEventListener('pointerdown', weg, true);
            if (d.parentNode) { d.remove(); }
            if (!document.getElementById('wo-druck')) { document.documentElement.classList.remove('wo-druckt'); }
        }
        /* Manche Browser melden „afterprint“ sofort; dann erst beim nächsten Tippen aufräumen (wie in familie.js) */
        function nachher() { if (LB.jetzt() - t0 > 1500) { weg(); } else { document.addEventListener('pointerdown', weg, true); } }
        window.addEventListener('afterprint', nachher);
        if (typeof window.print !== 'function') { weg(); return null; }
        try { window.print(); } catch (e) { weg(); return null; }
        return d;
    }

    LB.eltern.reiter({ id: 'woche', n: 'Woche', mal: function (el) {
        function male() {
            var box = LB.el('div', { class: 'wo' }, '<p>Rechne …</p>');
            el.innerHTML = ''; el.appendChild(box);
            LB.speicher.ereignisse().then(function (ev) {
                var w;
                if (!box.isConnected) { return; }
                w = rechne(ev, LB.stand);
                box.innerHTML = html(w) + '<div class="el-meldung wo-meldung"></div>';
                LB.speicher.ereignis('woche', { was: 'angesehen', rat: w.rat.id });
                box.addEventListener('click', function (e) {
                    var k = e.target.closest('button'), S = LB.stand; if (!k) { return; }
                    if (k.classList.contains('wo-drucken')) {
                        if (!drucke(w)) { LB.q('.wo-meldung', box).textContent = 'Drucken ist auf diesem Gerät nicht möglich.'; }
                        return;
                    }
                    if (k.classList.contains('wo-fokus') && w.rat.fokus) {
                        w.rat.fokus.forEach(function (g) { if (S.grapheme.bekannt.indexOf(g) >= 0 && S.grapheme.fokus.indexOf(g) < 0) { S.grapheme.fokus.push(g); } });
                        LB.speicher.ereignis('fokus', { zeichen: S.grapheme.fokus.slice(), woher: 'woche' }); LB.speicher.sichern();
                        male();
                    }
                });
            });
        }
        male();
    } });

    LB.woche = { rechne: rechne, html: html, drucke: drucke, rat: rat, ZU_SCHWER: ZU_SCHWER, ZU_LEICHT: ZU_LEICHT };
})();
