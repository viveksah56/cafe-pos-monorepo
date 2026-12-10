# Domain & HTTPS Certificate Setup (`DEPLOY-001`)

1. **DNS:** Point `A` (and optional `AAAA`) record for `<your-domain>` to the server public IP.
2. **Obtain TLS certificates (Certbot standalone before starting Nginx):**
   ```bash
   sudo apt install -y certbot
   sudo certbot certonly --standalone -d <your-domain> --agree-tos -m <ops-email> --non-interactive
   ```
3. **Mount certificates into Nginx:**
   - Set `CAFE_POS_TLS_DIR=/etc/letsencrypt/live/<your-domain>` in `.env`.
   - `docker-compose.production.yml` mounts `${CAFE_POS_TLS_DIR}:/etc/cafe-tls:ro` and `infrastructure/nginx/cafe-pos.production.conf.template` (TLS 1.2/1.3, HSTS `max-age=31536000`, HTTP->HTTPS `308` redirect).
4. **Renewal cron:**
   ```bash
   sudo certbot renew --quiet --deploy-hook "docker compose -f /opt/cafe-pos/docker-compose.yml -f /opt/cafe-pos/docker-compose.production.yml exec -T web nginx -s reload"
   ```
