import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../Icon';
import ChatMessage from './ChatMessage';
import SuggestionChips from './SuggestionChips';
import { useProductChat } from '../../hooks/useProductChat';
import { useStore } from '../../context/StoreContext';
import '../../styles/ai-chat.css';

export default function ChatPanel({ product }) {
  const { pathname } = useLocation();
  const { products, addToCart, toggleWishlist, wishlist, notify, miniCartOpen } =
    useStore();
  const { messages, isTyping, sendMessage, clearChat } = useProductChat(
    product,
    products
  );
  const [isOpen, setIsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [input, setInput] = useState('');
  const listEndRef = useRef(null);

  const isWishlisted = wishlist.includes(product.id);
  const isProductPage = pathname.startsWith('/product/');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && typeof window !== 'undefined' && window.innerWidth < 1024) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isProductPage) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;
    sendMessage(input);
    setInput('');
  };

  const handleCopy = (text) => {
    navigator.clipboard?.writeText(text);
    notify('Answer copied to clipboard', 'info');
  };

  return (
    <>
      {/* Floating Cyan AI Launcher Button (only on Product Details, hidden during overlays) */}
      {!miniCartOpen && (
        <button
          type="button"
          className="ai-fab-btn"
          aria-label="Ask PRO-FIT AI"
          aria-expanded={isOpen}
          title={isOpen ? 'Close Ask PRO-FIT AI' : 'Ask PRO-FIT AI'}
          onClick={() => setIsOpen((p) => !p)}
        >
          <Icon name={isOpen ? 'X' : 'Bot'} size={24} tone="dark" />
          <span className="ai-fab-label">Ask PRO-FIT AI</span>
        </button>
      )}

      {/* Side Panel (Desktop) / Bottom Sheet (Mobile) */}
      {isOpen && (
        <aside
          className="ai-panel glass-dark"
          aria-label={`Ask PRO-FIT AI about ${product.name}`}
        >
          <div className="ai-panel-head">
            <div className="ai-panel-title">
              <Icon name="Bot" size={20} tone="cyan" chip chipSize="sm" />
              <div>
                <strong>Ask PRO-FIT AI</strong>
                <span>Scoped strictly to {product.name}</span>
              </div>
            </div>
            <div className="ai-head-actions">
              <button
                type="button"
                aria-label="Clear chat history"
                title="Clear chat"
                onClick={clearChat}
              >
                <Icon name="Trash2" size={16} tone="sale" />
              </button>
              <button
                type="button"
                aria-label="Close AI panel"
                title="Close panel"
                onClick={() => setIsOpen(false)}
              >
                <Icon name="X" size={16} tone="white" />
              </button>
            </div>
          </div>

          <div className="ai-messages-scroll" aria-live="polite">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} onCopy={handleCopy} />
            ))}
            {isTyping && (
              <div className="ai-typing">
                <span />
                <span />
                <span />
                <small>PRO-FIT AI is checking product specs...</small>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          <div className="ai-panel-footer">
            <SuggestionChips onSelect={(q) => sendMessage(q)} disabled={isTyping} />

            {/* Quick Actions directly inside Chat */}
            <div className="ai-quick-actions">
              <button
                type="button"
                className="btn-neon ai-qa-btn"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, 1, true)}
              >
                <Icon name="ShoppingCart" size={16} tone="dark" /> Add to Cart
              </button>
              <button
                type="button"
                className="btn-glass ai-qa-btn"
                onClick={() => toggleWishlist(product)}
              >
                <Icon
                  name="Heart"
                  size={16}
                  tone={isWishlisted ? 'sale' : 'white'}
                  fill={isWishlisted ? '#ff3b4e' : 'none'}
                />
                {isWishlisted ? 'Saved' : 'Wishlist'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="ai-input-form">
              <input
                type="text"
                className="form-input"
                placeholder="Ask about price, ingredients, usage..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    handleSubmit(e);
                  }
                }}
              />
              <button
                type="submit"
                className="ai-send-btn"
                aria-label="Send question"
                title="Send"
                disabled={!input.trim() || isTyping}
              >
                <Icon name="Send" size={16} tone="inherit" />
              </button>
            </form>
          </div>
        </aside>
      )}
    </>
  );
}

