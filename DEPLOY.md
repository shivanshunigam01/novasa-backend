# Novasa Backend API Deployment Guide

The frontend calls `VITE_API_URL` (production: `https://api.novasa.com/api`). The backend must run this **novasa-backend** repo and respond to that URL.

## Verify Production Health

```bash
curl -s https://api.novasa.com/api/health
```

**Expected response:**
```json
{"ok":true,"service":"novasa-api"}
```

## Local Development

```bash
npm install
npm run dev    # Starts on http://localhost:5001 (auto-reload)
```

Test the API:
```bash
curl http://localhost:5001/api/health
curl http://localhost:5001/api/products
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Server
PORT=5001
NODE_ENV=development

# MongoDB (Atlas or local)
MONGODB_URI=mongodb+srv://user:pass@host/novasa
MONGODB_DB=novasa

# JWT
JWT_SECRET=change-me-in-production
JWT_EXPIRES_IN=7d

# Admin (first user only)
ADMIN_EMAIL=admin@novasa.local
ADMIN_PASSWORD=change-me

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=novasa

# Razorpay (payments)
RAZORPAY_KEY_ID=rzp_test_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# SMTP (order emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Novasa" <noreply@novasa.com>

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:5174,https://novasa.com
STOREFRONT_URL=https://novasa.com
```

## Database Setup

### First-time Setup
```bash
# Create first admin user
npm run seed:admin

# Seed Novasa product catalog
npm run seed:catalog

# Clean up any old products
npm run cleanup:jewelry
```

### MongoDB Atlas
1. Create cluster at https://www.mongodb.com/cloud/atlas
2. Create database user (note username and password)
3. Whitelist your server IP
4. Set `MONGODB_URI` in `.env`

## Deployment Options

### Option 1: Docker (Recommended)

```bash
docker build -t novasa-api .
docker run --env-file .env -p 5001:5001 novasa-api
```

### Option 2: VPS + nginx + PM2 (Ubuntu)

#### 1. SSH to server and clone repo
```bash
cd /var/www
git clone https://github.com/your-org/novasa-backend.git
cd novasa-backend
```

#### 2. Install dependencies
```bash
npm install
cp .env.example .env
# Edit .env with production values
```

#### 3. Test locally
```bash
PORT=5001 NODE_ENV=production node src/index.js
# Should output: "[api] Connected to MongoDB" and "[api] Server running on port 5001"
# Press Ctrl+C to stop
```

#### 4. Set up PM2
```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup    # Follow the printed instructions
```

#### 5. Configure nginx
Create `/etc/nginx/sites-available/api.novasa.com`:

```nginx
server {
    listen 80;
    server_name api.novasa.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.novasa.com;
    
    ssl_certificate /etc/letsencrypt/live/api.novasa.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.novasa.com/privkey.pem;
    
    location / {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/api.novasa.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 6. SSL Certificate (Let's Encrypt)
```bash
sudo certbot certonly --webroot -w /var/www/novasa-backend/public -d api.novasa.com
```

### Option 3: Vercel Functions

Deploy as Vercel serverless functions in `api/` folder (requires restructuring).

## Post-Deployment Checklist

- [ ] MongoDB connection working
- [ ] Admin user created (`npm run seed:admin`)
- [ ] Products seeded (`npm run seed:catalog`)
- [ ] Health endpoint responds: `/api/health`
- [ ] Products endpoint responds: `/api/products`
- [ ] Admin login works: `POST /api/auth/login`
- [ ] SMTP configured and tested
- [ ] Cloudinary images working
- [ ] Razorpay payments configured
- [ ] SSL certificate installed
- [ ] CORS allows frontend domain
- [ ] Error logs accessible
- [ ] Database backups configured

## Monitoring

### Check Status
```bash
pm2 status
pm2 logs novasa-api --lines 50
```

### Common Issues

**502 Bad Gateway**
```bash
# Check if Node is running
curl http://127.0.0.1:5001/api/health

# Check PM2 status
pm2 status

# View logs
pm2 logs novasa-api
```

**MongoDB Connection Failed**
- Verify `MONGODB_URI` is correct
- Check IP whitelist on MongoDB Atlas
- Test locally: `npm run check:connections`

**SMTP Not Working**
- Test Gmail: `npm run test:smtp -- your-email@gmail.com`
- Use 16-char app password (not regular password)
- Enable "Less secure app access" or use app passwords

**Image Upload Fails**
- Verify Cloudinary credentials
- Check folder permissions in Cloudinary

## Scaling

For high traffic:
1. Use MongoDB replication
2. Set up Redis cache
3. Load balance with multiple Node instances
4. Use CDN for static files
5. Enable gzip compression in nginx

## Backup & Recovery

### Backup MongoDB
```bash
mongodump --uri="mongodb+srv://user:pass@host/novasa" --out=backup/
```

### Restore MongoDB
```bash
mongorestore --uri="mongodb+srv://user:pass@host/novasa" backup/
```
