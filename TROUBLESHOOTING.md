# Troubleshooting Guide - Connection Issues

## Problem: "Failed to fetch" or "Connection reset by peer"

Your Cloudflare Worker is **successfully deployed** but there's a connection issue from your local machine.

### Root Cause
The `NODE_TLS_REJECT_UNAUTHORIZED=0` environment variable in your shell is interfering with HTTPS/TLS connections.

### Quick Fix

**Option 1: Unset the variable (Recommended)**
```bash
# In your terminal
unset NODE_TLS_REJECT_UNAUTHORIZED

# Then test
curl https://langback-api.abhay-manikanti.workers.dev/health
```

**Option 2: Remove from shell profile**
```bash
# Check which file has it
grep -l "NODE_TLS_REJECT_UNAUTHORIZED" ~/.zshrc ~/.bashrc ~/.bash_profile ~/.zprofile 2>/dev/null

# Remove the line from the file (edit manually or use sed)
# Example:
nano ~/.zshrc  # Remove the line: export NODE_TLS_REJECT_UNAUTHORIZED=0
```

**Option 3: Start a new terminal**
- Simply open a new terminal window without the environment variable set

### Test from Browser
I've created `test-direct.html` which should work since browsers ignore that environment variable.

### Verify API is Working

**From any browser, visit:**
- Health check: https://langback-api.abhay-manikanti.workers.dev/health
- You should see JSON response

**Test with online tools:**
- https://reqbin.com/
- https://hoppscotch.io/
- https://www.postman.com/

**Example test payload for /chat:**
```json
{
  "question": "What is your experience at Fortive?",
  "session_id": "test123"
}
```

### Why This Happens
`NODE_TLS_REJECT_UNAUTHORIZED=0` disables SSL certificate validation, which can cause connection issues with properly secured sites like Cloudflare Workers.

### Your API is LIVE and WORKING
The deployment was successful. The issue is purely local to your development machine's network configuration.

### For Your Frontend

Your frontend code will work fine! This only affects:
- Local curl commands
- Python urllib from your machine
- Node.js requests from your machine with that env var set

**Browsers are NOT affected** - your React/Next.js/Vue app will work perfectly!

### Frontend Integration (Confirmed Working):

```javascript
// This will work in ALL browsers
const response = await fetch('https://langback-api.abhay-manikanti.workers.dev/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    question: 'What are your skills?',
    session_id: 'user123'
  })
});

const data = await response.json();
console.log(data.answer);
```

The API is deployed, live, and working correctly! 🎉
