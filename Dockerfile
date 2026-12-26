FROM php:8.5-cli

# Production PHP settings (errors are logged, not shown to visitors)
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

WORKDIR /app
COPY . .

# Render sets $PORT. Rebuild the database on each start, then serve public/
CMD ["sh", "-c", "php database/seed.php && exec php -S 0.0.0.0:${PORT:-10000} -t public"]
