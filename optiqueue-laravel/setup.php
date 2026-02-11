<?php
/**
 * OptiQueue Post-Deployment Setup Script
 * 
 * Upload this to your Hostinger public_html folder and run via browser
 * After setup, DELETE THIS FILE for security!
 */

// Check if we're in production
if (php_sapi_name() !== 'cli' && !isset($_SERVER['HTTP_HOST'])) {
    die('This script must be run via web browser');
}

echo "<!DOCTYPE html>\n<html>\n<head>\n<title>OptiQueue Setup</title>\n";
echo "<style>body{font-family:Arial,sans-serif;margin:40px;background:#f5f5f5;}";
echo ".container{max-width:800px;margin:0 auto;background:white;padding:30px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,0.1);}";
echo ".success{color:#22c55e;font-weight:bold;}";
echo ".error{color:#ef4444;font-weight:bold;}";
echo ".warning{color:#f59e0b;font-weight:bold;}";
echo ".step{margin:20px 0;padding:15px;border-left:4px solid #3b82f6;background:#f8fafc;}";
echo "</style>\n</head>\n<body>\n<div class='container'>\n";

echo "<h1>🚀 OptiQueue Setup Script</h1>\n";
echo "<p><strong>WARNING:</strong> Delete this file after setup for security!</p>\n";

// Check if Laravel is properly installed
try {
    require_once __DIR__ . '/vendor/autoload.php';
    $app = require_once __DIR__ . '/bootstrap/app.php';
    $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
    $kernel->bootstrap();
    
    echo "<div class='step'>✅ Laravel framework loaded successfully</div>\n";
    
} catch (Exception $e) {
    echo "<div class='error'>❌ Laravel framework error: " . $e->getMessage() . "</div>\n";
    echo "<p>Make sure you uploaded the vendor/ directory completely.</p>\n";
    echo "</div></body></html>";
    exit;
}

// Step 1: Clear and cache configurations
echo "<h2>Step 1: Caching Configuration</h2>\n";
try {
    // Clear existing caches
    Artisan::call('config:clear');
    echo "<div class='step'>✅ Configuration cache cleared</div>\n";
    
    Artisan::call('route:clear');
    echo "<div class='step'>✅ Route cache cleared</div>\n";
    
    Artisan::call('view:clear');
    echo "<div class='step'>✅ View cache cleared</div>\n";
    
    // Cache new configurations
    Artisan::call('config:cache');
    echo "<div class='step'>✅ Configuration cached</div>\n";
    
    Artisan::call('route:cache');
    echo "<div class='step'>✅ Routes cached</div>\n";
    
    Artisan::call('view:cache');
    echo "<div class='step'>✅ Views cached</div>\n";
    
} catch (Exception $e) {
    echo "<div class='warning'>⚠️ Cache warning: " . $e->getMessage() . "</div>\n";
    echo "<p>This is usually not critical. Continue with setup.</p>\n";
}

// Step 2: Storage link
echo "<h2>Step 2: Creating Storage Link</h2>\n";
try {
    if (!file_exists(public_path('storage'))) {
        Artisan::call('storage:link');
        echo "<div class='step'>✅ Storage link created</div>\n";
    } else {
        echo "<div class='step'>ℹ️ Storage link already exists</div>\n";
    }
} catch (Exception $e) {
    echo "<div class='warning'>⚠️ Storage link warning: " . $e->getMessage() . "</div>\n";
}

// Step 3: Database check
echo "<h2>Step 3: Database Connection Test</h2>\n";
try {
    DB::connection()->getPdo();
    echo "<div class='step'>✅ Database connection successful</div>\n";
    
    // Check if migrations table exists
    if (Schema::hasTable('migrations')) {
        echo "<div class='step'>✅ Migrations table exists</div>\n";
        
        // Count tables
        $tables = DB::select('SHOW TABLES');
        echo "<div class='step'>✅ Found " . count($tables) . " tables in database</div>\n";
    } else {
        echo "<div class='warning'>⚠️ Migrations table not found. You may need to run migrations.</div>\n";
        echo "<p>To run migrations, you can:</p>";
        echo "<ul>";
        echo "<li>Use Hostinger's phpMyAdmin to import your database</li>";
        echo "<li>Or contact Hostinger support for SSH access to run: php artisan migrate</li>";
        echo "</ul>";
    }
    
} catch (Exception $e) {
    echo "<div class='error'>❌ Database connection failed: " . $e->getMessage() . "</div>\n";
    echo "<p>Please check your .env file database configuration:</p>\n";
    echo "<ul>";
    echo "<li>DB_HOST: " . env('DB_HOST') . "</li>";
    echo "<li>DB_DATABASE: " . env('DB_DATABASE') . "</li>";
    echo "<li>DB_USERNAME: " . env('DB_USERNAME') . "</li>";
    echo "</ul>";
}

// Step 4: Environment check
echo "<h2>Step 4: Environment Configuration</h2>\n";
echo "<div class='step'>Environment: " . env('APP_ENV', 'not set') . "</div>\n";
echo "<div class='step'>Debug mode: " . (env('APP_DEBUG') ? 'ON' : 'OFF') . "</div>\n";
echo "<div class='step'>App URL: " . env('APP_URL', 'not set') . "</div>\n";

if (env('APP_DEBUG')) {
    echo "<div class='warning'>⚠️ WARNING: Debug mode is ON. This should be OFF in production!</div>\n";
}

// Step 5: File permissions check
echo "<h2>Step 5: File Permissions Check</h2>\n";
$directories = ['storage', 'storage/logs', 'storage/framework/cache', 'storage/framework/sessions', 'storage/framework/views', 'bootstrap/cache'];
foreach ($directories as $dir) {
    $path = base_path($dir);
    if (is_dir($path)) {
        $perms = substr(sprintf('%o', fileperms($path)), -4);
        echo "<div class='step'>📁 $dir: $perms (should be 755 or writable)</div>\n";
    } else {
        echo "<div class='error'>❌ $dir directory not found</div>\n";
    }
}

// Step 6: Final recommendations
echo "<h2>Step 6: Final Setup Recommendations</h2>\n";
echo "<div class='step'>";
echo "<h3>✅ Setup Complete! Next steps:</h3>\n";
echo "<ol>\n";
echo "<li><strong>DELETE THIS FILE</strong> - Remove setup.php for security</li>\n";
echo "<li>Test your website: <a href='/' target='_blank'>Visit your site</a></li>\n";
echo "<li>Test admin login: <a href='/admin' target='_blank'>Admin panel</a></li>\n";
echo "<li>Test queue system: Create a test queue and ticket</li>\n";
echo "<li>Test display: Check if display layouts work</li>\n";
echo "</ol>\n";
echo "</div>\n";

echo "<div class='step'>";
echo "<h3>🔧 If you encounter issues:</h3>\n";
echo "<ol>\n";
echo "<li>Check Hostinger's error logs in hPanel</li>\n";
echo "<li>Check Laravel logs in storage/logs/laravel.log</li>\n";
echo "<li>Verify file permissions are correct</li>\n";
echo "<li>Ensure database is properly imported</li>\n";
echo "<li>Contact Hostinger support if needed</li>\n";
echo "</ol>\n";
echo "</div>\n";

echo "</div></body></html>";