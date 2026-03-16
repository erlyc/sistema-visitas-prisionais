# Password Reset Script for User "Erlyc"

This script resets the password for the user "Erlyc" in the Creao system.

## Requirements

You need a valid Creao authentication token to run this script.

## How to Use

### Step 1: Get Your Authentication Token

1. Log in to the Creao application
2. Open your browser's Developer Tools (F12)
3. Go to the Application/Storage tab
4. Find your authentication token (usually in localStorage or sessionStorage)
5. Copy the token value

### Step 2: Set Environment Variable

Run this command in your terminal, replacing `YOUR_TOKEN_HERE` with your actual token:

```bash
export CREAO_AUTH_TOKEN="YOUR_TOKEN_HERE"
```

### Step 3: Run the Script

Execute the script with Node.js:

```bash
node scripts/reset-erlyc-password.mjs
```

## What the Script Does

1. Connects to the Creao API using your authentication token
2. Fetches all users from the database
3. Locates the user "Erlyc" (case-insensitive match on full_name)
4. Generates a SHA-256 hash of the new password: `Erlyc2024`
5. Updates the user's password_hash in the database
6. Displays the user's updated information and login credentials

## Output

The script will display:

```
--- USER FOUND ---
ID: <user-id>
Email: <user-email>
Full Name: Erlyc
Role: 1

--- RESETTING PASSWORD ---
New password (plain text): Erlyc2024
SHA-256 hash: <sha256-hash>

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

## Error Troubleshooting

### CREAO_AUTH_TOKEN environment variable not set!

You need to set the environment variable first:
```bash
export CREAO_AUTH_TOKEN="your-token-here"
```

### User "Erlyc" not found!

The script will list available users. The user must have `full_name` matching "Erlyc" (case-insensitive).

### HTTP errors

If you get HTTP errors like 401 or 403:
- Your token may be expired or invalid
- Your token may not have permission to access the user database
- Get a fresh token from the application

## Security Notes

- The authentication token is sensitive - never commit it to version control
- The new password `Erlyc2024` should be changed on first login
- This script uses SHA-256 hashing to match the system's password hashing method

## Script Location

- Main script: `/home/user/vite-template/scripts/reset-erlyc-password.mjs`
- TypeScript version: `/home/user/vite-template/scripts/reset-password.ts` (requires build setup)

## Database Configuration

The script uses these credentials from the ORM:
- Namespace: `01987547fc6c72ecb453bd2736bd4ea0`
- Entity ID: `102019bd64b962f7cfc968cd92f34a97e4c`
- Entity Name: `user`
- Entity Version: `102019c71a9a5887f0c8a3f9f43406b68f6`
- Task ID: `6995edd8751acfbccf8e4530`

These are automatically derived from the `orm_user.ts` file.
