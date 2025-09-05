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

## 🏢 Multi-Tenant Setup & DNS Configuration

ConaLunch supports multiple restaurants via subdomains. This section provides comprehensive setup for multi-tenant functionality in Vercel environment.

### 1. Database Migration
Run the multi-tenant migration in Supabase SQL Editor:
```sql
-- Copy and run content from supabase/multi_tenant_migration.sql
```

### 2. DNS Configuration for Multi-Tenancy

#### Step 2.1: Domain Provider Setup
Configure your domain provider (e.g., Cloudflare, GoDaddy, Namecheap):

```dns
# Main domain
conaobiad.com → CNAME → cname.vercel-dns.com

# Wildcard subdomain for all restaurants
*.conaobiad.com → CNAME → cname.vercel-dns.com
```

#### Step 2.2: Vercel Domain Configuration
1. **Access Vercel Dashboard**:
   - Go to your project → Settings → Domains

2. **Add Root Domain**:
   ```
   Domain: conaobiad.com
   Redirect: www.conaobiad.com (optional)
   ```

3. **Add Wildcard Domain**:
   ```
   Domain: *.conaobiad.com
   ```

4. **Verify Domain Ownership**:
   - Vercel will provide TXT records
   - Add to your domain provider's DNS settings
   - Wait for verification (usually 5-10 minutes)

#### Step 2.3: SSL Certificate Setup
Vercel automatically provisions SSL certificates for:
- Root domain: `conaobiad.com`
- All subdomains: `*.conaobiad.com`

### 3. Restaurant Configuration

#### Step 3.1: Add Restaurant to Database
```sql
-- 1. Insert new restaurant
INSERT INTO restaurants (
    name, 
    slug, 
    contact_email, 
    contact_phone,
    address,
    resend_from_email, 
    resend_reply_to,
    ordering_hours, 
    fulfillment_hours,
    status
) VALUES (
    'Bistro Warszawa',           -- Restaurant name
    'bistro-warszawa',           -- URL slug (subdomain)
    'kontakt@bistrowarszawa.pl', -- Contact email
    '+48 123 456 789',           -- Phone number
    'ul. Marszałkowska 1, Warszawa', -- Address
    'Bistro Warszawa <zamowienia@bistrowarszawa.pl>', -- From email
    'kontakt@bistrowarszawa.pl', -- Reply-to email
    '{"start": "06:00", "end": "11:00"}'::jsonb, -- Ordering hours
    '{"start": "12:00", "end": "16:00"}'::jsonb, -- Fulfillment hours
    'active'                     -- Status
);

-- 2. Get restaurant ID for domain mapping
SELECT id, name, slug FROM restaurants WHERE slug = 'bistro-warszawa';
```

#### Step 3.2: Configure Domain Mapping
```sql
-- Add domain mapping for the restaurant
INSERT INTO restaurant_domains (restaurant_id, host, is_primary, verified_at)
VALUES (
    (SELECT id FROM restaurants WHERE slug = 'bistro-warszawa'),
    'bistro-warszawa.conaobiad.com',  -- Full subdomain
    true,                             -- Primary domain
    NOW()                             -- Verified timestamp
);
```

#### Step 3.3: Add Menu Items
```sql
-- Add menu items for the new restaurant
INSERT INTO menu_items (restaurant_id, name, description, price, available, category)
VALUES 
(
    (SELECT id FROM restaurants WHERE slug = 'bistro-warszawa'),
    'Kotlet Schabowy z Ziemniakami',
    'Tradycyjny kotlet schabowy z ziemniakami i surówką',
    18.50,
    true,
    'Dania Główne'
),
(
    (SELECT id FROM restaurants WHERE slug = 'bistro-warszawa'),
    'Rosół z Makaronem',
    'Domowy rosół z makaronem i warzywami',
    12.00,
    true,
    'Zupy'
),
(
    (SELECT id FROM restaurants WHERE slug = 'bistro-warszawa'),
    'Pierogi Ruskie',
    'Pierogi z ziemniakami i twarogiem, podawane ze śmietaną',
    15.00,
    true,
    'Dania Główne'
);
```

### 4. Vercel Environment Configuration

#### Step 4.1: Update Environment Variables
Add restaurant-specific configurations if needed:
```env
# Multi-tenant configuration
MULTI_TENANT_ENABLED=true
DEFAULT_RESTAURANT_SLUG=cechowa

# Email configuration (can be restaurant-specific)
RESEND_FROM_EMAIL=ConaLunch <noreply@conaobiad.com>
```

#### Step 4.2: Vercel Function Configuration
Update `vercel.json` for multi-tenant support:
```json
{
  "buildCommand": "npm run build",
  "installCommand": "npm install --legacy-peer-deps",
  "framework": "nextjs",
  "regions": ["fra1"],
  "functions": {
    "app/api/orders/route.ts": { "maxDuration": 10 },
    "app/api/menu/route.ts": { "maxDuration": 5 },
    "app/api/payment-intent/route.ts": { "maxDuration": 10 }
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Permissions-Policy",
          "value": "payment=(self \"https://js.stripe.com\")"
        }
      ]
    }
  ]
}
```

### 5. Testing Multi-Tenant Setup

#### Step 5.1: DNS Propagation Check
```bash
# Check if DNS is properly configured
dig cechowa.conaobiad.com
dig bistro-warszawa.conaobiad.com

# Should return Vercel IP addresses
nslookup cechowa.conaobiad.com
nslookup bistro-warszawa.conaobiad.com
```

#### Step 5.2: SSL Certificate Verification
```bash
# Check SSL certificates
curl -I https://cechowa.conaobiad.com
curl -I https://bistro-warszawa.conaobiad.com

# Should return 200 OK with SSL
```

#### Step 5.3: Multi-Tenant Functionality Test
```bash
# Test tenant resolution
curl https://cechowa.conaobiad.com/api/menu
curl https://bistro-warszawa.conaobiad.com/api/menu

# Should return different menus for each restaurant
```

#### Step 5.4: Frontend Testing Checklist
- [ ] Visit `https://cechowa.conaobiad.com` - should show "Restauracja Cechowa"
- [ ] Visit `https://bistro-warszawa.conaobiad.com` - should show "Bistro Warszawa"
- [ ] Check that each subdomain shows restaurant-specific:
  - [ ] Restaurant name and logo
  - [ ] Menu items
  - [ ] Contact information
  - [ ] Business hours
- [ ] Place test order on each subdomain
- [ ] Verify orders are isolated per restaurant in Supabase
- [ ] Check Stripe payments include correct restaurant metadata

### 6. Production Deployment Checklist

#### DNS & Domain Setup
- [ ] Configure wildcard DNS `*.conaobiad.com` at domain provider
- [ ] Add domains in Vercel Dashboard
- [ ] Verify domain ownership with TXT records
- [ ] Confirm SSL certificates are active
- [ ] Test all subdomains resolve correctly

#### Database Setup
- [ ] Run `supabase/multi_tenant_migration.sql`
- [ ] Add restaurants to `restaurants` table
- [ ] Configure domain mappings in `restaurant_domains` table
- [ ] Add menu items for each restaurant
- [ ] Verify RLS policies are active

#### Application Configuration
- [ ] Set `MULTI_TENANT_ENABLED=true`
- [ ] Configure restaurant-specific email settings
- [ ] Update Stripe webhook endpoints
- [ ] Test payment flows for each restaurant
- [ ] Verify email notifications include restaurant branding

### 7. Troubleshooting Multi-Tenant Issues

#### Common DNS Issues
```bash
# DNS not propagating
# Wait 24-48 hours or flush DNS cache
sudo dscacheutil -flushcache  # macOS
ipconfig /flushdns            # Windows

# Subdomain not resolving
# Check wildcard DNS configuration
dig *.conaobiad.com
```

#### Vercel Domain Issues
1. **Domain not verified**: Check TXT records in domain provider
2. **SSL certificate pending**: Wait 10-15 minutes for provisioning
3. **404 on subdomain**: Verify wildcard domain is added in Vercel

#### Application Issues
```bash
# Check middleware is working
curl -H "Host: bistro.conaobiad.com" https://your-vercel-url.vercel.app/api/menu

# Check tenant resolution
# Should return restaurant-specific data
```

### 8. Monitoring Multi-Tenant Setup

#### Vercel Analytics
- Monitor traffic per subdomain
- Track performance metrics
- Check error rates by domain

#### Supabase Monitoring
```sql
-- Check restaurant activity
SELECT 
    r.name,
    r.slug,
    COUNT(o.id) as order_count,
    SUM(o.total_amount) as total_revenue
FROM restaurants r
LEFT JOIN orders o ON r.id = o.restaurant_id
WHERE o.created_at >= NOW() - INTERVAL '24 hours'
GROUP BY r.id, r.name, r.slug
ORDER BY order_count DESC;
```

### 9. Scaling Considerations

#### Performance Optimization
- Enable Vercel Edge Caching for static content
- Use Supabase connection pooling
- Implement Redis caching for restaurant data

#### Security Best Practices
- Enable advanced RLS policies per restaurant
- Configure CORS policies for subdomains
- Set up monitoring for suspicious activity

This comprehensive setup ensures your ConaLunch application can handle multiple restaurants with proper domain isolation and Vercel-optimized configuration.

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
