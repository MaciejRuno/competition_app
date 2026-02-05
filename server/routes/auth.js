import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const router = Router();

// Salt rounds for bcrypt
const SALT_ROUNDS = 10;

/**
 * POST /api/auth/register
 * Register a new user to reserve a nickname
 */
router.post('/register', async (req, res) => {
    try {
        const db = req.db;
        const { nickname, password, email } = req.body;
        
        // Validation
        if (!nickname || nickname.trim().length === 0) {
            return res.status(400).json({ error: 'Nickname is required' });
        }
        
        if (!password || password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }
        
        const trimmedNickname = nickname.trim();
        
        // Validate nickname format (2-30 chars, alphanumeric + spaces)
        if (trimmedNickname.length < 2 || trimmedNickname.length > 30) {
            return res.status(400).json({ error: 'Nickname must be between 2 and 30 characters' });
        }
        
        // Check if nickname is already registered
        const existingUser = db.prepare('SELECT * FROM registered_users WHERE nickname = ?').get(trimmedNickname);
        
        if (existingUser) {
            return res.status(409).json({ error: 'Nickname is already registered' });
        }
        
        // Hash password
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        
        // Create user
        const userId = uuidv4();
        
        db.prepare(`
            INSERT INTO registered_users (id, nickname, password_hash, email)
            VALUES (?, ?, ?, ?)
        `).run(userId, trimmedNickname, passwordHash, email?.trim() || null);
        
        const user = db.prepare('SELECT id, nickname, email, created_at FROM registered_users WHERE id = ?').get(userId);
        
        res.status(201).json({
            success: true,
            message: 'Registration successful',
            user: {
                id: user.id,
                nickname: user.nickname,
                email: user.email,
                createdAt: user.created_at
            }
        });
    } catch (error) {
        console.error('Error registering user:', error);
        res.status(500).json({ error: 'Failed to register user' });
    }
});

/**
 * POST /api/auth/login
 * Login with nickname and password
 */
router.post('/login', async (req, res) => {
    try {
        const db = req.db;
        const { nickname, password } = req.body;
        
        // Validation
        if (!nickname || !password) {
            return res.status(400).json({ error: 'Nickname and password are required' });
        }
        
        const trimmedNickname = nickname.trim();
        
        // Find user
        const user = db.prepare('SELECT * FROM registered_users WHERE nickname = ?').get(trimmedNickname);
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid nickname or password' });
        }
        
        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid nickname or password' });
        }
        
        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user.id,
                nickname: user.nickname,
                email: user.email,
                createdAt: user.created_at
            }
        });
    } catch (error) {
        console.error('Error logging in user:', error);
        res.status(500).json({ error: 'Failed to login' });
    }
});

/**
 * GET /api/auth/check/:nickname
 * Check if a nickname is registered (public endpoint)
 */
router.get('/check/:nickname', (req, res) => {
    try {
        const db = req.db;
        const { nickname } = req.params;
        
        const user = db.prepare('SELECT id, nickname, created_at FROM registered_users WHERE nickname = ?').get(nickname.trim());
        
        res.json({
            isRegistered: !!user,
            nickname: nickname.trim(),
            registeredAt: user?.created_at || null
        });
    } catch (error) {
        console.error('Error checking nickname:', error);
        res.status(500).json({ error: 'Failed to check nickname' });
    }
});

/**
 * GET /api/auth/verify
 * Verify if a nickname/password combination is valid (for joining competitions)
 */
router.post('/verify', async (req, res) => {
    try {
        const db = req.db;
        const { nickname, password } = req.body;
        
        if (!nickname || !password) {
            return res.status(400).json({ error: 'Nickname and password are required' });
        }
        
        const trimmedNickname = nickname.trim();
        
        // Find user
        const user = db.prepare('SELECT * FROM registered_users WHERE nickname = ?').get(trimmedNickname);
        
        if (!user) {
            return res.json({
                isValid: false,
                isRegistered: false,
                message: 'Nickname is not registered'
            });
        }
        
        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        
        res.json({
            isValid: isValidPassword,
            isRegistered: true,
            user: isValidPassword ? {
                id: user.id,
                nickname: user.nickname
            } : null,
            message: isValidPassword ? 'Valid credentials' : 'Invalid password'
        });
    } catch (error) {
        console.error('Error verifying credentials:', error);
        res.status(500).json({ error: 'Failed to verify credentials' });
    }
});

export default router;
