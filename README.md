# Mandeep Chaudhari — Personal Portfolio & Digital Asset Marketplace

A full-stack luxury editorial portfolio, digital asset marketplace, advance UPI booking system, and real-time CMS Admin Control Panel built with React, TypeScript, Tailwind CSS, Express, and Firebase (Firestore & Authentication).

## Default Admin Login Credentials

Navigate to `/admin/login` (or click the **Admin** link in the footer):

- **Email:** `admin@mandeepchaudhari.com`
- **Password:** `Admin@1234`

> **Security Note:** Direct email & password verification is enforced with server-side `scrypt` hashing and signed HTTP-only session cookies. To change your admin email or password, sign in and open **Admin Panel → Security Settings** (requires verifying your current password). For production deployments, you may also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in environment secrets.
