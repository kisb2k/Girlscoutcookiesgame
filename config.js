// Google Maps API Configuration
const MAPS_CONFIG = {
    // API key is now in keys.js for better security

    // Starting location (New York City - Times Square)
    // Change this to your preferred location
    startLocation: {
        lat: 40.758896,
        lng: -73.985130
    },

    // Cookie placement settings
    cookieRadius: 500, // meters - how far cookies can spawn from start
    cookieCount: 12,
    collectionDistance: 20, // meters - how close player needs to be to collect

    // Street View settings
    streetView: {
        pov: {
            heading: 0,
            pitch: 0
        },
        zoom: 1,
        addressControl: false,
        linksControl: true,
        panControl: true,
        enableCloseButton: false,
        fullscreenControl: false
    }
};

// Cookie locations will be generated on game start
// Format: { lat: number, lng: number, collected: boolean, id: number }
let cookieLocations = [];
