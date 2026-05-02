# Step-by-Step Deployment Guide

## 🎯 Deployment Strategy: Backend on Render + Frontend on Vercel

This guide will help you deploy:
- **Backend** → Render (with SQLite database)
- **Frontend** → Vercel

---

## 📦 Part 1: Deploy Backend on Render

### Step 1: Prepare Your Code

1. **Make sure your code is pushed to GitHub**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

### Step 2: Create Render Account

1. Go to https://render.com
2. Sign up (or log in) with your GitHub account
3. Click "New +" → "Web Service"

### Step 3: Connect GitHub Repository

1. Click "Connect account" if not already connected
2. Select your repository: `bayt-alhekma-retargeting`
3. Click "Connect"

### Step 4: Configure Backend Service

Fill in these settings:

**Basic Settings:**
- **Name**: `bayt-alhekma-backend` (or any name you like)
- **Region**: Choose closest to your users
- **Branch**: `main` (or your main branch)
- **Root Directory**: Leave empty (root of repo)

**Build & Deploy:**
- **Environment**: `Node`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`

**Advanced Settings** (click "Advanced"):
- **Auto-Deploy**: `Yes` (deploys on every push)

### Step 5: Set Environment Variables

Click "Environment" tab and add these variables:

```
NODE_ENV=production
PORT=10000
DATABASE_PATH=/opt/render/project/src/data/retargeting.db
TIMEZONE=Africa/Tunis
RENDER=true

# Google Sheets
GOOGLE_SHEETS_SPREADSHEET_ID=your_actual_spreadsheet_id_here
GOOGLE_SERVICE_ACCOUNT_JSON=your_actual_service_account_json_here

# SMS Provider
SMS_PROVIDER_URL=your_actual_sms_provider_url_here
SMS_API_KEY=your_actual_sms_api_key_here
# Device selection: "0" = primary, "1" = device 1, "1|0" = device 1 SIM slot 0 (SIM #1), "1|1" = device 1 SIM slot 1 (SIM #2) [DEFAULT]
# For device 2: "2" = device 2, "2|0" = device 2 SIM slot 0, "2|1" = device 2 SIM slot 1
SMS_DEVICE_ID=1|1

# Store URL
STORE_URL=https://baytalhekmaofficiel.com

# CORS - Will be set after Vercel deployment
ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
```

**Important Notes:**
- Replace all `your_actual_*` values with your real credentials
- For `GOOGLE_SERVICE_ACCOUNT_JSON`: Paste the entire JSON as a single line (or use Render's secret files feature)
- `ALLOWED_ORIGINS` will be updated after Vercel deployment (see Part 2)

### Step 6: Deploy Backend

1. Click "Create Web Service"
2. Wait for build to complete (5-10 minutes)
3. **Copy your backend URL** (e.g., `https://bayt-alhekma-backend.onrender.com`)
4. Save this URL - you'll need it for frontend!

### Step 7: Verify Backend is Working

1. Visit: `https://your-backend-url.onrender.com/api/dashboard-stats`
2. You should see JSON data (or an error about missing data, which is fine)
3. Check logs in Render dashboard to ensure no errors

---

## 🎨 Part 2: Deploy Frontend on Vercel

### Step 1: Create Vercel Account

1. Go to https://vercel.com
2. Sign up (or log in) with your GitHub account
3. Click "Add New..." → "Project"

### Step 2: Import Your Repository

1. Find your repository: `bayt-alhekma-retargeting`
2. Click "Import"

### Step 3: Configure Frontend Build

**Framework Preset:**
- Select: `Vite` (or "Other" if Vite not listed)

**Build Settings:**
- **Root Directory**: Leave empty (or `./` if needed)
- **Build Command**: `npm run build` (should auto-detect)
- **Output Directory**: `dist` (should auto-detect)
- **Install Command**: `npm install` (should auto-detect)

**Environment Variables:**
- Click "Add" under Environment Variables
- **Key**: `VITE_API_BASE_URL`
- **Value**: `https://your-backend-url.onrender.com` (use your actual Render backend URL from Part 1, Step 6!)
- Click "Add" to save

**Important**: Replace `your-backend-url.onrender.com` with your actual Render backend URL!

### Step 4: Deploy Frontend

1. Click "Deploy"
2. Wait for build (2-5 minutes)
3. **Copy your Vercel URL** (e.g., `https://bayt-alhekma-retargeting.vercel.app`)

### Step 5: Update Backend CORS

Now that you have your Vercel URL, update Render backend:

1. Go back to Render dashboard
2. Click on your backend service
3. Go to "Environment" tab
4. **Update `ALLOWED_ORIGINS`**:
   ```
   ALLOWED_ORIGINS=https://your-vercel-app.vercel.app,https://your-vercel-app.vercel.app
   ```
   (Replace with your actual Vercel URL)
5. Click "Save Changes"
6. Render will automatically redeploy

### Step 6: Test Everything

1. Visit your Vercel frontend URL
2. Check if dashboard loads
3. Check browser console for any CORS errors
4. If CORS errors, wait 2-3 minutes for Render to redeploy, then refresh

---

## ✅ Part 3: Final Configuration

### Update Backend CORS (if needed)

If you still see CORS errors, manually update `backend/index.ts`:

1. Go to Render dashboard → Your service → "Shell" tab
2. Or update locally and push:

```typescript
// In backend/index.ts, update CORS:
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',')
  : process.env.NODE_ENV === 'production'
    ? ['https://your-vercel-app.vercel.app'] // Add your Vercel URL here
    : ['http://localhost:5173', 'http://localhost:3000'];
```

### Initialize Database Templates

After first deployment, initialize templates:

1. Go to Render dashboard → Your backend service
2. Click "Shell" tab
3. Run:
   ```bash
   npm run init-templates
   ```

Or create an API endpoint to do this automatically on first run.

---

## 🔍 Troubleshooting

### Frontend can't connect to backend

**Problem**: CORS errors or 404 errors

**Solution**:
1. Check `VITE_API_BASE_URL` in Vercel environment variables
2. Check `ALLOWED_ORIGINS` in Render environment variables
3. Make sure backend URL is correct (no trailing slash)
4. Wait 2-3 minutes after updating environment variables

### Database not working

**Problem**: Database errors or data not persisting

**Solution**:
1. Check `DATABASE_PATH` is set to `/opt/render/project/src/data/retargeting.db`
2. Check Render logs for database errors
3. Verify the `data` directory exists (it will be created automatically)

### Scheduler not running

**Problem**: SMS not being sent automatically

**Solution**:
1. Check Render logs for scheduler errors
2. Verify `TIMEZONE` environment variable is set
3. Check that `node-cron` is in dependencies
4. Look for scheduler logs in Render dashboard

### Build fails

**Problem**: Build errors on Render or Vercel

**Solution**:
1. **Render**: Check build logs, ensure `npm run build` works locally
2. **Vercel**: Check build logs, ensure `npm run build` creates `dist` folder
3. Make sure all dependencies are in `package.json` (not just devDependencies)

---

## 📝 Quick Reference

### Your URLs (after deployment):
- **Backend**: `https://your-backend.onrender.com`
- **Frontend**: `https://your-app.vercel.app`

### Environment Variables Checklist:

**Render (Backend):**
- ✅ `NODE_ENV=production`
- ✅ `PORT=10000`
- ✅ `DATABASE_PATH=/opt/render/project/src/data/retargeting.db`
- ✅ `TIMEZONE=Africa/Tunis`
- ✅ `RENDER=true`
- ✅ `GOOGLE_SHEETS_SPREADSHEET_ID=...`
- ✅ `GOOGLE_SERVICE_ACCOUNT_JSON=...`
- ✅ `SMS_PROVIDER_URL=...`
- ✅ `SMS_API_KEY=...`
- ✅ `STORE_URL=...`
- ✅ `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`

**Vercel (Frontend):**
- ✅ `VITE_API_BASE_URL=https://your-backend.onrender.com`

---

## 🎉 You're Done!

After completing these steps:
1. ✅ Backend running on Render with SQLite database
2. ✅ Frontend running on Vercel
3. ✅ Scheduler running every 30 minutes
4. ✅ Database persisting on Render's disk

**Next Steps:**
- Monitor logs in both platforms
- Test SMS sending functionality
- Verify Google Sheets sync is working
