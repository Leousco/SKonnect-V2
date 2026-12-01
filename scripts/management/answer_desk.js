(() => {
    const root = document.getElementById('answer-desk');
    const list = document.getElementById('answer-desk-list');
    const manualForm = document.getElementById('answer-desk-manual-form');
    const addToggle = document.getElementById('answer-desk-add-toggle');
    const addCancel = document.getElementById('answer-desk-add-cancel');
    if (!root || !list || !manualForm || !addToggle || !addCancel) return;

    const endpoint = root.dataset.endpoint;
    const tabs = Array.from(root.querySelectorAll('[data-filter]'));
    const countBadges = {
        pending: root.querySelector('[data-count="pending"]'),
        live: root.querySelector('[data-count="live"]'),
        taken_down: root.querySelector('[data-count="taken_down"]'),
        attention: root.querySelector('[data-count="attention"]'),
    };
    const searchInput = document.getElementById('answer-desk-search');
    const panel = document.getElementById('answer-desk-panel');
    const emptyBox = document.getElementById('answer-desk-empty');
    const emptyText = document.getElementById('answer-desk-empty-text');
    const pagination = document.getElementById('answer-desk-pagination');
    const pagesBox = document.getElementById('answer-desk-pages');
    const prevBtn = document.getElementById('answer-desk-prev');
    const nextBtn = document.getElementById('answer-desk-next');
    const toast = document.getElementById('answer-desk-toast');

    const PER_PAGE = 9;
    const emptyCopy = {
        pending: 'No questions waiting for an answer. Kaya is caught up.',
        answered: 'No live answers yet. Answer a pending question to teach Kaya.',
        taken_down: 'Nothing has been taken down. Every answer is live.',
        attention: 'Nothing needs attention right now.',
    };

    let activeFilter = 'pending';
    let currentPage = 1;
    let searchTerm = '';
    let totalPages = 1;
    let requestId = 0;
    let searchTimer = null;
    const listCache = new Map();

    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    let toastTimer = null;
    const notify = (message, tone = 'success') => {
        if (!toast) return;
        window.clearTimeout(toastTimer);
        toast.textContent = message;
        toast.className = `ad-toast ad-toast--${tone} is-visible`;
        toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
        toastTimer = window.setTimeout(() => {
            toast.classList.remove('is-visible');
        }, 3600);
    };

    const formatDate = (value, includeTime = false) => {
        if (!value) return '—';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return String(value);
        return date.toLocaleString('en-PH', includeTime
            ? { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
            : { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const todayString = (() => {
        const parts = new Intl.DateTimeFormat('en', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date());
        const value = (type) => parts.find((part) => part.type === type).value;
        return `${value('year')}-${value('month')}-${value('day')}`;
    })();

    const createButton = (text, className, onClick, hint) => {
        const button = element('button', className, text);
        button.type = 'button';
        if (hint) button.title = hint;
        button.addEventListener('click', onClick);
        return button;
    };

    const request = async (action, data = {}) => {
        const response = await fetch(endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ action, ...data }),
        });
        const result = await response.json();
        if (!response.ok || result.status !== 'success') {
            throw new Error(result.message || 'The Answer Desk request failed.');
        }
        listCache.clear();
        return result;
    };

    const kindFor = (item) => {
        if (item.status === 'dismissed') return 'taken_down';
        if (!item.is_active) return 'taken_down';
        if (item.status === 'answered') return 'answered';
        return 'pending';
    };

    const unresolvedFlags = (item) => (item.flags || []).filter((flag) => !flag.resolved);

    const reportNode = (label) => {
        const span = element('span', 'qa-desk-report');
        span.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3v18m0-13.5h11.25l-1.5 3 1.5 3H3"/></svg>';
        span.append(document.createTextNode(label));
        return span;
    };

    const buildMeta = (item, kind) => {
        const meta = element('p', 'qa-desk-meta');
        const unresolved = unresolvedFlags(item);
        const reviewDue = item.review_by && item.review_by < todayString;

        if (unresolved.length) {
            const count = unresolved.length;
            meta.append(reportNode(`${count} ${count === 1 ? 'report' : 'reports'}`));
            meta.append(document.createTextNode(' · '));
        } else if (kind === 'answered' && reviewDue) {
            meta.append(reportNode('Review due'));
            meta.append(document.createTextNode(' · '));
        }

        const asks = `${item.asked_count} ${Number(item.asked_count) === 1 ? 'ask' : 'asks'}`;
        const editor = item.updated_by_name || item.answered_by_name;
        const by = editor ? ` by ${editor}` : '';
        let parts;

        if (kind === 'pending') {
            parts = [asks, `First asked ${formatDate(item.created_at)}`];
        } else if (kind === 'answered') {
            parts = unresolved.length || reviewDue
                ? [`Updated ${formatDate(item.updated_at)}${by}`, 'Used by Kaya']
                : [asks, `Updated ${formatDate(item.updated_at)}${by}`, 'Used by Kaya'];
        } else {
            const label = item.status === 'dismissed' ? 'Dismissed' : 'Taken down';
            parts = [`${label} ${formatDate(item.updated_at)}${by}`, asks];
        }

        meta.append(document.createTextNode(parts.join(' · ')));
        return meta;
    };

    const toggleDetail = (row) => {
        const existing = row.querySelector(':scope > .qa-desk-detail');
        if (existing) {
            if (existing.dataset.closing !== 'true') closeDetail(existing);
            return null;
        }
        const detail = element('div', 'qa-desk-detail');
        row.append(detail);
        return detail;
    };

    const revealDetail = (host) => {
        const panel = host.firstElementChild;
        if (!panel || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const target = panel.getBoundingClientRect().height;
        if (!target) return;
        panel.style.overflow = 'hidden';
        const animation = panel.animate(
            [
                { height: '0px', opacity: 0, transform: 'translateY(-4px)' },
                { height: `${target}px`, opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
        );
        animation.onfinish = () => {
            panel.style.overflow = '';
        };
    };

    const closeDetail = (host) => {
        if (host.dataset.closing === 'true') return Promise.resolve();
        host.dataset.closing = 'true';
        const panel = host.firstElementChild;
        if (!panel || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            host.remove();
            return Promise.resolve();
        }

        panel.getAnimations().forEach((animation) => animation.cancel());
        const target = panel.getBoundingClientRect().height;
        if (!target) {
            host.remove();
            return Promise.resolve();
        }
        panel.style.boxSizing = 'border-box';
        panel.style.height = `${target}px`;
        panel.style.overflow = 'hidden';

        return new Promise((resolve) => {
            const animation = panel.animate(
                [
                    { height: `${target}px`, opacity: 1, transform: 'translateY(0)' },
                    { height: '0px', opacity: 0, transform: 'translateY(-4px)' },
                ],
                { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
            );
            const finish = () => {
                host.remove();
                resolve();
            };
            animation.onfinish = finish;
            animation.oncancel = finish;
        });
    };

    const openEditor = (item, action, row) => {
        const host = toggleDetail(row);
        if (!host) return;

        const form = element('form', 'qa-desk-form qa-desk-inline-form');
        const answerLabel = element('label', '', action === 'answer'
            ? 'Answer'
            : action === 'restore' ? 'Edit answer to republish' : 'Edit answer');
        const answer = element('textarea');
        answer.name = 'answer';
        answer.maxLength = 1500;
        answer.rows = 4;
        answer.required = true;
        answer.value = action === 'answer' ? '' : item.answer || '';
        const counter = element('span', 'qa-desk-counter', `${answer.value.length} / 1500`);
        answer.addEventListener('input', () => {
            counter.textContent = `${answer.value.length} / 1500`;
        });
        answerLabel.append(answer, counter);

        const keywordLabel = element('label', '', 'Keywords or aliases');
        const keywords = element('input');
        keywords.name = 'keywords';
        keywords.type = 'text';
        keywords.maxLength = 500;
        keywords.value = item.keywords || '';
        keywordLabel.append(keywords);

        const reviewLabel = element('label', '', 'Review by');
        const reviewBy = element('input');
        reviewBy.name = 'review_by';
        reviewBy.type = 'date';
        reviewBy.value = item.review_by || '';
        reviewLabel.append(reviewBy);

        const formRow = element('div', 'qa-desk-form-row');
        formRow.append(keywordLabel, reviewLabel);

        const actions = element('div', 'qa-desk-form-actions');
        const save = element('button', 'qa-desk-btn qa-desk-btn--primary', action === 'answer'
            ? 'Save answer'
            : action === 'restore' ? 'Save & republish' : 'Save changes');
        save.type = 'submit';
        save.title = action === 'answer'
            ? 'Save this answer so Kaya can use it'
            : action === 'restore' ? 'Save this edit and make the answer live again' : 'Save changes to this answer';
        const cancel = createButton('Cancel', 'qa-desk-btn qa-desk-btn--ghost', () => closeDetail(host));
        actions.append(save, cancel);

        form.append(answerLabel, formRow, actions);
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            save.disabled = true;
            try {
                await request(action, {
                    id: item.id,
                    answer: answer.value,
                    keywords: keywords.value,
                    review_by: reviewBy.value,
                });
                notify(action === 'answer'
                    ? 'Question answered.'
                    : action === 'restore' ? 'Answer republished. Kaya can use it again.' : 'Answer updated.');
                await closeDetail(host);
                await loadItems();
            } catch (error) {
                notify(error.message, 'error');
                save.disabled = false;
            }
        });

        host.append(form);
        revealDetail(host);
        answer.focus();
    };

    const openTakeDown = (item, row) => {
        const host = toggleDetail(row);
        if (!host) return;

        const box = element('div', 'qa-desk-takedown');
        box.append(element('p', '', 'Kaya will stop using this answer.'));

        const choice = element('label');
        const checkbox = element('input');
        checkbox.type = 'checkbox';
        choice.append(checkbox, element('span', '', 'Also send the question back to the pending queue.'));
        box.append(choice);

        const actions = element('div', 'qa-desk-takedown-actions');
        const confirm = createButton('Take down', 'qa-desk-btn qa-desk-btn--danger', async () => {
            confirm.disabled = true;
            try {
                if (checkbox.checked) {
                    await request('return_pending', { id: item.id });
                    notify('Question sent back to pending.', 'warning');
                } else {
                    await request('retract', { id: item.id });
                    notify('Answer taken down.', 'neutral');
                }
                await closeDetail(host);
                await loadItems();
            } catch (error) {
                notify(error.message, 'error');
                confirm.disabled = false;
            }
        }, 'Confirm taking this answer down');
        const cancel = createButton('Cancel', 'qa-desk-btn qa-desk-btn--ghost',
            () => closeDetail(host), 'Keep this answer live');
        actions.append(confirm, cancel);
        box.append(actions);

        host.append(box);
        revealDetail(host);
        checkbox.focus();
    };

    const openFeedback = (item, row) => {
        const host = toggleDetail(row);
        if (!host) return;

        const unresolved = unresolvedFlags(item);
        const section = element('section', 'qa-desk-flags');
        section.append(element('h3', '', 'Resident feedback'));

        unresolved.forEach((flag) => {
            const flagRow = element('div', 'qa-desk-flag');
            flagRow.append(element('p', '',
                `${flag.reason || 'No comment'} — ${flag.user_name || 'Resident'} · ${formatDate(flag.created_at, true)}`));
            const resolve = createButton('Resolve flag', 'qa-desk-btn qa-desk-btn--ghost qa-desk-btn--sm', async () => {
                resolve.disabled = true;
                try {
                    await request('resolve_flag', {
                        id: Number(row.dataset.id),
                        flag_id: Number(flag.id),
                    });
                    notify('Feedback flag resolved.');
                    await closeDetail(host);
                    await loadItems();
                } catch (error) {
                    notify(error.message, 'error');
                    resolve.disabled = false;
                }
            });
            flagRow.append(resolve);
            section.append(flagRow);
        });

        host.append(section);
        revealDetail(host);
    };

    const buildActions = (item, kind, row) => {
        const actions = element('div', 'qa-desk-actions');
        const unresolved = unresolvedFlags(item);

        if (unresolved.length) {
            actions.append(createButton(`Feedback (${unresolved.length})`, 'qa-desk-btn qa-desk-btn--ghost',
                () => openFeedback(item, row), 'View resident feedback'));
        }

        if (item.status === 'dismissed') {
            actions.append(createButton('Reopen', 'qa-desk-btn qa-desk-btn--ghost',
                () => updateAction(item.id, 'reopen', 'Question reopened in the pending queue.', 'warning'),
                'Move this question back to Pending'));
        } else if (kind === 'pending') {
            actions.append(createButton('Dismiss', 'qa-desk-btn qa-desk-btn--ghost',
                () => updateAction(item.id, 'dismiss', 'Question dismissed.', 'neutral'),
                'Dismiss this question without answering'));
            actions.append(createButton('Answer', 'qa-desk-btn qa-desk-btn--primary',
                () => openEditor(item, 'answer', row), 'Write an answer for Kaya to use'));
        } else if (kind === 'answered') {
            actions.append(createButton('Edit', 'qa-desk-btn qa-desk-btn--ghost',
                () => openEditor(item, 'edit_answer', row), 'Edit the answer Kaya is using'));
            actions.append(createButton('Take down', 'qa-desk-btn qa-desk-btn--danger',
                () => openTakeDown(item, row), 'Stop Kaya from using this answer'));
        } else {
            actions.append(createButton('Edit & republish', 'qa-desk-btn qa-desk-btn--primary',
                () => openEditor(item, 'restore', row), 'Edit this answer and make it live again'));
            actions.append(createButton('Send back to pending', 'qa-desk-btn qa-desk-btn--ghost',
                () => updateAction(item.id, 'return_pending', 'Question sent back to pending.', 'warning'),
                'Return this question to the pending queue'));
        }

        return actions;
    };

    const renderRow = (item) => {
        const row = element('article', 'qa-desk-row');
        row.dataset.id = String(item.id);

        const kind = kindFor(item);
        const content = element('div', 'qa-desk-row-content');
        content.append(element('h2', 'qa-desk-question-text', item.question || '(No question text)'));
        content.append(item.answer
            ? element('p', 'qa-desk-answer', item.answer)
            : element('p', 'qa-desk-answer qa-desk-answer--empty', 'No approved answer yet'));
        content.append(buildMeta(item, kind));

        const body = element('div', 'qa-desk-row-body');
        body.append(content, buildActions(item, kind, row));
        row.append(body);
        return row;
    };

    const updateAction = async (id, action, successMessage, tone = 'success') => {
        try {
            await request(action, { id });
            notify(successMessage, tone);
            await loadItems();
        } catch (error) {
            notify(error.message, 'error');
        }
    };

    const updateCounts = (counts) => {
        Object.entries(countBadges).forEach(([key, badge]) => {
            if (!badge) return;
            badge.textContent = String(Number(counts && counts[key] ? counts[key] : 0));
        });
    };

    const renderPagination = (page, total) => {
        const last = Math.max(1, totalPages);
        const show = total > PER_PAGE;
        pagination.hidden = !show;
        if (!show) {
            pagesBox.replaceChildren();
            return;
        }

        prevBtn.disabled = page <= 1;
        nextBtn.disabled = page >= last;
        pagesBox.replaceChildren();

        const entries = [];
        if (last <= 7) {
            for (let index = 1; index <= last; index += 1) entries.push(index);
        } else {
            entries.push(1);
            const start = Math.max(2, page - 1);
            const end = Math.min(last - 1, page + 1);
            if (start > 2) entries.push('…');
            for (let index = start; index <= end; index += 1) entries.push(index);
            if (end < last - 1) entries.push('…');
            entries.push(last);
        }

        entries.forEach((entry) => {
            if (entry === '…') {
                pagesBox.append(element('span', 'qa-desk-page-ellipsis', '…'));
                return;
            }
            const button = element('button', 'qa-desk-page-num', String(entry));
            button.type = 'button';
            if (entry === page) {
                button.classList.add('is-current');
                button.setAttribute('aria-current', 'page');
            }
            button.addEventListener('click', () => {
                if (entry === currentPage) return;
                currentPage = entry;
                loadItems();
            });
            pagesBox.append(button);
        });
    };

    const showEmpty = (message) => {
        list.hidden = true;
        list.replaceChildren();
        emptyBox.hidden = false;
        emptyText.textContent = message;
        pagination.hidden = true;
    };

    const applyFilter = (filter) => {
        activeFilter = filter;
        currentPage = 1;
        tabs.forEach((button) => {
            const selected = button.dataset.filter === filter;
            button.classList.toggle('is-selected', selected);
            button.setAttribute('aria-selected', selected ? 'true' : 'false');
            button.tabIndex = selected ? 0 : -1;
        });
    };

    const cacheKey = () => `${activeFilter}|${currentPage}|${searchTerm}`;
    const itemsSignature = (data) => JSON.stringify(Array.isArray(data.items) ? data.items : []);

    const renderList = (data) => {
        // Switch the accent theme only when the new rows are painted, so the
        // outgoing list keeps its color while the tab/loading transition runs.
        root.dataset.filter = activeFilter;
        currentPage = Number(data.page || 1);
        totalPages = Math.max(1, Number(data.total_pages || 1));
        updateCounts(data.counts || {});

        const items = Array.isArray(data.items) ? data.items : [];
        if (!items.length) {
            showEmpty(searchTerm
                ? `No questions match “${searchTerm}”. Try a different search.`
                : (emptyCopy[activeFilter] || 'No questions in this view.'));
            return;
        }

        list.hidden = false;
        emptyBox.hidden = true;
        list.replaceChildren();
        items.forEach((item, index) => {
            const row = renderRow(item);
            row.classList.add('is-entering');
            row.style.setProperty('--qa-row-delay', `${Math.min(index * 18, 100)}ms`);
            list.append(row);
        });
        renderPagination(currentPage, Number(data.total || 0));
    };

    async function loadItems() {
        const seq = ++requestId;
        const key = cacheKey();
        const cached = listCache.get(key);
        let loaderTimer = null;
        const showLoading = () => {
            emptyBox.hidden = true;
            list.hidden = false;
            list.replaceChildren(element('p', 'qa-desk-loading', 'Loading...'));
        };

        if (panel) panel.setAttribute('aria-busy', 'true');

        if (cached) {
            renderList(cached);
        } else if (!list.querySelector('.qa-desk-row')) {
            showLoading();
        } else {
            loaderTimer = window.setTimeout(() => {
                if (seq === requestId) showLoading();
            }, 160);
        }

        const params = new URLSearchParams({
            action: 'list',
            filter: activeFilter,
            page: String(currentPage),
        });
        if (searchTerm) params.set('q', searchTerm);

        try {
            const response = await fetch(`${endpoint}?${params.toString()}`, {
                credentials: 'same-origin',
                headers: { Accept: 'application/json' },
            });
            const result = await response.json();
            window.clearTimeout(loaderTimer);
            if (seq !== requestId) return;
            if (!response.ok || result.status !== 'success') {
                throw new Error(result.message || 'Unable to load questions.');
            }

            const data = result.data || {};
            listCache.set(key, data);

            if (!cached || itemsSignature(data) !== itemsSignature(cached)) {
                renderList(data);
            } else {
                currentPage = Number(data.page || 1);
                totalPages = Math.max(1, Number(data.total_pages || 1));
                updateCounts(data.counts || {});
                renderPagination(currentPage, Number(data.total || 0));
            }
        } catch (error) {
            if (seq !== requestId) return;
            window.clearTimeout(loaderTimer);
            if (!cached) showEmpty(error.message);
        } finally {
            window.clearTimeout(loaderTimer);
            if (seq === requestId && panel) panel.removeAttribute('aria-busy');
        }
    }

    const selectTab = (tab, focus = false) => {
        if (focus) tab.focus();
        if (tab.dataset.filter === activeFilter) return;
        applyFilter(tab.dataset.filter);
        loadItems();
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(tab));
        tab.addEventListener('keydown', (event) => {
            let target = null;
            if (event.key === 'ArrowRight') target = tabs[(index + 1) % tabs.length];
            else if (event.key === 'ArrowLeft') target = tabs[(index - 1 + tabs.length) % tabs.length];
            else if (event.key === 'Home') target = tabs[0];
            else if (event.key === 'End') target = tabs[tabs.length - 1];
            if (!target) return;
            event.preventDefault();
            selectTab(target, true);
        });
    });

    const runSearch = () => {
        const value = searchInput ? searchInput.value.trim() : '';
        if (value === searchTerm) return;
        searchTerm = value;
        currentPage = 1;
        loadItems();
    };

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            window.clearTimeout(searchTimer);
            searchTimer = window.setTimeout(runSearch, 350);
        });
        searchInput.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            window.clearTimeout(searchTimer);
            runSearch();
        });
    }

    prevBtn.addEventListener('click', () => {
        if (currentPage <= 1) return;
        currentPage -= 1;
        loadItems();
    });
    nextBtn.addEventListener('click', () => {
        if (currentPage >= totalPages) return;
        currentPage += 1;
        loadItems();
    });

    const manualAnswer = manualForm.querySelector('[name="answer"]');
    let manualCounter = null;
    if (manualAnswer) {
        manualCounter = element('span', 'qa-desk-counter', `${manualAnswer.value.length} / 1500`);
        manualAnswer.after(manualCounter);
        manualAnswer.addEventListener('input', () => {
            manualCounter.textContent = `${manualAnswer.value.length} / 1500`;
        });
    }

    let manualOpen = false;
    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const openManual = () => {
        manualOpen = true;
        addToggle.setAttribute('aria-expanded', 'true');
        manualForm.getAnimations().forEach((animation) => animation.cancel());
        manualForm.style.height = '';
        manualForm.style.overflow = '';
        manualForm.hidden = false;
        if (prefersReducedMotion()) return;

        const target = manualForm.getBoundingClientRect().height;
        if (!target) return;
        manualForm.style.overflow = 'hidden';
        const animation = manualForm.animate(
            [
                { height: '0px', opacity: 0, transform: 'translateY(-4px)' },
                { height: `${target}px`, opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
        );
        animation.onfinish = () => {
            manualForm.style.height = '';
            manualForm.style.overflow = '';
        };
    };

    const closeManual = () => {
        if (!manualOpen) return;
        manualOpen = false;
        addToggle.setAttribute('aria-expanded', 'false');
        manualForm.getAnimations().forEach((animation) => animation.cancel());
        manualForm.style.height = '';
        manualForm.style.overflow = '';

        const target = manualForm.getBoundingClientRect().height;
        if (prefersReducedMotion() || !target) {
            manualForm.hidden = true;
            return;
        }

        manualForm.style.boxSizing = 'border-box';
        manualForm.style.height = `${target}px`;
        manualForm.style.overflow = 'hidden';
        const animation = manualForm.animate(
            [
                { height: `${target}px`, opacity: 1, transform: 'translateY(0)' },
                { height: '0px', opacity: 0, transform: 'translateY(-4px)' },
            ],
            { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
        );
        animation.onfinish = () => {
            manualForm.hidden = true;
            manualForm.style.height = '';
            manualForm.style.overflow = '';
        };
    };

    addToggle.addEventListener('click', () => {
        if (manualOpen) {
            closeManual();
            return;
        }
        openManual();
        manualForm.querySelector('[name="question"]').focus();
    });
    addCancel.addEventListener('click', () => {
        manualForm.reset();
        if (manualCounter) manualCounter.textContent = '0 / 1500';
        closeManual();
    });
    manualForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submit = manualForm.querySelector('[type="submit"]');
        const fields = new FormData(manualForm);
        submit.disabled = true;
        try {
            await request('manual_add', {
                question: fields.get('question'),
                answer: fields.get('answer'),
                keywords: fields.get('keywords'),
                review_by: fields.get('review_by'),
            });
            manualForm.reset();
            if (manualCounter) manualCounter.textContent = '0 / 1500';
            closeManual();
            notify('FAQ added. Kaya can use it now.');
            searchTerm = '';
            if (searchInput) searchInput.value = '';
            applyFilter('answered');
            await loadItems();
        } catch (error) {
            notify(error.message, 'error');
        } finally {
            submit.disabled = false;
        }
    });

    applyFilter(activeFilter);
    loadItems();
})();
