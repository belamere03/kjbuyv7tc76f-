// ========================================
// WarrantyBaba - Main App Logic
// Common functions and utilities
// With Session Expiry Management
// ========================================

// Check authentication on page load
function checkAuth() {
    // Check if session has expired
    if (isSessionExpired()) {
        clearCurrentUser();
        showNotification('Session Expired', 'Your session has expired. Please log in again.', 'warning');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
        return;
    }

    if (!isAuthenticated()) {
        window.location.href = 'index.html';
        return;
    }

    // Set up logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Set user name in navbar
    const currentUser = getCurrentUser();
    const userNameEl = document.getElementById('userName');
    if (userNameEl && currentUser) {
        userNameEl.textContent = currentUser.name;
    }
}

// Logout handler
function handleLogout() {
    clearCurrentUser();
    showNotification('Success', 'Logged out successfully', 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// Notification system (reusable)
function showNotification(title, message, type = 'info') {
    // Remove existing notification if any
    const existingNotif = document.querySelector('.notification');
    if (existingNotif) {
        existingNotif.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const iconMap = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };

    notification.innerHTML = `
        <span class="notification-icon">${iconMap[type] || iconMap.info}</span>
        <div class="notification-content">
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        </div>
        <button class="notification-close">&times;</button>
    `;

    document.body.appendChild(notification);

    // Close button
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.style.animation = 'slideInRight 0.3s ease-out reverse';
        setTimeout(() => notification.remove(), 300);
    });

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// Date formatting helpers
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

function formatDateShort(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
    });
}

function getRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
}

// Warranty status helpers
function getWarrantyStatus(expiryDate) {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));

    if (expiry < today) {
        return 'expired';
    } else if (expiry <= thirtyDaysFromNow) {
        return 'expiring';
    } else {
        return 'active';
    }
}

function getDaysUntilExpiry(expiryDate) {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
}

// Validation helpers
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[\d\s\-\+\(\)]+$/;
    return re.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

// File handling helpers
function getBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

function validateImageFile(file) {
    if (!file) return { valid: false, error: 'No file selected' };
    
    if (!file.type.startsWith('image/')) {
        return { valid: false, error: 'Please select an image file' };
    }
    
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        return { valid: false, error: 'File size must be less than 5MB' };
    }
    
    return { valid: true };
}

// Search and filter helpers
function searchItems(items, query, fields) {
    if (!query) return items;
    
    const lowerQuery = query.toLowerCase();
    return items.filter(item => {
        return fields.some(field => {
            const value = item[field];
            if (!value) return false;
            return value.toString().toLowerCase().includes(lowerQuery);
        });
    });
}

function sortItems(items, field, order = 'asc') {
    return items.sort((a, b) => {
        let aVal = a[field];
        let bVal = b[field];
        
        // Handle dates
        if (field.includes('Date') || field.includes('At')) {
            aVal = new Date(aVal);
            bVal = new Date(bVal);
        }
        
        if (order === 'asc') {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });
}

// Category icon mapper
function getCategoryIcon(category) {
    const icons = {
        'Electronics': '📱',
        'Home Appliances': '🏠',
        'Kitchen': '🍳',
        'Furniture': '🛋️',
        'Automotive': '🚗',
        'Other': '📦'
    };
    return icons[category] || '📦';
}

// Debounce helper for search inputs
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Local storage size helper
function getLocalStorageSize() {
    let total = 0;
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            total += localStorage[key].length + key.length;
        }
    }
    return (total / 1024).toFixed(2) + ' KB';
}

// Export data (for backup)
function exportData() {
    const data = {
        users: getUsers(),
        warranties: getWarranties(),
        claims: getClaims(),
        exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `warrantybaba-backup-${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
}

// Import data (for restore)
function importData(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.users) localStorage.setItem('users', JSON.stringify(data.users));
                if (data.warranties) localStorage.setItem('warranties', JSON.stringify(data.warranties));
                if (data.claims) localStorage.setItem('claims', JSON.stringify(data.claims));
                
                resolve(data);
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

// Console styling for branding
console.log(
    '%c✨ WarrantyBaba', 
    'font-size: 28px; font-weight: bold; background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%); -webkit-background-clip: text; color: transparent;'
);
console.log(
    '%cNever lose a warranty again! 🎉', 
    'font-size: 16px; color: #10b981; font-weight: 600;'
);
