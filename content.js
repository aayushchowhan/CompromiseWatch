// CompromiseWatch - Content Script
// Displays breach notification banner on compromised websites

let bannerElement = null;
let currentBreachData = null;

// Create the breach notification banner
function createBanner(breachData) {
  if (bannerElement) {
    bannerElement.remove();
  }
  
  const { domain, breaches, totalBreaches, highestSeverity, totalAffected } = breachData;
  
  // Create banner container
  bannerElement = document.createElement('div');
  bannerElement.id = 'compromisewatch-banner';
  bannerElement.className = 'cw-banner cw-collapsed';
  
  // Format numbers
  const formatNumber = (num) => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };
  
  // Create collapsed view
  const collapsedHTML = `
    <div class="cw-collapsed-content">
      <div class="cw-icon-container">
        <svg class="cw-shield-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="M12 8v4M12 16h.01"/>
        </svg>
      </div>
      <div class="cw-collapsed-text">
        <span class="cw-title">⚠️ Security Alert</span>
        <span class="cw-subtitle">${domain} has ${totalBreaches} known data breach${totalBreaches > 1 ? 'es' : ''}</span>
      </div>
      <div class="cw-severity-badge cw-severity-${highestSeverity.level}">
        ${highestSeverity.level.toUpperCase()}
      </div>
      <button class="cw-expand-btn" aria-label="Expand details">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      <button class="cw-close-btn" aria-label="Close banner">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  `;
  
  // Create expanded view with breach details
  const breachesHTML = breaches.slice(0, 5).map(breach => `
    <div class="cw-breach-item">
      <div class="cw-breach-header">
        <img src="${breach.LogoPath || ''}" alt="" class="cw-breach-logo" onerror="this.style.display='none'"/>
        <div class="cw-breach-info">
          <span class="cw-breach-name">${breach.Title}</span>
          <span class="cw-breach-date">Breached: ${new Date(breach.BreachDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="cw-breach-severity cw-severity-${breach.severity.level}">
          ${breach.severity.level}
        </div>
      </div>
      <p class="cw-breach-description">${breach.Description}</p>
      <div class="cw-breach-stats">
        <span class="cw-stat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="cw-stat-icon">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          ${formatNumber(breach.PwnCount)} affected
        </span>
        <span class="cw-stat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="cw-stat-icon">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          ${breach.DataClasses?.slice(0, 3).join(', ')}${breach.DataClasses?.length > 3 ? '...' : ''}
        </span>
      </div>
    </div>
  `).join('');
  
  const expandedHTML = `
    <div class="cw-expanded-content">
      <div class="cw-expanded-header">
        <h3 class="cw-expanded-title">
          <svg class="cw-shield-icon-large" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          Data Breach History for ${domain}
        </h3>
        <button class="cw-collapse-btn" aria-label="Collapse details">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="18 15 12 9 6 15"/>
          </svg>
        </button>
      </div>
      
      <div class="cw-summary-cards">
        <div class="cw-summary-card">
          <span class="cw-summary-value">${totalBreaches}</span>
          <span class="cw-summary-label">Total Breaches</span>
        </div>
        <div class="cw-summary-card">
          <span class="cw-summary-value">${formatNumber(totalAffected)}</span>
          <span class="cw-summary-label">Accounts Affected</span>
        </div>
        <div class="cw-summary-card cw-severity-${highestSeverity.level}">
          <span class="cw-summary-value">${highestSeverity.level.toUpperCase()}</span>
          <span class="cw-summary-label">Risk Level</span>
        </div>
      </div>
      
      <div class="cw-breaches-list">
        ${breachesHTML}
      </div>
      
      ${totalBreaches > 5 ? `<p class="cw-more-breaches">And ${totalBreaches - 5} more breach${totalBreaches - 5 > 1 ? 'es' : ''}...</p>` : ''}
      
      <div class="cw-footer">
        <span class="cw-powered-by">Powered by CompromiseWatch • Data from Have I Been Pwned</span>
      </div>
    </div>
  `;
  
  bannerElement.innerHTML = collapsedHTML + expandedHTML;
  
  // Insert at the top of the page
  document.body.insertBefore(bannerElement, document.body.firstChild);
  
  // Add event listeners
  bannerElement.querySelector('.cw-expand-btn').addEventListener('click', expandBanner);
  bannerElement.querySelector('.cw-collapse-btn').addEventListener('click', collapseBanner);
  bannerElement.querySelector('.cw-close-btn').addEventListener('click', closeBanner);
  
  // Animate in
  requestAnimationFrame(() => {
    bannerElement.classList.add('cw-visible');
  });
}

function expandBanner() {
  bannerElement?.classList.remove('cw-collapsed');
  bannerElement?.classList.add('cw-expanded');
}

function collapseBanner() {
  bannerElement?.classList.remove('cw-expanded');
  bannerElement?.classList.add('cw-collapsed');
}

function closeBanner() {
  bannerElement?.classList.add('cw-closing');
  setTimeout(() => {
    bannerElement?.remove();
    bannerElement = null;
  }, 300);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'BREACH_DATA' && message.data) {
    currentBreachData = message.data;
    createBanner(message.data);
  }
  sendResponse({ received: true });
});

// Request breach data for current page on load
chrome.runtime.sendMessage({ 
  type: 'GET_BREACH_DATA', 
  domain: window.location.hostname.replace('www.', '') 
}, (response) => {
  if (response?.data) {
    currentBreachData = response.data;
    createBanner(response.data);
  }
});

console.log('CompromiseWatch: Content script loaded');
