$php = 'C:\xampp\php\php.exe'
$phpVersionId = & $php -r 'echo PHP_VERSION_ID;'

if ([int]$phpVersionId -lt 80400) {
    Write-Host "XAMPP PHP version is $phpVersionId (requires >= 80400)."
    Write-Host 'This project is currently installed with dependencies that require PHP >= 8.4.'
    Write-Host 'Fix options: upgrade XAMPP PHP to 8.4+, or reinstall composer dependencies using PHP 8.2.'
    exit 1
}

& $php -S 127.0.0.1:8000 -t public server.php

