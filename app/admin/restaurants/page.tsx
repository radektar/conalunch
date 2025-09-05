'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { 
  FileSpreadsheet, 
  Settings, 
  Eye, 
  BarChart3, 
  Plus, 
  Search,
  Utensils,
  Calendar,
  MapPin,
  Mail,
  Phone
} from 'lucide-react'

interface Restaurant {
  id: string
  name: string
  slug: string
  status: string
  logo_url?: string
  contact_email?: string
  contact_phone?: string
  address?: string
  created_at: string
  restaurant_domains: Array<{
    host: string
    is_primary: boolean
    verified_at: string | null
  }>
}

interface RestaurantsResponse {
  success: boolean
  data: Restaurant[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export default function RestaurantsPage() {
  const { toast } = useToast()
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  })

  // Fetch restaurants
  const fetchRestaurants = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(search && { search })
      })

      const response = await fetch(`/api/admin/restaurants?${params}`)
      const result: RestaurantsResponse = await response.json()

      if (result.success) {
        setRestaurants(result.data)
        setPagination(result.pagination)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch restaurants',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error fetching restaurants:', error)
      toast({
        title: 'Error',
        description: 'Failed to fetch restaurants',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  // Search and filter effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setPage(1) // Reset to first page when searching
      fetchRestaurants()
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [search, statusFilter])

  // Page change effect
  useEffect(() => {
    fetchRestaurants()
  }, [page])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 hover:bg-green-200'
      case 'inactive':
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200'
      case 'suspended':
        return 'bg-red-100 text-red-800 hover:bg-red-200'
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pl-PL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Restaurant Management</h1>
          <p className="text-gray-600 mt-2">
            Manage all restaurants and their configurations from this centralized interface
          </p>
        </div>
        <Link href="/admin/restaurants/new">
          <Button className="bg-orange-600 hover:bg-orange-700">
            <Plus className="w-4 h-4 mr-2" />
            Add New Restaurant
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search restaurants by name or slug..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Restaurants List */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
          <p className="text-gray-600 mt-2">Loading restaurants...</p>
        </div>
      ) : restaurants.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Utensils className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No restaurants found</h3>
            <p className="text-gray-600 mb-6">
              {search || statusFilter !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'Get started by adding your first restaurant.'
              }
            </p>
            <Link href="/admin/restaurants/new">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add First Restaurant
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {restaurants.map((restaurant) => (
            <Card key={restaurant.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-4">
                    {restaurant.logo_url ? (
                      <img 
                        src={restaurant.logo_url} 
                        alt={restaurant.name}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500">
                        <Utensils className="h-6 w-6 text-white" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-xl">{restaurant.name}</CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        {restaurant.restaurant_domains.find(d => d.is_primary)?.host || `${restaurant.slug}.conaobiad.com`}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant="secondary"
                    className={getStatusColor(restaurant.status)}
                  >
                    {restaurant.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Restaurant Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {restaurant.address && (
                      <div className="flex items-center text-gray-600">
                        <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                        {restaurant.address}
                      </div>
                    )}
                    {restaurant.contact_email && (
                      <div className="flex items-center text-gray-600">
                        <Mail className="w-4 h-4 mr-2 text-gray-400" />
                        {restaurant.contact_email}
                      </div>
                    )}
                    {restaurant.contact_phone && (
                      <div className="flex items-center text-gray-600">
                        <Phone className="w-4 h-4 mr-2 text-gray-400" />
                        {restaurant.contact_phone}
                      </div>
                    )}
                    <div className="flex items-center text-gray-600">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      Created {formatDate(restaurant.created_at)}
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t">
                    <Link href={`/admin/restaurants/${restaurant.id}`}>
                      <Button variant="outline" size="sm">
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                      </Button>
                    </Link>
                    <Link href={`/admin/restaurants/${restaurant.id}/menu`}>
                      <Button variant="outline" size="sm">
                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                        Menu
                      </Button>
                    </Link>
                    <Link href={`/admin/restaurants/${restaurant.id}/orders`}>
                      <Button variant="outline" size="sm">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Orders
                      </Button>
                    </Link>
                    <Link href={`https://${restaurant.slug}.conaobiad.com`} target="_blank">
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-2" />
                        View Live
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <p className="text-sm text-gray-600">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} restaurants
              </p>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(pagination.pages, page + 1))}
                  disabled={page === pagination.pages}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
