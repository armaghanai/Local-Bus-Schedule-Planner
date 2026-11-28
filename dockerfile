FROM php:8.5-cli
WORKDIR /app
COPY . .
CMD ["sh", "-c", "php database/seed.php && php -S 0.0.0.0:${PORT:-8000} -t public"]