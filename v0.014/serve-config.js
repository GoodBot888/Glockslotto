const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  let filePath = '';
  let contentType = 'application/json';

  if (req.url.startsWith('/vendor/')) {
    filePath = path.join(__dirname, req.url.replace(/^\//, ''));
    contentType = req.url.endsWith('.js') ? 'application/javascript' : 'application/octet-stream';
  } else if (req.url === '/config') {
    filePath = path.join(__dirname, 'lottery-config.json');
  } else if (req.url === '/idl') {
    filePath = path.join(__dirname, 'idl', 'glockslotto.json');
  } else if (req.url === '/') {
    filePath = path.join(__dirname, 'real-lottery-frontend.html');
    contentType = 'text/html';
  } else {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('File not found');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log(`  http://localhost:${PORT}/config - Lottery configuration`);
  console.log(`  http://localhost:${PORT}/idl - Anchor IDL`);
  console.log(`  http://localhost:${PORT}/ - Frontend`);
});
