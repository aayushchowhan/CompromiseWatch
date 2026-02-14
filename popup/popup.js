// CompromiseWatch Popup Script

document.addEventListener('DOMContentLoaded', () => {
  initPopup();
});

async function initPopup() {
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = statusIndicator.querySelector('.status-text');
  const siteDomain = document.getElementById('siteDomain');
  const siteStatus = document.getElementById('siteStatus');
  const safeCard = document.getElementById('safeCard');
  const breachCard = document.getElementById('breachCard');
  const errorCard = document.getElementById('errorCard');

  try {
    // Request current tab data from background script
    const response = await chrome.runtime.sendMessage({ type: 'GET_CURRENT_TAB_DATA' });
    
    if (!response || !response.domain) {
      showError('Unable to detect current site');
      return;
    }

    siteDomain.textContent = response.domain;
    
    if (response.domain.includes('localhost') || response.domain.includes('chrome://')) {
      showError('This page cannot be checked');
      siteStatus.textContent = 'Internal page';
      return;
    }

    if (response.data) {
      // Breach found
      showBreachData(response.data);
      statusIndicator.className = 'status-indicator breach';
      statusText.textContent = 'Breach Detected';
      siteStatus.textContent = 'Security incidents found';
    } else {
      // No breach
      showSafe();
      statusIndicator.className = 'status-indicator safe';
      statusText.textContent = 'No Issues';
      siteStatus.textContent = 'No known breaches';
    }
  } catch (error) {
    console.error('CompromiseWatch: Popup error:', error);
    showError('Error checking site');
  }
}

function showSafe() {
  document.getElementById('safeCard').style.display = 'block';
  document.getElementById('breachCard').style.display = 'none';
  document.getElementById('errorCard').style.display = 'none';
}

function showBreachData(data) {
  const breachCard = document.getElementById('breachCard');
  const safeCard = document.getElementById('safeCard');
  const errorCard = document.getElementById('errorCard');
  
  safeCard.style.display = 'none';
  errorCard.style.display = 'none';
  breachCard.style.display = 'block';
  
  // Set severity class
  breachCard.className = `result-card breach-card severity-${data.highestSeverity.level}`;
  
  // Update badge
  const severityBadge = document.getElementById('severityBadge');
  severityBadge.textContent = data.highestSeverity.level.toUpperCase();
  severityBadge.className = `severity-badge ${data.highestSeverity.level}`;
  
  // Update title and description
  document.getElementById('breachTitle').textContent = 
    `${data.totalBreaches} Breach${data.totalBreaches > 1 ? 'es' : ''} Detected`;
  document.getElementById('breachDescription').textContent = 
    `This domain has known security incidents affecting user data.`;
  
  // Update stats
  document.getElementById('breachCount').textContent = data.totalBreaches;
  document.getElementById('affectedCount').textContent = formatNumber(data.totalAffected);
  
  // Latest breach date
  const latestDate = new Date(data.breaches[0].BreachDate);
  document.getElementById('latestBreach').textContent = latestDate.getFullYear();
  
  // Populate breach list
  const breachList = document.getElementById('breachList');
  breachList.innerHTML = data.breaches.slice(0, 5).map(breach => `
    <div class="breach-item">
      <img src="${breach.LogoPath || ''}" alt="" class="breach-logo" 
           onerror="this.style.display='none'"/>
      <div class="breach-info">
        <span class="breach-name">${breach.Title}</span>
        <span class="breach-date">${formatDate(breach.BreachDate)} • ${formatNumber(breach.PwnCount)} affected</span>
      </div>
      <span class="breach-severity severity-badge ${breach.severity.level}">
        ${breach.severity.level}
      </span>
    </div>
  `).join('');
}

function showError(message) {
  document.getElementById('safeCard').style.display = 'none';
  document.getElementById('breachCard').style.display = 'none';
  document.getElementById('errorCard').style.display = 'block';
  document.getElementById('errorMessage').textContent = message;
  
  const statusIndicator = document.getElementById('statusIndicator');
  statusIndicator.className = 'status-indicator error';
  statusIndicator.querySelector('.status-text').textContent = 'Unable to Check';
}

function formatNumber(num) {
  if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short'
  });
}
