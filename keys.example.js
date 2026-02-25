// ============================================
// API Keys Configuration - EXAMPLE
// ============================================
// This is an example file. Copy this to keys.js and add your actual API keys.
// keys.js is in .gitignore and will not be committed to version control.

const API_KEYS = {
    // Google Maps API Key
    // Get one at: https://console.cloud.google.com/google/maps-apis
    // Enable: Maps JavaScript API, Street View API, Geolocation API
    GOOGLE_MAPS: 'YOUR_API_KEY_HERE'
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = API_KEYS;
}
