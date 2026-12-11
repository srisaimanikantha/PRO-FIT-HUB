import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';

export default function ChatMessage({ message, onCopy }) {
  const isAI = message.sender === 'ai';

  return (
    <div className={`ai-msg-row ${isAI ? 'ai' : 'user'}`}>
      <div className="ai-bubble">
        <div className="ai-bubble-top">
          <span className="ai-sender-tag">
            {isAI ? (
              <>
                <Icon name="Sparkles" size={16} tone="cyan" /> PRO-FIT AI
              </>
            ) : (
              'You'
            )}
          </span>
          <div className="ai-bubble-meta">
            <span>{message.timestamp}</span>
            {isAI && (
              <button
                type="button"
                className="ai-copy-btn"
                aria-label="Copy AI response"
                title="Copy message"
                onClick={() => onCopy(message.text)}
              >
                <Icon name="Copy" size={16} tone="cyan" />
              </button>
            )}
          </div>
        </div>

        <p className="ai-bubble-text">{message.text}</p>

        {message.similarSuggestions?.length > 0 && (
          <div className="ai-similar-box">
            <span>Similar in this category:</span>
            <div className="ai-similar-links">
              {message.similarSuggestions.map((sim) => (
                <Link key={sim.id} to={`/product/${sim.id}`} className="ai-sim-link">
                  {sim.name} (₹{sim.discountedPrice.toLocaleString('en-IN')})
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

