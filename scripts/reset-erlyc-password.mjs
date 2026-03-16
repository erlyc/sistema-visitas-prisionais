import crypto from 'crypto';

/**
 * Hash password using SHA-256 (same as auth-context.tsx)
 */
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Make authenticated API request
 */
async function apiRequest(endpoint, data, token) {
  const response = await fetch(`https://api-production.creao.ai${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return response.json();
}

/**
 * Create a value for the API request
 */
function createValue(type, value, name) {
  const result = {
    type,
    name,
    object: [],
    array: [],
  };

  if (type === 1) { // string
    result.string = value;
  } else if (type === 2) { // number
    result.number = value;
  } else if (type === 3) { // boolean
    result.boolean = value;
  } else if (type === 100) { // enumeration
    result.enumeration = value;
  }

  return result;
}

/**
 * Create structured data for API request
 */
function createData(values) {
  return {
    structured: values,
  };
}

/**
 * Main reset password function
 */
async function resetErlycPassword() {
  // Get token from environment
  const token = process.env.CREAO_AUTH_TOKEN;
  if (!token) {
    console.error('ERROR: CREAO_AUTH_TOKEN environment variable not set!');
    console.error('Please set: export CREAO_AUTH_TOKEN="your-token"');
    process.exit(1);
  }

  try {
    console.log('Starting password reset for user Erlyc...\n');

    // Configuration from orm_user.ts
    const NAMESPACE = '01987547fc6c72ecb453bd2736bd4ea0';
    const ENTITY_ID = '102019bd64b962f7cfc968cd92f34a97e4c';
    const ENTITY_NAME = 'user';
    const ENTITY_VERSION = '102019c71a9a5887f0c8a3f9f43406b68f6';
    const TASK_ID = '6995edd8751acfbccf8e4530';

    // Get all users
    console.log('Fetching all users...');
    const allResponse = await apiRequest('/data/store/v1/all', {
      id: ENTITY_ID,
      namespace: NAMESPACE,
      name: ENTITY_NAME,
      version: ENTITY_VERSION,
      task: TASK_ID,
      format: { structured: true },
    }, token);

    const users = allResponse.data?.values || [];
    console.log(`Total users found: ${users.length}\n`);

    if (users.length === 0) {
      console.error('ERROR: No users found in database!');
      process.exit(1);
    }

    // Parse users
    const parsedUsers = users.map(userData => {
      const user = {};
      if (userData.structured) {
        userData.structured.forEach(field => {
          if (field.name === 'id') user.id = field.string;
          if (field.name === 'email') user.email = field.string;
          if (field.name === 'password_hash') user.password_hash = field.string;
          if (field.name === 'full_name') user.full_name = field.string;
          if (field.name === 'role') user.role = field.enumeration;
          if (field.name === 'data_creator') user.data_creator = field.string;
          if (field.name === 'create_time') user.create_time = field.string;
          if (field.name === 'data_updater') user.data_updater = field.string;
          if (field.name === 'update_time') user.update_time = field.string;
        });
      }
      return user;
    });

    // Find Erlyc
    const erlyc = parsedUsers.find(u => u.full_name && u.full_name.toLowerCase() === 'erlyc');

    if (!erlyc) {
      console.error('ERROR: User "Erlyc" not found!');
      console.log('\nAvailable users:');
      parsedUsers.forEach(u => {
        console.log(`  - ${u.full_name} (${u.email})`);
      });
      process.exit(1);
    }

    console.log('--- USER FOUND ---');
    console.log(`ID: ${erlyc.id}`);
    console.log(`Email: ${erlyc.email}`);
    console.log(`Full Name: ${erlyc.full_name}`);
    console.log(`Role: ${erlyc.role}\n`);

    // Generate new password hash
    const newPassword = 'Erlyc2024';
    const newPasswordHash = await hashPassword(newPassword);

    console.log('--- RESETTING PASSWORD ---');
    console.log(`New password (plain text): ${newPassword}`);
    console.log(`SHA-256 hash: ${newPasswordHash}\n`);

    // Update user
    console.log('Updating user in database...');
    const updatedData = {
      id: erlyc.id,
      email: erlyc.email,
      password_hash: newPasswordHash,
      full_name: erlyc.full_name,
      role: erlyc.role,
      data_creator: erlyc.data_creator,
      create_time: erlyc.create_time,
      data_updater: erlyc.data_updater,
      update_time: erlyc.update_time,
    };

    const values = [
      createValue(1, updatedData.id, 'id'),
      createValue(1, updatedData.data_creator, 'data_creator'),
      createValue(1, updatedData.data_updater, 'data_updater'),
      createValue(1, updatedData.create_time, 'create_time'),
      createValue(1, updatedData.update_time, 'update_time'),
      createValue(1, updatedData.email, 'email'),
      createValue(1, newPasswordHash, 'password_hash'),
      createValue(1, updatedData.full_name, 'full_name'),
      createValue(100, updatedData.role, 'role'),
    ];

    const setResponse = await apiRequest('/data/store/v1/set', {
      id: ENTITY_ID,
      namespace: NAMESPACE,
      name: ENTITY_NAME,
      version: ENTITY_VERSION,
      task: TASK_ID,
      index: {
        fields: ['id'],
        values: [createValue(1, erlyc.id, 'id')],
      },
      data: createData(values),
      format: { structured: true },
    }, token);

    if (setResponse.data?.values && setResponse.data.values.length > 0) {
      console.log('\nSUCCESS! Password updated successfully!\n');
      console.log('--- UPDATED USER DATA ---');
      console.log(`ID: ${erlyc.id}`);
      console.log(`Email: ${erlyc.email}`);
      console.log(`Full Name: ${erlyc.full_name}`);
      console.log(`Role: ${erlyc.role}\n`);

      console.log('--- LOGIN CREDENTIALS ---');
      console.log(`Email: ${erlyc.email}`);
      console.log(`Temporary Password: ${newPassword}\n`);

      process.exit(0);
    } else {
      console.error('ERROR: Failed to update user!');
      process.exit(1);
    }

  } catch (error) {
    console.error('ERROR:', error.message);
    process.exit(1);
  }
}

resetErlycPassword();
