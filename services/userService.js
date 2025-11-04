const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcrypt');

const USERS_FILE = path.join(__dirname, '../data/users.json');

/**
 * Load users from JSON file
 * @returns {Promise<Array>} Array of users
 */
async function loadUsers() {
  try {
    const data = await fs.readFile(USERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, return empty array
      return [];
    }
    throw error;
  }
}

/**
 * Save users to JSON file
 * @param {Array} users - Array of users to save
 */
async function saveUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

/**
 * Find user by username
 * @param {string} username - Username to search
 * @returns {Promise<Object|null>} User object or null
 */
async function findUserByUsername(username) {
  const users = await loadUsers();
  return users.find(u => u.username === username) || null;
}

/**
 * Find user by ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} User object or null
 */
async function findUserById(userId) {
  const users = await loadUsers();
  return users.find(u => u.id === userId) || null;
}

/**
 * Verify user credentials
 * @param {string} username - Username
 * @param {string} password - Plain text password
 * @returns {Promise<Object|null>} User object (without password) or null
 */
async function verifyUser(username, password) {
  const user = await findUserByUsername(username);
  if (!user) {
    return null;
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return null;
  }

  // Return user without password
  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

/**
 * Create new user
 * @param {Object} userData - User data
 * @returns {Promise<Object>} Created user (without password)
 */
async function createUser(userData) {
  const users = await loadUsers();
  
  // Check if username already exists
  if (users.some(u => u.username === userData.username)) {
    throw new Error('Username already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(userData.password, 10);

  // Create new user
  const newUser = {
    id: (users.length + 1).toString(),
    username: userData.username,
    password: hashedPassword,
    role: userData.role || 'employee',
    email: userData.email,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  await saveUsers(users);

  // Return without password
  const { password: _, ...userWithoutPassword } = newUser;
  return userWithoutPassword;
}

/**
 * Update user
 * @param {string} userId - User ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} Updated user (without password)
 */
async function updateUser(userId, updateData) {
  const users = await loadUsers();
  const userIndex = users.findIndex(u => u.id === userId);

  if (userIndex === -1) {
    throw new Error('User not found');
  }

  // Update user data
  const updatedUser = {
    ...users[userIndex],
    ...updateData,
    id: userId, // Ensure ID doesn't change
  };

  // Hash password if provided
  if (updateData.password) {
    updatedUser.password = await bcrypt.hash(updateData.password, 10);
  }

  users[userIndex] = updatedUser;
  await saveUsers(users);

  // Return without password
  const { password: _, ...userWithoutPassword } = updatedUser;
  return userWithoutPassword;
}

/**
 * Delete user
 * @param {string} userId - User ID
 * @returns {Promise<boolean>} True if deleted
 */
async function deleteUser(userId) {
  const users = await loadUsers();
  const filteredUsers = users.filter(u => u.id !== userId);

  if (filteredUsers.length === users.length) {
    return false; // User not found
  }

  await saveUsers(filteredUsers);
  return true;
}

/**
 * Get all users (without passwords)
 * @returns {Promise<Array>} Array of users
 */
async function getAllUsers() {
  const users = await loadUsers();
  return users.map(({ password, ...user }) => user);
}

module.exports = {
  findUserByUsername,
  findUserById,
  verifyUser,
  createUser,
  updateUser,
  deleteUser,
  getAllUsers,
};