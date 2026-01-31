// ============================================
// ISLAND FORTUNE - GAME LOGIC
// ============================================

// Game State
const game = {
    resources: {
        wood: 0,
        stone: 0,
        fiber: 0,
        fish: 0
    },
    rates: {
        wood: 0,
        stone: 0,
        fiber: 0,
        fish: 0
    },
    gatherers: 0,
    gathererCost: 100,
    gathererProduction: 1,
    clickMultiplier: 1,
    multiplierCost: 250,
    level: 1,
    clicks: 0,
    totalResources: 0,
    tokens: 0,
    score: 0,
    totalUpgrades: 0,
    lastSpin: null,
    walletConnected: false,
    walletAddress: null
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadGame();
    setupEventListeners();
    startGameLoop();
    updateAllUI();
    checkDailySpin();
    showNotification('🏝️ Welcome castaway! Click to gather resources!');
});

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Click button
    document.getElementById('click-button').addEventListener('click', handleClick);
    
    // Upgrades
    document.getElementById('buy-gatherer').addEventListener('click', buyGatherer);
    document.getElementById('buy-multiplier').addEventListener('click', buyMultiplier);
    
    // Wallet
    document.getElementById('wallet-connect').addEventListener('click', connectWallet);
    
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // Spin
    document.getElementById('spin-btn').addEventListener('click', dailySpin);
}

// ============================================
// CORE GAMEPLAY
// ============================================

function handleClick() {
    const amount = game.clickMultiplier;
    const btn = document.getElementById('click-button');
    
    // Distribute resources
    const resources = ['wood', 'stone', 'fiber', 'fish'];
    const resource = resources[Math.floor(Math.random() * resources.length)];
    
    game.resources[resource] += amount;
    game.clicks++;
    game.totalResources += amount;
    game.score += amount;
    
    // Visual feedback
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        btn.style.transform = 'scale(1)';
    }, 100);
    
    // Level up check
    const requiredForNextLevel = game.level * 100;
    if (game.totalResources >= requiredForNextLevel) {
        game.level++;
        game.clickMultiplier++;
        showNotification(`🎉 Level UP! Now Level ${game.level}! Click power increased!`);
    }
    
    // Calculate tokens (0.1 token per resource)
    game.tokens = Math.floor(game.totalResources * 0.1);
    
    updateAllUI();
    saveGame();
}

function buyGatherer() {
    if (game.resources.wood >= game.gathererCost) {
        game.resources.wood -= game.gathererCost;
        game.gatherers++;
        game.totalUpgrades++;
        
        // Increase production rates
        Object.keys(game.rates).forEach(resource => {
            game.rates[resource] += game.gathererProduction;
        });
        
        // Increase cost
        game.gathererCost = Math.floor(game.gathererCost * 1.5);
        
        showNotification(`✅ Auto Gatherer purchased! +${game.gathererProduction}/sec to all resources!`);
        updateAllUI();
        saveGame();
    } else {
        showNotification(`❌ Not enough wood! Need ${game.gathererCost} 🪵`);
    }
}

function buyMultiplier() {
    if (game.resources.stone >= game.multiplierCost) {
        game.resources.stone -= game.multiplierCost;
        game.clickMultiplier++;
        game.totalUpgrades++;
        
        // Increase cost
        game.multiplierCost = Math.floor(game.multiplierCost * 1.8);
        
        showNotification(`⚡ Click multiplier upgraded! Now +${game.clickMultiplier} per click!`);
        updateAllUI();
        saveGame();
    } else {
        showNotification(`❌ Not enough stone! Need ${game.multiplierCost} 🪨`);
    }
}

// ============================================
// PASSIVE INCOME (IDLE MECHANICS)
// ============================================

function startGameLoop() {
    // Update every second
    setInterval(() => {
        // Add passive resources
        Object.keys(game.rates).forEach(resource => {
            if (game.rates[resource] > 0) {
                game.resources[resource] += game.rates[resource];
                game.totalResources += game.rates[resource];
                game.score += game.rates[resource];
            }
        });
        
        // Recalculate tokens
        game.tokens = Math.floor(game.totalResources * 0.1);
        
        updateAllUI();
        
        // Auto-save every 10 seconds
        if (Date.now() % 10000 < 1000) {
            saveGame();
        }
    }, 1000);
}

// ============================================
// DAILY SPIN
// ============================================

function dailySpin() {
    const now = Date.now();
    const lastSpin = game.lastSpin || 0;
    const timeSinceLastSpin = now - lastSpin;
    const dayInMs = 24 * 60 * 60 * 1000;
    
    if (timeSinceLastSpin < dayInMs) {
        const timeLeft = dayInMs - timeSinceLastSpin;
        const hoursLeft = Math.floor(timeLeft / (60 * 60 * 1000));
        const minutesLeft = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
        showNotification(`⏰ Next spin available in ${hoursLeft}h ${minutesLeft}m`);
        return;
    }
    
    // Animate wheel
    const wheel = document.getElementById('spin-wheel');
    const btn = document.getElementById('spin-btn');
    wheel.classList.add('spinning');
    btn.disabled = true;
    
    setTimeout(() => {
        wheel.classList.remove('spinning');
        btn.disabled = false;
        
        // Determine reward
        const random = Math.random();
        let reward;
        
        if (random < 0.4) {
            // 40% - Resources
            const amount = 100 + Math.floor(Math.random() * 400);
            const resources = ['wood', 'stone', 'fiber', 'fish'];
            const resource = resources[Math.floor(Math.random() * resources.length)];
            game.resources[resource] += amount;
            reward = `💰 ${amount} ${resource}!`;
        } else if (random < 0.7) {
            // 30% - Tokens
            const amount = 50 + Math.floor(Math.random() * 150);
            game.tokens += amount;
            reward = `🪙 ${amount} $ISLAND tokens!`;
        } else if (random < 0.9) {
            // 20% - Multiplier boost (temporary)
            reward = `⚡ 2x Multiplier for 1 hour!`;
            showNotification('⚡ 2x boost activated! (Feature coming soon)');
        } else {
            // 10% - JACKPOT
            game.tokens += 1000;
            game.resources.wood += 500;
            game.resources.stone += 500;
            reward = `🎉 JACKPOT! 1000 tokens + 500 wood + 500 stone!`;
        }
        
        document.getElementById('spin-result').textContent = reward;
        showNotification(`🎰 You won: ${reward}`);
        
        game.lastSpin = now;
        checkDailySpin();
        updateAllUI();
        saveGame();
    }, 2000);
}

function checkDailySpin() {
    const now = Date.now();
    const lastSpin = game.lastSpin || 0;
    const timeSinceLastSpin = now - lastSpin;
    const dayInMs = 24 * 60 * 60 * 1000;
    
    const spinBtn = document.getElementById('spin-btn');
    const timer = document.getElementById('spin-timer');
    
    if (timeSinceLastSpin < dayInMs) {
        const timeLeft = dayInMs - timeSinceLastSpin;
        const hoursLeft = Math.floor(timeLeft / (60 * 60 * 1000));
        const minutesLeft = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
        
        spinBtn.disabled = true;
        timer.textContent = `Next spin: ${hoursLeft}h ${minutesLeft}m`;
    } else {
        spinBtn.disabled = false;
        timer.textContent = 'Available now!';
    }
}

// ============================================
// WALLET CONNECTION (SIMULATION)
// ============================================

function connectWallet() {
    const btn = document.getElementById('wallet-connect');
    
    if (!game.walletConnected) {
        // Simulate wallet connection
        game.walletConnected = true;
        game.walletAddress = '0x' + Math.random().toString(16).substr(2, 8).toUpperCase() + '...' + 
                             Math.random().toString(16).substr(2, 4).toUpperCase();
        
        btn.textContent = `✅ ${game.walletAddress}`;
        btn.style.background = 'linear-gradient(135deg, #11998e, #38ef7d)';
        
        showNotification('✅ Wallet connected! (Simulated - Web3 coming soon)');
    } else {
        // Disconnect
        game.walletConnected = false;
        game.walletAddress = null;
        
        btn.textContent = '🔗 Connect Wallet (Base Network)';
        btn.style.background = 'linear-gradient(135deg, #11998e, #38ef7d)';
        
        showNotification('Wallet disconnected');
    }
}

// ============================================
// UI UPDATES
// ============================================

function updateAllUI() {
    // Resources
    document.getElementById('wood-count').textContent = Math.floor(game.resources.wood);
    document.getElementById('stone-count').textContent = Math.floor(game.resources.stone);
    document.getElementById('fiber-count').textContent = Math.floor(game.resources.fiber);
    document.getElementById('fish-count').textContent = Math.floor(game.resources.fish);
    
    // Rates
    document.getElementById('wood-rate').textContent = game.rates.wood.toFixed(1);
    document.getElementById('stone-rate').textContent = game.rates.stone.toFixed(1);
    document.getElementById('fiber-rate').textContent = game.rates.fiber.toFixed(1);
    document.getElementById('fish-rate').textContent = game.rates.fish.toFixed(1);
    
    // Stats
    document.getElementById('level').textContent = game.level;
    document.getElementById('total-score').textContent = Math.floor(game.score).toLocaleString();
    document.getElementById('tokens').textContent = Math.floor(game.tokens);
    document.getElementById('your-leaderboard-score').textContent = Math.floor(game.score);
    
    // Upgrades
    document.getElementById('gatherer-count').textContent = game.gatherers;
    document.getElementById('gatherer-cost').textContent = game.gathererCost;
    document.getElementById('gatherer-production').textContent = game.gathererProduction;
    
    document.getElementById('multiplier-level').textContent = game.clickMultiplier;
    document.getElementById('multiplier-cost').textContent = game.multiplierCost;
    document.getElementById('multiplier-next').textContent = game.clickMultiplier + 1;
    
    // Upgrade buttons
    const gathererBtn = document.getElementById('buy-gatherer');
    const multiplierBtn = document.getElementById('buy-multiplier');
    
    gathererBtn.disabled = game.resources.wood < game.gathererCost;
    multiplierBtn.disabled = game.resources.stone < game.multiplierCost;
    
    // Achievements
    updateAchievements();
    
    // Quests
    updateQuests();
}

function updateAchievements() {
    // Achievement 1: Gather 100 resources
    const ach1Progress = Math.min(game.totalResources, 100);
    const ach1Percent = (ach1Progress / 100) * 100;
    document.getElementById('achievement-1').style.width = ach1Percent + '%';
    document.getElementById('ach-1-progress').textContent = Math.floor(ach1Progress);
    
    // Achievement 2: Click 1000 times
    const ach2Progress = Math.min(game.clicks, 1000);
    const ach2Percent = (ach2Progress / 1000) * 100;
    document.getElementById('achievement-2').style.width = ach2Percent + '%';
    document.getElementById('ach-2-progress').textContent = game.clicks;
    
    // Achievement 3: Have 10,000 resources
    const ach3Progress = Math.min(game.totalResources, 10000);
    const ach3Percent = (ach3Progress / 10000) * 100;
    document.getElementById('achievement-3').style.width = ach3Percent + '%';
    document.getElementById('ach-3-progress').textContent = Math.floor(game.totalResources);
}

function updateQuests() {
    // Quest 1: Gather 500 resources
    const quest1Progress = Math.min(game.totalResources, 500);
    const quest1Percent = (quest1Progress / 500) * 100;
    document.getElementById('quest-1').style.width = quest1Percent + '%';
    document.getElementById('quest-1-progress').textContent = Math.floor(quest1Progress);
    
    // Quest 2: Buy 5 upgrades
    const quest2Progress = Math.min(game.totalUpgrades, 5);
    const quest2Percent = (quest2Progress / 5) * 100;
    document.getElementById('quest-2').style.width = quest2Percent + '%';
    document.getElementById('quest-2-progress').textContent = game.totalUpgrades;
    
    // Quest 3: Reach level 10
    const quest3Progress = Math.min(game.level, 10);
    const quest3Percent = (quest3Progress / 10) * 100;
    document.getElementById('quest-3').style.width = quest3Percent + '%';
    document.getElementById('quest-3-progress').textContent = game.level;
}

// ============================================
// TABS
// ============================================

function switchTab(tabName) {
    // Remove active class from all tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Show selected tab
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    const selectedContent = document.getElementById(`${tabName}-content`);
    
    if (selectedBtn && selectedContent) {
        selectedBtn.classList.add('active');
        selectedContent.classList.add('active');
    }
}

// ============================================
// NOTIFICATIONS
// ============================================

function showNotification(message) {
    const notif = document.getElementById('notification');
    notif.textContent = message;
    notif.style.display = 'block';
    
    setTimeout(() => {
        notif.style.display = 'none';
    }, 3000);
}

// ============================================
// SAVE / LOAD
// ============================================

function saveGame() {
    const saveData = {
        resources: game.resources,
        rates: game.rates,
        gatherers: game.gatherers,
        gathererCost: game.gathererCost,
        clickMultiplier: game.clickMultiplier,
        multiplierCost: game.multiplierCost,
        level: game.level,
        clicks: game.clicks,
        totalResources: game.totalResources,
        tokens: game.tokens,
        score: game.score,
        totalUpgrades: game.totalUpgrades,
        lastSpin: game.lastSpin,
        walletConnected: game.walletConnected,
        walletAddress: game.walletAddress,
        savedAt: Date.now()
    };
    
    localStorage.setItem('islandFortune', JSON.stringify(saveData));
}

function loadGame() {
    const saved = localStorage.getItem('islandFortune');
    
    if (saved) {
        const data = JSON.parse(saved);
        
        game.resources = data.resources || game.resources;
        game.rates = data.rates || game.rates;
        game.gatherers = data.gatherers || 0;
        game.gathererCost = data.gathererCost || 100;
        game.clickMultiplier = data.clickMultiplier || 1;
        game.multiplierCost = data.multiplierCost || 250;
        game.level = data.level || 1;
        game.clicks = data.clicks || 0;
        game.totalResources = data.totalResources || 0;
        game.tokens = data.tokens || 0;
        game.score = data.score || 0;
        game.totalUpgrades = data.totalUpgrades || 0;
        game.lastSpin = data.lastSpin || null;
        game.walletConnected = data.walletConnected || false;
        game.walletAddress = data.walletAddress || null;
        
        // Restore wallet UI if connected
        if (game.walletConnected && game.walletAddress) {
            const btn = document.getElementById('wallet-connect');
            btn.textContent = `✅ ${game.walletAddress}`;
            btn.style.background = 'linear-gradient(135deg, #11998e, #38ef7d)';
        }
        
        console.log('Game loaded successfully!');
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Reset game (for testing)
window.resetGame = function() {
    if (confirm('Are you sure you want to reset your game? This cannot be undone!')) {
        localStorage.removeItem('islandFortune');
        location.reload();
    }
};

// Export save data (for backup)
window.exportSave = function() {
    const saveData = localStorage.getItem('islandFortune');
    console.log('Your save data:');
    console.log(saveData);
    alert('Save data copied to console! Press F12 to view.');
};

console.log('🏝️ Island Fortune loaded!');
console.log('Commands: resetGame() - Reset progress | exportSave() - Export save data');