<?php
require __DIR__ . '/vendor/autoload.php';

if (class_exists('NumberFormatter')) {
    echo "NumberFormatter exists\n";
} else {
    echo "NumberFormatter MISSING\n";
}
