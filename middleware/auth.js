const jwt = require('jsonwebtoken');
const { getSimplifiedPermissions, getUserPermissions } = require('../services/permissionService');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Authentication middleware
 * Verifies JWT token and attaches user info to request
 */
function authMiddleware(req, res, next) {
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

    // Attach user info to request
    req.user = decoded;
    next();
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
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

/**
 * Check if user has permission for a specific feature and action
 * @param {Object} user - User object from JWT token
 * @param {number} featureId - Feature ID
 * @param {string} actionName - Action name (view, create, edit, delete)
 * @returns {boolean} True if user has permission
 */
async function checkPermission(user, featureId, actionName) {

    console.log('Checking permission for user:', user);
    const permissions = await getUserPermissions(user.userId, user.role);
    
//   const permissions = getSimplifiedPermissions(user.role);
  console.log('User permissions:', permissions);
  // Find the feature permission
  const featurePermission = permissions.find(p => p.id === featureId);
  if (!featurePermission) {
    return false;
  }

  // Map action name to action ID
  const actionMap = {
    view: 1,
    create: 2,
    edit: 3,
    delete: 4,
  };

  const actionId = actionMap[actionName];
  if (!actionId) {
    return false;
  }

  // Check if user has this action permission
  return featurePermission.access.includes(actionId);
}

/**
 * Role-based access control middleware
 * @param {Array<string>} allowedRoles - Array of allowed roles
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    next();
  };
}

/**
 * Permission-based middleware
 * @param {number} featureId - Feature ID to check
 * @param {string} actionName - Action name (view, create, edit, delete)
 */
function requirePermission(featureId, actionName) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const hasPermission = await checkPermission(req.user, featureId, actionName);
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    next();
  };
}

module.exports = {
  authMiddleware,
  checkPermission,
  requireRole,
  requirePermission,
};