#!/usr/bin/env bash
set -euo pipefail
DOMAIN="${1:?Usage: ./infrastructure/enable-https.sh your-domain.com email@example.com}"
EMAIL="${2:?Usage: ./infrastructure/enable-https.sh your-domain.com email@example.com}"

# Run from the project root after DNS points to this Linux server and port 80 is open.
docker compose run --rm certbot certonly --webroot -w /var/www/certbot \
  -d "$DOMAIN" --email "$EMAIL" --agree-tos --no-eff-email

sed "s/YOUR_DOMAIN_HERE/$DOMAIN/g" infrastructure/nginx/default.ssl.conf.example \
  > infrastructure/nginx/default.ssl.conf

docker compose -f docker-compose.yml -f docker-compose.tls.yml up -d nginx
docker compose exec nginx nginx -t
docker compose exec nginx nginx -s reload

echo "HTTPS configured for https://$DOMAIN"
