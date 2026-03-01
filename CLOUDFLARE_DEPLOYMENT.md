# 🚀 Cloudflare Workers Deployment Guide

## Overview

Your AI Resume Chatbot is now configured for **Cloudflare Workers** - a serverless edge platform that runs your code globally with ultra-low latency.

## Key Features

- ⚡ **Edge Computing**: Deploys to 300+ locations worldwide
- 🤖 **Cloudflare Workers AI**: Built-in LLM inference (primary)
- 🔄 **Multi-Provider Fallback**: Gemini → Perplexity if needed
- 💰 **Free Tier**: 100,000 requests/day
- 🚀 **Instant Deploy**: Sub-second cold starts
- 🌍 **Global CDN**: Automatic edge caching

## Prerequisites

1. **Cloudflare Account**: Sign up at [cloudflare.com](https://cloudflare.com)
2. **Node.js**: Install from [nodejs.org](https://nodejs.org) (v16 or higher)
3. **Wrangler CLI**: Cloudflare's deployment tool
4. **API Keys** (optional for fallback):
   - Google Gemini API Key
   - Perplexity API Key

## Installation

### Step 1: Install Wrangler CLI

```bash
npm install -g wrangler
```

### Step 2: Login to Cloudflare

```bash
wrangler login
```

This opens your browser for authentication.

### Step 3: Install Dependencies

```bash
npm install
```

## Configuration

### Set Environment Variables (Optional)

For fallback LLM providers, add secrets:

```bash
# Add Google Gemini API key (fallback)
wrangler secret put GOOGLE_API_KEY

# Add Perplexity API key (fallback)
wrangler secret put PERPLEXITY_API_KEY
```

**Note:** Cloudflare Workers AI is the primary provider - external APIs are only used as fallbacks.

### Edit wrangler.toml (if needed)

The configuration file is already set up. You can customize:

```toml
name = "langback-api"  # Your worker name
main = "src/index.js"   # Entry point

[ai]
binding = "AI"  # Enables Cloudflare Workers AI
```

## Deployment

### Local Testing

```bash
# Run locally
npm run dev

# Or with Wrangler directly
wrangler dev
```

Visit `http://localhost:8787` to test locally.

### Deploy to Production

```bash
# Build and deploy
npm run deploy

# Or with Wrangler directly
wrangler deploy
```

**Output example:**
```
✨ Built successfully
🌍 Deploying to Cloudflare Workers...
✅ Deployed to: https://langback-api.your-subdomain.workers.dev
```

### Quick Commands

```bash
# Deploy to production
wrangler deploy

# View live logs
wrangler tail

# Local development
wrangler dev

# Check deployment status
wrangler deployments list
```

## API Endpoints

### 1. Health Check

```bash
curl https://langback-api.your-subdomain.workers.dev/health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "Abhay AI Chatbot - Cloudflare Workers",
  "version": "4.0.0",
  "timestamp": "2026-03-01T12:00:00.000Z"
}
```

### 2. Chat Endpoint

```bash
curl -X POST https://langback-api.your-subdomain.workers.dev/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is your experience at Fortive?",
    "session_id": "user123"
  }'
```

**Response:**
```json
{
  "answer": "At Fortive, I worked as an AI Intern where I...",
  "source": "cloudflare-ai",
  "metadata": {
    "session_id": "user123",
    "response_time_ms": 245,
    "resume_context": true
  }
}
```

## Custom Domain (Optional)

### Add Custom Domain in Cloudflare Dashboard

1. Go to **Workers & Pages** → Your Worker
2. Click **Settings** → **Triggers** → **Add Custom Domain**
3. Enter your domain: `api.yourdomain.com`
4. DNS is configured automatically

Or update `wrangler.toml`:

```toml
routes = [
  { pattern = "api.yourdomain.com", custom_domain = true }
]
```

Then deploy:

```bash
wrangler deploy
```

## Monitoring & Logs

### View Real-time Logs

```bash
wrangler tail
```

### Check Analytics

Visit: **Cloudflare Dashboard** → **Workers & Pages** → **Your Worker** → **Analytics**

Metrics include:
- Requests per second
- Success rate
- Response time (P50, P99)
- Errors

## Cost & Limits

### Free Tier
- ✅ 100,000 requests/day
- ✅ 10ms CPU time per request
- ✅ Cloudflare Workers AI included

### Paid Plan ($5/month)
- 10M requests/month included
- $0.50 per additional million
- Extended CPU time

## Scaling & Performance

- **Auto-scaling**: Handles traffic spikes automatically
- **Edge caching**: Common questions cached globally
- **Cold start**: ~50ms (vs. seconds for containers)
- **Global latency**: <100ms worldwide

## Troubleshooting

### Issue: Worker not deploying

```bash
# Check Wrangler version
wrangler version

# Update Wrangler
npm install -g wrangler@latest

# Re-authenticate
wrangler logout
wrangler login
```

### Issue: AI binding not working

Ensure `wrangler.toml` has:

```toml
[ai]
binding = "AI"
```

### Issue: Secrets not accessible

```bash
# List secrets
wrangler secret list

# Re-add secret
wrangler secret put GOOGLE_API_KEY
```

### Debug locally

```bash
# Run with verbose logging
wrangler dev --log-level debug
```

## Architecture

```
User Request
  ↓
Cloudflare Edge (nearest location)
  ↓
Workers AI (Llama 3.1) ← Primary
  ↓ (fallback)
Google Gemini API
  ↓ (fallback)
Perplexity API
  ↓
Response cached at edge
  ↓
User receives answer
```

## Migration from Google Cloud Run

Your previous Google Cloud Run deployment is preserved. Key differences:

| Feature | Cloud Run | Cloudflare Workers |
|---------|-----------|-------------------|
| Cold Start | 1-3s | <50ms |
| Global | Single region | 300+ locations |
| Pricing | Per-second | Per-request |
| Free Tier | Limited | 100K req/day |
| Scaling | Container-based | Instant |

## Support & Resources

- 📚 [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- 🤖 [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- 💬 [Cloudflare Discord](https://discord.gg/cloudflaredev)
- 🎓 [Workers Tutorial](https://developers.cloudflare.com/workers/get-started/guide/)

## Quick Reference

```bash
# Essential commands
wrangler login          # Authenticate
wrangler deploy         # Deploy to production
wrangler dev            # Local development
wrangler tail           # Live logs
wrangler secret put KEY # Add secret
wrangler deployments    # View deployments

# Full workflow
npm install             # Install dependencies
wrangler dev            # Test locally
wrangler deploy         # Deploy to edge
wrangler tail           # Monitor logs
```

---

**Deployed and ready! 🎉**

Your API is now running globally on Cloudflare's edge network with ultra-low latency.
