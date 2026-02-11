<?php
require __DIR__ . '/vendor/autoload.php';

if (function_exists('mb_strimwidth')) {
    echo "mb_strimwidth exists\n";
} else {
    echo "mb_strimwidth MISSING\n";
}
