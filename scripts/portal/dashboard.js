(function () {

    const API = '../../backend/controllers/DashboardController.php';
  
    const EVENT_COLORS = [
        { bg: '#dbeafe', dot: '#2563eb', text: '#1e3a8a' },
        { bg: '#dcfce7', dot: '#16a34a', text: '#14532d' },
        { bg: '#fef3c7', dot: '#d97706', text: '#78350f' },
        { bg: '#fce7f3', dot: '#db2777', text: '#831843' },
        { bg: '#ede9fe', dot: '#7c3aed', text: '#4c1d95' },
        { bg: '#ffedd5', dot: '#ea580c', text: '#7c2d12' },
    ];
  
    const MONTHS       = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    const ACTIVITY_ICONS = {
        thread: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
        comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
        reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
        request_submitted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>',
        thread_bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
        announcement_bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
    };

    const ACTIVITY_TONES = {
        request_submitted: 'service',
        announcement_bookmark: 'announcement',
    };
  
    const PHILIPPINE_TIME_ZONE = 'Asia/Manila';
    const todayParts = getPhilippineDateParts();
    let todayKey = formatDateKey(todayParts.year, todayParts.month, todayParts.day);
    let current = new Date(Date.UTC(todayParts.year, todayParts.month - 1, 1));
    let eventsMap = {};
  
    function pad(n) { return String(n).padStart(2, '0'); }

    function getPhilippineDateParts() {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: PHILIPPINE_TIME_ZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date());
        const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
        return {
            year: Number(values.year),
            month: Number(values.month),
            day: Number(values.day),
        };
    }

    function formatDateKey(year, month, day) {
        return `${year}-${pad(month)}-${pad(day)}`;
    }

    function getDateKey(dateStr) {
        return String(dateStr).slice(0, 10);
    }

    function dateOrdinal(dateStr) {
        const [year, month, day] = getDateKey(dateStr).split('-').map(Number);
        return Date.UTC(year, month - 1, day) / 86400000;
    }

    function formatDate(dateStr) {
        const [year, month, day] = getDateKey(dateStr).split('-').map(Number);
        return `${MONTHS_SHORT[month - 1]} ${day}, ${year}`;
    }
  
    function timeAgo(dateStr) {
        const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
        if (diff < 60)   return 'just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
        const d = new Date(dateStr);
        return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
    }
  
    function daysUntil(dateStr) {
        const now = getPhilippineDateParts();
        const today = formatDateKey(now.year, now.month, now.day);
        const diff = dateOrdinal(dateStr) - dateOrdinal(today);
        if (diff === 0) return 'Today';
        if (diff === 1) return 'Tomorrow';
        if (diff < 0)  return `${Math.abs(diff)}d ago`;
        return `In ${diff} days`;
    }
  
    async function fetchJSON(action) {
        const res = await fetch(`${API}?action=${action}`);
        if (!res.ok) {
            throw new Error(`Dashboard ${action} request failed with status ${res.status}.`);
        }
        return res.json();
    }

    function refreshScrollMore() {
        document.querySelectorAll('.list-scroll').forEach(container => {
            const button = container.querySelector('.scroll-more');
            const content = container.querySelector('.list-scroll-content');
            if (!button || !content) return;

            const hasOverflow = content.scrollHeight > content.clientHeight + 2;
            const atBottom = content.scrollTop + content.clientHeight >= content.scrollHeight - 8;
            button.hidden = !hasOverflow;
            button.classList.toggle('is-at-bottom', atBottom);
            button.setAttribute('aria-hidden', String(atBottom));
            button.tabIndex = atBottom ? -1 : 0;
        });
    }

    document.querySelectorAll('.list-scroll').forEach(container => {
        const button = container.querySelector('.scroll-more');
        const content = container.querySelector('.list-scroll-content');
        if (!button || !content) return;

        content.addEventListener('scroll', refreshScrollMore, { passive: true });
        button.addEventListener('click', () => {
            content.scrollBy({
                top: Math.max(content.clientHeight * 0.75, 120),
                behavior: 'smooth',
            });
        });
    });
    window.addEventListener('resize', refreshScrollMore);

    function runDashboardLoad(elements, sectionName, load, onError) {
        Promise.resolve()
            .then(load)
            .catch(error => {
                console.error(`Unable to load dashboard ${sectionName}.`, error);
                onError();
            })
            .finally(() => {
                elements.forEach(element => {
                    element.classList.remove('is-loading');
                    element.setAttribute('aria-busy', 'false');
                });
                refreshScrollMore();
            });
    }
  
    
    async function loadStats() {
        const data = await fetchJSON('stats');
        if (data.status !== 'success') throw new Error(data.message || 'Dashboard stats request was unsuccessful.');
        const s = data.data;
        document.getElementById('stat-requests').textContent = s.active_requests;
        document.getElementById('stat-posts').textContent    = s.community_posts;
        document.getElementById('stat-events').textContent   = s.upcoming_events;
        document.getElementById('stat-notifs').textContent   = s.unread_notifs;
    }
  
    
    async function loadActivity() {
        const listEl = document.getElementById('activity-list');
        const data   = await fetchJSON('activity');
        if (data.status !== 'success') throw new Error(data.message || 'Recent activity request was unsuccessful.');
  
        if (!data.data.length) {
            listEl.classList.remove('has-items');
            listEl.innerHTML = '<p class="empty-state">No recent activity yet.</p>';
            return;
        }
  
        const items = data.data.slice(0, 7);
  
        listEl.innerHTML = items.map(item => {
            const type  = item.type || 'thread';
            const tone  = ACTIVITY_TONES[type] || 'community';
            const icon  = ACTIVITY_ICONS[type] || ACTIVITY_ICONS.thread;
            const title = (item.title || '').trim();
            const sub   = title ? item.action_text : '';

            return `
                <div class="activity-item">
                    <span class="activity-icon activity-icon--${tone}" aria-hidden="true">${icon}</span>
                    <div class="activity-meta">
                        <div class="activity-head">
                            <p class="activity-title">${escapeHtml(title || item.action_text)}</p>
                            <span class="activity-date">${escapeHtml(timeAgo(item.activity_at))}</span>
                        </div>
                        ${sub ? `<span class="activity-sub">${escapeHtml(sub)}</span>` : ''}
                    </div>
                </div>`;
        }).join('');
        listEl.classList.add('has-items');
    }
  
    
    async function loadAnnouncements() {
        const listEl = document.getElementById('announcement-list');
        const featuredEl = document.getElementById('featured-announcement');
        const data   = await fetchJSON('announcements');
        if (data.status !== 'success') throw new Error(data.message || 'Announcements request was unsuccessful.');
  
        if (!data.data.length) {
            featuredEl.hidden = true;
            listEl.innerHTML = '<li class="empty-state">No announcements yet.</li>';
            return;
        }
  
        const categoryBadge = {
            urgent:  'badge-urgent',
            event:   'badge-event',
            program: 'badge-program',
            meeting: 'badge-meeting',
            notice:  'badge-notice',
        };
  
        const featured = data.data.find(announcement => Number(announcement.featured) === 1);
        const earlier = featured
            ? data.data.filter(announcement => String(announcement.id) !== String(featured.id))
            : data.data;
        const announcementLink = ann => `announcement_view.php?id=${encodeURIComponent(ann.id)}`;
        const shortDate = dateStr => {
            const [, month, day] = String(dateStr).slice(0, 10).split('-').map(Number);
            return `${MONTHS_SHORT[month - 1]} ${day}`;
        };
        const announcementRows = earlier.map(ann => {
            const badge = categoryBadge[ann.category] || '';
            const date = shortDate(ann.published_at);
            return `
                <li class="announcement-row">
                    <a href="${announcementLink(ann)}">
                        <span class="ann-row-date">${date}</span>
                        <span class="ann-row-content">
                            <span class="ann-row-title">${escapeHtml(ann.title)}</span>
                            <span class="ann-badge ${badge}">${escapeHtml(ann.category)}</span>
                        </span>
                        <svg class="ann-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                    </a>
                </li>`;
        }).join('');
        if (featured) {
            const badge = categoryBadge[featured.category] || '';
            const featuredDate = shortDate(featured.published_at).split(' ');
            featuredEl.innerHTML = `
                <a href="${announcementLink(featured)}">
                    <span class="ann-feature-date">
                        <span>${featuredDate[0]}</span>
                        <strong>${featuredDate[1]}</strong>
                    </span>
                    <span class="ann-feature-content">
                        <span class="ann-feature-meta">
                            <span class="ann-badge ${badge}">${escapeHtml(featured.category)}</span>
                            <span class="ann-badge ann-badge-featured">Featured</span>
                        </span>
                        <span class="ann-feature-title">${escapeHtml(featured.title)}</span>
                    </span>
                    <span class="ann-feature-arrow" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M5 12h14"></path>
                            <path d="m12 5 7 7-7 7"></path>
                        </svg>
                    </span>
                </a>`;
            featuredEl.hidden = false;
        } else {
            featuredEl.hidden = true;
        }

        listEl.innerHTML = `
            ${featured && earlier.length ? `
                <li class="announcement-earlier">Recent</li>
                ${announcementRows}
            ` : featured ? '' : announcementRows}`;
    }
  
    
    function initials(name) {
        return String(name)
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(w => w[0].toUpperCase())
            .join('');
    }

    async function loadDiscussions() {
        const listEl = document.getElementById('discussion-list');
        const data   = await fetchJSON('discussions');
        if (data.status !== 'success') throw new Error(data.message || 'Discussions request was unsuccessful.');

        if (!data.data.length) {
            listEl.innerHTML = '<li class="empty-state">No discussions yet.</li>';
            return;
        }

        listEl.innerHTML = data.data.map(t => {
            const replies = Number(t.comment_count) || 0;
            const message = String(t.message || '').replace(/\s+/g, ' ').trim();
            return `
                <li>
                    <a href="thread_view.php?id=${t.id}">
                        <div class="discussion-avatar">${initials(t.author_name)}</div>
                        <div class="discussion-body">
                            <div class="discussion-heading">
                                <span class="discussion-subject">${escapeHtml(t.subject)}</span>
                                <span class="ann-badge disc-badge-${t.category}">${escapeHtml(t.category)}</span>
                            </div>
                            <div class="discussion-preview-row">
                                <span class="discussion-preview">${escapeHtml(message)}</span>
                                <span class="discussion-meta">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                    </svg>
                                    <span>${replies}</span>
                                </span>
                            </div>
                        </div>
                    </a>
                </li>`;
        }).join('');
    }

    
    const SERVICE_BADGE = {
        medical:     'svc-badge-medical',
        education:   'svc-badge-education',
        scholarship: 'svc-badge-scholarship',
        livelihood:  'svc-badge-livelihood',
        assistance:  'svc-badge-assistance',
        legal:       'svc-badge-legal',
    };

    async function loadServices() {
        const listEl = document.getElementById('service-list');
        const data   = await fetchJSON('services');
        if (data.status !== 'success') throw new Error(data.message || 'Services request was unsuccessful.');

        if (!data.data.length) {
            listEl.innerHTML = '<li class="empty-state">No services available right now.</li>';
            return;
        }

        listEl.innerHTML = data.data.map(s => {
            const badgeClass = SERVICE_BADGE[s.category] || 'svc-badge-other';
            return `
                <li>
                    <a href="services_page.php?id=${encodeURIComponent(s.id)}">
                        <span class="service-content">
                            <span class="service-name">${escapeHtml(s.name)}</span>
                            <span class="service-meta">
                                <span class="ann-badge ${badgeClass}">${escapeHtml(s.category)}</span>
                                ${s.eligibility ? `<span class="service-time">${escapeHtml(s.eligibility)}</span>` : ''}
                            </span>
                        </span>
                        <svg class="ann-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                    </a>
                </li>`;
        }).join('');
    }

    
    async function loadEvents() {
        const data = await fetchJSON('events');
        if (data.status !== 'success') throw new Error(data.message || 'Events request was unsuccessful.');

        eventsMap = {};
        data.data.forEach((ev, i) => {
            const eventDate = getDateKey(ev.event_date);
            eventsMap[eventDate] = {
                ...ev,
                event_date: eventDate,
                title: decodeHtml(ev.title),
                description: decodeHtml(ev.description || ''),
                location: decodeHtml(ev.location || ''),
                color: EVENT_COLORS[i % EVENT_COLORS.length],
            };
        });

        renderCalendar();

        
        document.getElementById('calendar-skeleton').style.display = 'none';
        document.getElementById('calendar').style.display = '';
    }
  
    function renderCalendar() {
        const year  = current.getUTCFullYear();
        const month = current.getUTCMonth();
        const today = getPhilippineDateParts();
  
        document.querySelector('.month-year').textContent = `${MONTHS[month]} ${year}`;
  
        const datesEl = document.querySelector('.calendar-dates');
        datesEl.innerHTML = '';
  
        const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
        const lastDate = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  
        for (let i = 0; i < firstDay; i++) {
            const empty = document.createElement('div');
            empty.className = 'cal-day empty';
            datesEl.appendChild(empty);
        }
  
        for (let d = 1; d <= lastDate; d++) {
            const key     = formatDateKey(year, month + 1, d);
            const isToday = d === today.day && month + 1 === today.month && year === today.year;
            const ev      = eventsMap[key];
  
            const cell = document.createElement('div');
            cell.className = 'cal-day' + (isToday ? ' today' : '') + (ev ? ' event' : '');
            cell.textContent = d;
  
            if (ev) {
                if (!isToday) {
                    cell.style.background  = ev.color.bg;
                    cell.style.color       = ev.color.text;
                    cell.style.fontWeight  = '600';
                }
                const dot = document.createElement('span');
                dot.className       = 'cal-event-dot';
                dot.style.background = isToday ? 'white' : ev.color.dot;
                cell.appendChild(dot);
                cell.title = ev.title;
            }
  
            datesEl.appendChild(cell);
        }
  
        renderEventsList(year, month);
        renderLegend(year, month);
    }
  
    function renderEventsList(year, month) {
        const listEl  = document.getElementById('events-list');
        const emptyEl = document.getElementById('events-empty');
        const skeletonEl = document.getElementById('events-list-skeleton');
        const today = getPhilippineDateParts();
        const todayDateKey = formatDateKey(today.year, today.month, today.day);
        listEl.innerHTML = '';

        if (skeletonEl) skeletonEl.style.display = 'none';
        listEl.style.display = '';
  
        const monthEvents = Object.entries(eventsMap)
            .filter(([key]) => {
                const [y, m] = key.split('-').map(Number);
                return y === year && m - 1 === month;
            })
            .sort(([a], [b]) => a.localeCompare(b));
  
        if (!monthEvents.length) {
            emptyEl.style.display = 'block';
            return;
        }
        emptyEl.style.display = 'none';
  
        monthEvents.forEach(([dateStr, ev]) => {
            const isToday = dateStr === todayDateKey;
            const isPast  = dateOrdinal(dateStr) < dateOrdinal(todayDateKey);
  
            const timeStr = ev.event_time
                ? formatTime(ev.event_time) + (ev.event_time_end ? ' – ' + formatTime(ev.event_time_end) : '')
                : '';
  
            const li = document.createElement('li');
            li.className = 'event-item';
            li.innerHTML = `
                <div class="event-color-bar" style="background:${ev.color.dot}"></div>
                <div class="event-item-body" style="background:${ev.color.bg}">
                    <div class="event-item-top">
                        <span class="event-item-label" style="color:${ev.color.text}">${escapeHtml(ev.title)}</span>
                        ${isToday ? '<span class="event-badge today-badge">Today</span>' : ''}
                        ${isPast  ? '<span class="event-badge past-badge">Past</span>'  : ''}
                    </div>
                    <div class="event-item-meta">
                        <span class="event-item-date">${formatDate(dateStr)}${timeStr ? ' · ' + timeStr : ''}</span>
                        ${ev.location ? `<span class="event-item-location"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>${escapeHtml(ev.location)}</span>` : ''}
                        <span class="event-item-countdown" style="color:${ev.color.dot}">${daysUntil(dateStr)}</span>
                    </div>
                </div>`;
            li.addEventListener('click', () => openModal(ev, dateStr));
            listEl.appendChild(li);
        });
    }
  
    function renderLegend(year, month) {
        const legendEl = document.getElementById('legend-events');
        legendEl.innerHTML = '';
  
        const monthEvents = Object.entries(eventsMap).filter(([key]) => {
            const [y, m] = key.split('-').map(Number);
            return y === year && m - 1 === month;
        });
  
        if (!monthEvents.length) return;
  
        monthEvents.forEach(([, ev]) => {
            const item = document.createElement('div');
            item.className = 'legend-item';
            item.title = ev.title; 
            item.innerHTML = `<div class="legend-dot" style="background:${ev.color.dot}"></div><span>${escapeHtml(ev.title)}</span>`;
            legendEl.appendChild(item);
        });
    }
  
    function formatTime(timeStr) {
        if (!timeStr) return '';
        const [h, m] = timeStr.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const hour   = h % 12 || 12;
        return `${hour}:${pad(m)} ${period}`;
    }
  
    function decodeHtml(str) {
      const el = document.createElement('textarea');
      el.innerHTML = str;
      return el.value;
  }

  function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
  
      
    function buildModal() {
        const overlay = document.createElement('div');
        overlay.className = 'event-modal-overlay';
        overlay.id = 'event-modal-overlay';
        overlay.innerHTML = `
            <div class="event-modal" id="event-modal" role="dialog" aria-modal="true">
                <div class="event-modal-header">
                    <div class="event-modal-header-left">
                        <div class="event-modal-color-pill" id="modal-color-pill"></div>
                        <div class="event-modal-title-block">
                            <div class="event-modal-title" id="modal-title"></div>
                            <span class="event-modal-countdown" id="modal-countdown"></span>
                        </div>
                    </div>
                    <button class="event-modal-close" id="modal-close" aria-label="Close">&#x2715;</button>
                </div>
                <div class="event-modal-body">
                    <div class="event-modal-meta-row" id="modal-row-date">
                        <div class="event-modal-meta-icon">📅</div>
                        <div class="event-modal-meta-text">
                            <span class="event-modal-meta-label">Date</span>
                            <span class="event-modal-meta-value" id="modal-date"></span>
                        </div>
                    </div>
                    <div class="event-modal-meta-row" id="modal-row-time" style="display:none">
                        <div class="event-modal-meta-icon">🕐</div>
                        <div class="event-modal-meta-text">
                            <span class="event-modal-meta-label">Time</span>
                            <span class="event-modal-meta-value" id="modal-time"></span>
                        </div>
                    </div>
                    <div class="event-modal-meta-row" id="modal-row-location" style="display:none">
                        <div class="event-modal-meta-icon">📍</div>
                        <div class="event-modal-meta-text">
                            <span class="event-modal-meta-label">Location</span>
                            <span class="event-modal-meta-value" id="modal-location"></span>
                        </div>
                    </div>
                    <div class="event-modal-divider" id="modal-divider" style="display:none"></div>
                    <div id="modal-row-desc" style="display:none">
                        <span class="event-modal-meta-label" style="display:block;margin-bottom:6px;">Description</span>
                        <p class="event-modal-description" id="modal-description"></p>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(overlay);
  
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
        document.getElementById('modal-close').addEventListener('click', closeModal);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    }
  
    function openModal(ev, dateStr) {
        const overlay   = document.getElementById('event-modal-overlay');
        const timeStr   = ev.event_time
            ? formatTime(ev.event_time) + (ev.event_time_end ? ' – ' + formatTime(ev.event_time_end) : '')
            : '';
        const countdown = daysUntil(dateStr);
  
        document.getElementById('modal-title').textContent      = ev.title;
        document.getElementById('modal-date').textContent       = formatDate(dateStr);
        document.getElementById('modal-color-pill').style.background = ev.color.dot;
  
        const countdownEl = document.getElementById('modal-countdown');
        countdownEl.textContent = countdown;
        countdownEl.style.background = ev.color.bg;
        countdownEl.style.color      = ev.color.text;
  
        const rowTime = document.getElementById('modal-row-time');
        if (timeStr) {
            document.getElementById('modal-time').textContent = timeStr;
            rowTime.style.display = 'flex';
        } else {
            rowTime.style.display = 'none';
        }
  
        const rowLoc = document.getElementById('modal-row-location');
        if (ev.location) {
            document.getElementById('modal-location').textContent = ev.location;
            rowLoc.style.display = 'flex';
        } else {
            rowLoc.style.display = 'none';
        }
  
        const hasDesc = ev.description && ev.description.trim();
        document.getElementById('modal-divider').style.display  = hasDesc ? 'block' : 'none';
        const rowDesc = document.getElementById('modal-row-desc');
        if (hasDesc) {
            document.getElementById('modal-description').textContent = ev.description;
            rowDesc.style.display = 'block';
        } else {
            rowDesc.style.display = 'none';
        }
  
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
  
    function closeModal() {
        const overlay = document.getElementById('event-modal-overlay');
        if (!overlay) return;
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
  
    document.querySelector('.prev-month').addEventListener('click', () => {
        current = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 1, 1));
        renderCalendar();
    });
  
    document.querySelector('.next-month').addEventListener('click', () => {
        current = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1));
        renderCalendar();
    });
  
    buildModal();
    runDashboardLoad(
        Array.from(document.querySelectorAll('.widget-card')),
        'widgets',
        loadStats,
        () => {
            document.querySelectorAll('.widget-number').forEach(element => {
                element.textContent = '—';
            });
            document.querySelectorAll('.widget-sub').forEach(element => {
                element.textContent = 'Unable to load data.';
            });
        }
    );
    runDashboardLoad(
        [document.querySelector('.mini-announcements')],
        'announcements',
        loadAnnouncements,
        () => {
            document.getElementById('featured-announcement').hidden = true;
            document.getElementById('announcement-list').innerHTML =
                '<li class="empty-state">Unable to load announcements.</li>';
        }
    );
    runDashboardLoad(
        [document.querySelector('.community-discussions')],
        'discussions',
        loadDiscussions,
        () => {
            document.getElementById('discussion-list').innerHTML =
                '<li class="empty-state">Unable to load discussions.</li>';
        }
    );
    runDashboardLoad(
        [document.querySelector('.calendar-section')],
        'events',
        loadEvents,
        () => {
            eventsMap = {};
            document.getElementById('calendar-skeleton').style.display = 'none';
            renderCalendar();
            document.getElementById('events-empty').textContent = 'Unable to load events.';
            document.getElementById('calendar').style.display = '';
        }
    );
    runDashboardLoad(
        [document.querySelector('.available-services')],
        'services',
        loadServices,
        () => {
            document.getElementById('service-list').innerHTML =
                '<li class="empty-state">Unable to load services.</li>';
        }
    );
    runDashboardLoad(
        [document.querySelector('.recent-activity')],
        'recent activity',
        loadActivity,
        () => {
            document.getElementById('activity-list').innerHTML =
                '<p class="empty-state">Unable to load recent activity.</p>';
        }
    );

    setInterval(() => {
        const today = getPhilippineDateParts();
        const newTodayKey = formatDateKey(today.year, today.month, today.day);
        if (newTodayKey === todayKey) return;

        const previousToday = todayKey;
        todayKey = newTodayKey;
        if (current.getUTCFullYear() === Number(previousToday.slice(0, 4)) &&
            current.getUTCMonth() === Number(previousToday.slice(5, 7)) - 1) {
            current = new Date(Date.UTC(today.year, today.month - 1, 1));
        }
        renderCalendar();
    }, 60000);
  
  })();