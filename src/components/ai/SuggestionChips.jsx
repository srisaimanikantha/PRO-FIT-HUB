import React from 'react';

const DEFAULT_CHIPS = [
  'How do I use it?',
  'What are the ingredients?',
  'Is it good for beginners?',
  'Any side effects?',
  'Price and discount?',
];

export default function SuggestionChips({ onSelect, disabled }) {
  return (
    <div className="ai-chips-row" role="group" aria-label="Suggested product questions">
      {DEFAULT_CHIPS.map((q) => (
        <button
          key={q}
          type="button"
          className="ai-chip"
          disabled={disabled}
          onClick={() => onSelect(q)}
        >
          {q}
        </button>
      ))}
    </div>
  );
}

