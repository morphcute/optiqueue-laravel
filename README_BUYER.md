# OptiQueue - Installation Guide

Welcome to **OptiQueue**! Follow these steps to set up your Queue Management System.

---

## 1. Prerequisites
Before you start, make sure you have:
*   **Node.js** (Version 18 or higher) - [Download Here](https://nodejs.org/)
*   **PostgreSQL Database** (Local or Cloud like Neon/Supabase)

---

## 2. Setup Configuration
1.  Locate the file named `.env.example` in the project folder.
2.  **Duplicate** this file and rename it to `.env`.
3.  Open `.env` and fill in your details:

```env
# Database Connection (Ask your database provider for this URL)
DATABASE_URL="postgresql://user:password@localhost:5432/optiqueue"

# Security Secrets (You can mash your keyboard to generate these)
JWT_SECRET="random-string-here"
NEXTAUTH_SECRET="another-random-string-here"
CRON_SECRET="random-string-here"
```

---

## 3. Install Dependencies
Open your terminal (Command Prompt or PowerShell) in this folder and run:

```bash
npm install
```
*(This may take a few minutes)*

---

## 4. Setup Database
Run this command to create the database tables:

```bash
npx prisma db push
```

Then, run this command to create the default Admin Account:

```bash
npx tsx scripts/create-admin.ts admin@school.edu admin123 "Admin User"
```
*(Replace the email and password with whatever you want)*

---

## 5. Start the Application
Run the following command to start the server:

```bash
npm start
```

Open your browser and go to: **http://localhost:3000**

---

## 6. Activation
When you first log in, you will see an **Activation Screen**.
*   **Email**: Enter the email you provided to the developer.
*   **License Key**: Enter the key provided by the developer.

Once activated, you will have full access to the system!

---

## 7. Deployment Guide (Hosting Online)

Since you have the **Production Build** (not the source code), you cannot deploy to Vercel/Netlify using `git push`. Instead, you must host it on a **VPS** (Virtual Private Server) or a **Node.js Hosting Provider**.

### **Option A: Deploy to Railway (Easiest)**
1.  Create a GitHub repository (Private) and upload these files.
2.  Go to [Railway.app](https://railway.app/).
3.  Click "New Project" -> "Deploy from GitHub repo".
4.  Add your PostgreSQL database service.
5.  Go to **Settings** -> **Variables** and add your `.env` keys.
6.  Railway will automatically detect `package.json` and start the app.

### **Option B: Deploy to Render/DigitalOcean (VPS)**
1.  Rent a server (e.g., Ubuntu).
2.  Install Node.js:
    ```bash
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    ```
3.  Upload this folder to the server (using FTP or SCP).
4.  Run `npm install` inside the folder.
5.  Start the app with a process manager like `pm2`:
    ```bash
    npm install -g pm2
    pm2 start server.js --name optiqueue
    ```

**Note:** You **CANNOT** deploy this folder to Vercel directly because Vercel requires the original source code to build the project on their servers.

---

## Need Help?
Contact the developer for support or to request a license key.
