/* Lese-Spiel "Anlaut-Radar" (erster Schritt zum Lesen: Laut <-> Zeichen): Das Radar zeigt ein Ding als Bild. Das Kind sagt
   sich das Wort vor (der Lautsprecher-Knopf sagt es mit der Stimme des Geraets) und tippt das Zeichen an, mit dem es anfaengt.
   Passt es: das Radar rastet ein, das Ding fliegt in den Laderaum. Passt es nicht: Rauschen, Panne, die Taste geht aus.
   Gesprochen werden nur ganze Woerter - nie ein Buchstabenname ("em") als waere er der Laut.
   Ein Eintrag je Zeichen ('an-m'); das Spiel "Lauscher" (lauscher.js) nutzt denselben Stoff und dieselben Eintraege ueber
   LB.spiele.hol('anlaut').intern. Rahmen: LB.runde (README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;

    /* ---------- Stoff: womit faengt ein Wort an, womit hoert es auf ---------- */
    var KEIN_ANLAUT = 'vcyxq';          /* erster Buchstabe klingt nicht verlaesslich (Vogel / Vase, Clown, Yak, Xylofon, Qualle): Wort bleibt weg */
    /* klingen oder sehen aehnlich aus: stehen bevorzugt zusammen zur Wahl */
    var NAH = [['b', 'p'], ['d', 't'], ['g', 'k'], ['m', 'n'], ['f', 'w'], ['s', 'z'], ['ei', 'ie'], ['b', 'd'], ['k', 't'],
        ['s', 'sch'], ['st', 'sp'], ['ei', 'eu'], ['au', 'eu'], ['e', 'i'], ['o', 'u']];
    /* klingen am Wortanfang (fast) gleich: nie zusammen, das waere eine Falle ("Stern" klingt nach Sch, "Pferd" oft nach F) */
    var GLEICH = [['sch', 'st'], ['sch', 'sp'], ['f', 'pf'], ['eu', 'äu'], ['ei', 'ai'], ['e', 'ä']];
    var KLINGT_AN = { z: ['t'] };       /* "Zug" beginnt beim Sprechen mit einem t-Laut (ts): T steht nie neben dem Ziel Z (umgekehrt schon) */
    var NUR_DANEBEN = { ie: ['ei'] };   /* faengt nie ein Wort an, darf aber neben diesen Zeichen als Verwechsler stehen */
    var ENDE = 'fklmnpst';              /* Mitlaute, die am Wortende so klingen wie am Anfang (b, d, g werden hart; r, h, z, ß nicht) */
    var ENDE_NICHT = { Ballon: 1 };     /* Ende klingt anders, als es geschrieben wird */
    var HART = { p: 'b', t: 'd', k: 'g' };   /* am Ende klingt b wie p … : nie zusammen */

    function menge(liste) { var m = {}; (liste || []).forEach(function (g) { m[g] = 1; }); return m; }
    function paar(liste, a, b) { return liste.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
    /* erstes Zeichen eines Wortes (m, sch, st, ei, au, pf …) oder null, wenn das Wort nicht taugt */
    function anlautVon(text) {
        if (!text || KEIN_ANLAUT.indexOf(text.charAt(0).toLowerCase()) >= 0) { return null; }
        return LB.inhalt.braucht(text)[0] || null;
    }
    /* letztes Zeichen, wenn es ein einzelner Mitlaut ist, der dort regelmaessig klingt – sonst null */
    function auslautVon(text) {
        var w = String(text).toLowerCase(), c = w.slice(-1);
        if (ENDE_NICHT[text] || w.length < 3 || ENDE.indexOf(c) < 0 || w.slice(-2, -1) === c) { return null; }
        if (/(sch|ch|ck|ng|tz|pf)$/.test(w)) { return null; }
        return c;
    }
    var grund = null;
    function stoff() {
        var W = LB.inhalt.WOERTER;
        if (grund && grund.n === W.length) { return grund; }
        grund = { n: W.length, an: {}, aus: {} };
        W.forEach(function (w) {
            var z = anlautVon(w.text), e;
            if (!z) { return; }
            (grund.an[z] = grund.an[z] || []).push(w);
            e = auslautVon(w.text);
            if (e) { (grund.aus[e] = grund.aus[e] || []).push(w); }
        });
        return grund;
    }
    function liste(bekannt, stelle) {
        var m = menge(bekannt || LB.lernen.bekannt()), G = stoff()[stelle];
        return Object.keys(G).filter(function (z) { return m[z]; }).map(function (z) { return { id: stelle + '-' + z, z: z, g: [z], woerter: G[z] }; });
    }
    /* freigegebene Zeichen, mit denen mindestens ein Wort anfaengt: { id: 'an-m', z: 'm', g: ['m'], woerter: [...] } */
    function zeichenliste(bekannt) { return liste(bekannt, 'an'); }
    /* freigegebene Mitlaute, mit denen mindestens ein Wort aufhoert: { id: 'aus-n', … } */
    function endliste(bekannt) { return liste(bekannt, 'aus'); }

    /* Darf d neben dem Ziel stehen? Nein, wenn das Wort genauso gut mit d anfangen (aufhoeren) koennte. */
    function passtNicht(ziel, d, stelle) {
        if (d === ziel || ziel.indexOf(d) === 0) { return true; }       /* "Schaf" faengt auch mit S an, "Ei" mit E, "Pferd" mit P */
        if (paar(GLEICH, ziel, d)) { return true; }
        if (stelle === 'aus') { return d.length > 1 || HART[ziel] === d || (ziel === 's' && d === 'z'); }
        return (KLINGT_AN[ziel] || []).indexOf(d) >= 0;
    }
    function kandidaten(ziel, bekannt, stelle) {
        var m = menge(bekannt), topf = zeichenliste(bekannt).map(function (x) { return x.z; });
        if (stelle !== 'aus') { Object.keys(NUR_DANEBEN).forEach(function (z) { if (m[z] && NUR_DANEBEN[z].indexOf(ziel) >= 0) { topf.push(z); } }); }
        return topf.filter(function (d) { return !passtNicht(ziel, d, stelle); });
    }
    /* n andere Zeichen: bis zu zwei aehnliche zuerst, dann beliebige */
    function falsche(ziel, bekannt, n, stelle) {
        var k = kandidaten(ziel, bekannt, stelle);
        var nah = k.filter(function (d) { return paar(NAH, ziel, d); }), fern = k.filter(function (d) { return !paar(NAH, ziel, d); });
        return LB.misch(nah).slice(0, 2).concat(LB.misch(fern)).slice(0, n);
    }
    /* Zeichen, fuer die es genug andere Tasten gibt */
    function spielbar(bekannt, stelle, tasten) {
        var b = bekannt || LB.lernen.bekannt();
        return liste(b, stelle || 'an').filter(function (x) { return kandidaten(x.z, b, stelle || 'an').length >= (tasten || 4) - 1; });
    }
    function bereit() { return spielbar(null, 'an', 4).length >= 4; }
    /* Kann das Geraet gerade Woerter sagen? Deutsche Stimme vorhanden und Sprache im Elternbereich nicht abgestellt */
    function stimmeDa() { return !!LB.ton.hatStimme() && !(LB.stand && LB.stand.einstellungen.sprache === false); }
    /* So steht ein Zeichen auf der Taste: einzelne Buchstaben gross und klein ("M m"), Gruppen wie am Wortanfang ("Sch") */
    function schild(z) { return z.length === 1 ? z.toUpperCase() + ' ' + z : z.charAt(0).toUpperCase() + z.slice(1); }
    /* Wort mit hervorgehobenem Zeichen (nur fuer die Hilfe) */
    function wortHtml(wort, z, stelle) {
        var n = z.length;
        if (stelle === 'aus') { return LB.esc(wort.slice(0, -n)) + '<b>' + LB.esc(wort.slice(-n)) + '</b>'; }
        return '<b>' + LB.esc(wort.slice(0, n)) + '</b>' + LB.esc(wort.slice(n));
    }
    /* Wie viele Zeichen sitzen schon (dreimal hintereinander beim ersten Griff)? */
    function sichere() {
        var it = LB.stand.lernen.items;
        return zeichenliste().filter(function (x) { return it[x.id] && it[x.id].s >= 3; }).length;
    }
    /* Ein Lesemoment. Z = Merker der Runde { benutzt: {}, woerter: {}, zuletzt: '' }; opt = { stelle: 'an' | 'aus', tasten: 4 | 5 }.
       Zeichen ueber LB.lernen.zieh (Schwaches oefter), dazu ein Wort, das in dieser Runde noch nicht dran war. */
    function aufgabe(spiel, Z, opt) {
        var b = LB.lernen.bekannt(), stelle = (opt && opt.stelle) || 'an', tasten = (opt && opt.tasten) || 4;
        var l = spielbar(b, stelle, tasten), gesperrt = {}, ziel, frei, wort, andere;
        if (!l.length && tasten > 4) { tasten = 4; l = spielbar(b, stelle, 4); }
        if (!l.length) { return null; }
        if (l.every(function (x) { return Z.benutzt[x.id]; })) { l.forEach(function (x) { delete Z.benutzt[x.id]; }); }   /* alle waren dran: von vorn */
        l.forEach(function (x) { if (Z.benutzt[x.id] || (x.z === Z.zuletzt && l.length > 1)) { gesperrt[x.id] = 1; } });  /* nie dasselbe Zeichen zweimal hintereinander */
        ziel = LB.lernen.zieh(l, gesperrt);
        frei = ziel.woerter.filter(function (w) { return !Z.woerter[w.id]; });
        wort = LB.wahl(frei.length ? frei : ziel.woerter);
        Z.benutzt[ziel.id] = 1; Z.woerter[wort.id] = 1; Z.zuletzt = ziel.z;
        andere = falsche(ziel.z, b, tasten - 1, stelle);
        return LB.lernen.eigene({
            spiel: spiel, stufe: 'laut', art: stelle === 'aus' ? 'auslaut' : 'anlaut', item: ziel.id, zielText: ziel.z, g: [ziel.z],
            zettel: { wort: wort.text, wid: wort.id, bild: wort.bild, stelle: stelle },
            optionen: LB.misch([{ text: ziel.z, ok: true }].concat(andere.map(function (d) { return { text: d, ok: false }; })))
        });
    }
    function hinweis(B, zeilen) {
        B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div>' + zeilen.map(function (z, i) { return '<p' + (i ? ' class="klein"' : '') + '>' + z + '</p>'; }).join('') +
            '<button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
        B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
    }
    var I = { anlautVon: anlautVon, auslautVon: auslautVon, zeichenliste: zeichenliste, endliste: endliste, passtNicht: passtNicht, kandidaten: kandidaten,
        falsche: falsche, spielbar: spielbar, bereit: bereit, stimmeDa: stimmeDa, schild: schild, wortHtml: wortHtml, sichere: sichere, aufgabe: aufgabe, hinweis: hinweis, NAH: NAH, paar: paar };

    /* ---------- das Spiel ---------- */
    var INTRO = 'Krakel hat alles im Lager verstreut! Dein Radar findet die Sachen. Tippe an, womit sie anfangen.';
    var ANSAGE = 'Was hat dein Radar gefunden? Sag das Wort laut. Tippe an, womit es anfängt.';
    var ANSAGE_TON = ANSAGE + ' Der Lautsprecher sagt dir das Wort.';

    LB.spiele.reg({
        id: 'anlaut', art: 'lesen', n: 'Anlaut-Radar', bild: '📡', ab: 0,
        intern: I,
        bereit: bereit,
        start: function (B) {
            if (!bereit()) {
                hinweis(B, ['Es sind noch zu wenige Buchstaben freigegeben.', 'Eltern: Zahnrad im Hangar → Buchstaben.']);
                return null;
            }
            var Z = { benutzt: {}, woerter: {}, zuletzt: '' }, a = null, zu = false, stimme = stimmeDa(), i, s = '';
            var R = LB.runde.neu(B, { spiel: 'anlaut', neu: neu, hilfe: function () { zeigeHilfe(); }, intro: INTRO });
            for (i = 0; i < R.n; i++) { s += '<i class="al-fach"></i>'; }
            R.mitte.innerHTML = '<div class="al-laderaum" style="--n:' + R.n + '"><span class="al-kiste">📦</span>' + s + '</div>';
            R.feld.innerHTML = '<div class="al-raum">' +
                '<div class="al-seite al-links"><button class="al-laut"' + (stimme ? '' : ' hidden') + ' aria-label="Das Wort anhören">🔊</button>' +
                '<div class="al-stelle" aria-hidden="true"><i class="an"></i><i></i><i></i><i></i></div></div>' +
                '<div class="al-radar"><div class="al-gitter"></div><div class="al-strahl"></div><i class="al-blip b1"></i><i class="al-blip b2"></i><i class="al-blip b3"></i>' +
                '<div class="al-ding"></div><div class="al-klammer"><i></i><i></i><i></i><i></i></div><div class="al-schnee"></div></div>' +
                '<div class="al-seite al-rechts"><div class="al-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div>' +
                '<div class="al-pegel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>' +
                '<div class="al-wort lesetafel" hidden><span class="lesetext"></span></div></div>' +
                '<div class="al-pult"><div class="al-reihe"></div></div>';
            var wurzel = LB.q('.rd', B), radar = LB.q('.al-radar', B), ding = LB.q('.al-ding', B), reihe = LB.q('.al-reihe', B), krakel = LB.q('.al-krakel', B);
            var wort = LB.q('.al-wort', B), wortText = LB.q('.al-wort span', B), laut = LB.q('.al-laut', B), faecher = LB.qa('.al-fach', B);

            function neu() {
                a = I.aufgabe('anlaut', Z, { stelle: 'an', tasten: 4 });
                if (!a) { return R.ende(); }
                zu = false;
                stimme = stimmeDa(); laut.hidden = !stimme;          /* Stimmen meldet das Geraet manchmal erst nach dem Start */
                ding.textContent = a.zettel.bild; ding.classList.remove('weg');
                radar.classList.remove('fest', 'sucht', 'rauscht', 'frisch'); void radar.offsetWidth; radar.classList.add('frisch');   /* nicht "neu": so heisst das Schildchen in app.css */
                wort.hidden = true; wort.classList.remove('nur');
                reihe.className = 'al-reihe n' + a.optionen.length;
                reihe.innerHTML = a.optionen.map(function (o, k) {
                    return '<button class="al-taste" data-i="' + k + '"><i class="al-led"></i><span class="al-schild lesetext">' + LB.esc(schild(o.text)) + '</span></button>';
                }).join('');
                a.start = LB.jetzt();
                R.aufgabe(a, stimme ? ANSAGE_TON : ANSAGE);
                LB.ton.spiel('schraube');
            }
            function sagWort() { if (a && stimme && !R.tot()) { laut.classList.remove('spricht'); void laut.offsetWidth; laut.classList.add('spricht'); LB.ton.sprich(a.zettel.wort); } }
            /* Hilfe: die passende Taste leuchtet, das Wort steht da (erstes Zeichen hervorgehoben). Tippen muss das Kind weiter selbst. */
            function zeigeHilfe() {
                var mein = a;
                if (!a || a.fertig || R.tot()) { return; }
                if (zu) { R.spaeter(function () { if (a === mein) { zeigeHilfe(); } }, 700); return; }
                LB.qa('.al-taste', reihe).forEach(function (x, k) { if (a.optionen[k].ok) { x.classList.add('tipp'); } });
                wortText.innerHTML = wortHtml(a.zettel.wort, a.zielText, 'an'); wort.classList.remove('nur'); wort.hidden = false;
                LB.fx.sag('Schau mal, das leuchtet!', { dauer: 2000 });
                R.spaeter(function () { if (a === mein && !zu && !a.fertig) { sagWort(); } }, 2100);
            }
            function tippe(k) {
                var nr = parseInt(k.dataset.i, 10);
                if (zu || !a || a.fertig || k.disabled) { return; }
                zu = true;
                LB.qa('.al-taste', reihe).forEach(function (x) { x.classList.toggle('ziel', x === k); });
                radar.classList.remove('frisch'); radar.classList.add('sucht'); LB.ton.spiel('ziel');
                R.spaeter(function () { werte(k, nr); }, 450);
            }
            function werte(k, nr) {
                var hilfe, mein = a;
                radar.classList.remove('sucht');
                if (R.versuch(a, nr)) {
                    a.fertig = true;
                    radar.classList.add('fest'); k.classList.remove('tipp', 'ziel'); k.classList.add('gut'); LB.ton.spiel('einrasten');
                    if (wort.hidden) { wortText.innerHTML = '<b>' + LB.esc(schild(a.zielText)) + '</b>'; wort.classList.add('nur'); wort.hidden = false; }   /* nur das Zeichen, kein Wort */
                    LB.speicher.ereignis('anlaut', { was: 'wort', wort: a.zettel.wort, zeichen: a.zielText, versuche: a.versuche, hilfe: a.hilfe });
                    R.geschafft(a, radar, { zeichen: [a.zettel.bild, '✨', '⭐'], pause: 1900 });
                    R.spaeter(function () { fliege(mein.zettel.bild); }, 750);
                    return;
                }
                radar.classList.add('rauscht'); krakel.classList.add('lacht');
                hilfe = R.fehl(a, radar);
                R.spaeter(function () {
                    radar.classList.remove('rauscht'); krakel.classList.remove('lacht');
                    k.classList.remove('ziel'); k.classList.add('aus'); k.disabled = true; zu = false;
                    if (hilfe) { zeigeHilfe(); } else { sagWort(); }        /* nach dem ersten Fehlgriff nennt der Funk das Ding (falls es anders heisst als gedacht) */
                }, 2400);
            }
            /* Das Ding fliegt in das naechste freie Fach des Laderaums */
            function fliege(bild) {
                var fach = faecher[R.nr - 1], v, n, f;
                if (!fach) { return; }
                v = ding.getBoundingClientRect(); n = fach.getBoundingClientRect();
                f = LB.el('span', { class: 'al-flug', text: bild });
                f.style.left = (v.left + v.width / 2) + 'px'; f.style.top = (v.top + v.height / 2) + 'px';
                f.style.fontSize = getComputedStyle(ding).fontSize;
                wurzel.appendChild(f); ding.classList.add('weg'); void f.offsetWidth;
                f.style.transform = 'translate(-50%, -50%) translate(' + (n.left + n.width / 2 - v.left - v.width / 2) + 'px, ' + (n.top + n.height / 2 - v.top - v.height / 2) + 'px) scale(.28)';
                R.spaeter(function () { f.remove(); fach.textContent = bild; fach.classList.add('voll'); LB.ton.spiel('schraube'); }, 600);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('al-taste')) { tippe(k); return; }
                if (k.classList.contains('al-laut') && a && !a.fertig && !zu) {
                    LB.speicher.ereignis('anlaut', { was: 'hoeren', item: a.item, wort: a.zettel.wort });
                    sagWort();
                }
            });
            R.start();
            return R.aufraeumen;
        }
    });
})();
