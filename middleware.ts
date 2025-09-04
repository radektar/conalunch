import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host')
  const url = request.nextUrl.clone()
  
  // Skip middleware for API routes, static files, etc.
  if (
    request.nextUrl.pathname.startsWith('/_next') ||
    request.nextUrl.pathname.startsWith('/api') ||
    request.nextUrl.pathname.includes('.')
  ) {
    return NextResponse.next()
  }
  
  // Extract subdomain and add to headers
  if (host) {
    const subdomain = host.split('.')[0]
    if (subdomain && subdomain !== 'www') {
      const response = NextResponse.next()
      response.headers.set('x-restaurant-slug', subdomain)
      return response
    }
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
