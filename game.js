// ============================================
// Cookie Hunter - Google Maps Street View Game
// ============================================

// Game State
const gameState = {
    score: 0,
    cookiesCollected: 0,
    startTime: null,
    isPlaying: false,
    isMobile: false,
    currentPosition: null,
    isMapMode: false,
    startAddress: 'Times Square, New York, NY',
    cookieCount: 10,
    startLocation: null
};

// Google Maps objects
let map;
let cookieMarkers = [];
let userMarker;
let infoWindow;

// Track if Roads API error has been shown to user
let roadsApiErrorShown = false;

// Movement state for seamless navigation
let movementState = {
    isMovingForward: false,
    isMovingBackward: false,
    isMoving: false,
    movementInterval: null,
    isMovementInProgress: false
};

// DOM Elements
const instructionsOverlay = document.getElementById('instructions-overlay');
const winOverlay = document.getElementById('win-overlay');
const loadingOverlay = document.getElementById('loading-overlay');
const gameContainer = document.getElementById('game-container');
const playerThirdPerson = document.getElementById('player-third-person');
const playerSprite = document.getElementById('player-sprite');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const exitButton = document.getElementById('exit-game');
const modeButtons = document.querySelectorAll('.mode-button');

// ============================================
// Initialization
// ============================================

// This function is called by the Google Maps API callback
function initMap() {
    console.log('Initializing Google Maps...');

    // Detect mobile
    gameState.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

    // Initialize Map and Street View
    setupGameViews();

    // Hide loading, show instructions
    setTimeout(() => {
        loadingOverlay.classList.remove('active');
        instructionsOverlay.classList.add('active');
    }, 1000);
}

function setupGameViews() {
    const mapViewDiv = document.getElementById('map-view');

    // Create Map
    map = new google.maps.Map(mapViewDiv, {
        center: MAPS_CONFIG.startLocation,
        zoom: MAPS_CONFIG.streetView.zoom + 17,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        disableDefaultUI: true,
        zoomControl: true,
        mapTypeControl: false,
        keyboardShortcuts: false,
        tilt: 45
    });

    // Create User Marker represent as a pointer
    userMarker = new google.maps.Marker({
        position: MAPS_CONFIG.startLocation,
        map: map,
        title: "You",
        optimized: false,
        icon: {
            path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            fillColor: '#FF6B35',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
            scale: 10,
            rotation: 0
        },
        zIndex: 9999
    });

    console.log('Map view initialized');
}

// ============================================
// Cookie Management
// ============================================

async function generateCookieLocations() {
    cookieLocations = [];
    if (!gameState.startLocation) {
        console.error('Start location not set');
        return;
    }
    
    const center = gameState.startLocation;
    const radius = 1609; // 1 mile in meters
    
    console.log(`Generating ${gameState.cookieCount} cookies within ${radius}m radius...`);

    for (let i = 0; i < gameState.cookieCount; i++) {
        // Generate random point within radius
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * radius;

        // Convert to lat/lng offset
        const lat = center.lat + (distance / 111320) * Math.cos(angle);
        const lng = center.lng + (distance / (111320 * Math.cos(center.lat * Math.PI / 180))) * Math.sin(angle);

        // Snap to nearest road
        const snappedPos = await snapToRoad(lat, lng);
        if (snappedPos) {
            cookieLocations.push({
                id: i,
                lat: snappedPos.lat(),
                lng: snappedPos.lng(),
                collected: false
            });
        } else {
            // If snapping fails, try a few more times with different positions
            let placed = false;
            for (let attempt = 0; attempt < 5 && !placed; attempt++) {
                const retryAngle = Math.random() * 2 * Math.PI;
                const retryDistance = Math.random() * radius;
                const retryLat = center.lat + (retryDistance / 111320) * Math.cos(retryAngle);
                const retryLng = center.lng + (retryDistance / (111320 * Math.cos(center.lat * Math.PI / 180))) * Math.sin(retryAngle);
                const retrySnapped = await snapToRoad(retryLat, retryLng);
                if (retrySnapped) {
                    cookieLocations.push({
                        id: i,
                        lat: retrySnapped.lat(),
                        lng: retrySnapped.lng(),
                        collected: false
                    });
                    placed = true;
                }
            }
            // If still can't place on road, use original position as fallback
            if (!placed) {
                cookieLocations.push({
                    id: i,
                    lat: lat,
                    lng: lng,
                    collected: false
                });
            }
        }
    }

    console.log(`Generated ${cookieLocations.length} cookie locations`);
}

function placeCookieMarkers() {
    // Clear existing markers
    cookieMarkers.forEach(marker => marker.setMap(null));
    cookieMarkers = [];

    // Create info window for cookie collection
    infoWindow = new google.maps.InfoWindow();

    cookieLocations.forEach(cookie => {
        if (cookie.collected) return;

        // Create custom cookie icon
        const cookieIcon = {
            url: createCookieDataURL(),
            scaledSize: new google.maps.Size(40, 40),
            anchor: new google.maps.Point(20, 20)
        };

        const mapCookieIcon = {
            url: createCookieDataURL(),
            scaledSize: new google.maps.Size(30, 30),
            anchor: new google.maps.Point(15, 15)
        };

        // Create marker for Map View
        const mapMarker = new google.maps.Marker({
            position: { lat: cookie.lat, lng: cookie.lng },
            map: map,
            icon: mapCookieIcon,
            title: `Cookie #${cookie.id + 1}`,
            cookieId: cookie.id
        });

        // Add click listener
        const onCollect = () => collectCookie(cookie.id, [mapMarker]);
        mapMarker.addListener('click', onCollect);

        cookieMarkers.push({ mapMarker, id: cookie.id });
    });
}

function createCookieDataURL() {
    // Create a simple cookie icon as data URL
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');

    // Draw cookie
    const gradient = ctx.createRadialGradient(40, 40, 10, 40, 40, 40);
    gradient.addColorStop(0, '#D4A574');
    gradient.addColorStop(0.7, '#C8956B');
    gradient.addColorStop(1, '#B8855A');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(40, 40, 35, 0, Math.PI * 2);
    ctx.fill();

    // Add chocolate chips
    ctx.fillStyle = '#3D2817';
    const chips = [
        [30, 30], [50, 35], [35, 50], [55, 50], [40, 40]
    ];
    chips.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    // Add glow effect
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(40, 40, 38, 0, Math.PI * 2);
    ctx.stroke();

    return canvas.toDataURL();
}

function checkCookieProximity() {
    if (!gameState.currentPosition) return;

    const playerPos = gameState.currentPosition;

    cookieLocations.forEach((cookie, index) => {
        if (cookie.collected) return;

        const cookiePos = new google.maps.LatLng(cookie.lat, cookie.lng);
        const distance = google.maps.geometry.spherical.computeDistanceBetween(
            playerPos,
            cookiePos
        );

        // Auto-collect if very close
        if (distance < MAPS_CONFIG.collectionDistance) {
            const markers = cookieMarkers.find(m => m.id === cookie.id);
            if (markers) {
                collectCookie(cookie.id, [markers.mapMarker]);
            }
        }
    });
}

function collectCookie(cookieId, markers) {
    const cookie = cookieLocations.find(c => c.id === cookieId);
    if (!cookie || cookie.collected) return;

    cookie.collected = true;
    gameState.score += 100;
    gameState.cookiesCollected++;

    // Remove markers
    if (markers && Array.isArray(markers)) {
        markers.forEach(m => m.setMap(null));
    }

    // Play sound
    playCollectSound();

    // Show collection message
    if (infoWindow && markers && markers[0]) {
        infoWindow.setContent('<div style="color: #ff6b35; font-weight: bold; font-size: 16px;">🍪 Cookie Collected! +100</div>');
        infoWindow.setPosition(markers[0].getPosition());
        infoWindow.open(map);
        setTimeout(() => infoWindow.close(), 2000);
    }

    updateHUD();

    // Check win condition
    if (gameState.cookiesCollected >= gameState.cookieCount) {
        setTimeout(() => winGame(), 1000);
    }
}

// ============================================
// Game Logic
// ============================================

async function startGame() {
    // Get values from form
    const addressInput = document.getElementById('start-address');
    const cookieCountInput = document.getElementById('cookie-count');
    const errorMessage = document.getElementById('address-error');
    
    gameState.startAddress = addressInput ? addressInput.value.trim() : 'Times Square, New York, NY';
    gameState.cookieCount = cookieCountInput ? parseInt(cookieCountInput.value) || 10 : 10;
    
    // Hide error message
    if (errorMessage) {
        errorMessage.style.display = 'none';
        errorMessage.textContent = '';
    }
    
    // Geocode the address
    const geocoder = new google.maps.Geocoder();
    try {
        const result = await new Promise((resolve, reject) => {
            geocoder.geocode({ address: gameState.startAddress }, (results, status) => {
                if (status === 'OK' && results[0]) {
                    resolve(results[0].geometry.location);
                } else {
                    reject(new Error('Geocoding failed: ' + status));
                }
            });
        });
        
        gameState.startLocation = {
            lat: result.lat(),
            lng: result.lng()
        };
        
        gameState.isPlaying = true;
        gameState.score = 0;
        gameState.cookiesCollected = 0;
        gameState.startTime = Date.now();

        // Set initial position
        gameState.currentPosition = new google.maps.LatLng(gameState.startLocation.lat, gameState.startLocation.lng);
        gameState.heading = 0;

        if (map) {
            map.setCenter(gameState.currentPosition);
            map.setZoom(MAPS_CONFIG.streetView.zoom + 17);
            // Small delay to ensure map updates properly
            setTimeout(() => {
                map.panTo(gameState.currentPosition);
            }, 100);
        }
        if (userMarker) {
            userMarker.setPosition(gameState.currentPosition);
            const icon = userMarker.getIcon();
            if (icon) {
                icon.rotation = 0;
                userMarker.setIcon(icon);
            }
        }

        // Hide overlays
        instructionsOverlay.classList.remove('active');
        winOverlay.classList.remove('active');

        // Hide third person sprite in map mode (always hidden since we're in map view)
        playerThirdPerson.classList.add('hidden');

        // Setup controls based on device type
        setupKeyboardControls();
        if (gameState.isMobile) {
            setupMobileControls();
        }

        // Generate and place cookies
        await generateCookieLocations();
        placeCookieMarkers();

        updateHUD();

        // Start HUD update interval
        if (gameState.hudInterval) clearInterval(gameState.hudInterval);
        gameState.hudInterval = setInterval(updateHUD, 1000);
        
    } catch (error) {
        console.error('Error starting game:', error);
        if (errorMessage) {
            errorMessage.textContent = 'Could not find that address. Please try a different location.';
            errorMessage.style.display = 'block';
        }
    }
}

function winGame() {
    gameState.isPlaying = false;

    if (gameState.hudInterval) {
        clearInterval(gameState.hudInterval);
    }

    const finalTime = Math.floor((Date.now() - gameState.startTime) / 1000);
    const minutes = Math.floor(finalTime / 60);
    const seconds = finalTime % 60;

    document.getElementById('final-score').textContent = gameState.score;
    document.getElementById('final-time').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    document.getElementById('final-cookies').textContent = gameState.cookieCount;

    winOverlay.classList.add('active');
}

function updatePlayerSpriteAnimation(isMoving) {
    if (playerSprite) {
        if (isMoving) {
            playerSprite.style.animation = 'playerSway 0.5s ease-in-out infinite';
        } else {
            playerSprite.style.animation = 'playerSway 3s ease-in-out infinite';
        }
    }
}

function setMapType(type) {
    if (map) {
        map.setMapTypeId(type);
        modeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === type);
        });
    }
}

function exitGame() {
    gameState.isPlaying = false;
    if (gameState.hudInterval) clearInterval(gameState.hudInterval);
    
    // Stop any ongoing movement
    stopContinuousMovement();

    // Clear markers
    cookieMarkers.forEach(m => {
        if (m.mapMarker) m.mapMarker.setMap(null);
    });
    cookieMarkers = [];

    // Reset Overlays
    winOverlay.classList.remove('active');
    instructionsOverlay.classList.add('active');
    playerThirdPerson.classList.add('hidden');
}

// ============================================
// Movement Control
// ============================================

function startContinuousMovement(distance) {
    if (movementState.movementInterval) return;
    
    const moveDistance = distance;
    movementState.isMoving = true;
    
    // Continuous movement loop for seamless navigation
    movementState.movementInterval = setInterval(() => {
        if (!movementState.isMoving || !gameState.isPlaying) {
            stopContinuousMovement();
            return;
        }
        movePlayer(moveDistance);
    }, 100); // Move every 100ms for smooth movement
}

function stopContinuousMovement() {
    if (movementState.movementInterval) {
        clearInterval(movementState.movementInterval);
        movementState.movementInterval = null;
    }
    movementState.isMoving = false;
    movementState.isMovingForward = false;
    movementState.isMovingBackward = false;
    updatePlayerSpriteAnimation(false);
}

// ============================================
// Keyboard Controls
// ============================================

function setupKeyboardControls() {
    const rotateStep = 10; // degrees
    const moveDistance = 20; // meters

    // Use capture phase to catch events before Google Maps
    window.addEventListener('keydown', (e) => {
        if (!gameState.isPlaying) return;

        if (typeof gameState.heading === 'undefined') gameState.heading = 0;

        const key = e.key.toLowerCase();
        const gameKeys = ['w', 'a', 's', 'd'];

        if (gameKeys.includes(key)) {
            // Prevent Google Maps from handling these keys
            e.preventDefault();
            e.stopPropagation();

            switch (key) {
            case 'w':
                    if (!movementState.isMovingForward) {
                        movementState.isMovingForward = true;
                        startContinuousMovement(moveDistance);
                updatePlayerSpriteAnimation(true);
                    }
                break;
            case 's':
                    if (!movementState.isMovingBackward) {
                        movementState.isMovingBackward = true;
                        startContinuousMovement(-moveDistance);
                updatePlayerSpriteAnimation(true);
                    }
                break;
            case 'a':
                gameState.heading -= rotateStep;
                updateHeading();
                break;
            case 'd':
                gameState.heading += rotateStep;
                updateHeading();
                break;
        }
        }
    }, true); // Use capture phase

    window.addEventListener('keyup', (e) => {
        if (!gameState.isPlaying) return;

        const key = e.key.toLowerCase();
        if (key === 'w' && movementState.isMovingForward) {
            e.preventDefault();
            e.stopPropagation();
            movementState.isMovingForward = false;
            if (!movementState.isMovingBackward) {
                stopContinuousMovement();
            }
        } else if (key === 's' && movementState.isMovingBackward) {
            e.preventDefault();
            e.stopPropagation();
            movementState.isMovingBackward = false;
            if (!movementState.isMovingForward) {
                stopContinuousMovement();
            }
        }
    }, true); // Use capture phase
}

function updateHeading() {
    if (userMarker) {
        const icon = userMarker.getIcon();
        if (icon) {
            icon.rotation = gameState.heading;
            userMarker.setIcon(icon);
        }
    }
}

// ============================================
// Mobile/Touch Controls
// ============================================

function setupMobileControls() {
    const mobileControls = document.getElementById('mobile-controls');
    if (!mobileControls) return;
    
    mobileControls.classList.add('active');
    
    const joystickBase = document.getElementById('joystick-base');
    const joystickStick = document.getElementById('joystick-stick');
    if (!joystickBase || !joystickStick) return;
    
    const rotateStep = 5; // degrees for smoother rotation
    const moveDistance = 20; // meters
    let isTouching = false;
    let joystickCenterX = 0;
    let joystickCenterY = 0;
    
    // Calculate joystick center
    function updateJoystickCenter() {
        const rect = joystickBase.getBoundingClientRect();
        joystickCenterX = rect.left + rect.width / 2;
        joystickCenterY = rect.top + rect.height / 2;
    }
    updateJoystickCenter();
    window.addEventListener('resize', updateJoystickCenter);
    
    // Touch start
    joystickBase.addEventListener('touchstart', (e) => {
        e.preventDefault();
        isTouching = true;
        updateJoystickCenter();
    }, { passive: false });
    
    // Touch move
    document.addEventListener('touchmove', (e) => {
        if (!isTouching || !gameState.isPlaying) return;
        e.preventDefault();
        
        const touch = e.touches[0];
        const deltaX = touch.clientX - joystickCenterX;
        const deltaY = touch.clientY - joystickCenterY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const maxDistance = joystickBase.offsetWidth / 2 - joystickStick.offsetWidth / 2;
        
        // Move joystick stick
        if (distance < maxDistance) {
            joystickStick.style.transform = `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px))`;
        } else {
            const limitedX = (deltaX / distance) * maxDistance;
            const limitedY = (deltaY / distance) * maxDistance;
            joystickStick.style.transform = `translate(calc(-50% + ${limitedX}px), calc(-50% + ${limitedY}px))`;
        }
        
        // Determine movement direction
        const normalizedDistance = Math.min(distance / maxDistance, 1);
        
        if (normalizedDistance > 0.1) { // Dead zone
            // Forward/backward based on Y axis (inverted for intuitive controls)
            if (Math.abs(deltaY) > Math.abs(deltaX)) {
                if (deltaY < -10) {
                    // Forward
                    if (!movementState.isMovingForward) {
                        movementState.isMovingForward = true;
                        movementState.isMovingBackward = false;
                        startContinuousMovement(moveDistance);
                        updatePlayerSpriteAnimation(true);
                    }
                } else if (deltaY > 10) {
                    // Backward
                    if (!movementState.isMovingBackward) {
                        movementState.isMovingBackward = true;
                        movementState.isMovingForward = false;
                        startContinuousMovement(-moveDistance);
                        updatePlayerSpriteAnimation(true);
                    }
                }
            } else {
                // Left/right rotation
                if (deltaX < -10) {
                    gameState.heading -= rotateStep * normalizedDistance;
                    updateHeading();
                } else if (deltaX > 10) {
                    gameState.heading += rotateStep * normalizedDistance;
                    updateHeading();
                }
            }
        }
    }, { passive: false });
    
    // Touch end
    document.addEventListener('touchend', (e) => {
        if (!isTouching) return;
        isTouching = false;
        joystickStick.style.transform = 'translate(-50%, -50%)';
        stopContinuousMovement();
    }, { passive: false });
    
    // Prevent map interactions on touch
    const mapView = document.getElementById('map-view');
    if (mapView) {
        mapView.addEventListener('touchstart', (e) => {
            // Allow map pan but prevent zoom
            if (e.touches.length > 1) {
                e.preventDefault();
            }
        }, { passive: false });
    }
}

// Road snapping using Google Maps Roads API (via server proxy to avoid CORS)
async function snapToRoad(lat, lng) {
    try {
        // Try server proxy first (avoids CORS issues)
        const response = await fetch(
            `/api/snap-to-road?lat=${lat}&lng=${lng}`
        );
        
        if (!response.ok) {
            console.warn('Roads API request failed:', response.status, response.statusText);
            return null;
        }
        
        const data = await response.json();
        
        // Check for API errors
        if (data.error) {
            const errorMessage = data.error.message || '';
            console.warn('Roads API error:', errorMessage);
            
            // Check if Roads API is blocked/not enabled
            if (errorMessage.includes('blocked') || errorMessage.includes('RoadsService')) {
                if (!roadsApiErrorShown) {
                    roadsApiErrorShown = true;
                    console.error(
                        '%c⚠️ Roads API Not Enabled\n\n' +
                        'To enable road restriction, you need to:\n' +
                        '1. Go to Google Cloud Console: https://console.cloud.google.com/\n' +
                        '2. Select your project\n' +
                        '3. Navigate to "APIs & Services" > "Library"\n' +
                        '4. Search for "Roads API"\n' +
                        '5. Click "Enable"\n\n' +
                        'Until enabled, movement will be restricted (all movement blocked).',
                        'color: orange; font-weight: bold; font-size: 12px;'
                    );
                }
            }
            return null;
        }
        
        if (data.snappedPoints && data.snappedPoints.length > 0) {
            const snappedPoint = data.snappedPoints[0].location;
            const snappedLatLng = new google.maps.LatLng(snappedPoint.latitude, snappedPoint.longitude);
            
            // Return the snapped road point - no direction validation
            // As long as there's a road, allow movement to it for smooth navigation
            return snappedLatLng;
        }
    } catch (error) {
        // Check if it's a CORS error
        if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
            console.error('Roads API CORS error: The Roads API may need to be called from a server. Movement restriction disabled.');
        } else {
            console.warn('Road snapping error:', error.message);
        }
    }
    // Return null if snapping fails - caller should not move
    return null;
}

// Try multiple points to find a road match at intersections - prioritize straight movement
async function snapToRoadWithDirection(lat, lng, heading, currentLat, currentLng, distance) {
    // First try the target position (straight ahead)
    let snappedPos = await snapToRoad(lat, lng);
    if (snappedPos) {
        return snappedPos;
    }
    
    const currentPos = new google.maps.LatLng(currentLat, currentLng);
    
    // At intersections, prioritize straight movement by trying multiple points along straight path
    // Try points at different distances along the straight path first
    const straightDistances = [distance * 0.9, distance * 1.0, distance * 1.1, distance * 0.8, distance * 1.2];
    for (const dist of straightDistances) {
        const straightPos = google.maps.geometry.spherical.computeOffset(
            currentPos,
            dist,
            heading
        );
        snappedPos = await snapToRoad(straightPos.lat(), straightPos.lng());
        if (snappedPos) {
            return snappedPos;
        }
    }
    
    // If straight doesn't work, try points in a fan pattern with small angles first
    // Start with smaller angles close to straight, then widen the search
    const angles = [0, -3, 3, -5, 5, -10, 10, -15, 15, -30, 30, -45, 45];
    
    // Try points starting with straight ahead, then small offsets
    for (const angleOffset of angles) {
        const testHeading = heading + angleOffset;
        const testPos = google.maps.geometry.spherical.computeOffset(
            currentPos,
            distance,
            testHeading
        );
        
        snappedPos = await snapToRoad(testPos.lat(), testPos.lng());
        if (snappedPos) {
            // As long as we found a road, use it - no direction validation
            return snappedPos;
        }
    }
    
    return null;
}

async function movePlayer(distance) {
    if (!gameState.currentPosition || movementState.isMovementInProgress) return;
    
    movementState.isMovementInProgress = true;

    const heading = gameState.heading || 0;
    const currentLat = gameState.currentPosition.lat();
    const currentLng = gameState.currentPosition.lng();
    
    // Calculate target position using geometry library
    const targetPos = google.maps.geometry.spherical.computeOffset(
        gameState.currentPosition,
        distance,
        heading
    );

    // Try to snap to nearest road with direction awareness
    // This handles intersections by trying multiple directions and picking the closest match
    const snappedPos = await snapToRoadWithDirection(
        targetPos.lat(), 
        targetPos.lng(), 
        heading,
        currentLat,
        currentLng,
        Math.abs(distance)
    );

    // Only update position if we successfully snapped to a road
    if (snappedPos) {
        // Update state and UI with the snapped road position
        gameState.currentPosition = snappedPos;

    if (userMarker) {
            userMarker.setPosition(snappedPos);
    }
    if (map) {
            map.panTo(snappedPos);
    }

    checkCookieProximity();
    }
    
    movementState.isMovementInProgress = false;
}

function updateHUD() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('cookies-remaining').textContent =
        `${gameState.cookiesCollected}/${gameState.cookieCount}`;

    if (gameState.isPlaying && gameState.startTime) {
        const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        document.getElementById('timer').textContent =
            `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}

function playCollectSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    } catch (e) {
        console.log('Audio not supported');
    }
}

// ============================================
// Event Listeners
// ============================================

// Ensure DOM elements exist before attaching event listeners
if (startButton) {
startButton.addEventListener('click', startGame);
}
if (restartButton) {
restartButton.addEventListener('click', startGame);
}
if (exitButton) {
exitButton.addEventListener('click', exitGame);
}

if (modeButtons && modeButtons.length > 0) {
modeButtons.forEach(btn => {
    btn.addEventListener('click', () => setMapType(btn.dataset.mode));
});
}

// Handle API key errors
window.gm_authFailure = function () {
    loadingOverlay.classList.remove('active');
    alert('Google Maps API Key Error!\n\nPlease add your Google Maps API key to:\n1. config.js (MAPS_CONFIG.apiKey)\n2. index.html (in the Google Maps script tag)\n\nGet a key at: https://console.cloud.google.com/google/maps-apis');
};

console.log('Cookie Hunter initialized. Waiting for Google Maps API...');
