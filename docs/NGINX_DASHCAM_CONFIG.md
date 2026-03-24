# Nginx config for fs-dashcam.fleetsaathi.com

The Angular app connects to **https://fs-dashcam.fleetsaathi.com** (port **443**). Your current config only listens on **port 80**, so HTTPS requests never reach it. Add a **443** block and enable WebSocket proxying.

## 1. What to change

- **Listen on 443 (HTTPS)** with SSL certificates so the browser can connect to `https://fs-dashcam.fleetsaathi.com`.
- **Optionally redirect HTTP (80) → HTTPS (443)**.
- **Proxy WebSocket** (Socket.IO) to `localhost:9302` with correct headers and timeouts.

## 2. Example config

Replace or merge with your existing `server` block. Adjust `ssl_certificate*` paths to your real certs (e.g. from Certbot).

```nginx
# Redirect HTTP to HTTPS (optional but recommended)
server {
    listen 80;
    server_name fs-dashcam.fleetsaathi.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS + proxy to dashcam server (port 9302)
server {
    listen 443 ssl;
    server_name fs-dashcam.fleetsaathi.com;

    # SSL certificates (use your actual paths, e.g. from certbot)
    ssl_certificate     /etc/letsencrypt/live/fs-dashcam.fleetsaathi.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/fs-dashcam.fleetsaathi.com/privkey.pem;

    # Recommended SSL settings
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;

    # CORS for SPA (e.g. Angular on localhost:4200). "always" so 502/5xx also get headers (avoids CORS error hiding real issue)
    add_header Access-Control-Allow-Origin * always;
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
    add_header Access-Control-Allow-Headers "Content-Type, Range" always;
    if ($request_method = OPTIONS) { return 204; }

    location / {
        proxy_pass http://127.0.0.1:9302;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Longer timeouts for Socket.IO / WebSocket (avoid "timeout" disconnect)
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 300s;
    }
}
```

## 3. If you don’t have SSL yet

- **Option A – Certbot (recommended):**  
  `sudo certbot --nginx -d fs-dashcam.fleetsaathi.com`  
  Certbot will add the 443 server and certificate paths for you; you can keep the `location /` block above (with `proxy_pass` and WebSocket headers) in that server.

- **Option B – Temporary HTTP-only test:**  
  Keep only port 80 and in the Angular app use `http://fs-dashcam.fleetsaathi.com` (not `https`) for the dashcam URL. Browsers will treat it as mixed content if the main app is HTTPS, so this is only for quick tests.

## 4. Ports that must work

| Port   | Role |
|--------|------|
| **443** | Nginx listens here for `https://fs-dashcam.fleetsaathi.com`. Browser and Socket.IO connect to this. |
| **80**  | Optional: redirect to 443 or serve HTTP. |
| **9302** | Backend (Node JT1078/mediasoup) listens here. Nginx proxies to `http://127.0.0.1:9302`. |

Firewall: open **443** (and 80 if you use it) on the machine where nginx runs. **9302** does not need to be open to the internet if only nginx talks to it on localhost.

## 5. After editing

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Then try the video dialog again; the Socket connection should use `https://fs-dashcam.fleetsaathi.com` on port 443 and reach your backend on 9302.

## 6. 502 Bad Gateway

If the browser shows **502 (Bad Gateway)** or CORS errors when calling `https://fs-dashcam.fleetsaathi.com/streams/.../ready` or m3u8:

- **502** means nginx could not get a valid response from the backend. Ensure the **Node JT1078 server is running** on the same machine and listening on **port 9302** (e.g. `node server.js` or your process manager).
- Check: `curl -v http://127.0.0.1:9302/streams/846062404842/ready?channel=1` from the server. If this fails, the backend is down or not bound to 9302.
- The **CORS** message often appears together with 502 because nginx’s 502 response did not include CORS headers; adding `add_header ... always;` (see above) fixes that so the client can see the real 502.
