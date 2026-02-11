# 📋 OptiQueue FileZilla Deployment Checklist

## ✅ Pre-Deployment (Run First!)
- [ ] Run `prepare-hostinger-deployment.bat`
- [ ] Configure `.env` file for production
- [ ] Get Hostinger FTP credentials
- [ ] Get Hostinger database credentials

## 🚀 FileZilla Upload Process

### Phase 1: Critical Files First (Upload in this order!)
```
1️⃣ vendor/ (15-20MB - upload first, largest)
2️⃣ public/build/ (2-3MB - your compiled assets)
3️⃣ bootstrap/ (1MB - framework core)
```

### Phase 2: Application Files
```
4️⃣ app/ (500KB - application logic)
5️⃣ config/ (200KB - configuration files)
6️⃣ database/ (100KB - migrations/seeds)
7️⃣ resources/ (1MB - views, language files)
8️⃣ routes/ (50KB - route definitions)
```

### Phase 3: Storage & Framework
```
9️⃣ storage/ (empty folders - important!)
🔟 All remaining files in root directory
```

## 📁 Root Files to Upload (Individual Files)
```
✅ .env (configure for production)
✅ artisan (Laravel CLI tool)
✅ composer.json & composer.lock
✅ package.json
✅ vite.config.js
✅ phpunit.xml (optional)
✅ server.php
✅ Any other .php files in root
```

## ❌ CRITICAL: Do NOT Upload These!
```
❌ node_modules/ (100-300MB - unnecessary!)
❌ .git/ (version control files)
❌ .gitignore
❌ .env.example (keep only .env)
❌ storage/logs/* (cleared by script)
❌ storage/framework/cache/* (cleared)
❌ storage/framework/sessions/* (cleared)
❌ storage/framework/views/* (cleared)
❌ bootstrap/cache/* (cleared)
```

## 🔧 FileZilla Settings for Hostinger

### Connection Settings
```
Host: ftp.yourdomain.com (or Hostinger FTP host)
Username: your_hostinger_ftp_user
Password: your_hostinger_ftp_password
Port: 21
Protocol: FTP - File Transfer Protocol
Encryption: Use plain FTP (or FTP over TLS if available)
```

### Transfer Settings
```
Transfer Mode: Auto (let FileZilla decide)
Concurrent connections: 2-3 (don't overload)
Timeout: 60 seconds
Retry attempts: 3
```

## 🎯 Step-by-Step FileZilla Process

### 1. Connect to Hostinger
1. Open FileZilla
2. Enter Hostinger FTP credentials
3. Click "Quickconnect"
4. Navigate to `/public_html/` (your domain folder)

### 2. Upload Strategy (IMPORTANT!)
1. **Create backup** (download existing files first)
2. **Upload in phases** (follow the order above)
3. **Monitor transfer queue** (watch for failures)
4. **Set permissions after upload**

### 3. Upload Order Details

#### Upload vendor/ Directory First
- This is the LARGEST folder (15-20MB)
- Contains all PHP dependencies
- Upload this completely before anything else
- If this fails, nothing will work

#### Upload public/build/ Second
- Contains your compiled CSS/JS assets
- Critical for website appearance
- Usually 2-3MB

#### Upload bootstrap/ Third
- Laravel framework bootstrap files
- Essential for framework operation

#### Upload Everything Else
- Follow the phase order above
- Upload folders before individual files
- Don't skip any folders

### 4. Set Permissions After Upload

Right-click each folder and set permissions:
```
Directories (folders): 755
Files: 644
.env file: 600 (very important!)
```

## 🗄️ Database Setup (After File Upload)

### 1. Create Database in Hostinger
1. Login to Hostinger hPanel
2. Go to **Databases** → **MySQL Databases**
3. Create new database
4. Create database user with full privileges
5. Note down: database name, username, password

### 2. Import Your Local Database
1. Go to **phpMyAdmin** in Hostinger
2. Select your new database
3. Click **Import** tab
4. Upload your local `optiqueue.sql` file
5. Click **Go** to import

### 3. Update .env File
Edit the `.env` file on the server:
```env
APP_URL=https://yourdomain.com
APP_ENV=production
APP_DEBUG=false

DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=your_hostinger_db_name
DB_USERNAME=your_hostinger_db_user
DB_PASSWORD=your_hostinger_db_password
```

## ⚙️ Post-Upload Setup

### 1. Upload setup.php
Upload `setup.php` to your `public_html/` folder

### 2. Run Setup Script
Visit: `https://yourdomain.com/setup.php`
Follow the setup instructions

### 3. Delete setup.php
**IMPORTANT:** Delete `setup.php` after setup for security!

## 🧪 Testing Checklist

### Basic Tests
- [ ] Homepage loads without errors
- [ ] Login page accessible
- [ ] No 404 errors in browser console
- [ ] CSS/JS files loading correctly

### Database Tests
- [ ] Database connection working
- [ ] Can login to admin panel
- [ ] Dashboard shows data

### Queue System Tests
- [ ] Can create queues
- [ ] Ticket generation works
- [ ] Call system functions
- [ ] Display layouts load
- [ ] Voice announcements play

## 🚨 Common FileZilla Issues & Solutions

### Issue: Connection Failed
**Solution:**
- Check FTP credentials
- Try FTP over TLS if available
- Check if FTP is enabled in Hostinger
- Verify domain points to Hostinger

### Issue: Upload Timeout
**Solution:**
- Reduce concurrent connections to 1-2
- Upload smaller batches
- Check internet connection stability
- Try uploading vendor/ in smaller chunks

### Issue: Permission Denied
**Solution:**
- Ensure you're uploading to correct directory
- Check Hostinger file manager permissions
- Contact Hostinger support if needed

### Issue: Files Not Updating
**Solution:**
- Clear browser cache
- Check if you're uploading to correct location
- Verify file permissions
- Check if .htaccess is working

## 📞 Need Help?

### Before Contacting Support:
1. Check Hostinger's knowledge base
2. Verify all upload steps completed
3. Check error logs in Hostinger file manager
4. Test with different browsers

### Information to Provide Support:
- FTP connection error messages
- Screenshots of upload errors
- Your domain name
- Steps you've already tried

---

**🎉 Deployment Complete!**
Your OptiQueue system should now be running on Hostinger!