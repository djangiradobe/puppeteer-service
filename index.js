const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const xml2js = require('xml2js');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

/**
 * Fetch all URLs from sitemap.xml
 */
async function getPagesFromSitemap(domain, limit = 20) {
  const sitemapUrl = `${domain.replace(/\/$/, '')}/sitemap.xml`;
  
  const response = await fetch(sitemapUrl);
  const data = await response.text();
  const parsed = await xml2js.parseStringPromise(data);
  
  if (!parsed.urlset || !parsed.urlset.url) {
    throw new Error('Invalid sitemap.xml format');
  }
  
  const urls = parsed.urlset.url.map(u => u.loc[0]);
  return urls.slice(0, limit);
}

/**
 * Scan pages with Puppeteer to monitor network requests
 */
app.post('/scan', async (req, res) => {
  const { domain, patterns, limit = 10 } = req.body;
  
  if (!domain || !patterns || patterns.length === 0) {
    return res.status(400).json({
      error: 'Missing required fields: domain and patterns'
    });
  }
  
  let browser;
  const results = [];
  
  try {
    // Fetch sitemap
    console.log(`Fetching sitemap from ${domain}`);
    const pages = await getPagesFromSitemap(domain, Math.min(limit, 20));
    console.log(`Found ${pages.length} pages in sitemap`);
    
    // Launch Puppeteer
    console.log('Launching browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });
    
    const page = await browser.newPage();
    
    // Listen to network responses
    page.on('response', (response) => {
      const requestUrl = response.url();
      const status = response.status();
      const pageUrl = page.url();
      
      patterns.forEach(pattern => {
        if (requestUrl.includes(pattern)) {
          results.push({
            pageUrl,
            pattern,
            requestUrl,
            status
          });
          console.log(`Found match: ${pattern} in ${requestUrl}`);
        }
      });
    });
    
    // Visit each page
    for (let i = 0; i < pages.length; i++) {
      const pageUrl = pages[i];
      try {
        console.log(`Visiting page ${i + 1}/${pages.length}: ${pageUrl}`);
        
        await page.goto(pageUrl, {
          waitUntil: 'networkidle2',
          timeout: 60000
        });
        
        // Wait for additional resources
        await new Promise(resolve => setTimeout(resolve, 4000));
        
      } catch (err) {
        console.error(`Failed to load ${pageUrl}:`, err.message);
      }
    }
    
    console.log(`Scan complete. Found ${results.length} matching network requests`);
    
    // Return results
    res.json({
      success: true,
      pagesScanned: pages.length,
      matchesFound: results.length,
      results: results
    });
    
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'puppeteer-network-scanner' });
});

app.listen(PORT, () => {
  console.log(`🚀 Puppeteer Network Scanner running on port ${PORT}`);
  console.log(`POST /scan - Scan sitemap pages for network patterns`);
  console.log(`GET  /health - Health check`);
});
