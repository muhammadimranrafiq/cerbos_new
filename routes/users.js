const express = require('express');
const { 
  getAllUsers, 
  createUser, 
  updateUser, 
  deleteUser,
  findUserById 
} = require('../services/userService');
const { authMiddleware, checkPermission } = require('../middleware/auth');

const router = express.Router();

/**
 * Get all users
 * GET /api/users
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    // Check if user has view permission for User Management (feature id: 2)
    const hasPermission = await checkPermission(req.user, 2, 'view');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const users = await getAllUsers();
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * Get user by ID
 * GET /api/users/:id
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const hasPermission = await checkPermission(req.user, 2, 'view');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const user = await findUserById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * Create new user
 * POST /api/users
 * Body: { username, password, email, role }
 */
router.post('/', authMiddleware, async (req, res) => {
  try {
    // Check if user has create permission for Add User (feature id: 3)
    const hasPermission = await checkPermission(req.user, 3, 'create');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const { username, password, email, role } = req.body;

    // Validate input
    if (!username || !password || !email || !role) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
      });
    }

    // Validate role
    if (!['admin', 'manager', 'employee'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role',
      });
    }

    const newUser = await createUser({ username, password, email, role });
    res.status(201).json({
      success: true,
      data: newUser,
    });
  } catch (error) {
    if (error.message === 'Username already exists') {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * Update user
 * PUT /api/users/:id
 * Body: { username?, email?, role?, password? }
 */
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    // Check if user has edit permission for Edit User (feature id: 4)
    const hasPermission = await checkPermission(req.user, 4, 'edit');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const { username, email, role, password } = req.body;
    const updateData = {};

    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if (role) {
      if (!['admin', 'manager', 'employee'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role',
        });
      }
      updateData.role = role;
    }
    if (password) updateData.password = password;

    const updatedUser = await updateUser(req.params.id, updateData);
    res.json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * Delete user
 * DELETE /api/users/:id
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    // Check if user has delete permission for User Management (feature id: 2)
    const hasPermission = await checkPermission(req.user, 2, 'delete');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    // Prevent self-deletion
    if (req.params.id === req.user.userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
      });
    }

    const deleted = await deleteUser(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

module.exports = router;