# Cookie Hunter - Deployment Guide

## Google Cloud Run Deployment

This guide will help you deploy the Cookie Hunter game to Google Cloud Run.

### Prerequisites

1. **Google Cloud Account** with billing enabled
2. **gcloud CLI** installed ([Install Guide](https://cloud.google.com/sdk/docs/install))
3. **Docker** installed (optional, Cloud Build can build for you)

### Quick Deployment Steps

#### 1. Set Up Google Cloud Project

```bash
# Login to Google Cloud
gcloud auth login

# Set your project ID (replace with your project)
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
```

#### 2. Deploy to Cloud Run

**Option A: Using Cloud Build (Recommended)**

```bash
# Navigate to project directory
cd /Users/kirankumarbankupally/AntiGravity_codebase/GirlScoutCover

# Deploy with Cloud Build
gcloud run deploy cookie-hunter \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --max-instances 10
```

**Option B: Build Docker Image Locally**

```bash
# Build the Docker image
docker build -t gcr.io/YOUR_PROJECT_ID/cookie-hunter .

# Push to Google Container Registry
docker push gcr.io/YOUR_PROJECT_ID/cookie-hunter

# Deploy to Cloud Run
gcloud run deploy cookie-hunter \
  --image gcr.io/YOUR_PROJECT_ID/cookie-hunter \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1
```

#### 3. Access Your Game

After deployment completes, Cloud Run will provide a URL like:
```
https://cookie-hunter-XXXXX-uc.a.run.app
```

Visit this URL to play your game!

### Configuration Options

#### Memory and CPU

- **Default**: 512Mi memory, 1 CPU
- **For high traffic**: Increase to 1Gi memory, 2 CPUs

```bash
gcloud run deploy cookie-hunter \
  --memory 1Gi \
  --cpu 2
```

#### Scaling

- **Min instances**: Set minimum instances to avoid cold starts
- **Max instances**: Limit maximum instances to control costs

```bash
gcloud run deploy cookie-hunter \
  --min-instances 0 \
  --max-instances 10
```

#### Custom Domain

To use a custom domain:

```bash
# Map your domain
gcloud run domain-mappings create \
  --service cookie-hunter \
  --domain your-domain.com \
  --region us-central1
```

### Environment Variables

If you need to add environment variables:

```bash
gcloud run deploy cookie-hunter \
  --set-env-vars "NODE_ENV=production,GAME_VERSION=1.0"
```

### Monitoring and Logs

View logs:
```bash
gcloud run services logs read cookie-hunter --region us-central1
```

View metrics in Cloud Console:
```
https://console.cloud.google.com/run
```

### Cost Optimization

Cloud Run pricing is based on:
- **CPU and memory** allocated
- **Number of requests**
- **Request duration**

**Tips to reduce costs:**
1. Set `--min-instances 0` to scale to zero when not in use
2. Use appropriate memory/CPU (512Mi/1 CPU is sufficient for this game)
3. Enable request timeout: `--timeout 60s`

### Updating the Game

To deploy updates:

```bash
# Make your changes, then redeploy
gcloud run deploy cookie-hunter --source .
```

### Troubleshooting

**Issue: Container fails to start**
- Check logs: `gcloud run services logs read cookie-hunter`
- Verify PORT environment variable is used (Cloud Run sets this)

**Issue: 404 errors**
- Ensure all game files are in the same directory as server.js
- Check that static files are being served correctly

**Issue: Slow loading**
- Enable compression (already configured in server.js)
- Consider using Cloud CDN for static assets

### Local Testing

Test the containerized app locally before deploying:

```bash
# Install dependencies
npm install

# Run locally
npm start

# Or test with Docker
docker build -t cookie-hunter-local .
docker run -p 8080:8080 cookie-hunter-local
```

Visit `http://localhost:8080` to test.

### Security

The deployment is configured with:
- ✅ HTTPS enabled by default
- ✅ Compression enabled
- ✅ Proper MIME types
- ✅ Health check endpoint

For production, consider:
- Adding authentication if needed
- Setting up Cloud Armor for DDoS protection
- Implementing rate limiting

### Support

For issues with:
- **Cloud Run**: [Cloud Run Documentation](https://cloud.google.com/run/docs)
- **Game bugs**: Check the game's walkthrough.md

---

## Alternative: Deploy to Other Platforms

### Deploy to Cloud Storage (Static Hosting)

For a simpler static hosting option:

```bash
# Create a bucket
gsutil mb gs://cookie-hunter-game

# Upload files
gsutil -m cp -r *.html *.css *.js *.jpg *.png gs://cookie-hunter-game/

# Make bucket public
gsutil iam ch allUsers:objectViewer gs://cookie-hunter-game

# Enable website configuration
gsutil web set -m index.html gs://cookie-hunter-game
```

Access at: `https://storage.googleapis.com/cookie-hunter-game/index.html`

### Deploy to Firebase Hosting

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login and init
firebase login
firebase init hosting

# Deploy
firebase deploy --only hosting
```

---

**Estimated Deployment Time**: 5-10 minutes
**Estimated Monthly Cost**: $0-5 (with low traffic and scale-to-zero)
