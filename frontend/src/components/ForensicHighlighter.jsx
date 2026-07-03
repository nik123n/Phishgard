import React from 'react';
import './ForensicHighlighter.css';

const KEYWORDS = {
  urgency: {
    patterns: ['urgent', 'immediate', 'act now', 'expires', 'limited time', 'hurry', 'quickly', 'asap'],
    color: '#f59e0b',
    label: 'Urgency Tactic'
  },
  financial: {
    patterns: ['verify account', 'payment', 'wire transfer', 'bank', 'credit card', 'refund', 'invoice', 'billing'],
    color: '#eab308',
    label: 'Financial Request'
  },
  credentials: {
    patterns: ['password', 'login', 'confirm identity', 'verify', 'update account', 'credentials', 'username'],
    color: '#ef4444',
    label: 'Credential Request'
  },
  suspicious_links: {
    patterns: ['bit.ly', 'tinyurl', 'goo.gl', /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/],
    color: '#8b5cf6',
    label: 'Suspicious Link'
  },
  spoofing: {
    patterns: ['CEO', 'executive', 'manager', 'director', 'payroll', 'CFO', 'president'],
    color: '#ec4899',
    label: 'Authority Spoofing'
  }
};

const ForensicHighlighter = ({ text }) => {
  if (!text || !text.trim()) {
    return <div className="forensic-text">{text}</div>;
  }

  // Function to check if a word matches any keyword pattern
  const findMatchingCategory = (word) => {
    const lowerWord = word.toLowerCase();
    
    for (const [category, config] of Object.entries(KEYWORDS)) {
      for (const pattern of config.patterns) {
        if (pattern instanceof RegExp) {
          if (pattern.test(word)) {
            return { category, ...config };
          }
        } else if (lowerWord.includes(pattern.toLowerCase())) {
          return { category, ...config };
        }
      }
    }
    return null;
  };

  // Split text into words and highlight matches
  const highlightText = () => {
    const words = text.split(/(\s+)/); // Split but keep whitespace
    
    return words.map((word, index) => {
      if (!word.trim()) {
        return <span key={index}>{word}</span>;
      }

      const match = findMatchingCategory(word);
      
      if (match) {
        return (
          <mark
            key={index}
            className="forensic-highlight"
            style={{ backgroundColor: match.color }}
            data-label={match.label}
          >
            {word}
          </mark>
        );
      }
      
      return <span key={index}>{word}</span>;
    });
  };

  return (
    <div className="forensic-text">
      {highlightText()}
    </div>
  );
};

export default ForensicHighlighter;
