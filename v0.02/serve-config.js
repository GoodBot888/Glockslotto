const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3002;

// Serve static files
app.use(express.static('.'));

// Serve configuration
app.get('/config', (req, res) => {
    try {
        const config = JSON.parse(fs.readFileSync('lottery-config.json', 'utf8'));
        res.json(config);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load configuration' });
    }
});

// Serve IDL (Interface Definition Language)
app.get('/idl', (req, res) => {
    try {
        const idl = JSON.parse(fs.readFileSync('idl/scalable-lottery.json', 'utf8'));
        res.json(idl);
    } catch (error) {
        res.status(500).json({ error: 'IDL not found' });
    }
});

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'scalable-lottery-frontend.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: 'v0.02'
    });
});

app.listen(PORT, () => {
    console.log(`Scalable Lottery Server running at http://localhost:${PORT}`);
    console.log('Available endpoints:');
    console.log(`  http://localhost:${PORT}/config - Lottery configuration`);
    console.log(`  http://localhost:${PORT}/idl - Anchor IDL`);
    console.log(`  http://localhost:${PORT}/ - Frontend`);
    console.log(`  http://localhost:${PORT}/health - Health check`);
});
