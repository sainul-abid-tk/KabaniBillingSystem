#!/usr/bin/env bash
set -euo pipefail
docker compose run --rm certbot renew
docker compose exec nginx nginx -s reload
