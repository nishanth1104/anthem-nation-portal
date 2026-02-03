# Workaround for Supabase Email Rate Limit

## Problem
Supabase free tier has strict rate limits on email sending (typically 3-4 emails per hour). This makes development difficult when testing authentication.

## Solution: Manual Session Creation for Development

Since you've already created a user account but can't receive more magic links, you can manually create a session using the Supabase dashboard:

### Option 1: Use Existing Session (Recommended)

If you previously signed in successfully:

1. Check your browser's Application/Storage tab
2. Look for `supabase.auth.token` in localStorage
3. The session should still be valid for 7 days
4. Just refresh the page - the AuthContext will pick up the existing session

### Option 2: Reset Rate Limit Timer

Wait 1 hour for the rate limit to reset, then:

1. Go to http://localhost:8080/login
2. Enter your email
3. Click "Send Magic Link"
4. Check your email and click the link
5. The session will persist for 7 days

### Option 3: Create Profile Manually (If you have a user but no profile)

If you successfully authenticated but see "No account found":

```sql
-- In Supabase SQL Editor, run:

-- 1. Find your user_id
SELECT id, email, created_at 
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

-- 2. Create profile linking to demo account
INSERT INTO profiles (user_id, account_id)
VALUES (
  'YOUR_USER_ID_HERE',  -- Replace with your actual user_id from step 1
  '00000000-0000-0000-0000-000000000001'  -- Demo account from seed data
);

-- 3. Verify profile was created
SELECT * FROM profiles WHERE user_id = 'YOUR_USER_ID_HERE';
```

### Option 4: Disable Email Confirmation (Development Only)

**⚠️ Only for local development, never in production!**

1. Go to Supabase Dashboard → Authentication → Settings
2. Under "Email Auth", toggle OFF "Enable email confirmations"
3. This allows instant sign-in without waiting for email
4. **Remember to re-enable before deploying to production**

### Option 5: Use Test OTP (If available on your plan)

Some Supabase plans allow test OTP codes:

1. Go to Supabase Dashboard → Authentication → Settings
2. Look for "Test OTP" or "Development Mode"
3. If available, you can use a fixed OTP code like `123456` for testing

## Current Status

Based on your setup:
- ✅ Supabase project configured
- ✅ Database schema applied
- ✅ Seed data loaded
- ✅ Environment variables set
- ⚠️ Email rate limit hit

## Next Steps

1. **Check existing session**: Open http://localhost:8080/dashboard directly
   - If you see the dashboard, you're already authenticated!
   - The session persists across page refreshes

2. **If not authenticated**: Use Option 3 above to manually create your profile

3. **For future development**: Consider Option 4 to disable email confirmation temporarily

## Verification

Once you have a valid session:

```bash
# Open browser console on http://localhost:8080/dashboard
# Run this to check your session:
localStorage.getItem('supabase.auth.token')

# Should return a JWT token if authenticated
```

## Alternative: Use Password Auth Instead

If magic links continue to be problematic, we can switch to password-based auth:

1. Enable password auth in Supabase Dashboard
2. Update Login.tsx to use `signInWithPassword` instead of `signInWithOtp`
3. No email required, instant sign-in

Let me know which approach you'd like to take!
