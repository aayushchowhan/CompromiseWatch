# CompromiseWatch Browser Extension

## Setup Instructions

### 1. Generate Icons
1. Open `icons/generate-icons.html` in your browser
2. Click "Download All Icons"
3. Move the downloaded PNGs to the `icons/` folder

### 2. Load Extension in Chrome/Edge/Brave
1. Open browser and go to `chrome://extensions/` (or `edge://extensions/`)
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select this `extension` folder
5. The CompromiseWatch icon should appear in your toolbar

### 3. Configure Backend
Make sure the FastAPI backend is running at `http://localhost:8000`

### 4. Test
1. Visit a site known to have breaches (e.g., adobe.com, linkedin.com)
2. A banner should appear at the top if breaches are found
3. Click the extension icon to see details

## Files
- `manifest.json` - Extension configuration
- `background.js` - Service worker (API calls, caching)
- `content.js` - Banner injection
- `content.css` - Banner styles
- `popup/` - Extension popup UI

## Features
- Real-time breach detection via Have I Been Pwned API
- Smart severity calculation
- Glassmorphism dark theme
- Collapsible notification banner
- Visit logging to backend for admin dashboard
