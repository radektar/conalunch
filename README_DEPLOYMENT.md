# 🚀 Quick Deployment Guide

## Deploy to Vercel (Recommended)

### 1. One-Click Setup
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/conalunch)

### 2. Manual Setup

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
npm run deploy

# For production
npm run deploy:prod
```

### 3. Environment Variables

Set these in Vercel Dashboard > Settings > Environment Variables:

```env
# Required - Database
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Required - Payments
STRIPE_SECRET_KEY=sk_test_your_stripe_secret
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable

# Optional
TEST_MODE=true
```

### 4. Database Setup

1. Create Supabase project at [supabase.com](https://supabase.com)
2. Run SQL from `supabase/schema.sql` in Supabase Dashboard
3. Copy your project credentials to Vercel environment variables

## 📚 Full Documentation

- **Complete Setup**: See `VERCEL_DEPLOYMENT.md`
- **Database Setup**: See `SUPABASE_SETUP.md`
- **Local Development**: See main `README.md`

## ✅ Testing Deployment

1. Visit your Vercel URL
2. Add items to cart
3. Test payment with card: `4242 4242 4242 4242`
4. Check Supabase dashboard for order records

## 🆘 Need Help?

- Check build logs in Vercel Dashboard
- Review `VERCEL_DEPLOYMENT.md` for troubleshooting
- Ensure all environment variables are set correctly
