# Google Maps API Key Setup Guide

## Quick Setup

### Step 1: Get Your API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **API Key**
5. Copy your API key

### Step 2: Enable Required APIs

In the Google Cloud Console, enable these APIs:
1. **Maps JavaScript API**
2. **Street View Static API** (optional but recommended)
3. **Geolocation API** (optional for mobile location)

### Step 3: Add API Key to Your Game

**Option A: Quick Setup (Recommended)**

1. Copy the example file:
   ```bash
   cp keys.example.js keys.js
   ```

2. Edit `keys.js` and replace `YOUR_API_KEY_HERE` with your actual API key:
   ```javascript
   const API_KEYS = {
       GOOGLE_MAPS: 'AIzaSyC...'  // Your actual key here
   };
   ```

**Option B: Create keys.js from scratch**

Create a new file `keys.js` with:
```javascript
const API_KEYS = {
    GOOGLE_MAPS: 'YOUR_ACTUAL_API_KEY_HERE'
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = API_KEYS;
}
```

> [!IMPORTANT]
> The `keys.js` file is in `.gitignore` and will NOT be committed to version control. This keeps your API key secure.

### Step 4: (Optional) Restrict Your API Key

For security and cost control:

1. In Google Cloud Console, click on your API key
2. Under **Application restrictions**, select **HTTP referrers**
3. Add your domains:
   - `localhost:8080/*` (for local testing)
   - `your-domain.com/*` (for production)
   - `*.run.app/*` (for Cloud Run)

4. Under **API restrictions**, select **Restrict key**
5. Choose:
   - Maps JavaScript API
   - Street View Static API
   - Geolocation API

### Step 5: Set Usage Limits (Recommended)

To avoid unexpected charges:

1. Go to **APIs & Services** → **Quotas**
2. Set daily quotas for:
   - Maps JavaScript API: 1,000 requests/day
   - Street View: 500 requests/day

## Customizing Starting Location

Edit `config.js` to change where the game starts:

```javascript
startLocation: {
    lat: 40.758896,  // Latitude
    lng: -73.985130  // Longitude
}
```

**Popular locations:**
- New York (Times Square): `{ lat: 40.758896, lng: -73.985130 }`
- San Francisco (Golden Gate): `{ lat: 37.8199, lng: -122.4783 }`
- London (Big Ben): `{ lat: 51.5007, lng: -0.1246 }`
- Paris (Eiffel Tower): `{ lat: 48.8584, lng: 2.2945 }`
- Tokyo (Shibuya): `{ lat: 35.6595, lng: 139.7004 }`

## Testing

1. Open `index.html` in your browser
2. If you see an error about API key, check:
   - API key is correct in `keys.js`
   - APIs are enabled in Google Cloud Console
   - No typos in the key
   - `keys.js` file exists

## Cost Information

**Free Tier:**
- $200 free credit per month
- Maps JavaScript API: Free up to 28,000 loads/month
- After free tier: ~$7 per 1,000 Street View requests

**Estimated costs for low traffic:**
- 100 players/day = ~$10/month (after free credit)

## Troubleshooting

**Error: "Google Maps API Key Error"**
- Make sure you added the key to `keys.js` file
- Check that Maps JavaScript API is enabled
- Verify `keys.js` exists and is loaded before other scripts

**Error: "This page can't load Google Maps correctly"**
- API key restrictions might be too strict
- Try removing restrictions temporarily to test

**Cookies not appearing:**
- Check browser console for errors
- Make sure you're in an area with Street View coverage
- Try changing the starting location

## Support

- [Google Maps Platform Documentation](https://developers.google.com/maps/documentation)
- [API Key Best Practices](https://developers.google.com/maps/api-security-best-practices)
