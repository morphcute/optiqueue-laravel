# 🚀 OptiQueue FileZilla Deployment Guide

## 📋 Pre-Deployment Checklist

### 1. Environment Setup
- [ ] Get Hostinger FTP credentials (FTP Host, Username, Password, Port)
- [ ] Get Hostinger database credentials
- [ ] Domain pointing to Hostinger nameservers
- [ ] SSL certificate ready (Hostinger provides free SSL)

### 2. Local Preparation
1. **Run the preparation script first:**
   ```
   Double-click: prepare-hostinger-deployment.bat
   ```

2. **Configure .env file for production:**
   ```env
   APP_NAME=OptiQueue
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://yourdomain.com
   
   DB_CONNECTION=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_DATABASE=your_hostinger_db_name
   DB_USERNAME=your_hostinger_db_user
   DB_PASSWORD=your_hostinger_db_password
   ```

## 📁 FileZilla Upload Strategy

### Upload Order (CRITICAL - Follow this sequence!)

**Phase 1: Core Files (Upload First)**
```
1️⃣ vendor/ (LARGEST - 15-20MB)
2️⃣ public/build/ (Compiled assets - 2-3MB)
3️⃣ bootstrap/ (Framework bootstrap - 1MB)
```

**Phase 2: Application Files**
```
4️⃣ app/ (Application logic - 500KB)
5️⃣ config/ (Configuration - 200KB)
6️⃣ database/ (Migrations/seeds - 100KB)
7️⃣ resources/ (Views, lang - 1MB)
8️⃣ routes/ (Routes - 50KB)
9️⃣ storage/ (Framework storage - empty folders)
```

**Phase 3: Root Files**
```
🔟 .env (Configure for production)
🔟 artisan (Laravel CLI)
🔟 composer.json & composer.lock
🔟 package.json
🔟 vite.config.js
🔟 phpunit.xml (optional)
🔟 server.php
```

## ⚠️ CRITICAL: Files to EXCLUDE

```
❌ node_modules/ (100-300MB - DO NOT UPLOAD!)
❌ .git/ (Version control)
❌ .gitignore
❌ .env.example (keep only .env)
❌ storage/logs/* (cleared by script)
❌ storage/framework/cache/* (cleared)
❌ storage/framework/sessions/* (cleared)
❌ storage/framework/views/* (cleared)
❌ bootstrap/cache/* (cleared)
```

## 🔧 FileZilla Settings

### Connection Settings
```
Host: ftp.yourdomain.com (or Hostinger FTP host)
Username: your_hostinger_ftp_user
Password: your_hostinger_ftp_password
Port: 21 (default FTP)
Protocol: FTP - File Transfer Protocol
Encryption: Use plain FTP (or FTP over TLS if available)
```

### Transfer Settings
```
Transfer Mode: Auto
Concurrent connections: 2-3 (don't overload server)
Timeout: 60 seconds
Retry attempts: 3
```

## 🎯 Step-by-Step FileZilla Process

### Step 1: Connect to Hostinger
1. Open FileZilla
2. Enter your Hostinger FTP credentials
3. Click "Quickconnect"
4. Navigate to `/public_html/` (or your domain folder)

### Step 2: Upload Strategy
1. **Create backup first** (download existing files)
2. **Upload in phases** (follow the order above)
3. **Monitor transfer queue** (watch for failures)
4. **Set permissions after upload**

### Step 3: Permission Settings
After upload, right-click folders and set:
```
Directories: 755
Files: 644
.env file: 600 (very important!)
```

## 🗄️ Database Setup

### 1. Hostinger Database Creation
1. Login to Hostinger hPanel
2. Go to **Databases** → **MySQL Databases**
3. Create database: `yourusername_optiqueue`
4. Create user with full privileges
5. Note down: database name, username, password

### 2. Import Database
1. Go to **phpMyAdmin** in Hostinger
2. Select your database
3. Click **Import** tab
4. Upload your local `optiqueue.sql` file
5. Click **Go**

## ⚙️ Post-Upload Configuration

### 1. Laravel Configuration
```bash
# These commands via Hostinger's SSH (if available)
# OR create a PHP script to run them

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link
```

### 2. Create setup.php (if no SSH access)
Create `/public_html/setup.php`:
```php
<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';

// Clear and cache configs
Artisan::call('config:cache');
Artisan::call('route:cache');
Artisan::call('view:cache');

// Create storage link
if (!file_exists(public_path('storage'))) {
    Artisan::call('storage:link');
}

echo "Setup complete! Delete this file now.";
?>
```

## 🧪 Testing Checklist

### Basic Functionality
- [ ] Homepage loads without errors
- [ ] Login page accessible
- [ ] Database connection working
- [ ] Assets loading (CSS/JS/images)
- [ ] No 404 errors in browser console

### Queue System
- [ ] Can create queues
- [ ] Ticket generation works
- [ ] Call system functions
- [ ] Display layouts load
- [ ] Voice announcements play

### Admin Features
- [ ] Admin login working
- [ ] Dashboard loads data
- [ ] Settings save correctly
- [ ] User management functional

## 🚨 Common Issues & Solutions

### Issue 1: 500 Internal Server Error
**Solution:**
- Check `.env` file permissions (should be 600)
- Verify PHP version (needs 8.0+)
- Check `.htaccess` syntax
- Look at `storage/logs/laravel.log`

### Issue 2: Assets Not Loading (404)
**Solution:**
- Ensure `public/build/` uploaded correctly
- Check `public/storage/` symlink created
- Verify file permissions

### Issue 3: Database Connection Failed
**Solution:**
- Double-check `.env` database credentials
- Verify database exists and user has privileges
- Check if MySQL is running on Hostinger

### Issue 4: "Class not found" Errors
**Solution:**
- Re-upload `vendor/` directory
- Run `composer install` if SSH available

## 📞 Need Help?

### Before Contacting Support:
1. Check Hostinger's knowledge base
2. Verify all steps completed
3. Check error logs in `storage/logs/`
4. Test with different browsers

### Information to Provide Support:
- Error messages (screenshots)
- Steps to reproduce
- Your `.env` file (hide sensitive data)
- File permissions check results

---

**🎉 Deployment Complete!**
Your OptiQueue system should now be running on Hostinger shared hosting!