// ==UserScript==
// @name        Instacart SI Units
// @namespace   nikhilweee
// @match       https://www.instacart.com/*
// @grant       none
// @version     1.0
// @author      nikhilweee
// @description Standardize Instacart units to SI.
// @icon        https://www.instacart.com/favicon.ico
// ==/UserScript==

(function () {
    "use strict";

    // Decimals and fractions alike: "1.5", "1/2", "1 1/2", "1-1/2".
    const QUANTITY = String.raw`(\d+(?:[\s-]*\d+\/\d+|\/\d+|\.\d+)?)`;

    // An already-appended conversion, e.g. " (0.32 km)", which makes repeat
    // passes over the same text a no-op.
    const CONVERTED = /^\s*\(\s*\d[\d.,]*\s*(?:kg|g|cm|km|m|mL|L)\s*\)/;

    // Small units stay small until they pass a thousand: "16 oz" reads in grams,
    // "5 lb" reads in kg.
    const PROMOTIONS = { g: "kg", mL: "L" };

    const SKIP_TAGS = ["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "PRE"];

    function skip(node) {
        const parent = node.parentNode;
        return !parent || SKIP_TAGS.includes(parent.tagName) || node.textContent.trim().length === 0;
    }

    function unit(imperial, factor, si) {
        // (?!\w) stops abbreviations from matching inside longer words: "mi" in
        // "min", "in" in "info".
        return { regex: new RegExp(String.raw`${QUANTITY}\s*(?:${imperial})(?!\w)`, "gi"), factor, si };
    }

    const UNITS = [
        // Mass
        unit(`pounds?|lbs?`, 0.453592, "kg"),
        unit(`ounces?|oz`, 28.3495, "g"),
        // Length
        // Bare "in" is ambiguous ("5 in stock", "2 in 1"), so it only counts when
        // no word follows it; spelled-out "inch" carries the rest.
        unit(String.raw`inch(?:es)?|in(?!\s+[a-z0-9])|"`, 2.54, "cm"),
        unit(`feet|ft|'`, 0.3048, "m"),
        unit(`miles?|mi`, 1.60934, "km"),
        // Volume
        unit(`gallons?|gal`, 3.78541, "L"),
        unit(`quarts?|qt`, 0.946353, "L"),
        // The liquid pint; produce sold by the dry pint (550.6 mL) reads ~16% low.
        // Bare "pt" is guarded like "in" above, to stay out of rewards copy.
        unit(String.raw`pints?|pt(?!\s+[a-z0-9])`, 473.176, "mL"),
        unit(String.raw`(?:fluid|fl\.?)\s*(?:ounces?|oz)`, 29.5735, "mL")
    ];

    // "1 1/2" and "1-1/2" arrive as a whole part plus a fraction, so sum the pieces.
    function parseQuantity(val) {
        return val.replace(/-/g, " ").trim().split(/\s+/).reduce((total, part) => {
            const [num, den] = part.split("/");
            return total + (den ? parseFloat(num) / parseFloat(den) : parseFloat(num));
        }, 0);
    }

    function format(value, si) {
        if (PROMOTIONS[si] && value >= 1000) {
            value /= 1000;
            si = PROMOTIONS[si];
        }
        return `(${value.toFixed(2).replace(/\.00$/, "")} ${si})`;
    }

    const SIUnits = {
        init() {
            this.observe();
            // The storefront renders client-side, so the first sweep waits for it.
            setTimeout(() => this.process(document.body), 1000);
        },

        process(root) {
            if (!root) return;

            // convertNode does the filtering, and rewriting text leaves the walk intact.
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                this.convertNode(walker.currentNode);
            }
        },

        convertNode(node) {
            if (skip(node)) return;

            let text = node.textContent;

            for (const u of UNITS) {
                text = text.replace(u.regex, (match, value, offset, string) => {
                    // Re-renders send the same text through again; skip values that
                    // already carry their conversion.
                    if (CONVERTED.test(string.slice(offset + match.length))) return match;
                    return `${match} ${format(parseQuantity(value) * u.factor, u.si)}`;
                });
            }

            if (text !== node.textContent) {
                node.textContent = text;
            }
        },

        observe() {
            const mo = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    // Rewriting a node in place drops its conversion, so watch text
                    // edits too. Re-running is idempotent, so our own writes settle.
                    if (m.type === "characterData") {
                        this.convertNode(m.target);
                        continue;
                    }
                    m.addedNodes.forEach(n => {
                        if (n.nodeType === Node.ELEMENT_NODE) {
                            this.process(n);
                        } else if (n.nodeType === Node.TEXT_NODE) {
                            this.convertNode(n);
                        }
                    });
                }
            });
            mo.observe(document.body, { childList: true, subtree: true, characterData: true });
        }
    };

    SIUnits.init();
})();
