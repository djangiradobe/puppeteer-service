# Puppeteer Network Scanner Service

This is a standalone Puppeteer service that monitors actual network requests in real-time.

## Features

- ✅ Full Puppeteer browser automation
- ✅ Captures ALL network requests via `page.on('response')`
- ✅ Returns complete URLs with query parameters
- ✅ Works exactly like your original Express/Puppeteer code

## Deployment Options

### Option 1: Railway.app (Recommended)
1. Sign up at [railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select this `puppeteer-service` folder
4. Railway auto-detects Node.js and installs dependencies
5. Your service will be available at `https://your-app.up.railway.app`

### Option 2: Render.com
1. Sign up at [render.com](https://render.com)
2. Click "New+" → "Web Service"
3. Connect your GitHub repo
4. Set Root Directory: `puppeteer-service`
5. Build Command: `npm install`
6. Start Command: `npm start`

### Option 3: Fly.io
```bash
cd puppeteer-service
fly launch
fly deploy
```

### Option 4: Local Testing
```bash
cd puppeteer-service
npm install
npm start
```

Service runs on `http://localhost:3000`

## API Usage

### POST /scan

Scan sitemap pages for network request patterns.

**Request:**
```json
{
  "domain": "https://www.nexaexperience.com",
  "patterns": ["interact", "analytics"],
  "limit": 10
}
```

**Response:**
```json
{
  "success": true,
  "pagesScanned": 10,
  "matchesFound": 45,
  "results": [
    {
      "pageUrl": "https://www.nexaexperience.com/configurator/grand-vitara",
      "pattern": "interact",
      "requestUrl": "https://edge.adobedc.net/ee/v1/interact?configId=896efaa8...",
      "status": 200
    }
  ]
}
```

## Integration with Adobe App Builder

Once deployed, update the Adobe App Builder action with your service URL:

```javascript
// In ext.config.yaml, add environment variable:
inputs:
  LOG_LEVEL: debug
  PUPPETEER_SERVICE_URL: https://your-app.up.railway.app
```

The action will automatically use this service for full network monitoring!

## Cost

- **Railway**: Free tier includes 500 hours/month
- **Render**: Free tier available
- **Fly.io**: Free tier available

## Environment Variables

- `PORT` - Server port (default: 3000)

## Notes

- Puppeteer requires ~200MB RAM per browser instance
- Each scan opens a browser, visits pages, and closes
- Scans are capped at 20 pages to prevent timeout
