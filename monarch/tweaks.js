// ==UserScript==
// @name        Monarch Money Tweaks
// @namespace   nikhilweee
// @match       https://app.monarchmoney.com/*
// @match       https://app.monarch.com/*
// @grant       none
// @version     1.0
// @author      nikhilweee
// @description Tweaks for Monarch Money
// @icon        https://app.monarchmoney.com/favicon.ico
// ==/UserScript==

(function () {
    'use strict';

    function handleKeydown(e) {
        // Only active on the plan (budget) page
        if (!window.location.pathname.startsWith('/plan')) return;

        // Ignore if focus is in an input field
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (['input', 'textarea', 'select'].includes(activeTag) || document.activeElement.isContentEditable) return;

        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            // Find the left/right switcher buttons
            const buttons = document.querySelectorAll('button[class*="LeftRightSwitcher__Switch"]');

            if (buttons.length >= 2) {
                if (e.key === 'ArrowLeft') {
                    buttons[0].click();
                } else if (e.key === 'ArrowRight') {
                    buttons[1].click();
                }
            }
        }
    }

    document.addEventListener('keydown', handleKeydown);
})();
