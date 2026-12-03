window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    window.location.reload();
  }
});

document.addEventListener('DOMContentLoaded', () => {

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function revealCards(cards, baseDelay) {
        if (reduceMotion) return;
        const base = baseDelay || 0;
        cards.forEach((card, i) => {
            card.classList.remove('card-animating');
            void card.offsetWidth;
            card.style.animationDelay = (base + i * 55) + 'ms';
            card.classList.add('card-animating');
        });
    }

    const searchInput  = document.getElementById('pub-svc-search');
    const catSelect    = document.getElementById('pub-svc-category');
    const typeSelect   = document.getElementById('pub-svc-type');
    const cards        = Array.from(document.querySelectorAll('.pub-svc-card'));
    const noResults    = document.getElementById('pub-no-results');
    const svcCount     = document.getElementById('pub-svc-count');
    const pagination   = document.getElementById('pub-svc-pagination');
    const pageNumbers  = document.getElementById('pub-svc-page-numbers');
    const previousPage = document.getElementById('pub-svc-page-prev');
    const nextPage     = document.getElementById('pub-svc-page-next');
    const listTable    = document.getElementById('pub-list-table');
    const serviceGrid  = document.getElementById('pub-svc-grid');
    const viewButtons  = Array.from(document.querySelectorAll('.pub-view-button'));
    const mobileViewQuery = window.matchMedia('(max-width: 600px)');
    const viewPreferenceKey = 'skonnect-services-view';
    const servicesPerPage = 9;
    let currentPage = 1;

    function getSavedView() {
        return window.localStorage.getItem(viewPreferenceKey) === 'list' ? 'list' : 'cards';
    }

    function setServiceView(view, savePreference = false) {
        const selectedView = mobileViewQuery.matches ? 'cards' : view;
        serviceGrid?.setAttribute('data-view', selectedView);
        listTable?.classList.toggle('is-list-view', selectedView === 'list');
        viewButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.view === selectedView));
        });

        if (savePreference) window.localStorage.setItem(viewPreferenceKey, view);
    }

    setServiceView(getSavedView());
    viewButtons.forEach(button => {
        button.addEventListener('click', () => {
            const view = button.dataset.view;
            if ((view !== 'cards' && view !== 'list') || mobileViewQuery.matches) return;
            setServiceView(view, true);
        });
    });
    const syncResponsiveView = () => setServiceView(getSavedView());
    mobileViewQuery.addEventListener('change', syncResponsiveView);
    window.addEventListener('resize', syncResponsiveView);

    let isFirstLoad = true;

    function filterCards() {
        const query    = searchInput.value.toLowerCase().trim();
        const category = catSelect.value;
        const type     = typeSelect.value;
        const matchingCards = [];

        cards.forEach(card => {
            const title   = card.querySelector('.pub-card-title')?.textContent.toLowerCase()  || '';
            const desc    = card.querySelector('.pub-card-excerpt')?.textContent.toLowerCase() || '';
            const cardCat = card.dataset.category || '';
            const cardType= card.dataset.type     || '';

            const matchSearch   = !query    || title.includes(query) || desc.includes(query);
            const matchCategory = category === 'all' || cardCat  === category;
            const matchType     = type     === 'all' || cardType === type;

            if (matchSearch && matchCategory && matchType) matchingCards.push(card);
        });

        const pageCount = Math.ceil(matchingCards.length / servicesPerPage);
        currentPage = Math.min(currentPage, Math.max(pageCount, 1));
        const firstItem = (currentPage - 1) * servicesPerPage;
        const pageCards = new Set(matchingCards.slice(firstItem, firstItem + servicesPerPage));

        cards.forEach(card => {
            card.style.display = pageCards.has(card) ? '' : 'none';
        });

        revealCards([...pageCards], isFirstLoad ? 165 : 0);
        isFirstLoad = false;

        if (noResults) noResults.style.display = matchingCards.length === 0 && cards.length > 0 ? 'flex' : 'none';
        if (svcCount) svcCount.textContent = `Showing ${matchingCards.length} service${matchingCards.length !== 1 ? 's' : ''}`;
        renderPagination(pageCount);
    }

    function renderPagination(pageCount) {
        if (!pagination || !pageNumbers || !previousPage || !nextPage) return;

        pagination.hidden = pageCount <= 1;
        pageNumbers.replaceChildren();
        if (pageCount <= 1) return;

        previousPage.disabled = currentPage === 1;
        nextPage.disabled = currentPage === pageCount;

        const pageItems = new Set([1, pageCount, currentPage - 1, currentPage, currentPage + 1]);
        let previousNumber = 0;
        Array.from(pageItems)
            .filter(page => page >= 1 && page <= pageCount)
            .sort((a, b) => a - b)
            .forEach(page => {
                if (previousNumber && page - previousNumber > 1) {
                    const ellipsis = document.createElement('span');
                    ellipsis.className = 'pagination-ellipsis';
                    ellipsis.textContent = '…';
                    pageNumbers.append(ellipsis);
                }

                const button = document.createElement('button');
                button.type = 'button';
                button.className = `page-num${page === currentPage ? ' active' : ''}`;
                button.textContent = String(page);
                button.setAttribute('aria-label', `Page ${page}`);
                button.setAttribute('aria-current', page === currentPage ? 'page' : 'false');
                button.addEventListener('click', () => {
                    currentPage = page;
                    filterCards();
                });
                pageNumbers.append(button);
                previousNumber = page;
            });
    }

    function resetPageAndFilter() {
        currentPage = 1;
        filterCards();
    }

    previousPage?.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            filterCards();
        }
    });
    nextPage?.addEventListener('click', () => {
        currentPage++;
        filterCards();
    });
    searchInput?.addEventListener('input', resetPageAndFilter);
    catSelect?.addEventListener('change', resetPageAndFilter);
    typeSelect?.addEventListener('change', resetPageAndFilter);
    filterCards();

    function updateTitleStates() {
        cards.forEach(card => {
            const titleEl = card.querySelector('.pub-card-title');
            if (!titleEl) return;

            const lineHeight = parseFloat(getComputedStyle(titleEl).lineHeight) || 21;
            const lines = Math.round(titleEl.clientHeight / lineHeight);

            card.classList.toggle('pub-title-two-lines', lines >= 2);
        });
    }

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(updateTitleStates);
    }
    updateTitleStates();

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(updateTitleStates, 150);
    });

    const overlay        = document.getElementById('pub-details-overlay');
    const closeBtn       = document.getElementById('pub-details-close');
    const cancelBtn      = document.getElementById('pub-details-cancel');
    const modalIcon      = document.getElementById('pub-details-icon');
    const modalTitle     = document.getElementById('pub-details-title');
    const modalTypeLabel = document.getElementById('pub-details-type-label');
    const statusStrip    = document.getElementById('pub-details-status');
    const descEl         = document.getElementById('pub-details-description');
    const eligEl         = document.getElementById('pub-details-eligibility');
    const procEl         = document.getElementById('pub-details-processing');
    const capWrap        = document.getElementById('pub-details-cap-wrap');
    const capEl          = document.getElementById('pub-details-capacity');
    const reqSection     = document.getElementById('pub-details-req-section');
    const reqList        = document.getElementById('pub-details-req-list');
    const contactSection = document.getElementById('pub-details-contact-section');
    const contactEl      = document.getElementById('pub-details-contact');
    const ctaBlock       = document.getElementById('pub-details-cta');

    const statusMessages = {
        open:    'Open — Currently accepting requests',
        limited: 'Limited Slots — Hurry, slots are filling up fast',
        closed:  'Closed — Not currently accepting requests',
    };

    function openModal(btn) {
        const service      = btn.dataset.service        || 'Service';
        const icon         = btn.dataset.icon           || '';
        const categoryKey  = btn.dataset.categoryKey    || 'other';
        const typeLabel    = btn.dataset.typeLabel      || '—';
        const status       = btn.dataset.status         || 'closed';
        const description  = btn.dataset.description    || '—';
        const eligibility  = btn.dataset.eligibility    || '—';
        const processing   = btn.dataset.processing     || '—';
        const requirements = btn.dataset.requirements   || '';
        const contact      = btn.dataset.contact        || '';
        const capacity     = btn.dataset.capacity       || '';
        const attNames     = btn.dataset.attachmentNames|| '';
        const attPaths     = btn.dataset.attachmentPaths|| '';
        const isInfo       = btn.dataset.isInfo         === '1';

        modalTitle.textContent     = service;
        modalTypeLabel.textContent = typeLabel;
        modalIcon.innerHTML        = icon;
        modalIcon.className        = 'pub-modal-icon svc-icon-' + categoryKey;

        statusStrip.className   = 'pub-details-status-strip strip-' + status;
        statusStrip.textContent = statusMessages[status] || status;

        descEl.textContent = description;
        eligEl.textContent = eligibility;
        procEl.textContent = processing;

        if (capacity) {
            const [cur, max] = capacity.split('/').map(Number);
            const pct  = Math.min(100, Math.round((cur / max) * 100));
            const full = cur >= max;
            const warn = !full && pct >= 70;

            capWrap.style.display  = '';
            capEl.textContent      = `${cur} / ${max} slots filled`;
            capEl.className        = 'pub-details-meta-value' + (full ? ' slots-full' : warn ? ' slots-limited' : '');

            let barWrap = document.getElementById('pub-modal-cap-bar');
            if (!barWrap) {
                barWrap = document.createElement('div');
                barWrap.id = 'pub-modal-cap-bar';
                barWrap.style.cssText = 'margin-top:8px;';
                barWrap.innerHTML = '<div style="height:5px;background:#d1dae6;border-radius:10px;overflow:hidden;"><div id="pub-modal-cap-fill" style="height:100%;border-radius:10px;transition:width .4s;"></div></div>';
                capWrap.appendChild(barWrap);
            }
            const fill = document.getElementById('pub-modal-cap-fill');
            if (fill) {
                fill.style.width      = pct + '%';
                fill.style.background = full ? '#dc2626' : warn ? '#f59e0b' : '#0f2545';
            }
        } else {
            capWrap.style.display = 'none';
        }

        const reqLines = requirements.split('\n').map(l => l.trim().replace(/^[-•]\s*/, '')).filter(Boolean);
        if (reqLines.length) {
            reqSection.style.display = '';
            reqList.innerHTML = reqLines.map(r => `<li>${escapeHtml(r)}</li>`).join('');
        } else {
            reqSection.style.display = 'none';
        }

        const attNamesArr = attNames ? attNames.split(',').map(n => n.trim()).filter(Boolean) : [];
        const attPathsArr = attPaths ? attPaths.split(',').map(p => p.trim()).filter(Boolean) : [];
        let attSection = document.getElementById('pub-modal-att-section');
        if (attNamesArr.length) {
            if (!attSection) {
                attSection = document.createElement('div');
                attSection.id = 'pub-modal-att-section';
                attSection.className = 'pub-details-section';
                attSection.innerHTML = `
                    <span class="pub-details-section-label">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13"/></svg>
                        Downloadable Forms
                    </span>
                    <div id="pub-modal-att-list" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;"></div>`;
                const modalBody = overlay.querySelector('.pub-modal-body');
                if (contactSection && modalBody) modalBody.insertBefore(attSection, contactSection);
                else if (modalBody) modalBody.appendChild(attSection);
            }
            attSection.style.display = '';
            const attListEl = document.getElementById('pub-modal-att-list');
            if (attListEl) {
                attListEl.innerHTML = attNamesArr.map((name, i) => {
                    const path = attPathsArr[i] || '#';
                    return `<a href="${escapeHtml(path)}" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#1e5fa8;text-decoration:none;padding:6px 10px;border-radius:6px;border:1px solid #d1dae6;background:#f0f4f8;transition:background 0.15s;" target="_blank" download title="${escapeHtml(name)}">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:14px;height:14px;"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
                        ${escapeHtml(name)}
                    </a>`;
                }).join('');
            }
        } else if (attSection) {
            attSection.style.display = 'none';
        }

        if (contact.trim()) {
            contactSection.style.display = '';
            contactEl.textContent = contact;
        } else {
            contactSection.style.display = 'none';
        }

        ctaBlock.style.display = (!isInfo && status !== 'closed') ? '' : 'none';

        overlay.style.display = 'flex';
        document.body.classList.add('pub-modal-open');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        overlay.style.display = 'none';
        document.body.classList.remove('pub-modal-open');
        document.body.style.overflow = '';
    }

    document.querySelectorAll('.pub-view-btn').forEach(btn => btn.addEventListener('click', () => openModal(btn)));
    document.querySelectorAll('.pub-list-row').forEach(row => {
        function openRowDetails() {
            const card = cards.find(serviceCard => serviceCard.dataset.id === row.dataset.id);
            const detailsButton = card?.querySelector('.pub-card-view .pub-view-btn');
            if (detailsButton) openModal(detailsButton);
        }

        row.addEventListener('click', event => {
            if (event.target.closest('button')) return;
            openRowDetails();
        });
        row.addEventListener('keydown', event => {
            if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            openRowDetails();
        });
    });
    closeBtn?.addEventListener('click',  closeModal);
    cancelBtn?.addEventListener('click', closeModal);
    overlay?.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    function escapeHtml(str) {
        if (!str) return '';
        return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

});