const express = require('express');
const compression = require('compression');
const path = require('path');
const API_KEYS = require('./keys.js');

const app = express();
const PORT = process.env.PORT || 8080;

// Enable gzip compression
app.use(compression());

// Serve static files from current directory
app.use(express.static(__dirname, {
    maxAge: '1d', // Cache static assets for 1 day
    etag: true
}));

// Set proper MIME types
app.use((req, res, next) => {
    if (req.path.endsWith('.js')) {
        res.type('application/javascript');
    } else if (req.path.endsWith('.css')) {
        res.type('text/css');
    } else if (req.path.endsWith('.html')) {
        res.type('text/html');
    }
    next();
});

// Serve index.html for root path
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Health check endpoint for Cloud Run
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'healthy' });
});

// Proxy endpoint for Roads API to avoid CORS issues
app.get('/api/snap-to-road', async (req, res) => {
    const { lat, lng } = req.query;
    
    if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    
    try {
        const API_KEY = API_KEYS.GOOGLE_MAPS;
        
        const response = await fetch(
            `https://roads.googleapis.com/v1/snapToRoads?path=${lat},${lng}&interpolate=true&key=${API_KEY}`
        );
        
        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Roads API proxy error:', error);
        res.status(500).json({ error: 'Failed to snap to road' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Cookie Hunter game server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to play`);
});
