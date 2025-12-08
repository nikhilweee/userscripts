
// ==UserScript==
// @name        Thistle Meal Segregator
// @namespace   nikhilweee
// @match       https://www.thistle.co/*
// @grant       none
// @version     1.0
// @author      nikhilweee
// @description Categorize meals on Thistle.co
// @icon        https://www.thistle.co/favicon.ico
// ==/UserScript==

(function () {
    'use strict';

    function segregateMeals() {
        const mealsHeader = document.querySelector('h2#meals');
        if (!mealsHeader) return;

        const mealsContainer = document.querySelector('div[data-testid="meal-delivery-items"]');
        if (!mealsContainer) return;

        if (document.getElementById('breakfast-section')) return;

        const classesHeader = mealsHeader.className;
        const classesContainer = mealsContainer.className;

        const categories = ['Breakfast', 'Lunch', 'Dinner'];
        const newSections = {};

        categories.forEach(cat => {
            const header = document.createElement('h2');
            header.innerText = cat;
            header.className = classesHeader;
            header.id = `${cat.toLowerCase()}-section`;

            const container = document.createElement('div');
            container.className = classesContainer;
            container.setAttribute('data-testid', `${cat.toLowerCase()}-delivery-items`);

            newSections[cat] = { header, container };
        });

        const cards = Array.from(mealsContainer.children);
        cards.forEach(card => {
            const typeEl = card.querySelector('[data-testid="meal-type"]');
            if (typeEl) {
                const typeText = typeEl.textContent.trim().toLowerCase();
                let targetCat = null;

                if (typeText.includes('breakfast')) targetCat = 'Breakfast';
                else if (typeText.includes('lunch')) targetCat = 'Lunch';
                else if (typeText.includes('dinner')) targetCat = 'Dinner';

                if (targetCat) {
                    newSections[targetCat].container.appendChild(card);
                }
            }
        });

        mealsHeader.style.display = 'none';
        mealsContainer.style.display = 'none';

        let referenceNode = mealsContainer;
        categories.forEach(cat => {
            const section = newSections[cat];
            if (section.container.children.length > 0) {
                referenceNode.parentNode.insertBefore(section.header, referenceNode.nextSibling);
                referenceNode.parentNode.insertBefore(section.container, section.header.nextSibling);
                referenceNode = section.container;
            }
        });
    }

    const observer = new MutationObserver((mutations) => {
        if (document.querySelector('h2#meals') && document.querySelector('div[data-testid="meal-delivery-items"]')) {
            segregateMeals();
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    segregateMeals();
})();
