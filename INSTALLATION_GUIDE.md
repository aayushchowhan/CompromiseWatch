# CompromiseWatch Extension Installation & Troubleshooting

## ✅ Installation Steps

1. **Open Chrome Extensions**
   - Go to `chrome://extensions/`
   - Or click the three dots menu → More tools → Extensions

2. **Enable Developer Mode**
   - Toggle "Developer mode" ON (top-right corner)

3. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to: `C:\rudish\booking\CompromiseWatch\extension`
   - Click "Select Folder"

## 🔧 If You Get "Service worker registration failed. Status code: 15"

This error typically means there are syntax errors in the JavaScript files. Here's how to fix it:

### Step 1: Check for Syntax Errors
1. After loading the extension, look for error details in Chrome Extensions page
2. Click "Errors" button if it appears next to the extension
3. Check the Console in Chrome DevTools (F12)

### Step 2: Common Fixes

**Fix 1: Refresh the Extension**
- Click the refresh icon next to the extension
- Or disable/enable the extension

**Fix 2: Check File Paths**
- Ensure all files exist:
  - `background.js`
  - `content.js`  
  - `popup/popup.html`
  - `popup/popup.js`
  - `icons/icon16.svg`

**Fix 3: Restart Chrome**
- Close Chrome completely
- Reopen and try installing again

## ✅ Testing the Extension

1. **Check if it's loaded**
   - Look for the CompromiseWatch icon in Chrome toolbar
   - If icon is missing, click the puzzle piece icon to see hidden extensions

2. **Test the popup**
   - Click the CompromiseWatch icon
   - Should show a popup with site information

3. **Test breach detection**
   - Visit a known breached site like adobe.com
   - Extension should show security warning

4. **Check background functionality**
   - Open Chrome DevTools (F12)
   - Go to Console tab
   - Look for "CompromiseWatch:" messages

## 🌐 Start Backend Server

The extension needs the backend server running:

```bash
cd C:\rudish\booking\CompromiseWatch\backend
python -m uvicorn main:app --reload --port 8000
```

## 📝 Manual Testing

If the extension loads but doesn't work:

1. **Test API manually**:
   - Open `http://localhost:8000/api/hibp/check-domain/adobe.com`
   - Should return breach information

2. **Check extension logs**:
   - Right-click extension icon → Inspect popup
   - Check Console for error messages

3. **Test content script**:
   - Visit any website
   - Check browser Console for CompromiseWatch messages

## 🚨 Common Error Solutions

**"Error loading ASGI app"**
- Make sure you're in the backend directory
- Check that all Python dependencies are installed

**"HIBP API rate limited"** 
- This is normal - HIBP limits requests
- Extension will use cached data

**"Backend connection failed"**
- Ensure backend server is running on port 8000
- Check firewall settings

## ✅ Success Indicators

Extension is working correctly when:
- ✅ Icon appears in Chrome toolbar
- ✅ Popup shows current site status
- ✅ Visit counts increase in dashboard
- ✅ Security warnings appear on breached sites
- ✅ Console shows "CompromiseWatch: Background service worker initialized"