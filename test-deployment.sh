#!/bin/bash

echo "🧪 Testing ConaLunch Deployment"
echo "================================"

echo ""
echo "1. Testing Email Configuration..."
curl -X POST https://conalunch.vercel.app/api/test-email \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}' \
  -w "\nStatus: %{http_code}\n" \
  -s

echo ""
echo "2. Testing Webhook Endpoint..."
curl -X POST https://conalunch.vercel.app/api/webhooks/stripe \
  -H "Content-Type: application/json" \
  -H "stripe-signature: test" \
  -d '{"type":"test"}' \
  -w "\nStatus: %{http_code}\n" \
  -s

echo ""
echo "🎯 Next Steps:"
echo "- If email test returns success=true, email config is working"
echo "- If webhook returns 400 (bad signature), webhook endpoint is working"
echo "- Place a real test order to test complete flow"
echo ""
