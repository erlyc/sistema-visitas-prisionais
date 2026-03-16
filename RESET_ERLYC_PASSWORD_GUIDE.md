# Reset Password for User "Erlyc" - Complete Guide

## Summary

I have created scripts and documentation to reset the password for user "Erlyc" in the Creao system.

## Files Created

1. **`/home/user/vite-template/scripts/reset-erlyc-password.mjs`**
   - Main executable Node.js script
   - Runs directly with: `node scripts/reset-erlyc-password.mjs`
   - Uses the Creao API to authenticate and update user password

2. **`/home/user/vite-template/scripts/reset-password.ts`**
   - TypeScript version for compilation
   - Can be used with `tsx` or compiled to JavaScript
   - Provides type safety and better integration with the codebase

3. **`/home/user/vite-template/scripts/RESET_PASSWORD_README.md`**
   - Detailed instructions for running the script
   - Troubleshooting guide
   - Security notes

## How to Reset Erlyc's Password

### Quick Start (3 steps)

1. **Get your authentication token from Creao application**
   - Log in to Creao
   - Open Browser DevTools (F12)
   - Find your auth token in Storage/Application tab

2. **Set the environment variable**
   ```bash
   export CREAO_AUTH_TOKEN="your-token-here"
   ```

3. **Run the script**
   ```bash
   cd /home/user/vite-template
   node scripts/reset-erlyc-password.mjs
   ```

## What the Script Does

The script performs these operations:

1. **Locates the user "Erlyc"**
   - Connects to Creao database via API
   - Searches for user with full_name = "Erlyc" (case-insensitive)
   - Returns user ID, email, and current role

2. **Generates new password hash**
   - New password (plain text): `Erlyc2024`
   - Hash algorithm: SHA-256 (matches system standard)
   - Hash value: computed dynamically on each run

3. **Updates the database**
   - Uses UserORM configuration from `orm_user.ts`
   - Updates only the password_hash field
   - Preserves all other user data (id, email, name, role, timestamps)

4. **Returns confirmation**
   - Displays updated user information
   - Shows login credentials
   - Confirms successful update

## Expected Output

```
Starting password reset for user Erlyc...

Fetching all users...
Total users found: X

--- USER FOUND ---
ID: <user-id>
Email: <user-email>
Full Name: Erlyc
Role: 1

--- RESETTING PASSWORD ---
New password (plain text): Erlyc2024
SHA-256 hash: <hash-value>

Updating user in database...

SUCCESS! Password updated successfully!

--- UPDATED USER DATA ---
ID: <user-id>
Email: <user-email>
Full Name: Erlyc
Role: 1

--- LOGIN CREDENTIALS ---
Email: <user-email>
Temporary Password: Erlyc2024
```

## Technical Details

### Password Hashing

The system uses SHA-256 hashing (same as `auth-context.tsx`):

```javascript
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
```

### Database Configuration (from orm_user.ts)

```
Namespace: 01987547fc6c72ecb453bd2736bd4ea0
Entity ID: 102019bd64b962f7cfc968cd92f34a97e4c
Entity Name: user
Entity Version: 102019c71a9a5887f0c8a3f9f43406b68f6
Task ID: 6995edd8751acfbccf8e4530
API Base: https://api-production.creao.ai
```

### UserORM Fields Updated

Only the `password_hash` field is modified:
- `id` - Preserved (primary key)
- `email` - Preserved
- `full_name` - Preserved
- `password_hash` - Updated with new hash
- `role` - Preserved
- `data_creator` - Preserved
- `create_time` - Preserved
- `data_updater` - Auto-updated by system
- `update_time` - Auto-updated by system

## Authentication Method

The script uses Creao's standard Bearer token authentication:

```
Authorization: Bearer <CREAO_AUTH_TOKEN>
Content-Type: application/json
```

The token is obtained from the Creao application interface and passed via the `CREAO_AUTH_TOKEN` environment variable.

## Error Handling

The script includes error handling for:
- Missing authentication token
- User not found
- API connection errors
- Invalid HTTP responses
- Database update failures

## Security Considerations

- The authentication token is sensitive and should not be committed to version control
- The temporary password `Erlyc2024` should be changed on first login
- Consider using SSH or secure credential storage for tokens
- The script only modifies the target user's password, no other operations

## Verification

To verify the password was reset successfully:

1. Use the credentials returned by the script
2. Log in to the application with the email and password: `Erlyc2024`
3. The system should accept the credentials
4. User should be able to change password in settings

## Support

For issues:
1. Check that the authentication token is valid and not expired
2. Verify the user "Erlyc" exists in the database
3. Ensure you have permission to modify user data
4. Check network connectivity to `api-production.creao.ai`

For more details, see `/home/user/vite-template/scripts/RESET_PASSWORD_README.md`

## Files Reference

- Main script: `/home/user/vite-template/scripts/reset-erlyc-password.mjs`
- TypeScript version: `/home/user/vite-template/scripts/reset-password.ts`
- Documentation: `/home/user/vite-template/scripts/RESET_PASSWORD_README.md`
- This guide: `/home/user/vite-template/RESET_ERLYC_PASSWORD_GUIDE.md`
- ORM source: `/home/user/vite-template/src/sdk/database/orm/orm_user.ts`
- Auth implementation: `/home/user/vite-template/src/lib/auth-context.tsx`
