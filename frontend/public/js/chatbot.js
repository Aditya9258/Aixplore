// ===================================================================
// DailyLife AI Assistant – Interactive Gemini Chatbot
// Connects to /api/ask-ai with live streaming UI simulation,
// markdown formatting, and friendly pedagogical explanations.
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    const chatToggleBtn = document.getElementById('chatToggleBtn');
    const chatWindow = document.getElementById('chatWindow');
    const chatCloseBtn = document.getElementById('chatCloseBtn');
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    const chatMessages = document.getElementById('chatMessages');

    if (!chatToggleBtn || !chatWindow || !chatForm) return;

    // Toggle Chat Window Open / Close
    const syncLenisChatState = () => {
        const lenis = window.__aiDailyLifeLenis;
        if (!lenis) return;
        if (chatWindow.classList.contains('open')) lenis.stop();
        else lenis.start();
    };

    chatToggleBtn.addEventListener('click', () => {
        chatWindow.classList.toggle('open');
        syncLenisChatState();
        if (chatWindow.classList.contains('open')) {
            if (window.aiDailyLifeAnimations?.animateChatOpen) {
                window.aiDailyLifeAnimations.animateChatOpen(chatWindow);
            }
            chatInput.focus();
        }
    });

    chatCloseBtn.addEventListener('click', () => {
        chatWindow.classList.remove('open');
        syncLenisChatState();
    });

    // Close when clicking outside chat window on larger screens
    document.addEventListener('click', (e) => {
        if (!chatWindow.contains(e.target) && !chatToggleBtn.contains(e.target) && chatWindow.classList.contains('open')) {
            // keep open if user is typing or clicked dashboard open button
            if (!e.target.closest('#openAssistantQuickBtn')) {
                chatWindow.classList.remove('open');
                syncLenisChatState();
            }
        }
    });

    // Handle User Question Submission
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userQuestion = chatInput.value.trim();
        if (!userQuestion) return;

        // 1. Append User Message
        appendMessage(userQuestion, 'user');
        chatInput.value = '';

        // 2. Show Typing Indicator
        const typingIndicator = showTypingIndicator();
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            // 3. Send request to Flask backend
            const response = await fetch('/api/ask-ai', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prompt: userQuestion })
            });

            const data = await response.json();
            typingIndicator.remove();

            if (data.success && data.reply) {
                appendMessage(data.reply, 'bot');
            } else {
                const errMsg = data.error || 'Sorry, an unexpected error occurred while communicating with the AI service.';
                appendMessage(errMsg, 'bot', true);
            }
        } catch (error) {
            typingIndicator.remove();
            appendMessage(
                "⚠️ Network connection error. Please make sure the Flask application is running and accessible.",
                'bot',
                true
            );
        }

        chatMessages.scrollTop = chatMessages.scrollHeight;
    });

    /**
     * Appends a message bubble to the chat container
     */
    function appendMessage(text, sender, isError = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-msg ${sender}`;

        const avatar = document.createElement('div');
        avatar.className = 'msg-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.innerHTML = sender === 'bot'
            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/></svg>'
            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';

        const bubble = document.createElement('div');
        bubble.className = 'msg-bubble';

        if (isError) {
            bubble.style.borderColor = 'rgba(239, 68, 68, 0.4)';
            bubble.style.background = 'rgba(239, 68, 68, 0.15)';
        }

        // Render basic markdown formatting (bold, italics, code, bullet lists, linebreaks)
        bubble.innerHTML = formatMarkdown(text);

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        chatMessages.appendChild(msgDiv);
        if (window.aiDailyLifeAnimations?.animateChatMessage) {
            window.aiDailyLifeAnimations.animateChatMessage(msgDiv);
        }
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Renders a typing dots animation
     */
    function showTypingIndicator() {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg bot typing-indicator';

        const avatar = document.createElement('div');
        avatar.className = 'msg-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/></svg>';

        const bubble = document.createElement('div');
        bubble.className = 'msg-bubble';
        bubble.innerHTML = `
            <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        chatMessages.appendChild(msgDiv);
        return msgDiv;
    }

    /**
     * Simple client-side Markdown formatter for AI responses
     */
    function formatMarkdown(text) {
        let escaped = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // Bold **text**
        escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic *text*
        escaped = escaped.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Inline `code`
        escaped = escaped.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.1); padding:2px 5px; border-radius:4px; font-size:0.85em;">$1</code>');
        // Bullet list points
        escaped = escaped.replace(/^[\*\-]\s+(.*)$/gm, '<li style="margin-left: 1.2rem;">$1</li>');
        // Linebreaks
        escaped = escaped.replace(/\n/g, '<br>');

        return escaped;
    }
});
