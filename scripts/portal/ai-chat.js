(() => {
    const root = document.getElementById('ai-chat');
    const button = document.getElementById('ai-chat-button');
    const panel = document.getElementById('ai-chat-panel');
    const closeButton = document.getElementById('ai-chat-close');
    const input = document.getElementById('ai-chat-input');
    const form = document.getElementById('ai-chat-form');
    const messagesElement = document.getElementById('ai-chat-messages');
    const welcome = document.getElementById('ai-chat-welcome');
    const sendButton = form ? form.querySelector('.ai-chat-send') : null;

    if (!root || !button || !panel || !closeButton || !input || !form || !messagesElement || !welcome || !sendButton) return;

    const endpoint = root.dataset.endpoint || '../../routes/ai.php';
    const answerEndpoint = root.dataset.answerEndpoint || '../../routes/chatbot_answer.php';
    const flagEndpoint = root.dataset.flagEndpoint || '../../routes/chatbot_answer_flag.php';
    const fallbackError = 'Sorry, I couldn’t reach Kaya. Please try again.';
    const MAX_HISTORY_TURNS = 8;
    const MAX_HISTORY_CHARS = 1000;
    const conversation = [];
    const loadedAnswerIds = new Set();
    const loadingAnswerIds = new Set();
    let pending = false;
    let closeTimer = null;

    const appendInlineText = (element, content) => {
        const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`/g;
        let cursor = 0;
        let match;
        while ((match = pattern.exec(content)) !== null) {
            element.append(document.createTextNode(content.slice(cursor, match.index)));
            const formatted = document.createElement(match[1] ? 'strong' : match[2] ? 'em' : 'code');
            formatted.textContent = match[1] || match[2] || match[3];
            element.append(formatted);
            cursor = pattern.lastIndex;
        }
        element.append(document.createTextNode(content.slice(cursor)));
    };

    const appendFormattedReply = (container, content) => {
        const lines = content.replace(/\r/g, '').split('\n');
        let paragraph = [];
        let list = null;
        let listType = '';

        const flushParagraph = () => {
            if (!paragraph.length) return;
            const block = document.createElement('p');
            appendInlineText(block, paragraph.join(' '));
            container.append(block);
            paragraph = [];
        };
        const flushList = () => {
            if (list) container.append(list);
            list = null;
            listType = '';
        };

        lines.forEach((rawLine) => {
            const line = rawLine.trim();
            if (!line) {
                flushParagraph();
                return;
            }

            const heading = line.match(/^#{1,3}\s+(.+)$/);
            const bullet = line.match(/^(?:[-*•–—])\s+(.+)$/);
            const numbered = line.match(/^(\d+)[.)]\s+(.+)$/);
            if (heading) {
                flushParagraph();
                flushList();
                const title = document.createElement('strong');
                title.className = 'ai-chat-content-heading';
                appendInlineText(title, heading[1]);
                container.append(title);
                return;
            }
            if (bullet || numbered) {
                flushParagraph();
                const nextType = bullet ? 'ul' : 'ol';
                if (listType !== nextType) flushList();
                if (!list) {
                    list = document.createElement(nextType);
                    listType = nextType;
                    if (numbered) {
                        const start = Number(numbered[1]);
                        if (Number.isSafeInteger(start) && start > 1) list.start = start;
                    }
                }
                const item = document.createElement('li');
                appendInlineText(item, bullet ? bullet[1] : numbered[2]);
                list.append(item);
                return;
            }

            flushList();
            paragraph.push(line);
        });

        flushParagraph();
        flushList();
    };

    const appendLoginLink = (container) => {
        const link = document.createElement('a');
        link.href = '../auth/login.php';
        link.textContent = 'Sign in again';
        container.append(document.createTextNode(' '), link);
    };

    const showSessionExpired = (container) => {
        container.textContent = 'Your session has expired. Please sign in again.';
        appendLoginLink(container);
    };

    const appendMessage = ({ role, content, typing = false, faqIds = [], notice = null }) => {
        const message = document.createElement('div');
        message.className = `ai-chat-message ai-chat-message-${role}`;
        if (typing) message.classList.add('ai-chat-message-typing');

        let replyHost = message;

        if (role === 'assistant') {
            const row = document.createElement('div');
            row.className = 'ai-chat-message-row';

            const avatar = document.createElement('span');
            avatar.className = 'ai-chat-message-avatar';
            avatar.setAttribute('aria-hidden', 'true');
            const image = document.createElement('img');
            image.src = '../../assets/img/kaya-icon.svg';
            image.alt = '';
            avatar.append(image);

            const stack = document.createElement('div');
            stack.className = 'ai-chat-message-stack';

            row.append(avatar, stack);
            message.append(row);
            replyHost = stack;
        }

        if (role === 'assistant' && !typing) {
            const formatted = document.createElement('div');
            formatted.className = 'ai-chat-content';
            appendFormattedReply(formatted, content);
            replyHost.append(formatted);
            if (notice && typeof notice.text === 'string' && notice.text.trim()) {
                const forwarded = document.createElement('div');
                forwarded.className = 'ai-chat-forwarded';
                forwarded.setAttribute('role', 'status');
                const forwardedTitle = document.createElement('strong');
                forwardedTitle.textContent = 'Sent to SK officials';
                const forwardedText = document.createElement('span');
                forwardedText.textContent = notice.text.trim();
                forwarded.append(forwardedTitle, forwardedText);
                formatted.append(forwarded);
            }
            const validFaqIds = Array.isArray(faqIds)
                ? [...new Set(faqIds.filter((id) => Number.isInteger(id) && id > 0))]
                : [];
            if (validFaqIds.length > 0) {
                const report = document.createElement('button');
                report.className = 'ai-chat-report';
                report.type = 'button';
                report.innerHTML = '<svg class="ai-chat-report-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 21V4m0 0h9.5l-1.6 4 1.6 4H5" /></svg><span>Report answer</span>';
                report.addEventListener('click', () => {
                    report.hidden = true;

                    const reportForm = document.createElement('form');
                    reportForm.className = 'ai-chat-report-form';
                    const reason = document.createElement('textarea');
                    reason.maxLength = 300;
                    reason.rows = 2;
                    reason.placeholder = 'What was wrong or outdated? (optional)';
                    reason.setAttribute('aria-label', 'What was wrong or outdated? (optional)');
                    const actions = document.createElement('div');
                    actions.className = 'ai-chat-report-actions';
                    const submit = document.createElement('button');
                    submit.className = 'ai-chat-report-submit';
                    submit.type = 'submit';
                    submit.textContent = 'Send report';
                    const cancel = document.createElement('button');
                    cancel.className = 'ai-chat-report-cancel';
                    cancel.type = 'button';
                    cancel.textContent = 'Cancel';
                    const errorLine = document.createElement('p');
                    errorLine.className = 'ai-chat-report-error';
                    errorLine.hidden = true;

                    actions.append(submit, cancel);
                    reportForm.append(reason, actions, errorLine);
                    replyHost.append(reportForm);
                    scrollToLatest();

                    cancel.addEventListener('click', () => {
                        reportForm.remove();
                        report.hidden = false;
                    });

                    reportForm.addEventListener('submit', async (event) => {
                        event.preventDefault();
                        submit.disabled = true;
                        cancel.disabled = true;
                        errorLine.hidden = true;
                        try {
                            const response = await fetch(flagEndpoint, {
                                method: 'POST',
                                credentials: 'same-origin',
                                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                                body: JSON.stringify({ faq_ids: validFaqIds, reason: reason.value.trim() }),
                            });
                            const data = await response.json().catch(() => null);
                            if (response.status === 401) {
                                showSessionExpired(reportForm);
                                return;
                            }
                            if (!response.ok || !data || !data.success) {
                                errorLine.textContent = data && typeof data.message === 'string' && data.message
                                    ? data.message
                                    : 'Could not report. Try again.';
                                errorLine.hidden = false;
                                submit.disabled = false;
                                cancel.disabled = false;
                                return;
                            }
                            reportForm.textContent = 'Reported — thank you';
                            reportForm.classList.add('is-done');
                        } catch (error) {
                            errorLine.textContent = 'Could not report. Try again.';
                            errorLine.hidden = false;
                            submit.disabled = false;
                            cancel.disabled = false;
                        }
                    });
                });
                replyHost.append(report);
            }
        } else {
            const text = document.createElement('p');
            text.textContent = content;
            replyHost.append(text);
        }
        messagesElement.append(message);
        return message;
    };

    const scrollToLatest = () => {
        messagesElement.scrollTop = messagesElement.scrollHeight;
    };

    const setPending = (value) => {
        pending = value;
        input.disabled = value;
        sendButton.disabled = value;
        form.setAttribute('aria-busy', String(value));
    };

    const rememberTurn = (role, content) => {
        const text = String(content || '').trim().slice(0, MAX_HISTORY_CHARS);
        if (!text) return;

        conversation.push({ role, content: text });
        if (conversation.length > MAX_HISTORY_TURNS) {
            conversation.splice(0, conversation.length - MAX_HISTORY_TURNS);
        }
    };

    const setOpen = (isOpen) => {
        if (closeTimer !== null) {
            window.clearTimeout(closeTimer);
            closeTimer = null;
        }

        if (isOpen) {
            panel.hidden = false;
            // Flush the resting state first so the panel always fades in
            // from opacity 0, including the very first open on page load.
            void panel.offsetWidth;
        }

        root.classList.toggle('ai-chat--open', isOpen);
        root.classList.toggle('ai-chat--closing', !isOpen);
        panel.setAttribute('aria-hidden', String(!isOpen));
        button.disabled = isOpen;
        button.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
            input.focus({ preventScroll: true });
            scrollToLatest();
        } else {
            closeTimer = window.setTimeout(finishClose, 420);
            button.focus({ preventScroll: true });
        }
    };

    function finishClose() {
        if (!root.classList.contains('ai-chat--closing')) return;
        panel.hidden = true;
        root.classList.remove('ai-chat--closing');
        if (closeTimer !== null) {
            window.clearTimeout(closeTimer);
            closeTimer = null;
        }
    }

    root.addEventListener('transitionend', (event) => {
        if (event.target === root && event.propertyName === 'width') finishClose();
    });

    button.addEventListener('click', () => {
        if (!root.classList.contains('ai-chat--open')) setOpen(true);
    });
    closeButton.addEventListener('click', () => setOpen(false));

    panel.querySelectorAll('.ai-chat-prompt').forEach((prompt) => {
        prompt.addEventListener('click', () => {
            input.value = prompt.dataset.prompt || '';
            form.requestSubmit();
        });
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const content = input.value.trim();
        if (!content || pending) return;

        welcome.hidden = true;
        const history = conversation.slice(-MAX_HISTORY_TURNS);
        appendMessage({ role: 'user', content });
        rememberTurn('user', content);
        input.value = '';
        setPending(true);
        const typing = appendMessage({ role: 'assistant', content: 'Typing…', typing: true });
        scrollToLatest();

        let reply = fallbackError;
        let faqIds = [];
        let notice = null;
        let sessionExpired = false;
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 40000);

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ message: content, history }),
                signal: controller.signal,
            });
            const data = await response.json().catch(() => null);
            if (response.status === 401) {
                sessionExpired = true;
                reply = 'Your session has expired. Please sign in again.';
            } else if (data && typeof data.message === 'string' && data.message) {
                reply = data.message;
                faqIds = Array.isArray(data.faq_ids) ? data.faq_ids : [];
                notice = data.notice && typeof data.notice === 'object' ? data.notice : null;
            }
        } catch (error) {
        } finally {
            window.clearTimeout(timer);
        }

        typing.remove();
        const assistantMessage = appendMessage({ role: 'assistant', content: reply, faqIds, notice });
        if (sessionExpired) {
            appendLoginLink(assistantMessage.querySelector('.ai-chat-content'));
        } else {
            rememberTurn('assistant', reply);
        }
        setPending(false);
        scrollToLatest();
        input.focus();
    });

    async function openAnsweredQuestion(questionId) {
        setOpen(true);
        if (loadedAnswerIds.has(questionId) || loadingAnswerIds.has(questionId)) {
            scrollToLatest();
            input.focus();
            return;
        }

        loadingAnswerIds.add(questionId);
        welcome.hidden = true;
        setPending(true);
        const loading = appendMessage({ role: 'assistant', content: 'Loading your answer…', typing: true });

        try {
            const response = await fetch(
                `${answerEndpoint}?question_id=${encodeURIComponent(questionId)}`,
                { credentials: 'same-origin', headers: { Accept: 'application/json' } }
            );
            const data = await response.json().catch(() => null);
            if (!response.ok || !data || !data.success
                || typeof data.question !== 'string'
                || typeof data.answer !== 'string'
                || !Number.isSafeInteger(Number(data.question_id))
            ) {
                throw new Error(data && typeof data.message === 'string'
                    ? data.message
                    : 'Could not load the approved answer. Try asking Kaya again.');
            }

            loadedAnswerIds.add(questionId);
            loading.remove();
            appendMessage({ role: 'user', content: data.question });
            rememberTurn('user', data.question);
            appendMessage({
                role: 'assistant',
                content: data.answer,
                faqIds: [Number(data.question_id)],
            });
            rememberTurn('assistant', data.answer);
        } catch (error) {
            loading.remove();
            const message = error instanceof Error
                ? error.message
                : 'Could not load the approved answer. Try asking Kaya again.';
            const errorMessage = appendMessage({ role: 'assistant', content: message });
            if (message.includes('session has expired')) {
                appendLoginLink(errorMessage.querySelector('.ai-chat-content'));
            }
            console.error('Unable to load the approved Kaya answer.', error);
        } finally {
            loadingAnswerIds.delete(questionId);
            setPending(false);
            scrollToLatest();
            input.focus();
        }
    }

    window.addEventListener('skonnect:open-chat-answer', (event) => {
        const questionId = Number(event.detail?.questionId);
        if (!Number.isSafeInteger(questionId) || questionId < 1) return;
        openAnsweredQuestion(questionId);
    });

    const answeredQuestionId = new URLSearchParams(window.location.search)
        .get('chatbot_question_id');
    if (answeredQuestionId && /^[1-9]\d*$/.test(answeredQuestionId)
        && Number.isSafeInteger(Number(answeredQuestionId))
    ) {
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.delete('chatbot_question_id');
        window.history.replaceState(
            window.history.state,
            '',
            `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
        );
        openAnsweredQuestion(Number(answeredQuestionId));
    }
})();
