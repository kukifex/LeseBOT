/* Vorlesen – fuer das Kind heisst es "Robo-Show" (das Wort "lesen" faellt im Spiel nie): einmal am Tag liest das Kind einem Erwachsenen fuenf Zeilen laut vor (Woerter, ein Robotername, ein Satz) – etwa eine Minute.
   Warum: (1) Am Bildschirm kann ein Kind raten; beim Vorlesen nicht. Nur hier zeigt sich, ob ein Wort wirklich gelesen wird.
   (2) Lese-Spiele allein bringen in Studien wenig, zusammen mit einem Erwachsenen deutlich mehr (README, "Research").
   Der Erwachsene tippt je Zeile "allein" oder "mit Hilfe" – beides ist gut, es gibt kein "falsch".
   Angebot: Karte auf dem Abschluss-Bildschirm nach einer Lese-Runde, hoechstens einmal am Tag. Belohnung einmal am Tag: Energiezelle und Akku.
   Keine Lese-Runde (kein 'runde'), aber jede Zeile ist ein gewoehnlicher Lesemoment (Wiederkehr, Auswertung).
   Spielstand: LB.stand.vorlesen = { tag: letzter belohnter Tag, zeilen: [{ t, art, id, text, allein, n, ok }] }   n / ok = Stand im Spiel VOR dem Vorlesen. */
(function () {
    'use strict';
    var LB = window.LB;
    var ZEILEN = 5, MAX = 200, SICHER = 0.75;

    function stand() {
        var S = LB.stand;
        if (!S.vorlesen || typeof S.vorlesen !== 'object') { S.vorlesen = {}; }
        if (!Array.isArray(S.vorlesen.zeilen)) { S.vorlesen.zeilen = []; }
        return S.vorlesen;
    }
    /* Kurze Saetze: die Zeilen der Zu-zweit-Texte, die das Kind schon lesen kann */
    function saetze() {
        var aus = [], da = {};
        ((LB.tandem && LB.tandem.TEXTE) || []).forEach(function (t) {
            t.z.forEach(function (z) { if (!da[z] && z.split(' ').length <= 5 && LB.lernen.lesbar(z)) { da[z] = 1; aus.push({ id: 'vl-' + t.id + '-' + t.z.indexOf(z), text: z, g: LB.inhalt.braucht(z) }); } });
        });
        return aus;
    }
    /* fuenf Zeilen: Woerter (zuerst solche, die im Spiel schon dran waren), ein Robotername, ein Satz */
    function zeilen(rnd) {
        var I = LB.stand.lernen.items, W = LB.lernen.pool(), alt = W.filter(function (w) { return I[w.id] && I[w.id].n; }), aus = [], g = {}, N = LB.spiele.hol('namen'), n = null, s = saetze(), x, topf;
        try { n = N && N.bereit() ? N.intern.bau(Math.min(2, N.intern.stand().st), 3, {}, rnd) : null; } catch (e) { n = null; }
        while (aus.length < ZEILEN - (n ? 1 : 0) - (s.length ? 1 : 0)) {
            topf = alt.filter(function (w) { return !g[w.id]; });
            if (!topf.length) { topf = W.filter(function (w) { return !g[w.id]; }); }
            if (!topf.length) { break; }
            x = LB.lernen.zieh(topf, {}, rnd); g[x.id] = 1;
            aus.push({ art: 'wort', id: x.id, text: x.text });
        }
        if (n) { aus.push({ art: 'name', id: n.item, text: n.ziel }); }
        if (s.length) { x = LB.lernen.zieh(s, {}, rnd); aus.push({ art: 'satz', id: x.id, text: x.text }); }
        return aus;
    }
    function bereit() { return zeilen().length >= 4; }
    function heuteFertig() { return stand().tag === LB.tag(); }

    LB.app.abschlussKarte(function (info) {
        if (!info || info.probe || LB.speicher.gast() || heuteFertig() || !LB.stand.zaehler.leseRunden || !bereit()) { return null; }
        return { rang: 60, html: '<span class="eg-bild">🎤</span><span class="wort">Robo-Show</span><span class="neu">+🔋</span>', klick: function () { setTimeout(function () { LB.app.zeige('vorlesen'); }, 0); } };
    });

    LB.spiele.reg({
        id: 'vorlesen', art: 'lesen', n: 'Robo-Show', bild: '🎤', ab: 0, boss: true,          /* boss: nie in der Auswahl der Einsaetze */
        bereit: bereit, intern: { zeilen: zeilen, saetze: saetze, stand: stand, bild: bild },
        start: function (B) {
            var Z = zeilen(), nr = -1, a = null, tot = false, uhren = [], frei = false, allein = 0, start = LB.jetzt();
            if (!Z.length) { return LB.app.zeige('hangar'); }
            function spaeter(fn, ms) { uhren.push(setTimeout(function () { if (!tot) { fn(); } }, ms)); }
            B.innerHTML = '<div class="vl"><button class="rund vl-raus" aria-label="Zurück">✕</button><div class="vl-sterne">' + Z.map(function () { return '<i>⭐</i>'; }).join('') + '</div>' +
                '<div class="vl-mitte"><div class="vl-rob">' + LB.robot.svg(LB.stand.robot, { klasse: 'rb-idle' }) + '</div><div class="vl-tafel"><p class="vl-hol">Hol einen Großen dazu!</p></div></div>' +
                '<div class="vl-unten"><button class="knopf los vl-da"><span class="ic">🙋</span><span class="wort">Wir sind zu zweit</span></button></div></div>';
            var tafel = LB.q('.vl-tafel', B), unten = LB.q('.vl-unten', B), sterne = LB.qa('.vl-sterne i', B);
            spaeter(function () { LB.fx.sag('Showzeit! Hol Mama, Papa oder einen anderen Großen dazu.', { dauer: 4000 }); }, 400);
            function neu() {
                var z;
                nr += 1; if (nr >= Z.length) { return ende(); }
                z = Z[nr]; frei = false;
                a = LB.lernen.eigene({ spiel: 'vorlesen', stufe: z.art, art: 'vorlesen', item: z.id, zielText: z.text });
                tafel.innerHTML = '<p class="lesetext vl-zeile ' + z.art + '">' + LB.esc(z.text) + '</p>' + (z.art === 'name' ? '<p class="vl-klein">So heißt ein Roboter. Den Namen gibt es nur hier.</p>' : '');
                passe();
                unten.innerHTML = '<div class="vl-frage">Für den Großen:</div><button class="knopf los vl-ja"><span class="ic">⭐</span><span class="wort">allein</span></button><button class="knopf vl-hilfe"><span class="ic">🤝</span><span class="wort">mit Hilfe</span></button>';
                unten.classList.add('warte');
                spaeter(function () { frei = true; unten.classList.remove('warte'); }, 1200);       /* kein Durchtippen */
            }
            /* so gross wie moeglich, aber eine Zeile bleibt eine Zeile (Saetze duerfen umbrechen) */
            function passe() {
                var p = LB.q('.vl-zeile', B), fs = 120;
                if (!p) { return; }
                do { p.style.fontSize = fs + 'px'; fs -= 6; } while (fs > 44 && (p.scrollWidth > tafel.clientWidth - 60 || p.offsetHeight > tafel.clientHeight - 60));
            }
            function werte(ja) {
                var z = Z[nr], it = LB.stand.lernen.items[z.id] || { n: 0, ok: 0 }, V = stand();
                frei = false; unten.classList.add('warte');
                V.zeilen.push({ t: LB.jetzt(), art: z.art, id: z.id, text: z.text, allein: !!ja, n: it.n, ok: it.ok }); if (V.zeilen.length > MAX) { V.zeilen.shift(); }
                if (!ja) { a.hilfe = true; } else { allein += 1; }
                LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
                sterne[nr].className = 'an'; LB.ton.spiel(ja ? 'gut' : 'stern'); LB.fx.funkenAn(sterne[nr], ['⭐', '✨'], 8);
                LB.q('.vl-rob svg', B).setAttribute('class', 'rb rb-jubel');
                spaeter(function () { LB.q('.vl-rob svg', B).setAttribute('class', 'rb rb-idle'); neu(); }, 900);
            }
            function ende() {
                var V = stand(), S = LB.stand, lohn = !heuteFertig() && !LB.speicher.gast(), teil = null;
                if (lohn) { V.tag = LB.tag(); teil = LB.belohnung.schritt(); S.akku = Math.min(S.einstellungen.akkuMax, S.akku + 1); }
                LB.speicher.ereignis('vorlesen', { was: 'fertig', zeilen: Z.length, allein: allein, ms: LB.jetzt() - start, lohn: lohn });
                LB.speicher.sichern(true);
                LB.ton.spiel('jubel'); LB.fx.konfetti();
                tafel.innerHTML = '<p class="vl-hol">Super Show!</p>' + (lohn ? '<p class="vl-lohn">🔋 Akku geladen · ⚡ Energiezelle' + (teil ? ' · 🔧 Teil fertig!' : '') + '</p>' : '');
                LB.ton.sprich('Super Show!');
                unten.classList.remove('warte'); unten.innerHTML = '<button class="knopf los vl-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button>';
            }
            B.addEventListener('click', function (e) {
                var k = e.target.closest('button'), c = k && k.classList;
                if (!k || tot) { return; }
                if (c.contains('vl-raus')) { if (nr < Z.length) { LB.speicher.ereignis('vorlesen', { was: 'abbruch', zeilen: Math.max(0, nr) }); } return LB.app.weiter({ ohneWahl: true }); }
                if (c.contains('vl-da')) { LB.ton.spiel('klick'); LB.qa('.fx-blase').forEach(function (b) { b.remove(); }); LB.ton.sprich('Sag laut, was auf der Tafel steht!'); return neu(); }
                if (c.contains('vl-weiter')) { LB.ton.spiel('klick'); return LB.app.weiter({ ohneWahl: true }); }
                if (frei && c.contains('vl-ja')) { return werte(true); }
                if (frei && c.contains('vl-hilfe')) { return werte(false); }
            });
            window.addEventListener('resize', passe);
            return function () { tot = true; uhren.forEach(clearTimeout); window.removeEventListener('resize', passe); };
        }
    });

    /* ---------- Fuer Eltern: liest das Kind wirklich, oder erkennt es im Spiel nur wieder? ---------- */
    function bild(zeitraum) {
        var ab = zeitraum ? LB.jetzt() - zeitraum * 86400000 : 0, l = stand().zeilen.filter(function (z) { return z.t >= ab; }), r = { n: l.length, allein: 0, sicher: 0, sicherAllein: 0, nur: [], namen: 0, namenAllein: 0 }, letzte = {};
        l.forEach(function (z) {
            if (z.allein) { r.allein += 1; }
            if (z.art === 'name') { r.namen += 1; if (z.allein) { r.namenAllein += 1; } }
            if (z.art === 'wort' && z.n >= 2 && z.ok / z.n >= SICHER) { r.sicher += 1; if (z.allein) { r.sicherAllein += 1; } }
            if (z.art === 'wort') { letzte[z.text] = z; }
        });
        r.nur = Object.keys(letzte).filter(function (t) { var z = letzte[t]; return !z.allein && z.n >= 2 && z.ok / z.n >= SICHER; });
        return r;
    }
    function html(zeitraum) {
        var r = bild(zeitraum), t;
        if (!r.n) { t = 'Noch nicht vorgelesen. Nach einer Lese-Runde erscheint einmal am Tag die Karte „Robo-Show“: Ihr Kind liest Ihnen fünf Zeilen vor, etwa eine Minute. Nur hier zeigt sich, ob ein Wort wirklich gelesen wird.'; }
        else {
            t = '<b>' + r.allein + ' von ' + r.n + '</b> Zeilen allein gelesen' + (r.namen ? ', erfundene Roboternamen: ' + r.namenAllein + ' von ' + r.namen : '') + '.';
            if (r.sicher >= 6) {
                t += '<br>Wörter, die im Spiel schon sitzen: <b>' + r.sicherAllein + ' von ' + r.sicher + '</b> auch allein vorgelesen – ' +
                    (r.sicherAllein / r.sicher >= 0.8 ? 'Ihr Kind liest sie wirklich.' : 'einiges wird im Spiel eher wiedererkannt oder geraten als gelesen. Dann hilft: öfter zusammen laut lesen und der „Roboter-Appell“.');
            } else { t += '<br>Für den Vergleich mit dem Spiel sind es noch zu wenige Wörter.'; }
            if (r.nur.length) { t += '<br>Im Spiel sicher, beim Vorlesen noch mit Hilfe: ' + r.nur.slice(0, 12).map(LB.esc).join(', '); }
        }
        return '<div class="el-kasten vl-kasten"><b>📣 Vorlesen</b><br>' + t + '<div class="reihe"><button class="el-knopf" data-vorlesen="1">Jetzt vorlesen</button></div></div>';
    }
    LB.vorlesen = { html: html, bild: bild, stand: stand };
})();
