// EcoHero Tracker Logic

// State
const state = {
    co2: 0,
    water: 0,
    energy: 0,
    plantCount: 0,
    plantingMode: false,
    pendingAction: null
};

// DOM Elements
const landingPage = document.getElementById('landing-page');
const dashboard = document.getElementById('dashboard');
const enterBtn = document.getElementById('enter-garden-btn');
const gardenSvg = document.getElementById('garden-svg');
const plantLayer = document.getElementById('plant-layer');
const tooltip = document.getElementById('plant-tooltip');
const toast = document.getElementById('instruction-toast');

// Metrics Elements
const co2Val = document.getElementById('co2-val');
const waterVal = document.getElementById('water-val');
const energyVal = document.getElementById('energy-val');
const co2Ring = document.querySelector('.co2-ring');
const waterRing = document.querySelector('.water-ring');
const energyRing = document.querySelector('.energy-ring');

// Constants for Ring Calculation (r=40)
const CIRCUMFERENCE = 2 * Math.PI * 40;

// Initialization
function init() {
    // Setup GSAP defaults
    gsap.defaults({ ease: "power2.out", duration: 0.5 });

    // Animate Landing Page In
    gsap.to('.landing-content', { opacity: 1, y: 0, duration: 1, delay: 0.2 });

    // Event Listeners
    enterBtn.addEventListener('click', enterDashboard);

    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => handleAction(e, btn));
    });

    // Garden Interaction
    gardenSvg.addEventListener('click', handleGardenClick);
    gardenSvg.addEventListener('mousemove', handleGardenHover);

    // Initialize Rings
    setRingProgress(co2Ring, 0);
    setRingProgress(waterRing, 0);
    setRingProgress(energyRing, 0);

    // Initialize Garden
    updateGardenState();
}

// Transition to Dashboard
function enterDashboard() {
    const tl = gsap.timeline();

    tl.to('.landing-content', { y: -50, opacity: 0, duration: 0.5 })
        .to(landingPage, { opacity: 0, duration: 0.5 })
        .set(landingPage, { display: 'none' })
        .set(dashboard, { display: 'flex' }) // Make visible but opacity 0
        .to(dashboard, { opacity: 1, duration: 0.8, onComplete: () => dashboard.classList.add('active') })
        .from('.garden-canvas', { scale: 0.9, opacity: 0, duration: 1 }, "-=0.5")
        .from('.controls-container', { y: 100, opacity: 0, duration: 0.8 }, "-=0.8");
}

// Handle Action Log
function handleAction(e, btn) {
    // 1. Update State
    const data = btn.dataset;
    state.co2 += parseFloat(data.co2);
    state.water += parseFloat(data.water);
    state.energy += parseFloat(data.energy);
    state.plantCount++;

    // 2. Update UI Metrics
    updateMetrics();

    // 3. Button Animation (Ripple/Pulse)
    gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: "elastic.out(1, 0.3)" });

    // 4. Enter Planting Mode
    state.plantingMode = true;
    state.pendingAction = btn.querySelector('.label').innerText;

    document.body.classList.add('cursor-plant');
    toast.classList.remove('hidden');
}

// Handle Garden Click (Planting)
function handleGardenClick(e) {
    if (!state.plantingMode) return;

    const rect = gardenSvg.getBoundingClientRect();
    const x = e.clientX - rect.left;
    // Ensure we plant somewhat near the bottom or ground level, but let user choose X freely
    // We'll clamp Y to be at least 300 (middle)
    const y = Math.max(e.clientY - rect.top, 300);

    growPlant(x, y, state.pendingAction);

    // Reset Mode
    state.plantingMode = false;
    state.pendingAction = null;
    document.body.classList.remove('cursor-plant');
    toast.classList.add('hidden');
}

// Handle Garden Hover (Sway & Tooltip)
function handleGardenHover(e) {
    const rect = gardenSvg.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Tooltip Logic
    let hoveredPlant = false;

    // Check proximity to plants for sway
    const plants = plantLayer.children;
    for (let plant of plants) {
        const plantRect = plant.getBoundingClientRect();
        const plantX = plantRect.left + plantRect.width / 2 - rect.left;
        const plantY = plantRect.top + plantRect.height - rect.top; // Base of plant

        const dist = Math.abs(mouseX - plantX);

        // Sway Effect
        if (dist < 100) {
            const lean = (mouseX - plantX) * 0.1; // Lean away from mouse
            gsap.to(plant, { rotation: -lean, transformOrigin: "bottom center", duration: 0.5 });
        } else {
            gsap.to(plant, { rotation: 0, duration: 1 });
        }

        // Tooltip Check (Simple bounding box check)
        if (mouseX >= plantX - 20 && mouseX <= plantX + 20 &&
            mouseY >= plantY - 100 && mouseY <= plantY) {

            const actionName = plant.dataset.action;
            if (actionName) {
                tooltip.innerText = `Grown by: ${actionName}`;
                tooltip.style.left = `${e.clientX}px`;
                tooltip.style.top = `${e.clientY - 20}px`;
                tooltip.classList.remove('hidden');
                hoveredPlant = true;
            }
        }
    }

    if (!hoveredPlant) {
        tooltip.classList.add('hidden');
    }
}


// Update Metrics UI
function updateMetrics() {
    // Animate Numbers
    gsap.to(co2Val, { innerText: state.co2.toFixed(1), snap: { innerText: 0.1 }, duration: 1 });
    gsap.to(waterVal, { innerText: state.water.toFixed(0), snap: { innerText: 1 }, duration: 1 });
    gsap.to(energyVal, { innerText: state.energy.toFixed(1), snap: { innerText: 0.1 }, duration: 1 });

    // Animate Rings (Normalize for demo purposes, max 100)
    const maxVal = 100;
    setRingProgress(co2Ring, state.co2 / 10); // Arbitrary scale for demo
    setRingProgress(waterRing, state.water / 100);
    setRingProgress(energyRing, state.energy / 20);

    // Update Garden Visuals
    updateGardenState();
}

function setRingProgress(ring, percent) {
    const offset = CIRCUMFERENCE - (Math.min(percent, 1) * CIRCUMFERENCE);
    gsap.to(ring, { strokeDashoffset: offset, duration: 1 });
}

// Plant Generation Logic
function growPlant(x, y, actionType) {
    const scale = 0.5 + Math.random() * 0.5;

    // Create SVG Group
    const plantGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    plantGroup.setAttribute("transform", `translate(${x}, ${y}) scale(0)`);
    plantGroup.dataset.action = actionType; // Store action for tooltip

    // Randomize Colors
    const stemColors = ["#6BAF92", "#4A8B71", "#8D7B68", "#556B2F"];
    const leafColors = ["#A7D7C5", "#6BAF92", "#8FBC8F", "#98FB98"];
    const randomStemColor = stemColors[Math.floor(Math.random() * stemColors.length)];
    const randomLeafColor = leafColors[Math.floor(Math.random() * leafColors.length)];

    // Simple Plant Shape (Stem + Leaves)
    // Randomize slightly
    const height = 100 + Math.random() * 100;
    const bend = (Math.random() - 0.5) * 40;

    const stemPath = `M0,0 Q${bend},-${height / 2} 0,-${height}`;
    const stem = document.createElementNS("http://www.w3.org/2000/svg", "path");
    stem.setAttribute("d", stemPath);
    stem.setAttribute("stroke", randomStemColor);
    stem.setAttribute("stroke-width", "4");
    stem.setAttribute("fill", "none");
    stem.setAttribute("stroke-linecap", "round");

    // Leaf
    const leaf = document.createElementNS("http://www.w3.org/2000/svg", "path");
    leaf.setAttribute("d", "M0,0 Q20,-20 0,-40 Q-20,-20 0,0");
    leaf.setAttribute("fill", randomLeafColor);
    leaf.setAttribute("transform", `translate(0, -${height}) scale(0)`); // Start leaf scale 0

    plantGroup.appendChild(stem);
    plantGroup.appendChild(leaf);
    plantLayer.appendChild(plantGroup);

    // Animate Growth
    const tl = gsap.timeline();

    // 1. Sprout Up
    tl.to(plantGroup, {
        attr: { transform: `translate(${x}, ${y}) scale(${scale})` },
        duration: 0.8,
        ease: "back.out(1.7)"
    });

    // 2. Leaf Pop
    tl.to(leaf, {
        attr: { transform: `translate(0, -${height}) scale(1)` },
        duration: 0.4,
        ease: "elastic.out(1, 0.5)"
    }, "-=0.4");
}

// Background Particles
function createParticles() {
    const particleContainer = document.querySelector('.bg-particles');
    const particleCount = 20;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');

        // Random Properties
        const size = Math.random() * 10 + 5;
        const left = Math.random() * 100;
        const duration = Math.random() * 10 + 10;
        const delay = Math.random() * 5;

        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${left}%`;
        particle.style.animationDuration = `${duration}s`;
        particle.style.animationDelay = `${delay}s`;

        particleContainer.appendChild(particle);
    }
}

// Run Init
init();
// --- Interactive Garden Logic ---

function updateGardenState() {
    // 0. Base Ground
    drawGround();

    // 1. Water Reaction: River Growth
    const waterLevel = state.water; // 0 to 100+
    const riverWidth = Math.min(waterLevel / 2, 50); // Max width 50

    // Draw or update river
    drawRiver(riverWidth);

    // Flowers (Water also grows flowers)
    const flowerCount = Math.floor(waterLevel / 5);
    updateFlowers(flowerCount);

    // 2. CO2 Reaction: Trees & Scenery
    const co2Level = state.co2;
    const treeCount = Math.floor(co2Level / 2); // 1 tree per 2kg CO2
    updateTrees(treeCount);

    // 3. Energy Reaction: Sun & Animals
    const energyLevel = state.energy;
    updateSky(energyLevel);
}

// Draw Ground
function drawGround() {
    const groundLayer = document.getElementById('ground-layer');
    if (groundLayer.children.length === 0) {
        const ground = document.createElementNS("http://www.w3.org/2000/svg", "path");
        ground.setAttribute("d", "M0,500 Q400,480 800,500 L800,600 L0,600 Z");
        ground.setAttribute("fill", "#D7CCC8"); // Light earth
        groundLayer.appendChild(ground);
    }
}

// Draw River
function drawRiver(width) {
    const riverLayer = document.getElementById('river-layer');
    let river = document.getElementById('main-river');

    if (!river) {
        river = document.createElementNS("http://www.w3.org/2000/svg", "path");
        river.id = "main-river";
        river.classList.add("river-path", "river-flow");
        riverLayer.appendChild(river);
    }

    // Simple S-curve river from left to right
    // Width controls stroke-width
    // Ensure minimum visibility
    const effectiveWidth = Math.max(width, 15);

    river.setAttribute("d", "M0,500 C200,550 600,450 800,500");
    gsap.to(river, { attr: { "stroke-width": effectiveWidth }, duration: 2 });
}

// Update Trees (Background)
function updateTrees(count) {
    const sceneryLayer = document.getElementById('background-scenery');
    const currentTrees = sceneryLayer.children.length;

    if (count > currentTrees) {
        // Add new trees
        for (let i = currentTrees; i < count; i++) {
            createBackgroundTree(sceneryLayer);
        }
    }
}

function createBackgroundTree(container) {
    const x = Math.random() * 800;
    const y = 450 + Math.random() * 50; // Horizon line approx
    const scale = 0.5 + Math.random() * 0.5;

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${x}, ${y}) scale(0)`); // Start hidden

    // Trunk
    const trunk = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    trunk.setAttribute("width", "10");
    trunk.setAttribute("height", "30");
    trunk.setAttribute("x", "-5");
    trunk.setAttribute("y", "-30");
    trunk.classList.add("tree-trunk");

    // Foliage (Triangle)
    const foliage = document.createElementNS("http://www.w3.org/2000/svg", "path");
    foliage.setAttribute("d", "M0,-80 L-25,-30 L25,-30 Z");
    foliage.classList.add("tree-foliage");

    g.appendChild(trunk);
    g.appendChild(foliage);
    container.appendChild(g);

    // Animate in
    gsap.to(g, {
        attr: { transform: `translate(${x}, ${y}) scale(${scale})` },
        duration: 1,
        ease: "back.out(1.7)"
    });
}

// Update Sky (Sun & Animals)
function updateSky(energy) {
    const skyLayer = document.getElementById('sky-layer');

    // Sun
    let sun = document.getElementById('garden-sun');
    if (!sun) {
        sun = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        sun.id = "garden-sun";
        sun.setAttribute("cx", "700");
        sun.setAttribute("cy", "100");
        sun.setAttribute("r", "40");
        sun.classList.add("sun");
        skyLayer.appendChild(sun);
    }

    // Sun Glow based on energy
    const glow = 20 + energy * 2;
    sun.style.filter = `drop-shadow(0 0 ${glow}px rgba(253, 184, 19, 0.8))`;

    // Birds (every 5 energy)
    const birdCount = Math.floor(energy / 5);
    const currentBirds = skyLayer.querySelectorAll('.bird').length;

    if (birdCount > currentBirds) {
        createBird(skyLayer);
    }
}

function createBird(container) {
    const bird = document.createElementNS("http://www.w3.org/2000/svg", "path");
    bird.setAttribute("d", "M0,0 Q5,-5 10,0 Q15,-5 20,0"); // Simple M shape
    bird.setAttribute("fill", "none");
    bird.setAttribute("stroke", "#333");
    bird.setAttribute("stroke-width", "2");
    bird.classList.add("bird");

    // Random start pos
    const startY = 50 + Math.random() * 200;
    bird.style.transform = `translate(-50px, ${startY}px)`;

    container.appendChild(bird);

    // Fly animation
    gsap.to(bird, {
        x: 900,
        y: startY + (Math.random() * 50 - 25),
        duration: 10 + Math.random() * 10,
        repeat: -1,
        ease: "none",
        delay: Math.random() * 5
    });
}

// Update Flowers (Ground)
function updateFlowers(count) {
    const groundLayer = document.getElementById('ground-elements');
    const currentFlowers = groundLayer.children.length;

    if (count > currentFlowers) {
        for (let i = currentFlowers; i < count; i++) {
            createFlower(groundLayer);
        }
    }
}

function createFlower(container) {
    const x = Math.random() * 800;
    const y = 500 + Math.random() * 100; // Ground level
    const scale = 0.5 + Math.random() * 0.5;

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${x}, ${y}) scale(0)`);

    // Stem
    const stem = document.createElementNS("http://www.w3.org/2000/svg", "path");
    stem.setAttribute("d", "M0,0 Q-5,-10 0,-20");
    stem.setAttribute("stroke", "#4CAF50");
    stem.setAttribute("stroke-width", "2");
    stem.setAttribute("fill", "none");

    // Petals (Simple Circle group)
    const petals = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    petals.setAttribute("cx", "0");
    petals.setAttribute("cy", "-20");
    petals.setAttribute("r", "5");
    petals.classList.add("flower");

    // Random petal color
    const colors = ["#E91E63", "#9C27B0", "#FF5722", "#FFC107"];
    petals.style.fill = colors[Math.floor(Math.random() * colors.length)];

    g.appendChild(stem);
    g.appendChild(petals);
    container.appendChild(g);

    gsap.to(g, {
        attr: { transform: `translate(${x}, ${y}) scale(${scale})` },
        duration: 0.5,
        ease: "back.out(2)"
    });
}

