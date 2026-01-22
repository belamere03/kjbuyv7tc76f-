// ========================================
// WarrantyBaba - Data Management
// 
// AUTHENTICATION: Now handled by Node.js backend with bcrypt password hashing
// Users are stored in /app/backend/users.json with secure hashed passwords
// 
// This file now manages:
// - Session management (localStorage)
// - Login attempt limiting (anti-bruteforce)
// - Session expiry (auto logout)
// - Warranty management (localStorage)
// - Claims management (localStorage)
// ========================================

// Security Constants
const MAX_ATTEMPTS = 5;
const LOCK_TIME = 10 * 60 * 1000; // 10 minutes
const SESSION_DURATION = 60 * 60 * 1000; // 1 hour

// Initialize demo data
function initializeData() {
    // Users now managed by backend - only initialize warranties and claims
    if (!localStorage.getItem('warranties')) {
        localStorage.setItem('warranties', JSON.stringify([]));
    }

    if (!localStorage.getItem('claims')) {
        localStorage.setItem('claims', JSON.stringify([]));
    }

    if (!localStorage.getItem('loginAttempts')) {
        localStorage.setItem('loginAttempts', JSON.stringify({}));
    }
}

// Call initialization
initializeData();

// ========================================
// SESSION MANAGEMENT
// ========================================

function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    // Set session expiry when user logs in
    setSessionExpiry();
}

function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

function clearCurrentUser() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('sessionExpiry');
}

function isAuthenticated() {
    return getCurrentUser() !== null && !isSessionExpired();
}

// ========================================
// SESSION EXPIRY MANAGEMENT
// ========================================

function setSessionExpiry() {
    const expiry = Date.now() + SESSION_DURATION;
    localStorage.setItem('sessionExpiry', expiry.toString());
}

function getSessionExpiry() {
    const expiry = localStorage.getItem('sessionExpiry');
    return expiry ? parseInt(expiry) : null;
}

function isSessionExpired() {
    const expiry = getSessionExpiry();
    if (!expiry) return true;
    return Date.now() > expiry;
}

// ========================================
// LOGIN ATTEMPT LIMITING (ANTI-BRUTEFORCE)
// ========================================

function getLoginAttempts() {
    const attemptsStr = localStorage.getItem('loginAttempts');
    return attemptsStr ? JSON.parse(attemptsStr) : {};
}

function setLoginAttempts(attempts) {
    localStorage.setItem('loginAttempts', JSON.stringify(attempts));
}

function checkAccountLocked(email) {
    const attempts = getLoginAttempts();
    const userAttempts = attempts[email];
    
    if (!userAttempts) return { locked: false };
    
    // Check if account is locked
    if (userAttempts.lockedUntil && Date.now() < userAttempts.lockedUntil) {
        const remainingTime = Math.ceil((userAttempts.lockedUntil - Date.now()) / 1000 / 60);
        return { 
            locked: true, 
            remainingMinutes: remainingTime 
        };
    }
    
    // Lock expired, reset attempts
    if (userAttempts.lockedUntil && Date.now() >= userAttempts.lockedUntil) {
        delete attempts[email];
        setLoginAttempts(attempts);
    }
    
    return { locked: false };
}

function incrementLoginAttempts(email) {
    const attempts = getLoginAttempts();
    
    if (!attempts[email]) {
        attempts[email] = { count: 1 };
    } else {
        attempts[email].count += 1;
    }
    
    // Lock account if max attempts reached
    if (attempts[email].count >= MAX_ATTEMPTS) {
        attempts[email].lockedUntil = Date.now() + LOCK_TIME;
    }
    
    setLoginAttempts(attempts);
    
    return {
        count: attempts[email].count,
        locked: attempts[email].count >= MAX_ATTEMPTS,
        remainingAttempts: MAX_ATTEMPTS - attempts[email].count
    };
}

function resetLoginAttempts(email) {
    const attempts = getLoginAttempts();
    delete attempts[email];
    setLoginAttempts(attempts);
}

// ========================================
// WARRANTY MANAGEMENT
// ========================================

function getWarranties() {
    return JSON.parse(localStorage.getItem('warranties') || '[]');
}

function saveWarranties(warranties) {
    localStorage.setItem('warranties', JSON.stringify(warranties));
}

function addWarranty(warrantyData) {
    const warranties = getWarranties();
    const newWarranty = {
        id: warranties.length > 0 ? Math.max(...warranties.map(w => w.id)) + 1 : 1,
        ...warrantyData,
        createdAt: warrantyData.createdAt || new Date().toISOString()
    };
    warranties.push(newWarranty);
    saveWarranties(warranties);
    return newWarranty;
}

function getWarrantiesByUser(userId) {
    const warranties = getWarranties();
    return warranties.filter(w => w.userId === userId);
}

function getWarrantyById(warrantyId) {
    const warranties = getWarranties();
    return warranties.find(w => w.id === warrantyId);
}

function updateWarranty(warrantyId, updates) {
    const warranties = getWarranties();
    const index = warranties.findIndex(w => w.id === warrantyId);
    if (index !== -1) {
        warranties[index] = { ...warranties[index], ...updates };
        saveWarranties(warranties);
        return warranties[index];
    }
    return null;
}

function removeWarranty(warrantyId) {
    const warranties = getWarranties();
    const filtered = warranties.filter(w => w.id !== warrantyId);
    saveWarranties(filtered);
}

// ========================================
// CLAIMS MANAGEMENT
// ========================================

function getClaims() {
    return JSON.parse(localStorage.getItem('claims') || '[]');
}

function saveClaims(claims) {
    localStorage.setItem('claims', JSON.stringify(claims));
}

function addClaim(claimData) {
    const claims = getClaims();
    const newClaim = {
        id: claims.length > 0 ? Math.max(...claims.map(c => c.id)) + 1 : 1,
        ...claimData,
        createdAt: claimData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    claims.push(newClaim);
    saveClaims(claims);
    return newClaim;
}

function getClaimsByUser(userId) {
    const claims = getClaims();
    return claims.filter(c => c.userId === userId);
}

function getClaimById(claimId) {
    const claims = getClaims();
    return claims.find(c => c.id === claimId);
}

function updateClaim(claimId, updates) {
    const claims = getClaims();
    const index = claims.findIndex(c => c.id === claimId);
    if (index !== -1) {
        claims[index] = {
            ...claims[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        saveClaims(claims);
        return claims[index];
    }
    return null;
}

function removeClaim(claimId) {
    const claims = getClaims();
    const filtered = claims.filter(c => c.id !== claimId);
    saveClaims(filtered);
}
