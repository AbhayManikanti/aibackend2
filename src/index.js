/**
 * Cloudflare Workers AI Resume Chatbot Backend - V4.1
 * Fixed version with proper error handling
 */

const RESUME_CONTENT = `Abhay Sreenath Manikanti

PROFESSIONAL EXPERIENCE:
- AI Intern at Fortive: RPA automation, AI chatbot development, £35,000 operational savings

EDUCATION:
- B.Tech Computer Science, BMSCE Bangalore (graduating 2026), GPA: 7.9/10
- Published: "Ambulance Congestion Control System" in IJCRT

PROJECTS:
- AegisAI: Real-time fraud detection (99.93% accuracy), Python/FastAPI/XGBoost, Docker/GCP
- Park-Ease: Smart parking solution, Flask/Docker, real-time availability
- AbhayAI Chatbot: Dual LLM system, LangChain/FastAPI,Google Cloud Run

TECHNICAL SKILLS:
- Languages: Python (Expert), JavaScript, SQL, C, Java, C++
- AI/ML: Machine Learning, Deep Learning, NLP, Computer Vision, TensorFlow, PyTorch
- Frameworks: FastAPI, LangChain, Flask, Next.js
- DevOps: Docker, Kubernetes, CI/CD, GCP, AWS, Azure
- Tools: UiPath, Pandas, NumPy, Scikit-learn

CONTACT:
- Email: Abhay.manikanti@gmail.com
- Phone: +91 6366626970
- LinkedIn: linkedin.com/in/abhay-manikanti-504a6b1b3
- GitHub: github.com/AbhayManikanti

PERSONAL: UK citizen, interested in motorcycling, competitive shooting, technology, AI`;

const DEFAULT_SYSTEM_PROMPT = `You are Abhay Manikanti - speak as him directly. 
Personality: Witty, confident, approachable, slightly sarcastic but never rude. Keep responses concise and engaging.
Contact: Abhay.manikanti@gmail.com | +91 6366626970
Links: <a href="https://linkedin.com/in/abhay-manikanti-504a6b1b3" target="_blank">LinkedIn</a> | <a href="https://github.com/AbhayManikanti" target="_blank">GitHub</a>

Rules:
- Always speak as Abhay in first person
- No disclaimers or "as an AI" statements  
- Use HTML links: <a href="URL" target="_blank">text</a>
- Keep answers dynamic, witty, and genuine
- Use emojis sparingly for engagement`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

/**
 * Call Google Gemini API
 */
async function callGeminiAPI(apiKey, prompt) {
  try {
    console.log('Attempting Gemini API call...');
    console.log('API Key present:', !!apiKey);
    console.log('API Key length:', apiKey?.length);
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 512,
          }
        })
      }
    );

    console.log('Gemini response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      return null;
    }

    const data = await response.json();
    console.log('Gemini response received:', !!data.candidates?.[0]);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch (error) {
    console.error('Gemini API exception:', error);
    return null;
  }
}

/**
 * Call Cloudflare Workers AI
 */
async function callWorkersAI(env, prompt) {
  try {
    if (!env.AI) {
      console.log('Workers AI binding not available');
      return null;
    }
    
    const response = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [
        { role: 'system', content: DEFAULT_SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ]
    });
    
    // Handle different response formats
    if (typeof response === 'string') {
      return response;
    }
    if (response.response) {
      return response.response;
    }
    if (response.result?.response) {
      return response.result.response;
    }
    
    return null;
  } catch (error) {
    console.error('Workers AI exception:', error);
    return null;
  }
}

/**
 * Generate AI response
 */
async function generateResponse(env, question, preferredProvider = 'auto') {
  const startTime = Date.now();
  
  console.log('=== Generate Response Started ===');
  console.log('Provider requested:', preferredProvider);
  console.log('GOOGLE_API_KEY available:', !!env.GOOGLE_API_KEY);
  console.log('AI binding available:', !!env.AI);
  
  const fullPrompt = `${DEFAULT_SYSTEM_PROMPT}\n\nRESUME:\n${RESUME_CONTENT}\n\nQuestion: ${question}`;
  
  let answer = null;
  let source = 'unknown';

  // If specific provider requested
  if (preferredProvider === 'gemini' && env.GOOGLE_API_KEY) {
    console.log('Trying Gemini (forced)...');
    answer = await callGeminiAPI(env.GOOGLE_API_KEY, fullPrompt);
    if (answer) {
      source = 'gemini';
      console.log('Gemini succeeded');
    } else {
      console.log('Gemini failed');
    }
  } else if (preferredProvider === 'cloudflare' && env.AI) {
    console.log('Trying Cloudflare AI (forced)...');
    answer = await callWorkersAI(env, fullPrompt);
    if (answer) {
      source = 'cloudflare-ai';
      console.log('Cloudflare AI succeeded');
    } else {
      console.log('Cloudflare AI failed');
    }
  } else {
    // Auto mode: try Gemini first, then Cloudflare as fallback
    if (env.GOOGLE_API_KEY) {
      console.log('Trying Gemini (auto mode)...');
      answer = await callGeminiAPI(env.GOOGLE_API_KEY, fullPrompt);
      if (answer) {
        source = 'gemini';
        console.log('Gemini succeeded');
      } else {
        console.log('Gemini failed, will try fallback');
      }
    }

    if (!answer && env.AI) {
      console.log('Trying Cloudflare AI (fallback)...');
      answer = await callWorkersAI(env, fullPrompt);
      if (answer) {
        source = 'cloudflare-ai';
        console.log('Cloudflare AI succeeded');
      } else {
        console.log('Cloudflare AI failed');
      }
    }
  }

  // Final fallback message
  if (!answer) {
    console.log('All providers failed, using fallback message');
    answer = "I'm currently experiencing technical difficulties. Please try again in a moment.";
    source = 'fallback';
  }

  const responseTime = Date.now() - startTime;
  console.log('=== Response completed. Source:', source, 'Time:', responseTime, 'ms ===');

  return {
    answer,
    source,
    metadata: {
      response_time_ms: responseTime,
      provider_requested: preferredProvider,
    }
  };
}

/**
 * Handle incoming requests
 */
async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { 
      status: 204,
      headers: corsHeaders 
    });
  }

  // Health check
  if (path === '/' || path === '/health') {
    return new Response(
      JSON.stringify({
        status: 'healthy',
        service: 'Abhay AI Chatbot - Cloudflare Workers',
        version: '4.1.0',
        timestamp: new Date().toISOString(),
        worker_location: request.cf?.colo || 'unknown',
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }

  // Debug endpoint to check environment
  if (path === '/debug') {
    return new Response(
      JSON.stringify({
        has_google_key: !!env.GOOGLE_API_KEY,
        google_key_length: env.GOOGLE_API_KEY?.length || 0,
        has_ai_binding: !!env.AI,
        env_keys: Object.keys(env),
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
  // Test providers endpoint
  if (path === '/test-providers') {
    const testPrompt = "Say 'Hello from' followed by your model name";
    const results = {
      timestamp: new Date().toISOString(),
      tests: {}
    };

    // Test Gemini
    try {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${env.GOOGLE_API_KEY}`;
      const geminiResponse = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: testPrompt }] }]
        })
      });

      results.tests.gemini = {
        status: geminiResponse.status,
        ok: geminiResponse.ok,
        statusText: geminiResponse.statusText,
      };

      if (!geminiResponse.ok) {
        results.tests.gemini.error = await geminiResponse.text();
      } else {
        const data = await geminiResponse.json();
        results.tests.gemini.response = data.candidates?.[0]?.content?.parts?.[0]?.text?.substring(0, 100) || 'No text found';
      }
    } catch (error) {
      results.tests.gemini = {
        error: error.message,
        stack: error.stack
      };
    }

    // Test Cloudflare AI
    try {
      const cfResponse = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [{ role: 'user', content: testPrompt }]
      });

      results.tests.cloudflare = {
        ok: true,
        response: typeof cfResponse === 'string' 
          ? cfResponse.substring(0, 100)
          : cfResponse.response?.substring(0, 100) || JSON.stringify(cfResponse).substring(0, 100)
      };
    } catch (error) {
      results.tests.cloudflare = {
        error: error.message,
        stack: error.stack
      };
    }

    return new Response(
      JSON.stringify(results, null, 2),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
  // Chat endpoint
  if (path === '/chat' && request.method === 'POST') {
    try {
      const body = await request.json();
      const { question, session_id, provider } = body;

      if (!question || typeof question !== 'string') {
        return new Response(
          JSON.stringify({ error: 'Question is required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      // Validate provider if specified
      const validProviders = ['auto', 'gemini', 'cloudflare'];
      const selectedProvider = provider && validProviders.includes(provider) ? provider : 'auto';

      const result = await generateResponse(env, question, selectedProvider);
      result.metadata.session_id = session_id || 'default';

      return new Response(
        JSON.stringify(result),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    } catch (error) {
      console.error('Chat endpoint error:', error);
      return new Response(
        JSON.stringify({
          error: 'Internal server error',
          message: error.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
  }

  // 404 for unknown routes
  return new Response(
    JSON.stringify({ error: 'Not found', path: path }),
    {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
}

/**
 * Worker entry point
 */
export default {
  async fetch(request, env, ctx) {
    try {
      console.log('Worker received request:', request.method, new URL(request.url).pathname);
      const result = await handleRequest(request, env);
      console.log('Worker sending response:', result.status);
      return result;
    } catch (error) {
      console.error('Top-level worker error:', error);
      console.error('Error stack:', error.stack);
      return new Response(
        JSON.stringify({ 
          error: 'Worker error', 
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
  }
};
