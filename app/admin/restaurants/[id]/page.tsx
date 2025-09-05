'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { 
  ArrowLeft, 
  Save, 
  Utensils, 
  Globe, 
  Mail, 
  Clock,
  BarChart3,
  FileSpreadsheet,
  Eye,
  Trash2
} from 'lucide-react'

interface Restaurant {
  id: string
  name: string
  slug: string
  status: string
  logo_url?: string
  timezone: string
  contact_email?: string
  contact_phone?: string
  address?: string
  resend_from_email?: string
  resend_reply_to?: string
  ordering_hours?: { start: string; end: string }
  fulfillment_hours?: { start: string; end: string }
  created_at: string
  updated_at: string
  restaurant_domains: Array<{
    host: string
    is_primary: boolean
    verified_at: string | null
  }>
  stats: {
    menu_items_count: number
    total_orders_count: number
    today_orders_count: number
    today_revenue: number
  }
}

export default function RestaurantSettingsPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { toast } = useToast()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<Partial<Restaurant>>({})

  // Fetch restaurant data
  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const response = await fetch(`/api/admin/restaurants/${params.id}`)
        const result = await response.json()

        if (result.success) {
          setRestaurant(result.data)
          setFormData(result.data)
        } else {
          toast({
            title: 'Error',
            description: 'Restaurant not found',
            variant: 'destructive'
          })
          router.push('/admin/restaurants')
        }
      } catch (error) {
        console.error('Error fetching restaurant:', error)
        toast({
          title: 'Error',
          description: 'Failed to load restaurant',
          variant: 'destructive'
        })
      } finally {
        setLoading(false)
      }
    }

    fetchRestaurant()
  }, [params.id, router, toast])

  const handleSave = async () => {
    if (!restaurant) return

    setSaving(true)
    try {
      const response = await fetch(`/api/admin/restaurants/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (result.success) {
        setRestaurant(result.data)
        setFormData(result.data)
        toast({
          title: 'Success!',
          description: 'Restaurant settings updated successfully',
        })
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update restaurant',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error updating restaurant:', error)
      toast({
        title: 'Error',
        description: 'Failed to update restaurant',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async () => {
    if (!restaurant || !confirm(`Are you sure you want to deactivate "${restaurant.name}"? This will make the restaurant unavailable to customers.`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/restaurants/${params.id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: 'Restaurant Deactivated',
          description: result.message,
        })
        router.push('/admin/restaurants')
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to deactivate restaurant',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error deactivating restaurant:', error)
      toast({
        title: 'Error',
        description: 'Failed to deactivate restaurant',
        variant: 'destructive'
      })
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading restaurant settings...</p>
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Restaurant not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/admin/restaurants">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Restaurants
            </Button>
          </Link>
          <div className="flex items-center space-x-3">
            {restaurant.logo_url ? (
              <img 
                src={restaurant.logo_url} 
                alt={restaurant.name}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500">
                <Utensils className="h-5 w-5 text-white" />
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{restaurant.name}</h1>
              <p className="text-gray-600">Restaurant Settings & Configuration</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge 
            variant="secondary"
            className={restaurant.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
          >
            {restaurant.status}
          </Badge>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Menu Items</p>
                <p className="text-2xl font-bold">{restaurant.stats.menu_items_count}</p>
              </div>
              <FileSpreadsheet className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{restaurant.stats.total_orders_count}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today's Orders</p>
                <p className="text-2xl font-bold">{restaurant.stats.today_orders_count}</p>
              </div>
              <Clock className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today's Revenue</p>
                <p className="text-2xl font-bold">{restaurant.stats.today_revenue.toFixed(2)} zł</p>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href={`/admin/restaurants/${restaurant.id}/menu`}>
              <Button variant="outline">
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Manage Menu
              </Button>
            </Link>
            <Link href={`/admin/restaurants/${restaurant.id}/orders`}>
              <Button variant="outline">
                <BarChart3 className="w-4 h-4 mr-2" />
                View Orders
              </Button>
            </Link>
            <Link href={`https://${restaurant.slug}.conaobiad.com`} target="_blank">
              <Button variant="outline">
                <Eye className="w-4 h-4 mr-2" />
                View Live Site
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Settings Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Utensils className="w-5 h-5 mr-2" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Restaurant Name</Label>
              <Input
                id="name"
                value={formData.name || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Restaurant name"
              />
            </div>
            <div>
              <Label htmlFor="slug">URL Slug</Label>
              <Input
                id="slug"
                value={formData.slug || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                placeholder="url-slug"
              />
              <p className="text-xs text-gray-500 mt-1">
                Live at: {formData.slug || 'slug'}.conaobiad.com
              </p>
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Full restaurant address"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={formData.status || 'active'} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select 
                  value={formData.timezone || 'Europe/Warsaw'} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/Warsaw">Europe/Warsaw</SelectItem>
                    <SelectItem value="Europe/Berlin">Europe/Berlin</SelectItem>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="logo_url">Logo URL</Label>
              <Input
                id="logo_url"
                type="url"
                value={formData.logo_url || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, logo_url: e.target.value }))}
                placeholder="https://example.com/logo.png"
              />
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Mail className="w-5 h-5 mr-2" />
              Contact & Email Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="contact_email">Contact Email</Label>
              <Input
                id="contact_email"
                type="email"
                value={formData.contact_email || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                placeholder="contact@restaurant.com"
              />
            </div>
            <div>
              <Label htmlFor="contact_phone">Contact Phone</Label>
              <Input
                id="contact_phone"
                type="tel"
                value={formData.contact_phone || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                placeholder="+48 123 456 789"
              />
            </div>
            <div>
              <Label htmlFor="resend_from_email">From Email</Label>
              <Input
                id="resend_from_email"
                value={formData.resend_from_email || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, resend_from_email: e.target.value }))}
                placeholder="Restaurant Name <noreply@conaobiad.com>"
              />
            </div>
            <div>
              <Label htmlFor="resend_reply_to">Reply-To Email</Label>
              <Input
                id="resend_reply_to"
                type="email"
                value={formData.resend_reply_to || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, resend_reply_to: e.target.value }))}
                placeholder="contact@restaurant.com"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Business Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Business Hours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-base font-medium">Ordering Hours</Label>
              <p className="text-sm text-gray-600 mb-3">When customers can place orders</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="ordering_start">Start</Label>
                  <Input
                    id="ordering_start"
                    type="time"
                    value={formData.ordering_hours?.start || '06:00'}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      ordering_hours: { 
                        ...prev.ordering_hours, 
                        start: e.target.value,
                        end: prev.ordering_hours?.end || '11:00'
                      }
                    }))}
                  />
                </div>
                <div>
                  <Label htmlFor="ordering_end">End</Label>
                  <Input
                    id="ordering_end"
                    type="time"
                    value={formData.ordering_hours?.end || '11:00'}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      ordering_hours: { 
                        ...prev.ordering_hours, 
                        end: e.target.value,
                        start: prev.ordering_hours?.start || '06:00'
                      }
                    }))}
                  />
                </div>
              </div>
            </div>
            
            <div>
              <Label className="text-base font-medium">Fulfillment Hours</Label>
              <p className="text-sm text-gray-600 mb-3">When orders are prepared/delivered</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="fulfillment_start">Start</Label>
                  <Input
                    id="fulfillment_start"
                    type="time"
                    value={formData.fulfillment_hours?.start || '12:00'}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      fulfillment_hours: { 
                        ...prev.fulfillment_hours, 
                        start: e.target.value,
                        end: prev.fulfillment_hours?.end || '16:00'
                      }
                    }))}
                  />
                </div>
                <div>
                  <Label htmlFor="fulfillment_end">End</Label>
                  <Input
                    id="fulfillment_end"
                    type="time"
                    value={formData.fulfillment_hours?.end || '16:00'}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      fulfillment_hours: { 
                        ...prev.fulfillment_hours, 
                        end: e.target.value,
                        start: prev.fulfillment_hours?.start || '12:00'
                      }
                    }))}
                  />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Domain Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Domain Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {restaurant.restaurant_domains.map((domain, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">{domain.host}</p>
                  <p className="text-sm text-gray-500">
                    {domain.is_primary ? 'Primary domain' : 'Additional domain'} 
                    {domain.verified_at && ' • Verified'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={domain.verified_at ? 'default' : 'secondary'}>
                    {domain.verified_at ? 'Verified' : 'Pending'}
                  </Badge>
                  <Link href={`https://${domain.host}`} target="_blank">
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-between items-center pt-6 border-t">
        <Button 
          variant="destructive" 
          onClick={handleDeactivate}
          disabled={restaurant.status === 'inactive'}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Deactivate Restaurant
        </Button>
        
        <div className="flex space-x-4">
          <Link href="/admin/restaurants">
            <Button variant="outline">
              Cancel
            </Button>
          </Link>
          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
