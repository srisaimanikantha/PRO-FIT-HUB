import { answerSiteQuestion } from './siteAssistant';

class LocalSiteProvider {
  async ask(query, context) {
    await new Promise((r) => setTimeout(r, 240));
    return answerSiteQuestion(query, context);
  }
}

class RemoteSiteProvider {
  constructor(endpoint) {
    this.endpoint = endpoint;
    this.fallback = new LocalSiteProvider();
  }

  async ask(query, context) {
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          productCount: context?.products?.length || 0,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.answer) {
        return {
          answer: data.answer,
          cards: Array.isArray(data.cards) ? data.cards : [],
        };
      }
      throw new Error('Empty AI payload');
    } catch {
      return this.fallback.ask(query, context);
    }
  }
}

const endpoint =
  import.meta.env.VITE_SITE_AI_ENDPOINT || import.meta.env.VITE_AI_ENDPOINT;

const provider = endpoint
  ? new RemoteSiteProvider(endpoint)
  : new LocalSiteProvider();

export function getSiteAiReply(query, context) {
  return provider.ask(query, context);
}
