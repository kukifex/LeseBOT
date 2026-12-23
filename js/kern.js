/* Kern: Namensraum LB, kleine Helfer. Klassische Skripte (kein Modul), damit die App auch per Doppelklick laeuft. */
(function () {
    'use strict';
    var LB = window.LB = window.LB || {};
    LB.VERSION = '0.6.0';

    LB.q = function (sel, wurzel) { return (wurzel || document).querySelector(sel); };
    LB.qa = function (sel, wurzel) { return Array.prototype.slice.call((wurzel || document).querySelectorAll(sel)); };

    /* Element bauen: LB.el('div', {class:'x', onclick:fn}, 'html' | [kinder]) */
    LB.el = function (tag, attrs, inhalt) {
        var e = document.createElement(tag), k;
        if (attrs) {
            for (k in attrs) {
                if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null) { continue; }
                if (k.slice(0, 2) === 'on' && typeof attrs[k] === 'function') { e.addEventListener(k.slice(2), attrs[k]); }
                else if (k === 'text') { e.textContent = attrs[k]; }
                else { e.setAttribute(k, attrs[k]); }
            }
        }
        if (typeof inhalt === 'string') { e.innerHTML = inhalt; }
        else if (inhalt && inhalt.length) { inhalt.forEach(function (c) { if (c) { e.appendChild(c); } }); }
        return e;
    };

    /* Text sicher in HTML einsetzen */
    LB.esc = function (s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    };

    /* Zufall mit Startwert (mulberry32) – gleiche Zahl, gleiche Folge */
    LB.zufall = function (seed) {
        var a = (seed >>> 0) || 1;
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    };
    LB.rnd = Math.random;
    LB.ganz = function (n, rnd) { return Math.floor((rnd || LB.rnd)() * n); };
    LB.wahl = function (arr, rnd) { return arr[LB.ganz(arr.length, rnd)]; };
    LB.misch = function (arr, rnd) {
        var a = arr.slice(), i, j, t;
        for (i = a.length - 1; i > 0; i--) { j = LB.ganz(i + 1, rnd); t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    };
    LB.klemm = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
    LB.jetzt = function () { return Date.now(); };
    LB.tag = function (t) {
        var d = new Date(t || Date.now());
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    };
    LB.id = function () { return Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); };
    LB.warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    /* Ereignisse zwischen den Teilen der App */
    var horcher = {};
    LB.an = function (name, fn) { (horcher[name] = horcher[name] || []).push(fn); };
    LB.melde = function (name, daten) {
        (horcher[name] || []).forEach(function (fn) { try { fn(daten); } catch (e) { console.error(e); } });
    };

    /* Fehler sichtbar sammeln (Test und Eltern-Bericht lesen das) */
    LB.fehler = [];
    function merke(t) {
        LB.fehler.push(t);
        if (location.protocol !== 'file:') { return; }      /* beim Entwickeln sofort sichtbar */
        var d = document.getElementById('fehlerbox');
        if (!d && document.body) {
            d = document.createElement('pre'); d.id = 'fehlerbox';
            d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;margin:0;padding:6px;background:#b00020;color:#fff;font:13px Consolas,monospace;white-space:pre-wrap';
            document.body.appendChild(d);
        }
        if (d) { d.textContent = LB.fehler.join('\n'); }
    }
    window.addEventListener('error', function (e) { merke(String(e.message) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
    window.addEventListener('unhandledrejection', function (e) { merke('Promise: ' + String(e.reason && e.reason.message || e.reason) + (e.reason && e.reason.stack ? '\n' + String(e.reason.stack).split('\n').slice(0, 3).join('\n') : '')); });
})();
