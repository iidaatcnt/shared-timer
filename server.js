
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// --- Timer State ---
const DURATION = 20 * 60; // 20 minutes in seconds
let remainingTime = DURATION;
let timerId = null;
let isRunning = false;

// --- Admin Setup ---
const fs = require('fs');
const adminPath = `/${crypto.randomBytes(16).toString('hex')}`;
const adminUrl = `http://localhost:3000${adminPath}`;

// Store the admin URL for easy access
fs.writeFileSync(path.join(__dirname, 'admin_url.txt'), adminUrl, 'utf8');
console.log('---');
console.log(`Admin URL: ${adminUrl}`);
console.log('(URL also saved to admin_url.txt)');
console.log('---');


// --- WebSocket Logic ---
wss.on('connection', (ws, req) => {
    // Send current timer state to the new client
    ws.send(JSON.stringify({
        type: 'time',
        remainingTime,
        isRunning
    }));

    ws.on('message', (message) => {
        const data = JSON.parse(message);

        switch (data.type) {
            case 'start':
                if (!isRunning) {
                    startTimer();
                }
                break;
            case 'stop':
                if (isRunning) {
                    stopTimer();
                }
                break;
            case 'reset':
                 // Only allow reset from admin path
                if (req.url === adminPath) {
                    resetTimer();
                }
                break;
        }
    });
});

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

// --- Timer Controls ---
function startTimer() {
    if (isRunning) return;
    isRunning = true;
    timerId = setInterval(() => {
        remainingTime--;
        broadcast({ type: 'time', remainingTime, isRunning });

        if (remainingTime <= 0) {
            stopTimer();
            remainingTime = 0;
            broadcast({ type: 'time', remainingTime, isRunning: false });
            broadcast({ type: 'alert' });
        }
    }, 1000);
    broadcast({ type: 'time', remainingTime, isRunning });
}

function stopTimer() {
    if (!isRunning) return;
    isRunning = false;
    clearInterval(timerId);
    timerId = null;
    broadcast({ type: 'time', remainingTime, isRunning });
}

function resetTimer() {
    stopTimer();
    remainingTime = DURATION;
    broadcast({ type: 'time', remainingTime, isRunning: false });
}


// --- HTTP Server ---
app.use(express.static(path.join(__dirname, 'public')));

app.get(adminPath, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

server.listen(3000, () => {
    console.log('Server is listening on port 3000');
});
