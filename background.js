// CompromiseWatch - Background Service Worker
'use strict';

const API_BASE = 'http://localhost:8000/api';
const HIBP_API = 'https://haveibeenpwned.com/api/v3/breaches';

// Cache for breach data to avoid repeated API calls
const breachCache = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Service worker initialization
try {
  console.log('CompromiseWatch: Service worker starting...');
} catch (error) {
  console.error('CompromiseWatch: Service worker initialization error:', error);
}

// Extract domain from URL
function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return null;
  }
}

// Calculate severity based on breach data
function calculateSeverity(breach) {
  let score = 0;
  
  // PwnCount scoring
  if (breach.PwnCount > 100000000) score += 40;
  else if (breach.PwnCount > 10000000) score += 30;
  else if (breach.PwnCount > 1000000) score += 20;
  else if (breach.PwnCount > 100000) score += 10;
  else score += 5;
  
  // Data classes scoring
  const criticalData = ['Passwords', 'Credit cards', 'Bank account numbers', 'Social security numbers'];
  const sensitiveData = ['Email addresses', 'Phone numbers', 'Physical addresses', 'Dates of birth'];
  
  breach.DataClasses?.forEach(dataClass => {
    if (criticalData.includes(dataClass)) score += 15;
    else if (sensitiveData.includes(dataClass)) score += 5;
  });
  
  // Additional flags
  if (breach.IsMalware) score += 20;
  if (breach.IsVerified) score += 5;
  if (breach.IsSensitive) score += 10;
  
  // Determine severity level
  if (score >= 60) return { level: 'critical', score, color: '#ef4444' };
  if (score >= 40) return { level: 'high', score, color: '#f97316' };
  if (score >= 20) return { level: 'medium', score, color: '#eab308' };
  return { level: 'low', score, color: '#22c55e' };
}

// Fetch breach data from HIBP API
async function fetchBreachData(domain) {
  // Check cache first
  const cached = breachCache.get(domain);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  try {
    // Clean domain (remove www., subdomains for better matching)
    const cleanDomain = domain.replace(/^www\./i, '').toLowerCase();
    
    const response = await fetch(`${HIBP_API}?Domain=${encodeURIComponent(cleanDomain)}`, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'CompromiseWatch-Extension/1.0'
      }
    });
    
    if (response.status === 404) {
      // No breaches found - cache this result
      breachCache.set(domain, { data: null, timestamp: Date.now() });
      return null;
    }
    
    if (response.status === 429) {
      // Rate limited - try cached data if available, otherwise return null
      console.warn('CompromiseWatch: HIBP API rate limited');
      const oldCached = breachCache.get(domain);
      if (oldCached) {
        return oldCached.data;
      }
      return null;
    }
    
    if (!response.ok) {
      throw new Error(`HIBP API error: ${response.status} - ${response.statusText}`);
    }
    
    const breaches = await response.json();
    
    if (breaches && breaches.length > 0) {
      // Process breaches and add severity
      const processedBreaches = breaches.map(breach => ({
        ...breach,
        severity: calculateSeverity(breach)
      }));
      
      // Sort by severity score (highest first)
      processedBreaches.sort((a, b) => b.severity.score - a.severity.score);
      
      const data = {
        domain: cleanDomain,
        breaches: processedBreaches,
        totalBreaches: processedBreaches.length,
        highestSeverity: processedBreaches[0].severity,
        totalAffected: processedBreaches.reduce((sum, b) => sum + (b.PwnCount || 0), 0)
      };
      
      // Cache the result
      breachCache.set(domain, { data, timestamp: Date.now() });
      return data;
    }
    
    // No breaches found
    breachCache.set(domain, { data: null, timestamp: Date.now() });
    return null;
    
  } catch (error) {
    console.error('CompromiseWatch: Error fetching breach data:', error);
    
    // Try to return cached data if available
    const oldCached = breachCache.get(domain);
    if (oldCached) {
      console.warn('CompromiseWatch: Using cached data due to fetch error');
      return oldCached.data;
    }
    
    return null;
  }
}

// Log visit to backend with retry logic
async function logVisit(domain, breachData, retryCount = 0) {
  const maxRetries = 2;
  
  try {
    // CRITICAL: Clean domain consistently with backend
    const cleanDomain = domain.replace(/^www\./i, '').toLowerCase().trim();
    
    const visitData = {
      domain: cleanDomain,
      has_breach: !!breachData,
      breach_count: breachData?.totalBreaches || 0,
      severity: breachData?.highestSeverity?.level || null,
      timestamp: new Date().toISOString()
    };
    
    console.log('CompromiseWatch: Logging visit for', cleanDomain, visitData);
    
    const response = await fetch(`${API_BASE}/visits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(visitData)
    });
    
    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} - ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log(`CompromiseWatch: ✅ Visit logged for ${cleanDomain}`, result);
    
  } catch (error) {
    console.error(`CompromiseWatch: ❌ Error logging visit for ${domain}:`, error);
    
    // Retry logic for network errors
    if (retryCount < maxRetries && (error.name === 'NetworkError' || error.message.includes('fetch'))) {
      console.log(`CompromiseWatch: Retrying visit log for ${domain} (attempt ${retryCount + 1}/${maxRetries})`);
      setTimeout(() => logVisit(domain, breachData, retryCount + 1), 1000 * (retryCount + 1));
    }
  }
}

// Listen for tab updates
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const domain = extractDomain(tab.url);
    
    // Filter out local, chrome, and extension URLs
    const ignoredPatterns = [
      /^localhost$/i,
      /^127\.0\.0\.1$/,
      /^192\.168\./,
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /chrome:\/\//,
      /moz-extension:\/\//,
      /chrome-extension:\/\//,
      /edge:\/\//,
      /about:/,
      /^[a-f0-9:]+$/i  // IPv6 addresses
    ];
    
    const shouldIgnore = !domain || 
      ignoredPatterns.some(pattern => pattern.test(domain)) ||
      domain.length < 4 || // Very short domains are likely invalid
      !domain.includes('.'); // Must have at least one dot
    
    if (!shouldIgnore) {
      try {
        // Fetch breach data (with caching)
        const breachData = await fetchBreachData(domain);
        
        // Log visit to backend (async, don't block UI)
        logVisit(domain, breachData).catch(error => {
          console.warn('CompromiseWatch: Failed to log visit:', error);
        });
        
        // Send breach data to content script
        try {
          await chrome.tabs.sendMessage(tabId, {
            type: 'BREACH_DATA',
            data: breachData,
            domain: domain
          });
        } catch (error) {
          // Content script might not be ready yet, or page doesn't allow content scripts
          console.debug('CompromiseWatch: Could not send message to content script:', error.message);
        }
        
        // Update extension badge
        if (breachData && breachData.totalBreaches > 0) {
          chrome.action.setBadgeText({ text: breachData.totalBreaches.toString(), tabId });
          chrome.action.setBadgeBackgroundColor({ 
            color: breachData.highestSeverity.color, 
            tabId 
          });
          
          // Set tooltip
          chrome.action.setTitle({
            title: `CompromiseWatch: ${domain} has ${breachData.totalBreaches} breach${breachData.totalBreaches > 1 ? 'es' : ''} (${breachData.highestSeverity.level} risk)`,
            tabId
          });
        } else {
          chrome.action.setBadgeText({ text: '', tabId });
          chrome.action.setTitle({
            title: `CompromiseWatch: ${domain} - No known breaches`,
            tabId
          });
        }
        
      } catch (error) {
        console.error('CompromiseWatch: Error processing tab update:', error);
      }
    }
  }
});

// Listen for messages from popup or content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_BREACH_DATA') {
    fetchBreachData(message.domain).then(data => {
      sendResponse({ data });
    });
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'GET_CURRENT_TAB_DATA') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.url) {
        const domain = extractDomain(tabs[0].url);
        const data = await fetchBreachData(domain);
        sendResponse({ domain, data });
      } else {
        sendResponse({ domain: null, data: null });
      }
    });
    return true;
  }
});

console.log('CompromiseWatch: Background service worker initialized');
