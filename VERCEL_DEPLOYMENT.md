# Vercel Deployment Guide for ConaLunch

This guide explains how to deploy the ConaLunch application to Vercel with full database integration.

## 🚀 Prerequisites

1. **Vercel Account**: [Sign up at vercel.com](https://vercel.com)
2. **Supabase Project**: Follow `SUPABASE_SETUP.md` first
3. **Stripe Account**: For payment processing
4. **GitHub Repository**: Code should be pushed to GitHub

## 📋 Step-by-Step Deployment

### 1. Prepare Supabase Database

**First, set up your Supabase project:**
1. Create Supabase project following `SUPABASE_SETUP.md`
2. Run the SQL schema from `supabase/schema.sql`
3. Note down your project credentials:
   - Project URL
   - Anon key
   - Service role key

### 2. Configure Stripe

1. Get your Stripe keys from [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
2. Use **test keys** for initial deployment
3. Note down:
   - Publishable key (pk_test_...)
   - Secret key (sk_test_...)

### 3. Deploy to Vercel

#### Option A: Vercel CLI (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy from project root
vercel

# Follow prompts:
# ? Set up and deploy "~/path/to/conalunch"? [Y/n] y
# ? Which scope do you want to deploy to? [Your Team]
# ? Link to existing project? [y/N] n
# ? What's your project's name? conalunch
# ? In which directory is your code located? ./
```

#### Option B: Vercel Dashboard

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your GitHub repository
4. Vercel will auto-detect Next.js settings

### 4. Configure Environment Variables

In Vercel Dashboard > Settings > Environment Variables, add:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe Configuration  
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key

# Application Configuration
TEST_MODE=true
```

**Important**: Set environment variables for all environments (Production, Preview, Development).

### 5. Deploy and Test

1. **Trigger Deployment**: Push to your repository or redeploy in Vercel
2. **Check Build Logs**: Ensure no errors in Vercel dashboard
3. **Test Application**: Visit your Vercel URL

## 🧪 Testing Deployment

### Basic Functionality Test

1. **Load Application**: Visit your Vercel URL
2. **Check Menu**: Verify dishes load correctly
3. **Place Test Order**: 
   - Add items to cart
   - Select pickup/delivery method
   - Try payment (use Stripe test card: 4242 4242 4242 4242)
4. **Verify Database**: Check Supabase dashboard for order records

### Database Verification

In Supabase Dashboard:
1. Go to Table Editor > `orders` - should see test orders
2. Check `order_items` - should see order details
3. Verify `payments` - should see payment records

## 🔧 Configuration Details

### Vercel Configuration (`vercel.json`)

```json
{
  "buildCommand": "npm run build",
  "installCommand": "npm install --legacy-peer-deps",
  "framework": "nextjs",
  "regions": ["fra1"],
  "functions": {
    "app/api/orders/route.ts": { "maxDuration": 10 },
    "app/api/menu/route.ts": { "maxDuration": 5 }
  }
}
```

### Build Settings

- **Framework Preset**: Next.js
- **Node.js Version**: 18.x (auto-detected)
- **Install Command**: `npm install --legacy-peer-deps`
- **Build Command**: `npm run build`
- **Output Directory**: `.next` (auto-detected)

## 🌍 Custom Domain (Optional)

1. **Add Domain**: Vercel Dashboard > Settings > Domains
2. **Configure DNS**: Point your domain to Vercel
3. **SSL Certificate**: Automatically provisioned by Vercel

## 📊 Monitoring and Analytics

### Vercel Analytics

Enable in Vercel Dashboard > Analytics for:
- Page views and performance
- Core Web Vitals
- User engagement metrics

### Supabase Monitoring

Monitor in Supabase Dashboard:
- Database usage and performance
- API calls and errors
- Real-time connections

## 🚨 Troubleshooting

### Common Issues

1. **Build Failures**
   ```bash
   # Check build locally first
   npm run build
   ```

2. **Environment Variable Issues**
   - Verify all required env vars are set
   - Check for typos in variable names
   - Ensure secrets don't contain trailing spaces

3. **Database Connection Issues**
   - Verify Supabase URL and keys
   - Check if database schema is properly applied
   - Review Supabase logs for connection errors

4. **Payment Issues**
   - Confirm Stripe keys are correct
   - Verify webhook endpoints (if used)
   - Check Stripe dashboard for transaction logs

### Debug Mode

Set environment variable for additional logging:
```env
NEXT_PUBLIC_SUPABASE_DEBUG=true
```

## 🔒 Security Considerations

### Production Checklist

- [ ] Use production Stripe keys (not test keys)
- [ ] Enable Supabase RLS policies
- [ ] Set up proper CORS policies
- [ ] Configure Vercel security headers
- [ ] Enable Vercel password protection for staging

### Environment Separation

Consider separate environments:
- **Development**: Local with test data
- **Staging**: Vercel preview with test data  
- **Production**: Vercel production with real data

## 📞 Support

### Deployment Issues
1. Check Vercel build logs
2. Review [Vercel documentation](https://vercel.com/docs)
3. Check [Next.js deployment guide](https://nextjs.org/docs/deployment)

### Database Issues
1. Review Supabase dashboard logs
2. Check [Supabase documentation](https://supabase.com/docs)
3. Verify schema is correctly applied

## 🏢 Multi-Tenant Setup (Optional)

ConaLunch supports multiple restaurants via subdomains. To enable multi-tenant functionality:

### 1. Database Migration
Run the multi-tenant migration in Supabase SQL Editor:
```sql
-- Copy and run content from supabase/multi_tenant_migration.sql
```

### 2. Domain Configuration
1. **Vercel Domains**: Add custom domains in Vercel Dashboard
   - Example: `cechowa.conaobiad.com`, `bistro.conaobiad.com`
2. **Wildcard Domain**: Configure `*.conaobiad.com` pointing to your Vercel deployment
3. **DNS Setup**: Configure DNS with your domain provider

### 3. Restaurant Setup
Add restaurants to the database:
```sql
-- Add new restaurant
INSERT INTO restaurants (name, slug, contact_email) 
VALUES ('New Restaurant', 'newrestaurant', 'contact@newrestaurant.com');

-- Add domain mapping
INSERT INTO restaurant_domains (restaurant_id, host, is_primary) 
VALUES (
  (SELECT id FROM restaurants WHERE slug = 'newrestaurant'),
  'newrestaurant.conaobiad.com',
  true
);
```

### 4. Testing Multi-Tenancy
1. Visit different subdomains (e.g., `cechowa.conaobiad.com`)
2. Verify each shows restaurant-specific data
3. Test order placement with restaurant isolation
4. Check Stripe payments include restaurant metadata

## 🎉 Success!

Once deployed successfully, you'll have:
- ✅ Production-ready lunch ordering system
- ✅ Full database persistence via Supabase
- ✅ **Multi-tenant support** with subdomain routing
- ✅ Stripe payment processing with restaurant identification
- ✅ Real-time order tracking capability
- ✅ Automatic deployments from GitHub
- ✅ Global CDN distribution via Vercel

Your ConaLunch application is now live and ready for multiple restaurants! 🍽️
