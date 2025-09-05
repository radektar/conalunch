import { redirect } from 'next/navigation'
import { Utensils, Users, FileSpreadsheet, BarChart3, Home, Settings } from 'lucide-react'
import Link from 'next/link'

// Simple authentication check for operators
function checkAdminAccess() {
  const adminKey = process.env.ADMIN_ACCESS_KEY
  // For MVP: basic environment-based access
  // In production, implement proper authentication
  if (!adminKey) {
    console.warn('⚠️ ADMIN_ACCESS_KEY not configured - admin access disabled')
    return false
  }
  return true
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Check admin access
  if (!checkAdminAccess()) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              {/* Logo/Brand */}
              <div className="flex items-center space-x-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-500">
                  <Utensils className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-xl font-semibold text-orange-600">
                  ConaObiad Operator Panel
                </h1>
              </div>
              
              {/* Navigation Links */}
              <div className="flex space-x-4">
                <Link 
                  href="/admin" 
                  className="flex items-center text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Dashboard
                </Link>
                <Link 
                  href="/admin/restaurants" 
                  className="flex items-center text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
                >
                  <Utensils className="w-4 h-4 mr-2" />
                  Restaurants
                </Link>
                <Link 
                  href="/admin/stats" 
                  className="flex items-center text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium rounded-md hover:bg-gray-100 transition-colors"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Analytics
                </Link>
              </div>
            </div>
            
            {/* Right side */}
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                Operator Admin
              </span>
              <Link 
                href="/"
                className="text-sm text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md hover:bg-gray-100 transition-colors"
              >
                View Site
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-4 sm:px-0">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-auto">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center text-sm text-gray-500">
            <p>ConaObiad Operator Panel - Multi-Restaurant Management</p>
            <p>Phase 6: Simplified Admin Interface</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
