# Apache/cPanel Config for fs-dashcam.fleetsaathi.com

This guide covers migrating from Nginx to Apache (cPanel) for the JT1078 dashcam server. The Node app on port 9302 serves HTTP API, HLS streams, and Socket.IO (WebSocket) on a single port.

**Scope:** Config applies only to `fs-dashcam.fleetsaathi.com`. Other domains and WordPress sites are not modified.

---

## Quick fix: CORS "*, *" duplicate header

If you see **"The 'Access-Control-Allow-Origin' header contains multiple values '*, *'"** in the browser, Apache is adding CORS headers that Node.js already sends. Remove them from Apache:

```bash
USER="fleetsaathi"
DOMAIN="fs-dashcam.fleetsaathi.com"
CONF=$'ProxyPass /.well-known !\nRewriteEngine On\nRewriteCond %{HTTP:Upgrade} websocket [NC]\nRewriteCond %{HTTP:Connection} upgrade [NC]\nRewriteRule ^/?(.*)$ ws://127.0.0.1:9302/$1 [P,L]\nProxyPass / http://127.0.0.1:9302/\nProxyPassReverse / http://127.0.0.1:9302/\nProxyPreserveHost On\nProxyTimeout 300'
echo "$CONF" > /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf
echo "$CONF" > /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf
/usr/local/cpanel/scripts/rebuildhttpdconf
/usr/local/cpanel/scripts/restartsrv_httpd
```

---

## Your cPanel setup (fleetsaathi)

| Item | Value |
|------|--------|
| Primary user | `fleetsaathi` |
| Primary domain | `fleetsaathi.com` |
| Home directory | `/home/fleetsaathi/` |
| Subdomain | `fs-dashcam.fleetsaathi.com` |
| Subdomain docroot | `/home/fleetsaathi/public_html/fs-dashcam/` |
| Backend port | `9302` (Node JT1078) |

---

## Commands to run (copy-paste)

Run these as **root** (or with sudo). They only add an include for `fs-dashcam.fleetsaathi.com`; they do not change main site or other domains.

```bash
# 1. Variables for your account
USER="fleetsaathi"
DOMAIN="fs-dashcam.fleetsaathi.com"

# 2. Create include directories
mkdir -p /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/
mkdir -p /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/

# 3. SSL include (HTTPS → Node on 9302)
# NOTE: Do NOT add CORS headers here. Node.js already sends them; adding them in Apache
# causes "Access-Control-Allow-Origin: *, *" (duplicate) which browsers reject.
# Ports: 9302=API/HLS (proxied); 9300,1078,59828=device direct (Node listens, not Apache).
cat > /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf << 'EOF'
ProxyPass /.well-known !
RewriteEngine On
RewriteCond %{HTTP:Upgrade} websocket [NC]
RewriteCond %{HTTP:Connection} upgrade [NC]
RewriteRule ^/?(.*)$ ws://127.0.0.1:9302/$1 [P,L]
ProxyPass / http://127.0.0.1:9302/
ProxyPassReverse / http://127.0.0.1:9302/
ProxyPreserveHost On
ProxyTimeout 300
EOF

# 4. HTTP include (optional, for port 80)
cat > /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf << 'EOF'
ProxyPass /.well-known !
RewriteEngine On
RewriteCond %{HTTP:Upgrade} websocket [NC]
RewriteCond %{HTTP:Connection} upgrade [NC]
RewriteRule ^/?(.*)$ ws://127.0.0.1:9302/$1 [P,L]
ProxyPass / http://127.0.0.1:9302/
ProxyPassReverse / http://127.0.0.1:9302/
ProxyPreserveHost On
ProxyTimeout 300
EOF

# 5. Rebuild Apache config and restart
/usr/local/cpanel/scripts/rebuildhttpdconf
/usr/local/cpanel/scripts/restartsrv_httpd

# 6. Verify (expect 200 or 503, not 502)
curl -I https://fs-dashcam.fleetsaathi.com/streams/846062404842/ready?channel=1
```

Ensure the JT1078 Node app is listening on port **9302** (e.g. via PM2). The subdomain docroot (`/home/fleetsaathi/public_html/fs-dashcam/`) is not used for the proxy; Apache will send all requests for `fs-dashcam.fleetsaathi.com` to `127.0.0.1:9302`.

### One-line version (copy-paste into terminal)

Run as root. All steps in a single line:

```bash
USER="fleetsaathi"; DOMAIN="fs-dashcam.fleetsaathi.com"; CONF=$'ProxyPass /.well-known !\nRewriteEngine On\nRewriteCond %{HTTP:Upgrade} websocket [NC]\nRewriteCond %{HTTP:Connection} upgrade [NC]\nRewriteRule ^/?(.*)$ ws://127.0.0.1:9302/\$1 [P,L]\nProxyPass / http://127.0.0.1:9302/\nProxyPassReverse / http://127.0.0.1:9302/\nProxyPreserveHost On\nProxyTimeout 300'; mkdir -p /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/ /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/; echo "$CONF" > /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf; echo "$CONF" > /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf; /usr/local/cpanel/scripts/rebuildhttpdconf; /usr/local/cpanel/scripts/restartsrv_httpd; curl -I "https://fs-dashcam.fleetsaathi.com/streams/846062404842/ready?channel=1"
```

---

## Architecture

### One port for the browser (9302)

The **browser** only ever talks to one backend port: **9302**. The Node app on 9302 serves:

- **REST API:** `/video/:id/start`, `/video/:id/stop`, `/streams/:id/ready`, `/audio/...`
- **HLS stream:** `/streams/:id/stream_ch1.m3u8`, `/streams/:id/stream_ch2.m3u8`, and `.ts` segments
- **Socket.IO** (WebSocket) for Mediasoup signalling

So the API that tells the device to start video and the URLs used to **check** and **play** the stream all go to the same place: 9302. Proxying the domain to 9302 only is correct; there is no separate “stream port” the browser needs to hit.

### Other ports are device → server only

| Port | Role | Who uses it |
|------|------|-------------|
| **443** | HTTPS for `fs-dashcam.fleetsaathi.com` | Browser → Apache → 9302 |
| **9302** | Node: API + HLS + Socket.IO | Browser (via Apache) |
| **1078** | JT1078 media (UDP/TCP) | **Device** sends video/audio here |
| **9300, 59828** | JT808 control | **Device** connects here for commands |

The client never uses 9300 or 59828. The device connects to the server IP on those ports; the server sends 0x9101 etc. over the existing device connection. Stream “readiness” and m3u8 are served from 9302.

| Port | Role |
|------|------|
| **443** | Apache listens here for `https://fs-dashcam.fleetsaathi.com`. All browser traffic (HTTP API, HLS m3u8, Socket.IO) goes through this. |
| **9302** | Node JT1078 server (HTTP + Socket.IO). Apache proxies to `http://127.0.0.1:9302`. |
| **9300** | JT808 control (H20P device port). Node listens; devices connect directly. Not HTTP—cannot be proxied by Apache. |
| **1078** | JT1078 media from devices (UDP/TCP). Not proxied; devices connect directly to server IP. |
| **59828** | JT808 control (alternate device port). Node listens; devices connect directly. |

**Important:** Route all browser traffic through port 443. Do not expose 9302 directly to the browser—use the HTTPS domain so there is no Mixed Content.

**Port 9300 (ECONNRESET):** Apache cannot proxy 9300—it uses raw JT808 TCP, not HTTP. The Node server must listen on 9300; devices connect directly. Ensure 9300 is not blocked and Node is running. `[H20P Device Port 9300] Error: read ECONNRESET` means the device connection was reset (network/device side), not Apache.

---

## 1. Frontend Connection URLs

### Base URL (no port in base)

Ports have different significance (9302 API/HLS, 1078 media, 9300/59828 device control). The config uses a **host-only base URL**; the API port is separate.

- **`hlsServer`:** Base URL only, no port (e.g. `https://fs-dashcam.fleetsaathi.com` or `http://173.212.240.245`). Browser uses default port (443 for HTTPS, 80 for HTTP).
- **`hlsServerPort`:** Optional. When set (e.g. `9302`), the client appends it to the base for API/HLS requests. Omit or set to `0` when the base is served on the default port (e.g. domain behind Apache 443→9302).
- **`hlsServerFallback`:** Optional full URL (can include port) when primary fails.

**Mixed Content:** On an HTTPS page, the browser blocks `http://` requests. So the fallback will not work when the app is served over HTTPS. Fix the Apache proxy so the primary domain works; the fallback is only useful in dev or when the main app is HTTP.

---

## 2. Apache Proxy Configuration

### cPanel approach (recommended – does not affect other domains)

This adds a reverse proxy **only** for `fs-dashcam.fleetsaathi.com`. Other domains and WordPress sites are unchanged.

**Prerequisites:**
- `fs-dashcam.fleetsaathi.com` exists as a subdomain or addon domain in cPanel
- SSL enabled (AutoSSL or Let's Encrypt) for that subdomain
- Root or WHM access

**Step 1: Find your cPanel username and domain path**

```bash
# Your cPanel username (when logged in as root, this may show 'root' - use the account that owns the domain)
whoami

# List existing domain paths to find the correct one
ls -la /etc/apache2/conf.d/userdata/ssl/2_4/
# Then list under your user:
ls -la /etc/apache2/conf.d/userdata/ssl/2_4/YOUR_CPANEL_USER/

# Common: fs-dashcam.fleetsaathi.com as subdomain may appear as "fs_dashcam.fleetsaathi.com" (underscore)
# or "fleetsaathi.com" with subdomain context. Use the folder name you see.
```

**Step 2: Create the include directory and file**

```bash
# Replace YOUR_CPANEL_USER with your actual cPanel username
# Replace fs-dashcam.fleetsaathi.com with your domain if different
USER="YOUR_CPANEL_USER"
DOMAIN="fs-dashcam.fleetsaathi.com"

# Create directories (ssl = HTTPS, std = HTTP)
mkdir -p /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/
mkdir -p /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/
```

**Step 3: Create the SSL include (HTTPS – port 443)**

```bash
# Create the config file
cat > /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf << 'EOF'
# Reverse proxy for JT1078 dashcam (Node on port 9302)
# Exclude .well-known for Let's Encrypt / AutoSSL
ProxyPass /.well-known !

# WebSocket upgrade for Socket.IO (must come before generic ProxyPass)
RewriteEngine On
RewriteCond %{HTTP:Upgrade} websocket [NC]
RewriteCond %{HTTP:Connection} upgrade [NC]
RewriteRule ^/?(.*)$ ws://127.0.0.1:9302/$1 [P,L]

# All other traffic
ProxyPass / http://127.0.0.1:9302/
ProxyPassReverse / http://127.0.0.1:9302/
ProxyPreserveHost On
ProxyTimeout 300
EOF
```

**Note:** Do NOT add CORS headers in Apache. Node.js already sends them; adding them here causes `Access-Control-Allow-Origin: *, *` (duplicate) which browsers reject.

**Step 4: Create the HTTP include (optional – for redirect or same proxy)**

```bash
cat > /etc/apache2/conf.d/userdata/std/2_4/${USER}/${DOMAIN}/dashcam_proxy.conf << 'EOF'
ProxyPass /.well-known !
RewriteEngine On
RewriteCond %{HTTP:Upgrade} websocket [NC]
RewriteCond %{HTTP:Connection} upgrade [NC]
RewriteRule ^/?(.*)$ ws://127.0.0.1:9302/$1 [P,L]
ProxyPass / http://127.0.0.1:9302/
ProxyPassReverse / http://127.0.0.1:9302/
ProxyPreserveHost On
ProxyTimeout 300
EOF
```

**Step 5: Rebuild Apache config and restart**

```bash
# Rebuild httpd.conf (cPanel merges your includes)
/usr/local/cpanel/scripts/rebuildhttpdconf

# Restart Apache
/usr/local/cpanel/scripts/restartsrv_httpd
```

**Step 6: Verify**

```bash
# Should return 200 or 503 (not 502)
curl -I https://fs-dashcam.fleetsaathi.com/streams/846062404842/ready?channel=1
```

**If mod_proxy_wstunnel is missing (WebSocket fails):**

Enable it in WHM → Software → EasyApache 4 → Customize → Apache Modules → enable `proxy_wstunnel`, then rebuild.

**If the domain path is wrong:**

For subdomains, cPanel may use the main domain in the path. Example: if `fs-dashcam` is a subdomain of `fleetsaathi.com`, try `DOMAIN="fleetsaathi.com"` and create the include under that. The include will apply to the subdomain's VirtualHost when cPanel generates it. Check existing structure: `ls /etc/apache2/conf.d/userdata/ssl/2_4/${USER}/`

---

### Option A: Manual VirtualHost (non-cPanel)

Create or edit the VirtualHost for `fs-dashcam.fleetsaathi.com`:

```apache
<VirtualHost *:443>
    ServerName fs-dashcam.fleetsaathi.com

    SSLEngine on
    SSLCertificateFile /path/to/fullchain.pem
    SSLCertificateKeyFile /path/to/privkey.pem

    # Do NOT add CORS here – Node.js sends them; duplicate causes "*, *" error

    # WebSocket upgrade: proxy ws:// and wss:// to backend
    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} =websocket [NC]
    RewriteRule ^(.*)$ ws://127.0.0.1:9302/$1 [P,L]

    # Fallback: proxy all other HTTP to backend
    ProxyPreserveHost On
    ProxyPass / http://127.0.0.1:9302/
    ProxyPassReverse / http://127.0.0.1:9302/

    # Timeouts for Socket.IO / long-lived connections
    ProxyTimeout 300
</VirtualHost>
```

### Option B: .htaccess (if VirtualHost editing is not allowed)

Place in the document root for `fs-dashcam.fleetsaathi.com`:

```apache
RewriteEngine On

# WebSocket upgrade
RewriteCond %{HTTP:Upgrade} =websocket [NC]
RewriteRule ^(.*)$ ws://127.0.0.1:9302/$1 [P,L]

# All other traffic
RewriteCond %{REQUEST_URI} !^/$
RewriteRule ^(.*)$ http://127.0.0.1:9302/$1 [P,L]
```

**Note:** `.htaccess` with `[P]` requires `mod_proxy` and `mod_proxy_wstunnel`. Some cPanel setups may not allow `ProxyPass` in `.htaccess`; in that case you must use the VirtualHost config.

### cPanel-specific

If using cPanel:

1. **SSL:** Use AutoSSL or Let's Encrypt for `fs-dashcam.fleetsaathi.com`.
2. **Proxy:** Apache config is often in `/etc/apache2/conf.d/userdata/` or via "Apache Configuration" in cPanel. Add the `RewriteRule` and `ProxyPass` blocks there.
3. **Subdomain:** Ensure `fs-dashcam.fleetsaathi.com` is a subdomain or addon domain pointing to the correct document root.

---

## 3. Single Port vs Multiple Ports

**Use a single port (9302) for all browser traffic.**

The Node app serves:

- REST API: `/video/:id/start`, `/video/:id/stop`, `/streams/:id/ready`, `/streams/:id/*.m3u8`, `/audio/...`
- Socket.IO: same origin, upgrades to WebSocket

Apache proxies everything from `https://fs-dashcam.fleetsaathi.com` to `http://127.0.0.1:9302`. No extra ProxyPass rules for other ports are needed.

---

## 4. Mixed Content

Mixed Content occurs when an HTTPS page loads `http://` or `ws://` resources. Browsers block these.

**Fix:** Use only HTTPS URLs in the frontend when the app is served over HTTPS:

| Resource | Correct URL | Wrong (blocked) |
|----------|-------------|-----------------|
| HLS API / m3u8 | `https://fs-dashcam.fleetsaathi.com/...` | `http://173.212.240.245:9302/...` |
| Socket.IO | `https://fs-dashcam.fleetsaathi.com` (→ wss://) | `ws://...` or `http://...` |

- `hlsServer` should be `https://fs-dashcam.fleetsaathi.com`.
- `hlsServerFallback` (`http://IP:9302`) will be blocked on HTTPS pages; treat it as dev-only or disable it in production.

---

## 5. Control Center WebSocket (separate service)

The GPS Control Center uses `wsUrl` (e.g. `ws://localhost:5004`) for real-time vehicle updates. That is a different server (fs-gps.fleetsaathi.com, port 5004).

For production with real-time enabled:

- Set `wsUrl` to `https://fs-gps.fleetsaathi.com` (Socket.IO will use wss://).
- Ensure Apache on fs-gps.fleetsaathi.com proxies WebSocket to the backend on 5004.

---

## 6. Verify

1. **HTTP API:**
   ```bash
   curl -I https://fs-dashcam.fleetsaathi.com/streams/846062404842/ready?channel=1
   ```
   Expect 200 or 503 (not 502 or connection refused).

2. **WebSocket:** Open the video dialog; in DevTools → Network, filter by "WS". You should see a connection to `wss://fs-dashcam.fleetsaathi.com/socket.io/...`.

3. **HLS:** Start a video; the m3u8 URL should be `https://fs-dashcam.fleetsaathi.com/streams/.../stream_ch1.m3u8`.

---

## 7. Server-Side (Node) Setup

### Code change (already applied)

The Node server has `app.set('trust proxy', 1)` so it correctly handles requests when behind Apache. No other server code changes are needed.

### Commands to run on the server machine

```bash
# 1. Ensure Node and dependencies are installed
cd /path/to/your/project
npm install

# 2. Start the JT1078 server (or use PM2/systemd)
node src/app/modules/gps/server.js
# Or if you use a different entry point:
# node server.js
```

### Keep the server running (PM2 example)

```bash
# Install PM2 if not already
npm install -g pm2

# Start and save
pm2 start src/app/modules/gps/server.js --name "jt1078-dashcam"

# Save process list so it survives reboot
pm2 save
pm2 startup
```

### Firewall

Ensure these ports are open (if using a firewall):

- **443** – Apache (browser traffic)
- **1078** – JT1078 media from devices (UDP/TCP)
- **9300, 59828** – JT808 device control (if your devices use these)

Port **9302** does not need to be open to the internet if Apache proxies everything on localhost.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| 502 Bad Gateway | Backend not running or not on 9302 | Start Node server: `node server.js` |
| Mixed Content blocked | Using http:// or ws:// on HTTPS page | Use https:// URLs only |
| WebSocket fails / timeout | Apache not proxying Upgrade header | Add RewriteRule for `Upgrade = websocket` |
| CORS errors | Missing CORS headers on 5xx | Node sends them; do NOT add in Apache |
| CORS "*, *" | Both Node and Apache add CORS | Remove `Header always set Access-Control-*` from Apache |
| "not ready (does not exist)" | m3u8 not created or wrong path | Check `streams/<deviceId>/stream_ch1.m3u8` exists; run server from correct cwd |
| ECONNRESET on 9300/1078 | Device connection dropped | Network/firewall; ensure ports 9300, 1078, 59828 open for inbound |
