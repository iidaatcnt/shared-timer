
const timerDisplay = document.getElementById('timer');
const startStopBtn = document.getElementById('startStopBtn');
const resetBtn = document.getElementById('resetBtn');

const ws = new WebSocket(`ws://${window.location.host}`);

let isAdmin = window.location.pathname.length > 1; // Basic check if it's the admin page

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === 'time') {
        updateTimer(data.remainingTime);
        updateButton(data.isRunning);
    } else if (data.type === 'alert') {
        // Optional: Visual/Audio alert when timer ends
        document.body.style.backgroundColor = '#d9534f';
        setTimeout(() => {
             document.body.style.backgroundColor = '#f0f2f5';
        }, 1000);
    }
};

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function updateTimer(time) {
    timerDisplay.textContent = formatTime(time);
}

function updateButton(isRunning) {
    if (isRunning) {
        startStopBtn.textContent = 'ストップ';
        startStopBtn.classList.add('running');
    } else {
        startStopBtn.textContent = 'スタート';
        startStopBtn.classList.remove('running');
    }
}

startStopBtn.addEventListener('click', () => {
    if (startStopBtn.classList.contains('running')) {
        ws.send(JSON.stringify({ type: 'stop' }));
    } else {
        ws.send(JSON.stringify({ type: 'start' }));
    }
});

if (resetBtn) {
    resetBtn.addEventListener('click', () => {
        ws.send(JSON.stringify({ type: 'reset' }));
    });
}
