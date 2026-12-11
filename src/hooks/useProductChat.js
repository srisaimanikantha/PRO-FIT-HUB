import { useEffect, useState, useCallback } from 'react';
import { getAIProvider } from '../ai/aiProvider';

const CHAT_PREFIX = 'pfh_v2_ai_chat_';

function createWelcomeMessage(product) {
  return {
    id: `msg-welcome-${product.id}`,
    sender: 'ai',
    text: `Hi! I’m PRO-FIT AI. Ask me anything about ${product.name} — its price, ingredients, nutrition, usage, sizing, or warnings.`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    similarSuggestions: [],
  };
}

export function useProductChat(product, allProducts) {
  const storageKey = `${CHAT_PREFIX}${product?.id || 'unknown'}`;

  const [messages, setMessages] = useState(() => {
    if (!product) return [];
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [createWelcomeMessage(product)];
  });

  const [isTyping, setIsTyping] = useState(false);

  // Reload chat history whenever switching products
  useEffect(() => {
    if (!product) return;
    try {
      const saved = localStorage.getItem(`${CHAT_PREFIX}${product.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setMessages([createWelcomeMessage(product)]);
  }, [product?.id]);

  // Persist per-product chat history
  useEffect(() => {
    if (!product) return;
    try {
      localStorage.setItem(`${CHAT_PREFIX}${product.id}`, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages, product]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = (rawText || '').trim();
      if (!text || !product) return;

      const userMsg = {
        id: `msg-u-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsTyping(true);

      const provider = getAIProvider();
      // Short realistic typing pulse for UX clarity
      await new Promise((r) => setTimeout(r, 320));
      const result = await provider.ask({
        question: text,
        product,
        allProducts,
      });

      const aiMsg = {
        id: `msg-ai-${Date.now()}`,
        sender: 'ai',
        text: result.text,
        similarSuggestions: result.similarSuggestions || [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setIsTyping(false);
      setMessages((prev) => [...prev, aiMsg]);
    },
    [product, allProducts]
  );

  const clearChat = useCallback(() => {
    if (!product) return;
    const fresh = [createWelcomeMessage(product)];
    setMessages(fresh);
    try {
      localStorage.setItem(`${CHAT_PREFIX}${product.id}`, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, [product]);

  return { messages, isTyping, sendMessage, clearChat };
}

