<?php
try {
    $pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'sail', 'password');
    echo "Connected successfully to MySQL server.\n";
    $pdo->exec("CREATE DATABASE IF NOT EXISTS optiqueue_db");
    echo "Database checked/created.\n";
} catch (PDOException $e) {
    echo "Connection failed: " . $e->getMessage() . "\n";
}
