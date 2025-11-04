const express = require('express');
const jwt = require('jsonwebtoken');
const { verifyUser } = require('../services/userService');
const { all_features, getUserPermissions, getSimplifiedPermissions } = require('../services/permissionService');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Login endpoint
 * POST /api/auth/login
 * Body: { username, password, useCerbos }
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password, useCerbos = true } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required',
      });
    }

    // Verify user credentials
    const user = await verifyUser(username, password);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Get user permissions
    let userPermissions;
    if (useCerbos) {
      // Use Cerbos to dynamically check permissions
      userPermissions = await getUserPermissions(user.id, user.role);
    } else {
      // Use simplified predefined permissions
      userPermissions = getSimplifiedPermissions(user.role);
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Return user data with permissions
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
        token,
        all_features: all_features,
        user_permission: userPermissions,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * Get current user with permissions
 * GET /api/auth/me
 * Headers: Authorization: Bearer <token>
 */
router.get('/permissions', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    const { findUserById } = require('../services/userService');
    const user = await findUserById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Get fresh permissions
    const userPermissions = await getUserPermissions(user.id, user.role);
    // const userPermissions = getSimplifiedPermissions(user.role);

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
        user_permission: userPermissions,
      },
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired',
      });
    }
    console.error('Auth error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

module.exports = router;