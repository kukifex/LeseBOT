/* Test: Show (js/mod/show.js) – Effekte, Hintergruende, Kunststuecke, Erfolge, "Neu" in der Werkstatt, eine neue Sache je Runde.
   Bilder: dev.html?demo=voll&mit=tests/t-show.js&bild=szenen | effekte | tricks | hangar-<id> | werk | reiter | abschluss-<id> */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    function pruef(t, ok, mehr) { LB.testlog(t + (ok || mehr === undefined ? '' : '  → ' + mehr), !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    function X() { return LB.extras.stand(); }
    function leer() { var x = X(); x.besitz = []; x.frisch = {}; x.zeig = []; ['hut', 'sticker', 'hupe', 'jubel', 'effekt', 'hintergrund'].forEach(function (a) { x[a] = null; }); LB.stand.neu = []; LB.stand.neuBlick = {}; }
    function runde(mitTeil) {        /* eine Lese-Runde, ohne sie zu spielen */
        LB.stand.zaehler.leseRunden += 1; LB.stand.teilRunde = mitTeil ? LB.stand.zaehler.leseRunden : 0;
        var vor = X().besitz.slice(); LB.melde('runde', { spiel: 'test' });
        return X().besitz.filter(function (id) { return vor.indexOf(id) < 0; });
    }
    async function test() {
        var S = LB.stand, V = LB.extras.VORRAT, i, id, folge = [], n, k, svg, x, zufall, ziele;
        LB.app.ohneZwischen = true;
        pruef('überall gleich viel: je 60 Teile, Hüte, Aufkleber, Hupen, Jubel, Kunststücke, Effekte, Hintergründe', LB.robot.REIHE.every(function (p) { return LB.robot.jePlatz[p].length === 60; }) && LB.extras.ARTEN.every(function (a) { return V.filter(function (v) { return v.art === a.art; }).length === 60; }) && LB.robot.FARBEN.length === 60,
            LB.robot.REIHE.map(function (p) { return p + ' ' + LB.robot.jePlatz[p].length; }).join(', ') + ' | ' + LB.extras.ARTEN.map(function (a) { return a.art + ' ' + V.filter(function (v) { return v.art === a.art; }).length; }).join(', ') + ' | Farben ' + LB.robot.FARBEN.length);
        n = V.filter(function (v) { return v.ziel; }).map(function (v) { return v.ziel.join(' '); }); pruef('kein Ziel doppelt (außer Gebiete): ' + n.length, n.filter(function (y, j) { return y.indexOf('gebiet') < 0 && n.indexOf(y) !== j; }).length === 0, n.filter(function (y, j) { return n.indexOf(y) !== j; }).join());
        pruef('alle Nummern einmalig', new Set(V.map(function (v) { return v.id; })).size === V.length);
        n = V.filter(function (v) { return v.art === 'hintergrund' || v.art === 'effekt'; }).filter(function (v) {
            var d = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + (v.szene ? v.szene() : v.hinten + v.vorn) + '</svg>', 'image/svg+xml');
            return d.querySelector('parsererror') || /NaN|undefined/.test(v.szene ? v.szene() : v.hinten + v.vorn);
        }).map(function (v) { return v.id; });
        pruef('alle Zeichnungen sind gültig', !n.length, n.join(' '));
        k = Array.prototype.concat.apply([], Array.prototype.map.call(document.styleSheets, function (s) { try { return Array.prototype.map.call(s.cssRules, function (r) { return r.selectorText || ''; }); } catch (e) { return []; } })).join(' ');
        n = LB.show.TRICKS.filter(function (t) { return k.indexOf('.rb-m-' + t[0]) < 0; }); pruef('jedes Kunststück hat seine Bewegung', !n.length, n.join(' '));
        n = ['0.5 Lesen', V.map(function (v) { return v.n + ' ' + (v.ziel ? LB.show.hinweis(v) : ''); }).join(' ')].slice(1).join(' ');
        pruef('kein Wort von Lernen und Üben', !/lesen|lernen|aufgabe|übung|richtig|falsch|level/i.test(n));

        /* eine neue Sache je Runde */
        leer(); S.zaehler.leseRunden = 0; S.zaehler.lesemomente = 0; S.teileGebaut = 0; X().album = {}; S.kampagne = { gebiet: 0, mission: 0 };
        for (i = 0; i < 7; i++) { S.zaehler.leseRunden = 0; n = runde(false); folge.push(n.length === 1 ? LB.extras.nach(n[0]).art : '?' + n.length); }
        pruef('zuerst von jeder Sorte eines', folge.join() === 'hut,bewegung,effekt,hintergrund,hupe,sticker,jubel', folge.join());
        S.zaehler.leseRunden = 0; pruef('Runde mit neuem Teil: kein Extra dazu', runde(true).length === 0);
        /* Erfolge */
        S.zaehler.leseRunden = 9; LB.extras.neuIn('show'); n = runde(false); pruef('10. Einsatz: Erfolg Feuer, sonst nichts', n.join() === 'effekt-feuer', n.join());
        S.zaehler.leseRunden = 10; S.kampagne.gebiet = 2; n = runde(false); pruef('zwei Gebiete geschafft: alles davon sofort in einer Runde', n.slice().sort().join() === 'effekt-maeuse,hinter-hoehle,hinter-werkstatt', n.join());
        X().zeig = ['hinter-werkstatt', 'hinter-hoehle', 'effekt-maeuse']; LB.app.zeige('ergebnis', {}); await warte(900); k = qa('.eg-karte').filter(function (y) { return /Fledermäuse/.test(y.textContent); })[0];
        pruef('Abschluss: das letzte als Karte, dazu die Zahl der übrigen', k && /und 2 mehr/.test(k.textContent), k && k.textContent);

        /* Ein Spielstand mit vollen Balken, fuer die es nie etwas gab (Fassungen bis 0.7.0: eins je Runde) */
        leer(); S.zaehler.leseRunden = 26; S.zaehler.lesemomente = 130; S.teileGebaut = 9; S.kampagne = { gebiet: 3, mission: 2 };
        LB.app.zeige('hangar'); n = V.filter(function (v) { return v.ziel && LB.show.erreicht(v); });
        pruef('alter Spielstand: schon im Hangar gehört ihm alles Erreichte (' + n.length + ')', n.length >= 14 && n.every(function (v) { return X().besitz.indexOf(v.id) >= 0; }), X().besitz.length);
        pruef('und der Knopf Bauen zeigt es', q('.bau .neu') && parseInt(q('.bau .neu').textContent, 10) === n.length, q('.bau .neu') && q('.bau .neu').textContent);
        LB.app.zeige('werkstatt'); tippe(qa('.reiter').filter(function (r) { return /Show/.test(r.textContent); })[0]);
        k = ['bewegung', 'effekt', 'hintergrund'].map(function (a) { tippe(q('[data-sorte="' + a + '"]')); return qa('.ex-ziel').length; });
        pruef('drei Sorten zur Wahl, je Sorte Ziele: ' + k.join(), k.every(function (y) { return y > 8; }));
        ['bewegung', 'hintergrund', 'effekt'].forEach(function (a) { tippe(q('[data-sorte="' + a + '"]')); pruef(a + ': kein voller Balken mehr grau', qa('.ex-ziel').every(function (y) { return !LB.show.erreicht(LB.extras.nach(y.dataset.ziel)) && y.querySelector('.ex-balken i').style.width !== '100%'; })); });
        folge = qa('.ex-ziel.ex-k-effekt').map(function (y) { var f = LB.show.fort(LB.extras.nach(y.dataset.ziel)); return f.ist / f.soll; });
        pruef('was am nächsten dran ist, steht vorn', folge.length > 5 && folge.every(function (y, j) { return !j || y <= folge[j - 1]; }), folge.join(' '));
        tippe(q('[data-sorte="hintergrund"]')); k = q('[data-extra="hinter-hoehle"]'); tippe(k); pruef('Hintergrund antippen: hängt', X().hintergrund === 'hinter-hoehle' && !!q('.wk-robot > .hi'));
        tippe(q('[data-sorte="effekt"]')); k = q('[data-extra="effekt-feuer"]'); tippe(k); pruef('Effekt antippen: ist an', X().effekt === 'effekt-feuer' && !!q('.wk-fig .ef'));
        S.teileGebaut = 15; tippe(q('[data-ziel="effekt-raketen"]')); pruef('in der Werkstatt gerade erreicht: antippen gibt es frei', X().besitz.indexOf('effekt-raketen') >= 0 && !q('[data-ziel="effekt-raketen"]'));
        leer(); LB.app.zeige('hangar'); leer(); S.kampagne = { gebiet: 0, mission: 0 };
        ziele = V.filter(function (v) { return v.ziel; }); zufall = [];
        S.zaehler.leseRunden = 0; S.teilRunde = 0; for (i = 0; i < 400; i++) { S.zaehler.leseRunden = 1; id = LB.extras.naechstes(); x = id && LB.extras.nach(id); if (x && x.ziel) { zufall.push(id); } }
        pruef('Erfolge kommen nie per Zufall (' + ziele.length + ' Stück)', !zufall.length && ziele.length >= 60, zufall.slice(0, 3).join());
        for (i = 0; i < 900 && LB.extras.naechstes(); i++) { LB.extras.gib(LB.extras.naechstes()); }
        S.zaehler.leseRunden = 230; S.zaehler.lesemomente = 2100; S.teileGebaut = 60; S.kampagne.gebiet = 15;
        LB.inhalt.WOERTER.slice(0, 190).forEach(function (w) { X().album[w.id] = { n: 1, erst: 1 }; });
        LB.extras.neuIn('show');
        pruef('am Ende ist alles erreichbar (' + X().besitz.length + ')', X().besitz.length === V.length);
        n = V.length; pruef('ohne neue Extras geht die Runde trotzdem zu Ende', runde(false).length === 0);

        /* am Roboter und im Hangar */
        LB.extras.trage('effekt', 'effekt-feuer'); LB.extras.trage('hintergrund', 'hinter-dino');
        LB.app.zeige('hangar'); await warte(60);
        pruef('Hangar: Hintergrund und Effekt sind da', !!q('.hangar > .hi') && qa('.hg-robot .ef').length === 2 && getComputedStyle(q('.hg-robot .ef')).display !== 'none');
        LB.extras.trage('effekt', null); LB.extras.trage('hintergrund', null); LB.app.zeige('hangar'); await warte(60);
        pruef('abgelegt: beides wieder weg', !q('.hi') && !q('.hg-robot .ef'));
        svg = q('.hg-robot svg'); n = svg.getAttribute('class'); tippe(q('.hg-robot')); k = svg.getAttribute('class');
        pruef('Antippen: der Roboter macht ein Kunststück (' + k + ')', /rb-m-/.test(k));
        await warte(3000); pruef('danach steht er wieder wie vorher', svg.getAttribute('class') === n);
        S.zaehler.leseRunden = 0; S.zaehler.lesemomente = 0; S.teileGebaut = 0; X().album = {}; S.kampagne = { gebiet: 0, mission: 0 };
        leer(); LB.app.zeige('hangar'); tippe(q('.hg-robot')); pruef('ohne Kunststück: ein Hüpfer', /rb-m-huepf/.test(q('.hg-robot svg').getAttribute('class')));

        /* "Neu" in der Werkstatt */
        LB.app.zeige('hangar'); pruef('nichts Neues: keine Marke am Knopf Bauen', !q('.bau .neu'));
        S.neu = [S.besitz.filter(function (y) { return LB.robot.teil(y).platz === 'arme'; })[0], S.besitz.filter(function (y) { return LB.robot.teil(y).platz === 'fuesse'; })[0]];
        LB.extras.gib('effekt-funken'); LB.extras.gib('hut-topf');
        LB.app.zeige('hangar'); pruef('Bauen zeigt die Zahl', q('.bau .neu') && q('.bau .neu').textContent === '4 neu', q('.bau .neu') && q('.bau .neu').textContent);
        LB.app.zeige('werkstatt');
        pruef('Werkstatt beginnt beim Neuen (Arme)', q('.reiter.an').dataset.platz === 'arme' && qa('.wk-liste .karte')[0].classList.contains('frisch'));
        pruef('vier Reiter tragen eine Zahl', qa('.reiter .zahl').length === 4, qa('.reiter .zahl').length);
        tippe(qa('.wk-liste .karte')[0]); pruef('angetippt: Marke weg', qa('.reiter .zahl').length === 3 && !q('.wk-liste .frisch'));
        tippe(qa('.reiter').filter(function (r) { return /Show/.test(r.textContent); })[0]);
        k = q('.wk-liste .frisch'); pruef('Reiter Show: der neue Effekt leuchtet', k && k.dataset.extra === 'effekt-funken');
        tippe(k); pruef('angetippt: eingeschaltet, Marke weg', X().effekt === 'effekt-funken' && !q('.wk-liste .frisch') && !!q('.wk-fig .ef'));
        k = q('[data-ziel="effekt-strahlen"]'); pruef('Erfolge zeigen, wie weit es ist', k && /100/.test(k.textContent)); S.zaehler.leseRunden = 97; tippe(k);
        pruef('angetippt: „Noch 3 Einsätze!“', q('.fx-blase') && /Noch 3 Einsätze!/.test(q('.fx-blase').textContent), q('.fx-blase') && q('.fx-blase').textContent);
        for (i = 0; i < 4; i++) { LB.app.zeige('hangar'); LB.app.zeige('werkstatt'); }
        pruef('nach drei Besuchen gilt ein Teil als gesehen', S.neu.length === 0, S.neu.join());
        pruef('ein nie angeschautes Extra bleibt neu', !!X().frisch['hut-topf']);

        /* Merken */
        LB.extras.gib('hinter-meer'); LB.extras.trage('hintergrund', 'hinter-meer'); LB.extras.merke(0); LB.extras.trage('hintergrund', null); LB.extras.trage('effekt', null); LB.extras.hole(0);
        pruef('Merken behält Effekt und Hintergrund', X().hintergrund === 'hinter-meer' && X().effekt === 'effekt-funken');

        /* Abschluss-Bildschirm */
        S.bauplan = S.bauplan || { id: LB.belohnung.fehlend()[0], fort: 0, bedarf: 5 };
        for (i = 0; i < 3; i++) {
            id = ['trick-kreisel', 'effekt-blasen', 'hinter-stadt'][i]; LB.extras.gib(id); X().zeig = [id]; LB.app.zeige('ergebnis', {}); await warte(1500);
            k = qa('.eg-karte').filter(function (e) { return e.textContent.indexOf(LB.extras.nach(id).n) >= 0; })[0];
            if (!pruef('Abschluss zeigt „' + LB.extras.nach(id).n + '“', !!k)) { continue; }
            tippe(k); await warte(80);
            pruef('Antippen wirkt', i === 0 ? /rb-m-kreisel/.test(q('.eg-rob svg').getAttribute('class')) : X()[LB.extras.nach(id).art] === id);
        }
        /* Buehne: nach den Posen die Kunststuecke */
        LB.app.zeige('zeigen'); n = 0; for (i = 0; i < 8; i++) { tippe(q('.zg-fig')); } pruef('Bühne: nach den Posen kommt ein Kunststück', /rb-m-(?!huepf)/.test(q('.zg-fig svg').getAttribute('class')), q('.zg-fig svg').getAttribute('class'));
        /* Zahl der Zellen */
        n = [0, 1, 4, 12].map(function (t) { S.teileGebaut = t; return LB.belohnung.bedarf(); }); pruef('Zellen je Teil: 3, 5, 8, 10', n.join() === '3,5,8,10', n.join());
        pruef('keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog('ZU ENDE');
    }
    function raster(html, sp, h) { document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;z-index:999;background:#223;display:grid;grid-template-columns:repeat(' + sp + ',1fr);gap:6px;padding:6px;overflow:hidden;color:#fff;font:700 15px sans-serif">' + html.map(function (x) { return '<div style="height:' + h + 'px;overflow:hidden;position:relative">' + x + '</div>'; }).join('') + '</div>'); }
    function ohneRobo(art, sp, h) { var von = parseInt(P.get('von') || '0', 10); return function () { raster(LB.extras.VORRAT.filter(function (x) { return x.art === art; }).slice(von, von + sp * Math.floor(820 / h)).map(function (x) { var ex = {}; ex[art] = x.id; return '<div class="ex-vor" style="height:' + (h - 14) + 'px;margin:14px auto 0">' + LB.robot.svg({ teile: LB.stand.robot.teile, farben: LB.stand.robot.farben, extras: ex }).replace('viewBox="-200 -260 400 530"', art === 'hut' ? 'viewBox="-90 -300 180 230"' : 'viewBox="-45 14 90 100"') + '</div><b style="position:absolute;left:4px;top:2px">' + x.n + '</b>'; }), sp, h); }; }
    var BILD = {
        farben: function () { var F = LB.robot.FARBEN; LB.stand.robot.farben.c1 = F[parseInt(P.get('c1') || '24', 10)][0]; LB.stand.robot.farben.c2 = F[parseInt(P.get('c2') || '25', 10)][0]; LB.app.zeige('werkstatt'); tippe(q('[data-farbe]')); },
        lacke: function () { raster(LB.robot.FARBEN.slice(24).map(function (f) { return '<div style="height:180px">' + LB.robot.svg({ teile: LB.stand.robot.teile, farben: { c1: f[0], c2: '#eceff4', c3: '#29e6ff' } }).replace('<svg ', '<svg height="180" ') + '</div><b style="position:absolute;left:4px;top:2px">' + f[1] + '</b>'; }), 12, 200); },
        huete: ohneRobo('hut', 8, 200), sticker: ohneRobo('sticker', 8, 200),
        szenen: function () { var von = parseInt(P.get('von') || '0', 10); raster(LB.show.HINTER.slice(von, von + 16).map(function (h) { return LB.show.szene('hinter-' + h[0]) + '<b style="position:absolute;left:4px;top:2px">' + h[1] + '</b>'; }), 4, 200); },
        effekte: function () { var von = parseInt(P.get('von') || '0', 10); raster(LB.show.EFFEKTE.slice(von, von + 12).map(function (e) { return '<div class="ex-vor" style="height:240px;margin:0 auto">' + LB.robot.svg({ teile: LB.stand.robot.teile, farben: LB.stand.robot.farben, extras: { effekt: 'effekt-' + e[0] } }) + '</div><b style="position:absolute;left:4px;top:2px">' + e[1] + '</b>'; }), 4, 262); },
        tricks: function () { var von = parseInt(P.get('von') || '0', 10); raster(LB.show.TRICKS.slice(von, von + 15).map(function (t) { return '<div class="zg-fig" style="position:static;height:200px;width:150px;margin:20px auto 0">' + LB.robot.svg(LB.stand.robot) + '</div><b style="position:absolute;left:4px;top:2px">' + t[1] + '</b>'; }), 5, 262);
            qa('.zg-fig svg').forEach(function (s, i) { s.setAttribute('class', 'rb rb-m-' + LB.show.TRICKS[von + i][0]); });      /* mitten in der Bewegung angehalten: &t=Millisekunden */
            setTimeout(function () { document.getAnimations().forEach(function (a) { a.pause(); a.currentTime = parseInt(P.get('t') || '900', 10); }); }, 200); },
        werk: function () { LB.stand.neu = LB.stand.besitz.slice(3, 5).concat(LB.stand.besitz.slice(40, 43)); LB.stand.neuBlick = {}; LB.extras.gib('effekt-feuer'); LB.extras.trage('effekt', 'effekt-feuer'); LB.extras.gib('hinter-meer'); LB.extras.trage('hintergrund', 'hinter-meer'); LB.app.zeige('werkstatt'); },
        reiter: function () { leer(); ['trick-kreisel', 'trick-karate', 'effekt-ringe', 'effekt-blasen', 'hinter-stadt', 'hinter-meer'].forEach(function (id) { LB.extras.gib(id); }); LB.extras.trage('effekt', 'effekt-ringe'); LB.app.zeige('werkstatt'); }
    };
    window.addEventListener('load', function () { setTimeout(function () {
        var b = P.get('bild'), m;
        LB.app.ohneZwischen = !!b;
        if (b && BILD[b]) { return BILD[b](); }
        if (b) { m = b.split('-'); LB.stand.extras = null; LB.stand.neu = []; LB.extras.gib('hinter-' + m[1]); LB.extras.trage('hintergrund', 'hinter-' + m[1]); if (m[2]) { LB.extras.gib('effekt-' + m[2]); LB.extras.trage('effekt', 'effekt-' + m[2]); }
            if (m[0] === 'hangar') { LB.app.zeige('hangar'); } else { LB.extras.stand().zeig = ['hinter-' + m[1]]; LB.app.zeige('ergebnis', {}); } return; }
        test().catch(function (e) { LB.testlog('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); });
    }, 700); });
})();
