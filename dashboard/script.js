// ================================
// Configuration
// ================================
const API_BASE_URL = 'https://saub-iotlight.azurewebsites.net/api/HandleLedCommand';
const POLL_INTERVAL = 2000; // 2 seconds

// ================================
// Global State
// ================================
let pollingIntervalId = null;
let currentMode = 'auto'; // 'auto' or 'manual'
let currentLedState = 'OFF';
let currentLightLevel = 0;

// Chart data storage
let lightLevelHistory = [];
let ledStatusHistory = [];
let timeLabels = [];
const MAX_DATA_POINTS = 20;

// Chart instances
let lightLevelChart = null;
let ledStatusChart = null;

// Connection tracking
let consecutiveErrors = 0;
const MAX_ERRORS_BEFORE_OVERLAY = 5; // 5 errors * 2 seconds = 10 seconds

// ================================
// DOM Elements
// ================================
const autoBtn = document.getElementById('autoBtn');
const manualBtn = document.getElementById('manualBtn');
const connectionStatus = document.getElementById('connectionStatus');
const toggleBtn = document.getElementById('toggleBtn');
const toggleText = document.getElementById('toggleText');
const ledStatus = document.getElementById('ledStatus');
const lightValue = document.getElementById('lightValue');
const modeValue = document.getElementById('modeValue');
const lastUpdate = document.getElementById('lastUpdate');
const lampVisual = document.getElementById('lampVisual');
const bulbGlow = document.getElementById('bulbGlow');
const bulbCenter = document.getElementById('bulbCenter');
const bulbEdge = document.getElementById('bulbEdge');
const sceneContainer = document.getElementById('sceneContainer');
const connectionError = document.getElementById('connectionError');
const dashboardViewBtn = document.getElementById('dashboardViewBtn');
const analyticsViewBtn = document.getElementById('analyticsViewBtn');
const analyticsPanel = document.getElementById('analyticsPanel');

// ================================
// Initialize Dashboard
// ================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 IoT Dashboard Initialized');
    
    // Set up event listeners
    autoBtn.addEventListener('click', () => setMode('auto'));
    manualBtn.addEventListener('click', () => setMode('manual'));
    toggleBtn.addEventListener('click', handleToggleClick);
    dashboardViewBtn.addEventListener('click', () => switchView('dashboard'));
    analyticsViewBtn.addEventListener('click', () => switchView('analytics'));
    
    // Initialize charts
    initCharts();
    
    // Start polling
    startPolling();
    
    // Initial fetch
    fetchDeviceState();
});

// ================================
// Mode Management
// ================================
function setMode(mode) {
    currentMode = mode;
    
    // Update UI
    if (mode === 'auto') {
        autoBtn.classList.add('active');
        manualBtn.classList.remove('active');
        modeValue.textContent = 'Automatic';
        toggleBtn.style.opacity = '0.5';
        toggleBtn.style.pointerEvents = 'none';
        
        // Immediately update based on current light level
        if (currentLightLevel !== null) {
            updateScene(currentLightLevel);
            // Update theme based on light level in auto mode
            if (currentLightLevel <= 30) {
                document.body.classList.add('dark-mode');
            } else {
                document.body.classList.remove('dark-mode');
            }
        }
    } else {
        manualBtn.classList.add('active');
        autoBtn.classList.remove('active');
        modeValue.textContent = 'Manual';
        toggleBtn.style.opacity = '1';
        toggleBtn.style.pointerEvents = 'auto';
        
        // Hide error overlay in manual mode
        connectionError.style.display = 'none';
        
        // Update scene based on current LED state
        updateScene(currentLedState === 'ON' ? 100 : 0);
        // Update theme based on LED state in manual mode
        if (currentLedState === 'OFF') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }
    
    console.log(`Mode switched to: ${mode}`);
}

// ================================
// Polling
// ================================
function startPolling() {
    if (pollingIntervalId) {
        clearInterval(pollingIntervalId);
    }
    
    pollingIntervalId = setInterval(fetchDeviceState, POLL_INTERVAL);
    console.log('✅ Polling started');
}

function stopPolling() {
    if (pollingIntervalId) {
        clearInterval(pollingIntervalId);
        pollingIntervalId = null;
    }
    console.log('⏹️ Polling stopped');
}

// ================================
// API Communication
// ================================
async function fetchDeviceState() {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('📥 Device state:', data);

        updateUI(data);
        updateConnectionStatus(true);
        consecutiveErrors = 0;

    } catch (error) {
        console.error('❌ Error fetching device state:', error);
        consecutiveErrors++;
        updateConnectionStatus(false);
    }
}

async function sendLedCommand(command) {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                deviceId: 'virtuallightdevice',
                command: command
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('📤 Command sent:', command, 'Response:', data);

        // Immediately fetch new state
        setTimeout(fetchDeviceState, 500);

    } catch (error) {
        console.error('❌ Error sending command:', error);
        updateConnectionStatus(false);
    }
}

// ================================
// UI Updates
// ================================
function updateUI(data) {
    if (!data) return;

    // Update LED state
    const ledState = data.ledState || 'OFF';
    currentLedState = ledState;
    ledStatus.textContent = ledState;
    ledStatus.className = `status-value ${ledState.toLowerCase()}`;

    // Update lamp visual
    if (ledState === 'ON') {
        bulbGlow.setAttribute('opacity', '1');
        bulbCenter.style.stopColor = '#FCD34D';
        bulbEdge.style.stopColor = '#FBBF24';
        toggleBtn.classList.add('active');
        toggleText.textContent = 'Turn OFF';
    } else {
        bulbGlow.setAttribute('opacity', '0');
        bulbCenter.style.stopColor = '#FFF9E6';
        bulbEdge.style.stopColor = '#D1D5DB';
        toggleBtn.classList.remove('active');
        toggleText.textContent = 'Turn ON';
    }

    // Update light level
    const lightLevel = data.lightLevel || 0;
    currentLightLevel = lightLevel;
    lightValue.textContent = `${lightLevel} lux`;

    // Update scene and theme based on mode
    if (currentMode === 'auto') {
        // In automatic mode, use light level
        updateScene(lightLevel);
        
        // Dark mode when light level is low
        if (lightLevel <= 30) {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    } else {
        // In manual mode, use LED state
        updateScene(ledState === 'ON' ? 100 : 0);
        
        // Dark mode when LED is OFF
        if (ledState === 'OFF') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }

    // Update last update time
    const now = new Date();
    lastUpdate.textContent = now.toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    // Update charts
    updateCharts(lightLevel, ledState, now);
}

function updateScene(lightLevel) {
    // Dynamic brightness calculation for smooth transitions
    // lightLevel: 0-100
    
    let brightnessState;
    
    if (lightLevel <= 30) {
        brightnessState = 'night';
    } else if (lightLevel <= 30) {
        brightnessState = 'dusk';
    } else {
        brightnessState = 'day';
    }
    
    sceneContainer.setAttribute('data-brightness', brightnessState);
    
    // Calculate percentages for smooth transitions
    const skyOpacity = Math.max(0, Math.min(100, lightLevel)) / 100;
    const moonOpacity = Math.max(0, (40 - lightLevel) / 40);
    const sunOpacity = Math.max(0, (lightLevel - 40) / 60);
    const starsOpacity = Math.max(0, (30 - lightLevel) / 30);
    
    // Apply dynamic styles for gradual transitions
    const sky = document.getElementById('sky');
    const sun = document.getElementById('sun');
    const moon = document.getElementById('moon');
    const stars = document.getElementById('stars');
    
    // Smooth sky gradient based on light level
    if (lightLevel <= 30) {
        // Night: dark blue
        sky.style.background = 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)';
    } else if (lightLevel <= 40) {
        // Early dawn: dark to purple
        const progress = (lightLevel - 30) / 10;
        sky.style.background = `linear-gradient(180deg, 
            rgb(${15 + progress * 85}, ${23 + progress * 77}, ${42 + progress * 68}) 0%, 
            rgb(${30 + progress * 70}, ${41 + progress * 79}, ${59 + progress * 81}) 100%)`;
    } else if (lightLevel <= 60) {
        // Dawn/Dusk: orange/pink
        const progress = (lightLevel - 40) / 20;
        sky.style.background = `linear-gradient(180deg, 
            rgb(${100 + progress * 35}, ${100 + progress * 107}, ${110 + progress * 125}) 0%, 
            rgb(${255 - progress * 55}, ${160 + progress * 80}, ${107 + progress * 110}) 50%,
            rgb(${255 - progress * 55}, ${217 - progress * 25}, ${179 + progress * 75}) 100%)`;
    } else if (lightLevel <= 80) {
        // Morning: light orange to blue
        const progress = (lightLevel - 60) / 20;
        sky.style.background = `linear-gradient(180deg, 
            rgb(${135 - progress * 35}, ${206 - progress * 71}, ${235 - progress * 11}) 0%, 
            rgb(${224 - progress * 0}, ${242 - progress * 0}, ${254 - progress * 0}) 100%)`;
    } else {
        // Day: bright blue sky
        sky.style.background = 'linear-gradient(180deg, #87CEEB 0%, #E0F2FE 100%)';
    }
    
    // Sun and moon smooth transitions
    sun.style.opacity = sunOpacity;
    sun.style.transform = `translateY(${(1 - sunOpacity) * 100}px) scale(${0.5 + sunOpacity * 0.5})`;
    
    moon.style.opacity = moonOpacity;
    moon.style.transform = `translateY(${(1 - moonOpacity) * -100}px) scale(${0.5 + moonOpacity * 0.5})`;
    
    stars.style.opacity = starsOpacity;
    
    // Street lights control - ON when light level <= 30, OFF when > 30 in auto mode
    const streetLights = document.querySelectorAll('.lamp-light');
    streetLights.forEach(light => {
        if (currentMode === 'auto') {
            // In auto mode, lights ON when dark (<= 30), OFF when brighter
            if (lightLevel <= 29) {
                light.classList.add('on');
            } else {
                light.classList.remove('on');
            }
        } else {
            // In manual mode, lights on when LED is OFF
            if (currentLedState === 'OFF') {
                light.classList.add('on');
            } else {
                light.classList.remove('on');
            }
        }
    });
    
    // Car headlights - same logic as street lights
    const carLights = document.querySelectorAll('.car-headlight');
    carLights.forEach(light => {
        if (currentMode === 'auto') {
            if (lightLevel <= 30) {
                light.classList.add('on');
            } else {
                light.classList.remove('on');
            }
        } else {
            if (currentLedState === 'OFF') {
                light.classList.add('on');
            } else {
                light.classList.remove('on');
            }
        }
    });
    
    console.log(`🌆 Scene updated: ${brightnessState} (light level: ${lightLevel}, street lights: ${lightLevel <= 30 ? 'ON' : 'OFF'})`);
}

function updateConnectionStatus(isConnected) {
    if (isConnected) {
        connectionStatus.classList.add('connected');
        connectionStatus.classList.remove('disconnected');
        connectionStatus.querySelector('span').textContent = 'Connected';
        connectionError.style.display = 'none';
    } else {
        connectionStatus.classList.add('disconnected');
        connectionStatus.classList.remove('connected');
        connectionStatus.querySelector('span').textContent = 'Disconnected';
        
        // Show error overlay after multiple consecutive failures
        if (consecutiveErrors >= MAX_ERRORS_BEFORE_OVERLAY && currentMode === 'auto') {
            connectionError.style.display = 'flex';
        }
    }
}

// ================================
// Event Handlers
// ================================
function handleToggleClick() {
    // Only allow toggle in manual mode
    if (currentMode !== 'manual') {
        console.log('⚠️ Toggle disabled in automatic mode');
        return;
    }

    const newState = currentLedState === 'ON' ? 'OFF' : 'ON';
    console.log(`🔄 Toggling LED: ${currentLedState} → ${newState}`);
    
    sendLedCommand(newState);
}

// ================================
// View Switching
// ================================
function switchView(view) {
    if (view === 'dashboard') {
        dashboardViewBtn.classList.add('active');
        analyticsViewBtn.classList.remove('active');
        analyticsPanel.style.display = 'none';
        document.querySelector('.right-panel').style.display = 'flex';
        document.querySelector('.left-panel').style.display = 'block';
    } else if (view === 'analytics') {
        analyticsViewBtn.classList.add('active');
        dashboardViewBtn.classList.remove('active');
        analyticsPanel.style.display = 'block';
        document.querySelector('.right-panel').style.display = 'none';
        document.querySelector('.left-panel').style.display = 'none';
    }
    
    console.log(`📊 Switched to ${view} view`);
}

// ================================
// Cleanup
// ================================
window.addEventListener('beforeunload', () => {
    stopPolling();
});

// ================================
// Charts
// ================================
function initCharts() {
    // Always use light mode colors for charts
    const textColor = '#1F2937';
    const gridColor = '#E5E7EB';
    
    // Light Level Chart
    const lightCtx = document.getElementById('lightLevelChart').getContext('2d');
    lightLevelChart = new Chart(lightCtx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [{
                label: 'Light Level (lux)',
                data: lightLevelHistory,
                borderColor: '#3B82F6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: textColor,
                        font: { size: 12, family: 'Inter' }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: textColor, maxRotation: 45 },
                    grid: { color: gridColor }
                }
            }
        }
    });
    
    // LED Status Chart
    const ledCtx = document.getElementById('ledStatusChart').getContext('2d');
    ledStatusChart = new Chart(ledCtx, {
        type: 'bar',
        data: {
            labels: timeLabels,
            datasets: [{
                label: 'LED Status',
                data: ledStatusHistory,
                backgroundColor: ledStatusHistory.map(val => 
                    val === 1 ? 'rgba(34, 197, 94, 0.7)' : 'rgba(239, 68, 68, 0.7)'
                ),
                borderColor: ledStatusHistory.map(val => 
                    val === 1 ? '#22C55E' : '#EF4444'
                ),
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: textColor,
                        font: { size: 12, family: 'Inter' }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 1,
                    ticks: { 
                        color: textColor,
                        stepSize: 1,
                        callback: function(value) {
                            return value === 1 ? 'ON' : 'OFF';
                        }
                    },
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: textColor, maxRotation: 45 },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

function updateCharts(lightLevel, ledState, timestamp) {
    const timeStr = timestamp.toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    // Add new data
    lightLevelHistory.push(lightLevel);
    ledStatusHistory.push(ledState === 'ON' ? 1 : 0);
    timeLabels.push(timeStr);
    
    // Keep only last MAX_DATA_POINTS
    if (lightLevelHistory.length > MAX_DATA_POINTS) {
        lightLevelHistory.shift();
        ledStatusHistory.shift();
        timeLabels.shift();
    }
    
    // Update chart data
    lightLevelChart.data.labels = timeLabels;
    lightLevelChart.data.datasets[0].data = lightLevelHistory;
    lightLevelChart.update('none');
    
    ledStatusChart.data.labels = timeLabels;
    ledStatusChart.data.datasets[0].data = ledStatusHistory;
    ledStatusChart.data.datasets[0].backgroundColor = ledStatusHistory.map(val => 
        val === 1 ? 'rgba(34, 197, 94, 0.7)' : 'rgba(239, 68, 68, 0.7)'
    );
    ledStatusChart.data.datasets[0].borderColor = ledStatusHistory.map(val => 
        val === 1 ? '#22C55E' : '#EF4444'
    );
    ledStatusChart.update('none');
}
