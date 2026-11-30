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

    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    const notify = (message, isError = false) => {
        let notice = document.getElementById('answer-desk-notice');
        if (!notice) {
            notice = element('p', 'qa-desk-notice');
            notice.id = 'answer-desk-notice';
            notice.setAttribute('role', 'status');
            root.insertBefore(notice, manualForm);
        }
        notice.textContent = message;
        notice.classList.toggle('is-error', isError);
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
            existing.remove();
            return null;
        }
        const detail = element('div', 'qa-desk-detail');
        row.append(detail);
        return detail;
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
        const cancel = createButton('Cancel', 'qa-desk-btn qa-desk-btn--ghost', () => host.remove());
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
                    ? 'Answer saved.'
                    : action === 'restore' ? 'Answer republished. Kaya can use it again.' : 'Answer updated.');
                await loadItems();
            } catch (error) {
                notify(error.message, true);
                save.disabled = false;
            }
        });

        host.append(form);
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
                    notify('Question sent back to the pending queue.');
                } else {
                    await request('retract', { id: item.id });
                    notify('Answer taken down. Kaya will stop using it.');
                }
                await loadItems();
            } catch (error) {
                notify(error.message, true);
                confirm.disabled = false;
            }
        }, 'Confirm taking this answer down');
        const cancel = createButton('Cancel', 'qa-desk-btn qa-desk-btn--ghost',
            () => host.remove(), 'Keep this answer live');
        actions.append(confirm, cancel);
        box.append(actions);

        host.append(box);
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
                    await loadItems();
                } catch (error) {
                    notify(error.message, true);
                    resolve.disabled = false;
                }
            });
            flagRow.append(resolve);
            section.append(flagRow);
        });

        host.append(section);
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
                () => updateAction(item.id, 'reopen', 'Question reopened in the pending queue.'),
                'Move this question back to Pending'));
        } else if (kind === 'pending') {
            actions.append(createButton('Dismiss', 'qa-desk-btn qa-desk-btn--ghost',
                () => updateAction(item.id, 'dismiss', 'Question dismissed.'),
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
                () => updateAction(item.id, 'return_pending', 'Question returned to pending.'),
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

    const renderSkeleton = () => {
        const fragment = document.createDocumentFragment();
        for (let index = 0; index < 3; index += 1) {
            const row = element('div', 'qa-desk-row qa-desk-row--skeleton');
            row.setAttribute('aria-hidden', 'true');
            const content = element('div', 'qa-desk-row-content');
            content.append(
                element('span', 'qa-desk-skeleton-line qa-desk-skeleton-line--question'),
                element('span', 'qa-desk-skeleton-line qa-desk-skeleton-line--answer'),
                element('span', 'qa-desk-skeleton-line qa-desk-skeleton-line--meta')
            );
            const actions = element('div', 'qa-desk-actions');
            actions.append(
                element('span', 'qa-desk-skeleton-btn'),
                element('span', 'qa-desk-skeleton-btn qa-desk-skeleton-btn--primary')
            );
            const body = element('div', 'qa-desk-row-body');
            body.append(content, actions);
            row.append(body);
            fragment.append(row);
        }
        return fragment;
    };

    const updateAction = async (id, action, successMessage) => {
        try {
            await request(action, { id });
            notify(successMessage);
            await loadItems();
        } catch (error) {
            notify(error.message, true);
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
        root.dataset.filter = filter;
        currentPage = 1;
        tabs.forEach((button) => {
            const selected = button.dataset.filter === filter;
            button.classList.toggle('is-selected', selected);
            button.setAttribute('aria-selected', selected ? 'true' : 'false');
            button.tabIndex = selected ? 0 : -1;
        });
    };

    async function loadItems() {
        const seq = ++requestId;
        if (panel) panel.setAttribute('aria-busy', 'true');

        emptyBox.hidden = true;
        list.hidden = false;
        list.replaceChildren(renderSkeleton());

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
            if (seq !== requestId) return;
            if (!response.ok || result.status !== 'success') {
                throw new Error(result.message || 'Unable to load questions.');
            }

            const data = result.data || {};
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
            items.forEach((item) => list.append(renderRow(item)));
            renderPagination(currentPage, Number(data.total || 0));
        } catch (error) {
            if (seq !== requestId) return;
            showEmpty(error.message);
        } finally {
            if (seq === requestId && panel) panel.removeAttribute('aria-busy');
        }
    }

    const selectTab = (tab, focus = false) => {
        applyFilter(tab.dataset.filter);
        if (focus) tab.focus();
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

    addToggle.addEventListener('click', () => {
        manualForm.hidden = !manualForm.hidden;
        if (!manualForm.hidden) manualForm.querySelector('[name="question"]').focus();
    });
    addCancel.addEventListener('click', () => {
        manualForm.reset();
        if (manualCounter) manualCounter.textContent = '0 / 1500';
        manualForm.hidden = true;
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
            manualForm.hidden = true;
            notify('Manual FAQ added.');
            searchTerm = '';
            if (searchInput) searchInput.value = '';
            applyFilter('answered');
            await loadItems();
        } catch (error) {
            notify(error.message, true);
        } finally {
            submit.disabled = false;
        }
    });

    applyFilter(activeFilter);
    loadItems();
})();
