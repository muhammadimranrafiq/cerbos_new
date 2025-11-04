const { GRPC: Cerbos } = require('@cerbos/grpc');

// Initialize Cerbos client
const cerbos = new Cerbos('localhost:3592', { tls: false });

// Features definition
const all_features = [
  { id: 1, name: "Dashboard Overview", parentId: 0 },
  { id: 2, name: "User Management", parentId: 0 },
  { id: 3, name: "Add User", parentId: 2 },
  { id: 4, name: "Edit User", parentId: 2 },
  { id: 5, name: "Role & Permission Settings", parentId: 0 },
  { id: 6, name: "Audit Logs", parentId: 0 },
  { id: 7, name: "View Logs", parentId: 6 },
  { id: 8, name: "System Settings", parentId: 0 },
];

// Actions definition
const actions = [
  { id: 1, name: "view" },
  { id: 2, name: "create" },
  { id: 3, name: "edit" },
  { id: 4, name: "delete" },
  { id: 5, name: "none" },
];

/**
 * Get user permissions based on their role
 * @param {string} userId - User ID
 * @param {string} role - User role (admin, manager, employee)
 * @returns {Promise<Array>} Array of permissions with feature access
 */
async function getUserPermissions(userId, role) {
  const permissions = [];

  // Check each feature
  for (const feature of all_features) {
    const allowedActions = [];

    // Check each action for this feature
    for (const action of actions) {
      if (action.name === 'none') {
        continue; // Skip 'none' action
      }

      try {
        const decision = await cerbos.checkResource({
          principal: {
            id: userId,
            roles: [role],
          },
          resource: {
            kind: 'features',
            id: feature.id.toString(),
            attr: {
              featureId: feature.id,
              featureName: feature.name,
            },
          },
          actions: [action.name],
        });

        if (decision.isAllowed(action.name)) {
          allowedActions.push(action.id);
        }
      } catch (error) {
        console.error(`Error checking permission for ${feature.name} - ${action.name}:`, error);
      }
    }

    // Only add features with at least one allowed action
    if (allowedActions.length > 0) {
      permissions.push({
        id: feature.id,
        parentId: feature.parentId,
        access: allowedActions,
      });
    }
  }

  return permissions;
}

/**
 * Get simplified permissions (using predefined rules instead of Cerbos)
 * This is a fallback or alternative approach
 * @param {string} role - User role (admin, manager, employee)
 * @returns {Array} Array of permissions
 */
function getSimplifiedPermissions(role) {
  const rolePermissions = {
    admin: [
      { id: 1, parentId: 0, access: [1, 2, 3, 4] }, // Dashboard Overview
      { id: 2, parentId: 0, access: [1, 2, 3, 4] }, // User Management
      { id: 3, parentId: 2, access: [1, 2, 3, 4] }, // Add User
      { id: 4, parentId: 2, access: [1, 2, 3, 4] }, // Edit User
      { id: 5, parentId: 0, access: [1, 2, 3, 4] }, // Role & Permission Settings
      { id: 6, parentId: 0, access: [1, 2, 3, 4] }, // Audit Logs
      { id: 7, parentId: 6, access: [1, 2, 3, 4] }, // View Logs
      { id: 8, parentId: 0, access: [1, 2, 3, 4] }, // System Settings
    ],
    manager: [
      { id: 1, parentId: 0, access: [1, 2, 3] }, // Dashboard Overview
      { id: 2, parentId: 0, access: [1, 2, 3] }, // User Management
      { id: 3, parentId: 2, access: [1, 2, 3] }, // Add User
      { id: 4, parentId: 2, access: [1, 2, 3] }, // Edit User
      { id: 6, parentId: 0, access: [1, 2, 3] }, // Audit Logs
      { id: 7, parentId: 6, access: [1, 2, 3] }, // View Logs
    ],
    employee: [
      { id: 1, parentId: 0, access: [1] }, // Dashboard Overview
      { id: 7, parentId: 6, access: [1] }, // View Logs
    ],
  };

  return rolePermissions[role] || [];
}

/**
 * Check if user has permission for a specific feature and action
 * @param {string} userId - User ID
 * @param {string} role - User role
 * @param {number} featureId - Feature ID
 * @param {string} actionName - Action name (view, create, edit, delete)
 * @returns {Promise<boolean>} True if allowed
 */
async function checkPermission(userId, role, featureId, actionName) {
  try {
    const decision = await cerbos.checkResource({
      principal: {
        id: userId,
        roles: [role],
      },
      resource: {
        kind: 'features',
        id: featureId.toString(),
        attr: {
          featureId: featureId,
        },
      },
      actions: [actionName],
    });

    return decision.isAllowed(actionName);
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

module.exports = {
  getUserPermissions,
  getSimplifiedPermissions,
  checkPermission,
  all_features,
  actions,
};