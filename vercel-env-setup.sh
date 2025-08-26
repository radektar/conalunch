#!/bin/bash

# Vercel Environment Variables Setup Script for ConaLunch
# Run this after initial deployment to set up environment variables

echo "🚀 Setting up Vercel environment variables for ConaLunch"
echo ""

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Please install it first:"
    echo "npm i -g vercel"
    exit 1
fi

echo "📝 This script will help you set up environment variables for:"
echo "- Supabase database connection"
echo "- Stripe payment processing"
echo "- Resend email service"
echo ""

# Function to set environment variable
set_env_var() {
    local var_name=$1
    local var_description=$2
    local is_secret=${3:-false}
    
    echo "Setting $var_name ($var_description)"
    read -p "Enter value for $var_name: " var_value
    
    if [ "$is_secret" = true ]; then
        vercel env add "$var_name" production <<< "$var_value"
        vercel env add "$var_name" preview <<< "$var_value"
        vercel env add "$var_name" development <<< "$var_value"
    else
        vercel env add "$var_name" production <<< "$var_value"
        vercel env add "$var_name" preview <<< "$var_value"
        vercel env add "$var_name" development <<< "$var_value"
    fi
    echo "✅ $var_name set for all environments"
    echo ""
}

echo "🗄️ SUPABASE CONFIGURATION"
echo "Get these from: https://supabase.com/dashboard → Your Project → Settings → API"
echo ""

set_env_var "NEXT_PUBLIC_SUPABASE_URL" "Supabase Project URL" false
set_env_var "NEXT_PUBLIC_SUPABASE_ANON_KEY" "Supabase Anon/Public Key" false
set_env_var "SUPABASE_SERVICE_ROLE_KEY" "Supabase Service Role Key (SECRET)" true

echo ""
echo "💳 STRIPE CONFIGURATION"
echo "Get these from: https://dashboard.stripe.com/apikeys"
echo ""

set_env_var "STRIPE_SECRET_KEY" "Stripe Secret Key (SECRET)" true
set_env_var "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY" "Stripe Publishable Key" false

echo ""
echo "📧 RESEND EMAIL CONFIGURATION"
echo "Get these from: https://resend.com/api-keys"
echo ""

set_env_var "RESEND_API_KEY" "Resend API Key (SECRET)" true
set_env_var "RESEND_FROM_EMAIL" "From Email Address (e.g., ConaLunch <noreply@yourdomain.com>)" false

echo ""
echo "⚙️ APPLICATION CONFIGURATION"
echo ""

# Set TEST_MODE to true
vercel env add "TEST_MODE" production <<< "true"
vercel env add "TEST_MODE" preview <<< "true"
vercel env add "TEST_MODE" development <<< "true"
echo "✅ TEST_MODE set to 'true' for all environments"

echo ""
echo "🎉 All environment variables have been set!"
echo ""
echo "Next steps:"
echo "1. Redeploy your application: vercel --prod"
echo "2. Test the application at your Vercel URL"
echo "3. Check Supabase dashboard for order records after testing"
echo ""
echo "🔗 Useful links:"
echo "- Vercel Dashboard: https://vercel.com/dashboard"
echo "- Supabase Dashboard: https://supabase.com/dashboard"
echo "- Stripe Dashboard: https://dashboard.stripe.com"
echo "- Resend Dashboard: https://resend.com/dashboard"
