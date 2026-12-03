

document.addEventListener('DOMContentLoaded', () => {

    const ROUTE = '../../backend/routes/notifications.php';

    
    const searchInput = document.getElementById('notif-search');
    const typeSelect  = document.getElementById('notif-type');
    const readSelect  = document.getElementById('notif-read');
    const markAllBtn  = document.getElementById('mark-all-btn');
    
    const pageSection = document.querySelector('.announcements-section');
    const notifList   = pageSection ? pageSection.querySelector('#notif-list') : null;
    const notifEmpty  = document.getElementById('notif-empty');
    const unreadLabel = document.getElementById('unread-count-label');

    
    const ITEMS_PER_PAGE = 10;
    let currentPage = 1;

    

    function updateUnreadLabel() {
        const count = document.querySelectorAll('.notif-item-row.notif-unread').length;
        if (unreadLabel) {
            unreadLabel.textContent = count === 0 ? 'All read' : `${count} unread`;
            unreadLabel.classList.toggle('is-zero', count === 0);
        }

        const badge = document.getElementById('notif-badge');
        const button = document.getElementById('topbar-notif-btn');
        if (badge) {
            badge.textContent = count > 99 ? '99+' : count;
            badge.classList.toggle('notif-badge--hidden', count === 0);
        }
        if (button) button.setAttribute('aria-label', `${count} unread notifications`);
    }

    updateUnreadLabel();

    

    function getVisibleItems() {
        const query      = searchInput.value.toLowerCase().trim();
        const type       = typeSelect.value;
        const readFilter = readSelect.value;

        return Array.from(document.querySelectorAll('.notif-item-row')).filter(item => {
            const title    = (item.dataset.title || '').toLowerCase();
            const body     = (item.dataset.body  || '').toLowerCase();
            const itemType = item.dataset.type   || '';
            const isUnread = item.classList.contains('notif-unread');

            const matchSearch = !query || title.includes(query) || body.includes(query);
            const matchType   = type === 'all' || itemType === type;
            const matchRead   =
                readFilter === 'all'    ? true :
                readFilter === 'unread' ? isUnread :
                readFilter === 'read'   ? !isUnread : true;

            return matchSearch && matchType && matchRead;
        });
    }

    function renderPage() {
        const allVisible  = getVisibleItems();
        const totalItems  = allVisible.length;
        const totalPages  = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        const end   = start + ITEMS_PER_PAGE;

        
        Array.from(document.querySelectorAll('.notif-item-row')).forEach(item => {
            item.style.display = 'none';
        });

        allVisible.forEach((item, idx) => {
            item.style.display = (idx >= start && idx < end) ? '' : 'none';
        });

        const isEmpty = totalItems === 0;
        if (notifEmpty) notifEmpty.style.display = isEmpty ? 'flex' : 'none';
        if (notifList)  notifList.style.display  = isEmpty ? 'none' : '';

        renderPagination(totalPages);
    }

    function renderPagination(totalPages) {
        const container = document.getElementById('page-numbers');
        const prevBtn   = document.getElementById('prev-btn');
        const nextBtn   = document.getElementById('next-btn');
        if (!container) return;

        const pagination = container.closest('.pagination-section');
        if (pagination) pagination.style.display = totalPages > 1 ? '' : 'none';
        container.innerHTML = '';

        window.SKONNECT_PAGINATION.getPageRange(currentPage, totalPages).forEach(page => {
            if (page === '…') {
                const ellipsis = document.createElement('span');
                ellipsis.className = 'pagination-ellipsis';
                ellipsis.textContent = page;
                container.appendChild(ellipsis);
                return;
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'page-num' + (page === currentPage ? ' active' : '');
            btn.textContent = page;
            if (page === currentPage) btn.setAttribute('aria-current', 'page');
            btn.addEventListener('click', () => { currentPage = page; renderPage(); });
            container.appendChild(btn);
        });

        if (prevBtn) {
            prevBtn.disabled = currentPage === 1;
            prevBtn.onclick  = () => { if (currentPage > 1) { currentPage--; renderPage(); } };
        }
        if (nextBtn) {
            nextBtn.disabled = currentPage === totalPages;
            nextBtn.onclick  = () => { if (currentPage < totalPages) { currentPage++; renderPage(); } };
        }
    }

    function filterItems() {
        currentPage = 1;
        renderPage();
    }

    searchInput?.addEventListener('input',  filterItems);
    typeSelect?.addEventListener('change',  filterItems);
    readSelect?.addEventListener('change',  filterItems);

    renderPage();

    

    async function persist(action, id = null) {
        const body = new URLSearchParams({ action });
        if (id) body.append('id', id);
        const response = await fetch(ROUTE, {
            method: 'POST',
            credentials: 'same-origin',
            body,
        });
        const result = await response.json();
        if (!response.ok || result.status !== 'success') {
            throw new Error(result.message || 'Unable to update notification.');
        }
        return result;
    }

    

    async function markAsRead(item) {
        if (!item.classList.contains('notif-unread')) return;
        await persist('markRead', item.dataset.id);
        item.classList.remove('notif-unread');

        const dot     = item.querySelector('.notif-unread-dot');
        const markBtn = item.querySelector('.mark-read-btn');
        if (dot)     dot.remove();
        if (markBtn) markBtn.remove();

        updateUnreadLabel();
        renderPage();
    }

    notifList?.addEventListener('click', e => {
        const markBtn = e.target.closest('.mark-read-btn');
        if (!markBtn) return;
        e.stopPropagation();
        const item = markBtn.closest('.notif-item-row');
        if (item) markAsRead(item).catch(error => console.error(error));
    });

    

    markAllBtn?.addEventListener('click', () => {
        persist('markAllRead')
            .then(() => {
                document.querySelectorAll('.notif-item-row.notif-unread').forEach(item => {
                    item.classList.remove('notif-unread');
                    item.querySelector('.notif-unread-dot')?.remove();
                    item.querySelector('.mark-read-btn')?.remove();
                });
                updateUnreadLabel();
                renderPage();
            })
            .catch(error => console.error(error));
    });

    

    notifList?.addEventListener('click', e => {
        const dismissBtn = e.target.closest('.dismiss-btn');
        if (!dismissBtn) return;
        e.stopPropagation();

        const item = dismissBtn.closest('.notif-item-row');
        if (!item) return;

        const notifId = item.dataset.id;

        persist('dismiss', notifId)
            .then(() => {
                item.style.transition  = 'opacity 0.25s, max-height 0.3s, padding 0.3s';
                item.style.opacity     = '0';
                item.style.maxHeight   = item.offsetHeight + 'px';
                item.style.overflow    = 'hidden';

                requestAnimationFrame(() => requestAnimationFrame(() => {
                    item.style.maxHeight   = '0';
                    item.style.padding     = '0';
                    item.style.borderWidth = '0';
                }));

                setTimeout(() => {
                    item.remove();
                    updateUnreadLabel();
                    renderPage();
                }, 320);
            })
            .catch(error => console.error(error));
    });

    

    notifList?.addEventListener('click', e => {
        const row = e.target.closest('.notif-item-row');
        if (!row || e.target.closest('.notif-action-btn')) return;

        if (row.dataset.chatbotQuestionId) {
            e.preventDefault();
            markAsRead(row)
                .catch(error => console.error(error))
                .finally(() => {
                    window.dispatchEvent(new CustomEvent('skonnect:open-chat-answer', {
                        detail: { questionId: row.dataset.chatbotQuestionId },
                    }));
                });
            return;
        }

        const link = e.target.closest('.notif-link');
        if (link) {
            e.preventDefault();
            markAsRead(row)
                .catch(error => console.error(error))
                .finally(() => window.location.assign(link.href));
            return;
        }

        markAsRead(row).catch(error => console.error(error));
        openModal(row);
    });

    

    const modalOverlay    = document.getElementById('modal-overlay');
    const modalClose      = document.getElementById('modal-close');
    const modalCloseBtn   = document.getElementById('modal-close-btn');
    const modalTitle      = document.getElementById('modal-notif-title');
    const modalTime       = document.getElementById('modal-notif-time');
    const modalIcon       = document.getElementById('modal-notif-icon');
    const modalTypeTag    = document.getElementById('modal-type-tag');
    const modalBodyText   = document.getElementById('modal-body-text');
    const modalActionLk   = document.getElementById('modal-action-link');
    const modalOffBadge   = document.getElementById('modal-official-badge');

    const typeIconMap = {
        service:      '✅',
        announcement: '📣',
        new_service:  '🆕',
        thread:       '💬',
        system:       '🔔',
    };

    const typeTagMap = {
        service:      { label: 'Service Update',    cls: 'tag-service' },
        announcement: { label: 'Announcement',       cls: 'tag-announcement' },
        new_service:  { label: 'New Service',        cls: 'tag-new-service' },
        thread:       { label: 'Community Thread',   cls: 'tag-thread' },
        system:       { label: 'System',             cls: 'tag-system' },
    };

    function formatDatetime(isoStr) {
        if (!isoStr) return '—';
        try {
            return new Date(isoStr).toLocaleString('en-PH', {
                month: 'long', day: 'numeric', year: 'numeric',
                hour: 'numeric', minute: '2-digit', hour12: true,
            });
        } catch { return isoStr; }
    }

    function openModal(row) {
        const type       = row.dataset.type  || 'system';
        const title      = row.dataset.title || 'Notification';
        const body       = row.dataset.body  || '—';
        const time       = row.dataset.time  || '';
        const link       = row.dataset.link  || '';
        const isRejected = row.querySelector('.type-rejected') !== null;
        const isOfficial = row.querySelector('.notif-official-badge') !== null;

        modalTitle.textContent    = title;
        modalTime.textContent     = formatDatetime(time);
        modalIcon.textContent     = isRejected ? '❌' : (typeIconMap[type] || '🔔');
        modalBodyText.textContent = body;

        if (modalOffBadge) {
            modalOffBadge.style.display = isOfficial ? '' : 'none';
        }

        const tagCfg = typeTagMap[type] || { label: type, cls: 'tag-system' };
        modalTypeTag.textContent = tagCfg.label;
        modalTypeTag.className   = `notif-type-tag ${tagCfg.cls}`;

        if (link) {
            modalActionLk.href         = link;
            modalActionLk.style.display = '';
        } else {
            modalActionLk.style.display = 'none';
        }

        modalOverlay.style.display   = 'flex';
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modalOverlay.style.display   = 'none';
        document.body.style.overflow = '';
    }

    modalClose?.addEventListener('click',    closeModal);
    modalCloseBtn?.addEventListener('click', closeModal);
    modalOverlay?.addEventListener('click',  e => { if (e.target === modalOverlay) closeModal(); });
    document.addEventListener('keydown',     e => { if (e.key === 'Escape') closeModal(); });
});