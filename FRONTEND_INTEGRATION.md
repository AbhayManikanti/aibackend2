# Frontend Integration Guide

## 🔌 Connecting Your Frontend to Cloudflare Worker Backend

Your AI chatbot backend is now deployed at:
```
https://langback-api.abhay-manikanti.workers.dev
```

## Quick Start

### Basic Fetch Example (Vanilla JavaScript)

```javascript
const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

async function askQuestion(question) {
  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question: question,
        session_id: 'user-123' // Optional: track user sessions
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
    // Returns: { answer, source, metadata: { session_id, response_time_ms, resume_context } }
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// Usage
askQuestion("What is your experience at Fortive?")
  .then(data => {
    console.log('Answer:', data.answer);
    console.log('Source:', data.source); // gemini, cloudflare-ai, or perplexity
  });
```

---

## React Integration

### 1. React Hooks (Functional Components)

```jsx
import { useState } from 'react';

const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

function ChatComponent() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const askQuestion = async () => {
    if (!question.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question,
          session_id: 'user-session-' + Date.now()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();
      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input
        type="text"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask me anything..."
        disabled={loading}
      />
      <button onClick={askQuestion} disabled={loading}>
        {loading ? 'Thinking...' : 'Ask'}
      </button>

      {error && <div className="error">{error}</div>}
      {answer && (
        <div className="answer" dangerouslySetInnerHTML={{ __html: answer }} />
      )}
    </div>
  );
}

export default ChatComponent;
```

### 2. React Custom Hook (Reusable)

```jsx
// hooks/useAIChat.js
import { useState, useCallback } from 'react';

const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

export function useAIChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastResponse, setLastResponse] = useState(null);

  const askQuestion = useCallback(async (question, sessionId = 'default') => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, session_id: sessionId })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setLastResponse(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/health`);
      return await response.json();
    } catch (err) {
      console.error('Health check failed:', err);
      return null;
    }
  }, []);

  return {
    askQuestion,
    checkHealth,
    loading,
    error,
    lastResponse
  };
}

// Usage in component:
import { useAIChat } from './hooks/useAIChat';

function MyComponent() {
  const { askQuestion, loading, error, lastResponse } = useAIChat();

  const handleSubmit = async (question) => {
    const result = await askQuestion(question);
    console.log('Got answer:', result.answer);
  };

  // ...
}
```

---

## Next.js Integration

### App Router (Next.js 13+)

```typescript
// app/api/chat/route.ts (Optional: Proxy through your backend)
import { NextResponse } from 'next/server';

const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch response' },
      { status: 500 }
    );
  }
}
```

```tsx
// app/chat/page.tsx (Client Component)
'use client';

import { useState } from 'react';

const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

export default function ChatPage() {
  const [messages, setMessages] = useState<Array<{text: string, isUser: boolean}>>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input;
    setMessages(prev => [...prev, { text: userMessage, isUser: true }]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userMessage,
          session_id: 'next-session'
        })
      });

      const data = await response.json();
      setMessages(prev => [...prev, { text: data.answer, isUser: false }]);
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, { 
        text: 'Sorry, I encountered an error. Please try again.', 
        isUser: false 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={msg.isUser ? 'user-message' : 'ai-message'}>
            <div dangerouslySetInnerHTML={{ __html: msg.text }} />
          </div>
        ))}
      </div>
      <div className="input-area">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Ask me anything..."
          disabled={loading}
        />
        <button onClick={sendMessage} disabled={loading}>
          {loading ? '...' : 'Send'}
        </button>
      </div>
    </div>
  );
}
```

---

## Vue.js Integration

```vue
<template>
  <div class="chat-component">
    <div class="messages">
      <div v-for="msg in messages" :key="msg.id" :class="msg.isUser ? 'user' : 'ai'">
        <div v-html="msg.text"></div>
      </div>
    </div>

    <div class="input-area">
      <input
        v-model="question"
        @keyup.enter="sendMessage"
        placeholder="Ask me anything..."
        :disabled="loading"
      />
      <button @click="sendMessage" :disabled="loading">
        {{ loading ? 'Thinking...' : 'Send' }}
      </button>
    </div>

    <div v-if="error" class="error">{{ error }}</div>
  </div>
</template>

<script>
const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

export default {
  name: 'ChatComponent',
  data() {
    return {
      question: '',
      messages: [],
      loading: false,
      error: null
    };
  },
  methods: {
    async sendMessage() {
      if (!this.question.trim() || this.loading) return;

      const userQuestion = this.question;
      this.messages.push({ id: Date.now(), text: userQuestion, isUser: true });
      this.question = '';
      this.loading = true;
      this.error = null;

      try {
        const response = await fetch(`${API_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: userQuestion,
            session_id: 'vue-session'
          })
        });

        if (!response.ok) throw new Error('Failed to get response');

        const data = await response.json();
        this.messages.push({
          id: Date.now() + 1,
          text: data.answer,
          isUser: false
        });
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>
```

---

## TypeScript Interface

```typescript
// types/chat.ts
export interface ChatRequest {
  question: string;
  session_id?: string;
}

export interface ChatResponse {
  answer: string;
  source: 'gemini' | 'cloudflare-ai' | 'perplexity';
  metadata: {
    session_id: string;
    response_time_ms: number;
    resume_context: boolean;
  };
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
}

// api/chat.ts
const API_URL = 'https://langback-api.abhay-manikanti.workers.dev';

export async function sendChatMessage(
  question: string,
  sessionId?: string
): Promise<ChatResponse> {
  const response = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      session_id: sessionId || 'default'
    } as ChatRequest)
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

export async function checkHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health`);
  return await response.json();
}
```

---

## Error Handling Best Practices

```javascript
async function askQuestionWithRetry(question, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, session_id: 'retry-session' }),
        signal: AbortSignal.timeout(30000) // 30 second timeout
      });

      if (!response.ok) {
        if (response.status >= 500 && i < maxRetries - 1) {
          // Retry on server errors
          await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
          continue;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      console.log(`Retry ${i + 1}/${maxRetries}...`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

---

## API Reference

### POST `/chat`

Request chatbot response.

**Request:**
```json
{
  "question": "What is your experience at Fortive?",
  "session_id": "user-123"
}
```

**Response:**
```json
{
  "answer": "At Fortive, I worked as an AI Intern...",
  "source": "gemini",
  "metadata": {
    "session_id": "user-123",
    "response_time_ms": 324,
    "resume_context": true
  }
}
```

### GET `/health`

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "Abhay AI Chatbot - Cloudflare Workers",
  "version": "4.0.0",
  "timestamp": "2026-03-01T12:00:00.000Z"
}
```

---

## Configuration Summary

| Setting | Value |
|---------|-------|
| **API Base URL** | `https://langback-api.abhay-manikanti.workers.dev` |
| **CORS** | Enabled for all origins (`*`) |
| **Methods** | `GET`, `POST`, `OPTIONS` |
| **Content-Type** | `application/json` |
| **Timeout** | 30 seconds (recommended) |

---

## LLM Provider Information

Your backend uses **three LLM providers** with automatic fallback:

1. **Google Gemini** (Primary)
   - Model: `gemini-2.0-flash-exp`
   - Free tier: Yes
   - Status: ✅ Configured

2. **Cloudflare Workers AI** (Fallback #1)
   - Model: `llama-3.1-8b-instruct`
   - Free tier: Yes (included with Workers)
   - Status: ✅ Configured

3. **Perplexity** (Fallback #2)
   - Model: `llama-3.1-sonar-small-128k-online`
   - Free tier: Limited
   - Status: ✅ Configured

The `source` field in the response tells you which provider was used.

---

## Testing

Use the included test file:
```bash
open test-api.html
```

Or test with curl:
```bash
# Health check
curl https://langback-api.abhay-manikanti.workers.dev/health

# Chat
curl -X POST https://langback-api.abhay-manikanti.workers.dev/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What are your skills?"}'
```

---

## Security Notes

- ✅ CORS enabled for all origins
- ✅ API keys stored as Cloudflare secrets (not exposed)
- ✅ HTTPS only
- ✅ No authentication required (public chatbot)

If you want to add authentication, consider using Cloudflare Access or JWT tokens.

---

**Ready to integrate! 🚀**

Your frontend can now communicate with the Cloudflare Worker backend. The API is fast, globally distributed, and has multi-provider fallback for reliability.
