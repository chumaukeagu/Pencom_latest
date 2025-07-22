import { Router } from 'express';
import { loginUser, registerUser, getUserById, authenticateToken } from '../services/auth';

const router = Router();

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const result = await loginUser(email, password);
    
    if (!result) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      user: result.user,
      token: result.token
    });
  } catch (error) {
    console.error('Login endpoint error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Register endpoint (admin only)
router.post('/register', authenticateToken, async (req, res) => {
  try {
    const { email, password, firstName, lastName, departmentId, roleId, securityClearance } = req.body;

    // Check if the current user has admin privileges
    const currentUser = (req as any).user;
    const userData = await getUserById(currentUser.id);
    
    if (!userData || userData.roleId !== 1) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    if (!email || !password || !firstName || !lastName || !departmentId || !roleId) {
      return res.status(400).json({ 
        message: 'Email, password, firstName, lastName, departmentId, and roleId are required' 
      });
    }

    const newUser = await registerUser({
      email,
      password,
      firstName,
      lastName,
      departmentId: parseInt(departmentId),
      roleId: parseInt(roleId),
      securityClearance: securityClearance || 'basic'
    });

    if (!newUser) {
      return res.status(400).json({ message: 'Failed to create user' });
    }

    res.status(201).json({
      message: 'User created successfully',
      user: newUser
    });
  } catch (error) {
    console.error('Registration endpoint error:', error);
    if (error.message === 'User already exists') {
      return res.status(409).json({ message: 'User already exists' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const currentUser = (req as any).user;
    const userData = await getUserById(currentUser.id);

    if (!userData) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: userData });
  } catch (error) {
    console.error('Profile endpoint error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout endpoint (client-side token removal, server just confirms)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// Verify token endpoint
router.get('/verify', authenticateToken, (req, res) => {
  const user = (req as any).user;
  res.json({ valid: true, user });
});

export default router;