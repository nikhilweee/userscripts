// ==UserScript==
// @name        CEAC Status Autofill
// @namespace   nikhilweee
// @match       https://ceac.state.gov/ceacstattracker/status.aspx*
// @grant       GM_getValue
// @grant       GM_setValue
// @version     2.0
// @author      nikhilweee
// @description Autofill the CEAC visa status form with the last values entered
// @icon        https://ceac.state.gov/favicon.ico
// ==/UserScript==

(function () {
    'use strict';

    // Storage key -> form element id. Visa type comes first because changing it
    // reloads the page, which adds the location dropdown.
    const FIELDS = {
        visaType: 'Visa_Application_Type',
        location: 'Location_Dropdown',
        applicationId: 'Visa_Case_Number',
        passport: 'Passport_Number',
        surname: 'Surname',
    };

    function remember() {
        for (const [key, id] of Object.entries(FIELDS)) {
            const el = document.getElementById(id);
            if (!el) continue;
            // 'change' also fires before the visa type postback, so it is saved first.
            const save = () => {
                const value = el.value.trim();
                if (value) GM_setValue(key, value);
            };
            el.addEventListener('input', save);
            el.addEventListener('change', save);
        }
    }

    // Returns false if a visa type postback was started; the script runs again after it.
    function fill() {
        for (const [key, id] of Object.entries(FIELDS)) {
            const el = document.getElementById(id);
            const saved = GM_getValue(key, '');
            if (!el || !saved || el.value === saved) continue;

            if (key === 'visaType') {
                el.value = saved;
                el.dispatchEvent(new Event('change', { bubbles: true }));
                return false;
            }
            // Leave values the user or the postback already put there.
            if (el.value) continue;
            // Setting .value from code skips maxlength (the surname box takes 5 letters).
            el.value = el.maxLength > 0 ? saved.slice(0, el.maxLength) : saved;
        }
        return true;
    }

    remember();
    if (fill()) document.getElementById('Captcha')?.focus();
})();
