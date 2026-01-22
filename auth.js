// ========================================
// WarrantyBaba - Authentication
// With Login Attempt Limiting & Session Expiry
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    // Check if already logged in
    if (isAuthenticated()) {
        window.location.href = 'home.html';
        return;
    }

    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegisterLink = document.getElementById('showRegister');
    const showLoginLink = document.getElementById('showLogin');

    // Toggle between login and register forms
    if (showRegisterLink) {
        showRegisterLink.addEventListener('click', function(e) {
            e.preventDefault();
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
        });
    }

    if (showLoginLink) {
        showLoginLink.addEventListener('click', function(e) {
            e.preventDefault();
            registerForm.style.display = 'none';
            loginForm.style.display = 'block';
        });
    }

    // Login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;

            // Check if account is locked
            const lockStatus = checkAccountLocked(email);
            if (lockStatus.locked) {
                showNotification(
                    '🔒 Account Locked', 
                    `Too many failed attempts. Try again in ${lockStatus.remainingMinutes} minute(s).`, 
                    'error'
                );
                return;
            }

            try {
                // Call backend API for login
                const response = await fetch('http://localhost:3001/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (!response.ok || !data.success) {
                    // Increment failed login attempts
                    const attemptResult = incrementLoginAttempts(email);
                    
                    if (attemptResult.locked) {
                        showNotification(
                            '🔒 Account Locked', 
                            `Too many failed attempts. Your account is locked for 10 minutes.`, 
                            'error'
                        );
                    } else {
                        const attemptsLeft = attemptResult.remainingAttempts;
                        showNotification(
                            'Error', 
                            `${data.message || 'Login failed'}. ${attemptsLeft} attempt(s) remaining.`, 
                            'error'
                        );
                    }
                    return;
                }

                // Login successful - reset attempts and set session
                resetLoginAttempts(email);
                setCurrentUser(data.user);
                showNotification('Success', `Welcome back, ${data.user.name}!`, 'success');
                
                setTimeout(() => {
                    window.location.href = 'home.html';
                }, 1000);

            } catch (error) {
                console.error('Login error:', error);
                showNotification('Error', 'Unable to connect to server. Please try again.', 'error');
            }
        });
    }

    // Register form submission
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('registerConfirmPassword').value;

            // Validation
            if (password !== confirmPassword) {
                showNotification('Error', 'Passwords do not match!', 'error');
                return;
            }

            if (password.length < 6) {
                showNotification('Error', 'Password must be at least 6 characters long!', 'error');
                return;
            }

            try {
                // Call backend API for registration
                const response = await fetch('http://localhost:3001/api/auth/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ name, email, password })
                });

                const data = await response.json();

                if (!response.ok || !data.success) {
                    showNotification('Error', data.message || 'Registration failed', 'error');
                    return;
                }

                // Auto login after registration - set session
                setCurrentUser(data.user);
                showNotification('Success', `Account created successfully! Welcome, ${data.user.name}!`, 'success');
                
                setTimeout(() => {
                    window.location.href = 'home.html';
                }, 1000);

            } catch (error) {
                console.error('Registration error:', error);
                showNotification('Error', 'Unable to connect to server. Please try again.', 'error');
            }
        });
    }
});

// Notification helper function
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
        info: 'ℹ️'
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
