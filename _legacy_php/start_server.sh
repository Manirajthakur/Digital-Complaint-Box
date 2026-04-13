#!/bin/bash
echo "Starting Database Setup..."
php database/setup.php

echo "Starting PHP Server at http://localhost:8000..."
echo "Press Ctrl+C to stop."
php -S localhost:8000 -t public
