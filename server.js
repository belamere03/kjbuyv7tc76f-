// ========================================
// WarrantyBaba - Secure Authentication Backend
// Password Hashing with bcrypt + JSON File Storage
// ========================================

const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3001;
const USERS_FILE = path.join(__dirname, 'users.json');
const SALT_ROUNDS = 10;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ========================================
// FILE OPERATIONS
// ========================================

// Read users from JSON file
async function readUsers() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist or is empty, return empty array
        if (error.code === 'ENOENT') {
            await writeUsers([]);
            return [];
        }
        throw error;
    }
}

// Write users to JSON file
async function writeUsers(users) {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

// Find user by email
async function findUserByEmail(email) {
    const users = await readUsers();
    return users.find(u => u.email === email);
}

// ========================================
// AUTHENTICATION ENDPOINTS
// ========================================

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Backend is running', timestamp: new Date().toISOString() });
});

// Register new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields are required' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                success: false, 
                message: 'Password must be at least 6 characters long' 
            });
        }

        // Check if user already exists
        const existingUser = await findUserByEmail(email);
        if (existingUser) {
            return res.status(409).json({ 
                success: false, 
                message: 'An account with this email already exists' 
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        // Read current users
        const users = await readUsers();

        // Create new user
        const newUser = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
            name,
            email,
            password: hashedPassword, // Store hashed password
            createdAt: new Date().toISOString()
        };

        // Add to users array
        users.push(newUser);

        // Save to file
        await writeUsers(users);

        // Return user without password
        const { password: _, ...userWithoutPassword } = newUser;

        res.status(201).json({ 
            success: true, 
            message: 'Account created successfully',
            user: userWithoutPassword 
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error during registration' 
        });
    }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find user
        const user = await findUserByEmail(email);
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: 'User not found. Please check your email or create an account.' 
            });
        }

        // Verify password using bcrypt
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false, 
                message: 'Incorrect password. Please try again.' 
            });
        }

        // Login successful - return user without password
        const { password: _, ...userWithoutPassword } = user;

        res.json({ 
            success: true, 
            message: 'Login successful',
            user: userWithoutPassword 
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error during login' 
        });
    }
});

// Get all users (for debugging - remove in production)
app.get('/api/users', async (req, res) => {
    try {
        const users = await readUsers();
        // Remove passwords from response
        const usersWithoutPasswords = users.map(({ password, ...user }) => user);
        res.json({ success: true, users: usersWithoutPasswords });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ========================================
// INITIALIZE DEMO USER
// ========================================

async function initializeDemoUser() {
    try {
        const users = await readUsers();
        
        // Check if demo user already exists
        const demoExists = users.find(u => u.email === 'demo@warrantybaba.com');
        
        if (!demoExists) {
            // Hash the demo password
            const hashedPassword = await bcrypt.hash('demo123', SALT_ROUNDS);
            
            const demoUser = {
                id: 1,
                name: 'Demo User',
                email: 'demo@warrantybaba.com',
                password: hashedPassword,
                createdAt: new Date().toISOString()
            };
            
            users.push(demoUser);
            await writeUsers(users);
            console.log('✅ Demo user created with hashed password');
        } else {
            console.log('✅ Demo user already exists');
        }
    } catch (error) {
        console.error('Error initializing demo user:', error);
    }
}

// ========================================
// START SERVER
// ========================================

app.listen(PORT, async () => {
    console.log('========================================');
    console.log('🔐 WarrantyBaba Secure Auth Backend');
    console.log('========================================');
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📁 Users file: ${USERS_FILE}`);
    console.log(`🔒 Password hashing: bcrypt (${SALT_ROUNDS} rounds)`);
    console.log('========================================');
    
    // Initialize demo user
    await initializeDemoUser();
});

// Error handling
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled Rejection:', error);
});
