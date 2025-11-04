const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcrypt');

const USERS_FILE = path.join(__dirname, '../data/users.json');

const defaultUsers = [
  {
    id: '1',
    username: 'user1',
    password: 'test123',
    role: 'admin',
    email: 'admin@example.com',
  },
  {
    id: '2',
    username: 'user2',
    password: 'test123',
    role: 'manager',
    email: 'manager@example.com',
  },
  {
    id: '3',
    username: 'user3',
    password: 'test123',
    role: 'employee',
    email: 'employee@example.com',
  },
];

async function initUsers() {
  try {
    // Create data directory if it doesn't exist
    const dataDir = path.dirname(USERS_FILE);
    await fs.mkdir(dataDir, { recursive: true });

    // Hash passwords
    const users = await Promise.all(
      defaultUsers.map(async (user) => ({
        ...user,
        password: await bcrypt.hash(user.password, 10),
        createdAt: new Date().toISOString(),
      }))
    );

    // Write to file
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');

    console.log('✓ Users initialized successfully!');
    console.log('\nDefault users:');
    defaultUsers.forEach((user) => {
      console.log(`  - ${user.username} (${user.role}): password = ${user.password}`);
    });
  } catch (error) {
    console.error('Error initializing users:', error);
    process.exit(1);
  }
}

initUsers();