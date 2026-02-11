@echo off
php -d extension_dir=C:\php\ext -d extension=mbstring -d extension=pdo_mysql -S 127.0.0.1:8000 -t public server.php

