/* Elternbereich: Buchstaben freigeben, Einstellungen, Auswertung, Sicherung. Alles wird im Spielstand gespeichert.
   Die Rechenfrage ist nur eine Bedienhuerde fuer das Kind, kein Schutz. */
(function () {
    'use strict';
    var LB = window.LB;

    /* Weitere Reiter melden andere Dateien an: LB.eltern.reiter({ id, n, mal(inhaltElement, neuMalen) }) */
    var zusatz = [];
    LB.eltern = { reiter: function (r) { zusatz.push(r); } };

    LB.app.registriere('eltern', function (B, daten) {
        var S = LB.stand, reiter = daten.erst ? 'buchstaben' : 'auswertung', fokusModus = false, zeitraum = 365;

        function tor() {
            var a = 6 + LB.ganz(4), b = 6 + LB.ganz(4);
            B.innerHTML = '<div class="el-tor"><h2>Für Eltern</h2><p>Was ist ' + a + ' × ' + b + '?</p>' +
                '<input type="number" inputmode="numeric" class="el-zahl" autocomplete="off"><div class="reihe">' +
                '<button class="el-knopf" data-ab="1">Zurück</button><button class="el-knopf haupt" data-ok="1">Weiter</button></div></div>';
            var ein = LB.q('.el-zahl', B);
            function pruef() { if (parseInt(ein.value, 10) === a * b) { rahmen(); } else { ein.value = ''; LB.fx.ruettel(ein); } }
            B.onclick = function (e) {
                if (e.target.closest('[data-ok]')) { pruef(); }
                if (e.target.closest('[data-ab]')) { LB.app.zeige('hangar'); }
            };
            ein.onkeydown = function (e) { if (e.key === 'Enter') { pruef(); } };
        }

        function rahmen() {
            B.onclick = null;
            B.innerHTML = '<div class="eltern"><div class="el-kopf"><b>Elternbereich</b><div class="el-reiter">' +
                [['buchstaben', 'Buchstaben'], ['einstellungen', 'Einstellungen'], ['auswertung', 'Auswertung']].concat(zusatz.map(function (z) { return [z.id, z.n]; })).concat([['sicherung', 'Sicherung']]).map(function (r) {
                    return '<button data-reiter="' + r[0] + '">' + r[1] + '</button>';
                }).join('') + '</div><button class="el-knopf haupt" data-fertig="1">' + (daten.erst ? 'Fertig – zum Spiel' : 'Zurück zum Spiel') + '</button></div>' +
                '<div class="el-inhalt"></div></div>';
            B.addEventListener('click', klick);
            B.addEventListener('change', aenderung);
            mal();
        }
        function inhalt() { return LB.q('.el-inhalt', B); }
        function mal() {
            LB.qa('.el-reiter button', B).forEach(function (b) { b.classList.toggle('an', b.dataset.reiter === reiter); });
            var eigen = zusatz.filter(function (z) { return z.id === reiter; })[0];
            if (eigen) { inhalt().innerHTML = ''; return eigen.mal(inhalt(), mal); }
            ({ buchstaben: malBuchstaben, einstellungen: malEinstellungen, auswertung: malAuswertung, sicherung: malSicherung })[reiter]();
        }

        /* ---------- Buchstaben ---------- */
        function malBuchstaben() {
            var bek = {}, w, sil, m;
            S.grapheme.bekannt.forEach(function (g) { bek[g] = 1; });
            w = LB.inhalt.woerter(S.grapheme.bekannt); sil = LB.inhalt.silben(S.grapheme.bekannt); m = LB.lernen.moeglich();
            inhalt().innerHTML =
                (daten.erst ? '<p class="el-info"><b>Einmal einrichten:</b> Welche Buchstaben sind sicher bekannt? Maßgeblich ist die Fibel. Das lässt sich jederzeit hier ändern und wird im Spielstand gespeichert.</p>' : '') +
                '<p>Das Spiel zeigt nur Texte, die sich aus den markierten Zeichen bilden lassen. Groß- und Kleinbuchstabe gelten zusammen.</p>' +
                '<div class="reihe"><button class="el-knopf" data-alle="1">Alle</button><button class="el-knopf" data-keine="1">Keine</button>' +
                '<button class="el-knopf' + (fokusModus ? ' haupt' : '') + '" data-fokus="1">' + (fokusModus ? 'Fokus wählen: an' : 'Fokus wählen') + '</button></div>' +
                '<p class="el-klein">Fokus = Zeichen, die besonders oft drankommen sollen (mit ★). „Fokus wählen“ einschalten und bekannte Zeichen antippen. Schwache Zeichen stehen in der Auswertung unter „Lernstand“.</p>' +
                LB.inhalt.GRUPPEN.map(function (g) {
                    return '<h3>' + g.n + '</h3><div class="el-zeichen">' + g.z.map(function (z) {
                        var lang = LB.inhalt.NAME[z];
                        return '<button class="zeichen' + (bek[z] ? ' an' : '') + (lang ? ' lang' : '') + (S.grapheme.fokus.indexOf(z) >= 0 ? ' fokus' : '') + '" data-z="' + z + '">' +
                            (lang ? LB.esc(lang) : (z.length === 1 && z !== 'ß' ? z.toUpperCase() + ' ' + z : z)) + (S.grapheme.fokus.indexOf(z) >= 0 ? ' ★' : '') + '</button>';
                    }).join('') + '</div>';
                }).join('') +
                '<div class="el-kasten"><b>Damit lesbar:</b> ' + w.length + ' von ' + LB.inhalt.WOERTER.length + ' Wörtern, ' + sil.length + ' Silben.<br><b>Stufen im Spiel:</b> ' +
                (m.length ? m.map(function (x) { return LB.lernen.STUFENNAME[x]; }).join(', ') : 'noch keine – mindestens drei Buchstaben wählen') +
                '<br><b>Beispiele:</b> ' + (w.slice(0, 24).map(function (x) { return LB.esc(x.text); }).join(', ') || '–') + '</div>';
        }

        /* ---------- Einstellungen ---------- */
        function wahl(key, werte, zahl) {
            return '<select data-set="' + key + '"' + (zahl ? ' data-zahl="1"' : '') + '>' + werte.map(function (w) {
                return '<option value="' + w[0] + '"' + (String(S.einstellungen[key]) === String(w[0]) ? ' selected' : '') + '>' + w[1] + '</option>';
            }).join('') + '</select>';
        }
        function schalter(key, text) {
            return '<label class="el-zeile"><span>' + text + '</span><input type="checkbox" data-set="' + key + '"' + (S.einstellungen[key] ? ' checked' : '') + '></label>';
        }
        /* Stimme: alle deutschen Stimmen, die das Geraet anbietet (beste zuerst), mit Hoerprobe */
        function stimmeHtml() {
            var alle = LB.ton.stimmen(), jetzt = LB.ton.stimmeJetzt(), E = S.einstellungen;
            if (!alle.length) { return '<p class="el-klein">Auf diesem Gerät wurde keine deutsche Stimme gefunden – Piko bleibt stumm, die Texte stehen trotzdem da.</p>'; }
            function auswahl(key, werte) {
                return '<select data-set="' + key + '" data-komma="1">' + werte.map(function (w) {
                    return '<option value="' + w[0] + '"' + (Number(E[key] || w[2]) === w[0] ? ' selected' : '') + '>' + w[1] + '</option>';
                }).join('') + '</select>';
            }
            return '<h3>Pikos Stimme</h3>' +
                '<label class="el-zeile"><span>Stimme (' + alle.length + ' deutsche auf diesem Gerät; oben stehen die besseren)</span><select data-set="stimme">' +
                '<option value="">automatisch: ' + LB.esc(alle[0].name) + '</option>' + alle.map(function (v) {
                    return '<option value="' + LB.esc(v.voiceURI) + '"' + (E.stimme === v.voiceURI ? ' selected' : '') + '>' + LB.esc(v.name) + (v.localService ? '' : ' (braucht Internet)') + '</option>';
                }).join('') + '</select></label>' +
                '<label class="el-zeile"><span>Sprechtempo</span>' + auswahl('stimmTempo', [[0.8, 'langsam', 0.95], [0.95, 'normal', 0.95], [1.1, 'flott', 0.95]]) + '</label>' +
                '<label class="el-zeile"><span>Stimmlage</span>' + auswahl('stimmHoehe', [[0.85, 'tief', 1], [1, 'natürlich', 1], [1.25, 'hell (Roboter)', 1]]) + '</label>' +
                '<div class="reihe"><button class="el-knopf" data-probe="1">Probe hören</button></div>' +
                '<p class="el-klein">Jetzt spricht: ' + LB.esc(jetzt ? jetzt.name : '–') + '. Bessere Stimmen lassen sich in den Einstellungen des iPads laden (dort nach „Stimmen“ suchen); danach erscheinen sie hier in der Liste. ' +
                'Am natürlichsten klingt echtes Lob: Reiter „Stimmen“.</p>';
        }
        function malEinstellungen() {
            inhalt().innerHTML =
                '<label class="el-zeile"><span>Name des Kindes (bleibt auf diesem Gerät, wird nie übertragen)</span><input type="text" data-name="1" maxlength="20" value="' + LB.esc(S.name) + '"></label>' +
                '<h3>Lesen</h3>' +
                '<label class="el-zeile"><span>Stufe</span>' + wahl('lesestufe', [['auto', 'automatisch (empfohlen)'], ['buchstabe', 'nur Buchstaben'], ['silbe', 'nur Silben'], ['wort', 'nur Wörter']]) + '</label>' +
                '<label class="el-zeile"><span>Lesemomente je Runde</span>' + wahl('runde', [[3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8']], true) + '</label>' +
                '<label class="el-zeile"><span>Schriftgröße</span>' + wahl('schrift', [[0, 'kleiner'], [1, 'normal'], [2, 'größer']], true) + '</label>' +
                '<h3>Wenn lange nichts passiert</h3>' +
                '<label class="el-zeile"><span>Piko wiederholt die Anleitung nach</span>' + wahl('wiederholNach', [[0, 'nie'], [8, '8 Sekunden'], [12, '12 Sekunden'], [20, '20 Sekunden'], [30, '30 Sekunden']], true) + '</label>' +
                '<label class="el-zeile"><span>Piko zeigt die Lösung nach (wird in der Auswertung als Hilfe gezählt)</span>' + wahl('hilfeNach', [[0, 'nie'], [20, '20 Sekunden'], [30, '30 Sekunden'], [45, '45 Sekunden'], [60, '60 Sekunden']], true) + '</label>' +
                '<h3>Spaß-Spiele</h3>' +
                '<label class="el-zeile"><span>Akkus je Lese-Runde (ein Akku = eine Runde Spaß-Spiel)</span>' + wahl('akkuJeRunde', [[1, '1'], [2, '2']], true) + '</label>' +
                '<label class="el-zeile"><span>Höchstens gespeicherte Akkus</span>' + wahl('akkuMax', [[1, '1'], [2, '2'], [3, '3'], [5, '5']], true) + '</label>' +
                '<h3>Ton und Bild</h3>' + schalter('ton', 'Geräusche') + schalter('sprache', 'Piko spricht (Stimme des Geräts)') + schalter('effekte', 'Funken, Konfetti, Rütteln') +
                stimmeHtml();
        }

        /* ---------- Auswertung ---------- */
        /* Zahlen des Familien-Moduls (Funk, Gutscheine, Schatzsuche, Stimmen), falls es geladen ist */
        function familie(ev) {
            try { return LB.familie && LB.familie.auswertungHtml ? '<h2>Familie</h2>' + LB.familie.auswertungHtml(LB.familie.auswertung(ev)) : ''; } catch (e) { return ''; }
        }
        function malAuswertung() {
            inhalt().innerHTML = '<p>Rechne …</p>';
            LB.speicher.ereignisse().then(function (ev) {
                if (reiter !== 'auswertung') { return; }
                var r = LB.statistik.rechne(ev, S, zeitraum);
                inhalt().innerHTML =
                    '<p class="el-klein">Gemessen wird, was getippt wurde – nicht, ob laut gelesen wurde. „Erster Griff“ = ohne Fehlgriff und ohne Hilfe gelöst. Die Daten bleiben unbegrenzt auf dem Gerät.</p>' +
                    '<div class="reihe"><b>Zeitraum:</b>' + [[7, '7 Tage'], [30, '30 Tage'], [90, '3 Monate'], [365, '1 Jahr'], [0, 'alles']].map(function (z) {
                        return '<button class="el-knopf' + (zeitraum === z[0] ? ' haupt' : '') + '" data-zeit="' + z[0] + '">' + z[1] + '</button>';
                    }).join('') + '</div>' +
                    '<div class="reihe"><button class="el-knopf haupt" data-bericht="1">Bericht für die Weiterentwicklung (Datei, ohne Namen)</button>' +
                    '<button class="el-knopf" data-kopie="1">Kurzbericht kopieren</button></div><div class="el-meldung"></div>' + LB.statistik.html(r) + familie(ev);
            });
        }

        /* ---------- Sicherung ---------- */
        function malSicherung() {
            var sw = ('serviceWorker' in navigator) && navigator.serviceWorker.controller;
            var alsApp = !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
            inhalt().innerHTML =
                '<p>Der Spielstand liegt nur auf diesem Gerät, im Speicher dieser App. Wer die Websitedaten löscht, löscht ihn. Deshalb ab und zu sichern.</p>' +
                '<div class="reihe"><button class="el-knopf haupt" data-export="1">Spielstand sichern (Datei)</button>' +
                '<label class="el-knopf">Spielstand laden<input type="file" accept="application/json,.json" data-import="1" hidden></label></div>' +
                '<div class="el-meldung"></div>' +
                '<div class="el-kasten"><b>Letzte Sicherung:</b> ' + (S.sicherung.zuletzt ? new Date(S.sicherung.zuletzt).toLocaleString('de-DE') : 'noch nie') +
                '<br><b>Als App vom Home-Bildschirm geöffnet:</b> ' + (alsApp ? 'ja' : 'nein – bitte über „Zum Home-Bildschirm“ installieren, sonst kann Safari die Daten nach einiger Zeit löschen') +
                '<br><b>Offline bereit:</b> ' + (sw ? 'ja' : (location.protocol === 'file:' ? 'nicht möglich (als Datei geöffnet)' : 'noch nicht – einmal mit Internet öffnen und neu starten')) +
                '<br><b>Speicher:</b> ' + (LB.speicher.ohneDb() ? 'NICHT verfügbar – nichts wird gespeichert!' : 'in Ordnung') +
                '<br><b>Fassung:</b> ' + LB.VERSION + ' · Teile im Baukasten: ' + Object.keys(LB.robot.alle).length +
                (LB.fehler.length ? '<br><b>Programmfehler in dieser Sitzung:</b> ' + LB.esc(LB.fehler.slice(-5).join(' | ')) : '') + '</div>' +
                '<h3>Alles löschen</h3><p>Löscht Spielstand und Auswertung. Vorher sichern. Zum Bestätigen LÖSCHEN eintippen.</p>' +
                '<div class="reihe"><input type="text" class="el-loesch" autocomplete="off"><button class="el-knopf rot" data-loesch="1">Alles löschen</button></div>';
        }
        function meldung(t) { var m = LB.q('.el-meldung', B); if (m) { m.textContent = t; } }

        function klick(e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.dataset.reiter) { reiter = k.dataset.reiter; return mal(); }
            if (k.dataset.fertig) {
                if (!S.grapheme.eingerichtet) { S.grapheme.eingerichtet = true; }
                LB.speicher.ereignis('grapheme', { bekannt: S.grapheme.bekannt.slice(), woerter: LB.inhalt.woerter(S.grapheme.bekannt).length });
                LB.speicher.sichern(true); LB.app.schriftSetzen();
                return LB.app.zeige('hangar');
            }
            if (k.dataset.z) {
                var z = k.dataset.z, i = S.grapheme.bekannt.indexOf(z), fi = S.grapheme.fokus.indexOf(z);
                if (fokusModus) {
                    if (i < 0) { return LB.fx.ruettel(k); }                  /* Fokus nur auf bekannte Zeichen */
                    if (fi >= 0) { S.grapheme.fokus.splice(fi, 1); } else { S.grapheme.fokus.push(z); }
                    LB.speicher.ereignis('fokus', { zeichen: S.grapheme.fokus.slice() });
                } else if (i >= 0) { S.grapheme.bekannt.splice(i, 1); if (fi >= 0) { S.grapheme.fokus.splice(fi, 1); } } else { S.grapheme.bekannt.push(z); }
                LB.speicher.sichern(); return malBuchstaben();
            }
            if (k.dataset.fokus) { fokusModus = !fokusModus; return malBuchstaben(); }
            if (k.dataset.alle) { S.grapheme.bekannt = LB.inhalt.alleZeichen(); LB.speicher.sichern(); return malBuchstaben(); }
            if (k.dataset.keine) { S.grapheme.bekannt = []; LB.speicher.sichern(); return malBuchstaben(); }
            if (k.dataset.probe) { return LB.ton.sprich('Hallo! Ich bin Piko. Dein Roboter wartet auf dich!'); }
            if (k.dataset.zeit) { zeitraum = parseInt(k.dataset.zeit, 10); return malAuswertung(); }
            if (k.dataset.fokusvorschlag) {
                S.grapheme.fokus = k.dataset.fokusvorschlag.split(',').filter(function (g) { return S.grapheme.bekannt.indexOf(g) >= 0; });
                LB.speicher.ereignis('fokus', { zeichen: S.grapheme.fokus.slice(), woher: 'vorschlag' }); LB.speicher.sichern();
                return malAuswertung();
            }
            if (k.dataset.bericht) {
                return LB.speicher.exportiere(false).then(function (x) {
                    x.art = 'lesebot-bericht'; x.auswertung = LB.statistik.rechne(x.ereignisse, S, 0); x.auswertung90 = LB.statistik.rechne(x.ereignisse, S, 90);
                    return LB.speicher.gibDatei('lesebot-bericht-' + LB.tag() + '.json', JSON.stringify(x));
                }).then(function () { meldung('Bericht erstellt. Die Datei in den Ordner „privat“ des Projekts legen.'); });
            }
            if (k.dataset.kopie) {
                return LB.speicher.ereignisse().then(function (ev) {
                    var t = LB.statistik.text(LB.statistik.rechne(ev, S));
                    if (navigator.clipboard && navigator.clipboard.writeText) { return navigator.clipboard.writeText(t).then(function () { meldung('Kopiert.'); }, function () { meldung(t); }); }
                    meldung(t);
                });
            }
            if (k.dataset.export) {
                return LB.speicher.exportiere(true).then(function (x) {
                    S.sicherung.zuletzt = LB.jetzt(); LB.speicher.sichern();
                    return LB.speicher.gibDatei('lesebot-spielstand-' + LB.tag() + '.json', JSON.stringify(x));
                }).then(function () { malSicherung(); meldung('Sicherung erstellt. Diese Datei enthält den Namen – nicht veröffentlichen.'); });
            }
            if (k.dataset.loesch) {
                if (LB.q('.el-loesch', B).value.trim() !== 'LÖSCHEN') { return LB.fx.ruettel(LB.q('.el-loesch', B)); }
                return LB.speicher.allesLoeschen().then(function () { location.reload(); });
            }
        }
        function aenderung(e) {
            var t = e.target;
            if (t.dataset.set) {
                var v = t.type === 'checkbox' ? t.checked : (t.dataset.komma ? parseFloat(t.value) : (t.dataset.zahl ? parseInt(t.value, 10) : t.value));
                S.einstellungen[t.dataset.set] = v;
                if (S.akku > S.einstellungen.akkuMax) { S.akku = S.einstellungen.akkuMax; }
                LB.speicher.ereignis('einstellung', { was: t.dataset.set, wert: v });
                LB.app.schriftSetzen();
                return;
            }
            if (t.dataset.name) { S.name = t.value.trim().slice(0, 20); LB.speicher.sichern(); return; }
            if (t.dataset.import) {
                var f = t.files && t.files[0]; if (!f) { return; }
                if (f.size > 20 * 1024 * 1024) { return meldung('Die Datei ist zu groß.'); }
                var rd = new FileReader();
                rd.onload = function () {
                    var o; try { o = JSON.parse(rd.result); } catch (x) { return meldung('Die Datei ist kein gültiger Spielstand.'); }
                    LB.speicher.importiere(o).then(function () { location.reload(); }, function (err) { meldung(err.message); });
                };
                rd.readAsText(f);
            }
        }

        if (daten.test && daten.id) { reiter = daten.id; }
        if (daten.erst || daten.test) { rahmen(); } else { tor(); }
        return null;
    });
})();
