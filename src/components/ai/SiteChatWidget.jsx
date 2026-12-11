import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../Icon';
import ProductImage from '../ProductImage';
import useOverlayClass from '../../hooks/useOverlayClass';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { getSiteAiReply } from '../../ai/siteAiProvider';
import '../../styles/ai-chat.css';

const HISTORY_KEY = 'pfh_v2_site_ai_history';

const SUGGESTION_CHIPS = [
  'Best protein for beginners?',
  'Budget gym gear under ₹1,000',
  'Which creatine is best?',
  'How do I track my order?',
  'Available coupons',
];

function createWelcomeMessage() {
  return {
    id: 'site-welcome',
    sender: 'ai',
    text: 'Welcome to PRO-FIT HUB! Ask me for supplement picks, budget gear, product comparisons, active coupons, or help tracking orders.',
    cards: [],
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function SiteChatWidget() {
  const { pathname } = useLocation();
  const allowedRoute = pathname === '/' || pathname === '/shop';

  const { products, coupons, addToCart, notify } = useStore();
  const { currentUser } = useAuth();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [createWelcomeMessage()];
  });

  useOverlayClass('site-ai-chat', open && allowedRoute);
  const feedRef = useRef(null);
  const chipsRowRef = useRef(null);

  const scrollChipsBy = (delta) => {
    chipsRowRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  // Close drawer when leaving Home / Shop
  useEffect(() => {
    if (!allowedRoute && open) setOpen(false);
  }, [allowedRoute, open]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!allowedRoute) return null;

  const sendMessage = async (text) => {
    const trimmed = (text ?? input).trim();
    if (!trimmed || typing) return;
    setInput('');

    const userMsg = {
      id: `su-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      cards: [],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    const res = await getSiteAiReply(trimmed, { products, coupons, currentUser });
    const aiMsg = {
      id: `sa-${Date.now() + 1}`,
      sender: 'ai',
      text: res.answer,
      cards: res.cards || [],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setTyping(false);
    setMessages((prev) => [...prev, aiMsg]);
  };

  const clearChat = () => {
    setMessages([createWelcomeMessage()]);
    notify('Shopping assistant chat cleared', 'info');
  };

  const handleAddCard = (cardId) => {
    const liveProd = products.find((p) => p.id === cardId);
    if (liveProd) addToCart(liveProd, 1, false);
  };

  return (
    <>
      <button
        type="button"
        className="site-ai-fab"
        aria-label="Open PRO-FIT Shopping Assistant"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="Sparkles" size={20} tone="white" />
        <span className="site-ai-fab-label">Shopping AI</span>
      </button>

      {open && (
        <>
          <div
            className="site-ai-backdrop"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <aside
            className="ai-panel site-ai-drawer card-dark"
            role="dialog"
            aria-modal="true"
            aria-label="PRO-FIT Shopping Assistant"
          >
            <div className="ai-panel-head">
              <div className="ai-panel-title">
                <Icon name="Bot" size={22} tone="cyan" chip chipSize="sm" />
                <div>
                  <strong>PRO-FIT SHOPPING AI</strong>
                  <span>Catalog, Coupons &amp; Order Helper</span>
                </div>
              </div>
              <div className="ai-head-actions">
                <button
                  type="button"
                  title="Clear chat"
                  aria-label="Clear chat history"
                  onClick={clearChat}
                >
                  <Icon name="Trash2" size={16} tone="inherit" />
                </button>
                <button
                  type="button"
                  title="Close assistant"
                  aria-label="Close shopping assistant"
                  onClick={() => setOpen(false)}
                >
                  <Icon name="X" size={16} tone="inherit" />
                </button>
              </div>
            </div>

            <div
              className="ai-messages-scroll"
              ref={feedRef}
              aria-live="polite"
            >
              {messages.map((m) => (
                <div key={m.id} className={`ai-msg-row ${m.sender}`}>
                  <div className="ai-bubble">
                    <div className="ai-bubble-top">
                      <span className="ai-sender-tag">
                        <Icon
                          name={m.sender === 'ai' ? 'Sparkles' : 'User'}
                          size={12}
                          tone={m.sender === 'ai' ? 'cyan' : 'white'}
                        />
                        {m.sender === 'ai' ? 'Shopping AI' : 'You'}
                      </span>
                      <span className="ai-bubble-meta">
                        <span>{m.time}</span>
                        {m.sender === 'ai' && (
                          <button
                            type="button"
                            className="ai-copy-btn"
                            title="Copy"
                            aria-label="Copy assistant reply"
                            onClick={() => {
                              navigator.clipboard?.writeText(m.text);
                              notify('Copied reply', 'info');
                            }}
                          >
                            <Icon name="Copy" size={12} tone="inherit" />
                          </button>
                        )}
                      </span>
                    </div>

                    <div className="ai-bubble-text">
                      {(() => {
                        const marker = 'Sample information — not medical advice';
                        const idx = m.text.indexOf(marker);
                        if (idx === -1) return m.text;
                        const main = m.text.slice(0, idx).trimEnd();
                        const note = m.text.slice(idx);
                        return (
                          <>
                            {main}
                            <span className="ai-medical-note">{note}</span>
                          </>
                        );
                      })()}
                    </div>

                    {Array.isArray(m.cards) && m.cards.length > 0 && (
                      <div className="site-ai-cards">
                        {m.cards.map((c) => (
                          <div key={c.id} className="site-ai-card">
                            <ProductImage
                              product={c}
                              src={c.image}
                              alt={c.name}
                              width={44}
                              height={44}
                              hideBadge
                              style={{ width: '44px', height: '44px', borderRadius: '6px', flexShrink: 0 }}
                            />
                            <div className="site-ai-card-info">
                              <div className="site-ai-card-name" title={c.name}>
                                {c.name}
                              </div>
                              <div className="site-ai-card-meta">
                                ₹{c.discountedPrice.toLocaleString('en-IN')} • {c.rating}★
                              </div>
                            </div>
                            <div className="site-ai-card-actions">
                              <Link
                                to={`/product/${c.id}`}
                                className="site-ai-card-btn view"
                                onClick={() => setOpen(false)}
                              >
                                View
                              </Link>
                              <button
                                type="button"
                                className="site-ai-card-btn add"
                                onClick={() => handleAddCard(c.id)}
                              >
                                Add to cart
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {typing && (
                <div className="ai-typing">
                  <span />
                  <span />
                  <span /> Thinking...
                </div>
              )}
            </div>

            <div className="ai-panel-footer">
              <div className="ai-chips-scroller">
                <button
                  type="button"
                  className="ai-chips-arrow"
                  aria-label="Scroll suggestions left"
                  title="Scroll left"
                  onClick={() => scrollChipsBy(-150)}
                >
                  <Icon name="ChevronLeft" size={16} tone="inherit" />
                </button>
                <div className="ai-chips-row" ref={chipsRowRef}>
                  {SUGGESTION_CHIPS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="ai-chip"
                      onClick={() => sendMessage(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="ai-chips-arrow"
                  aria-label="Scroll suggestions right"
                  title="Scroll right"
                  onClick={() => scrollChipsBy(150)}
                >
                  <Icon name="ChevronRight" size={16} tone="inherit" />
                </button>
              </div>

              <form
                className="ai-input-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ask about protein, gear, coupons, orders..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  aria-label="Ask shopping assistant"
                />
                <button
                  type="submit"
                  className="ai-send-btn"
                  disabled={!input.trim() || typing}
                  aria-label="Send message"
                >
                  <Icon name="Send" size={16} tone="inherit" />
                </button>
              </form>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
