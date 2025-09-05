'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { 
  ArrowLeft, 
  Upload, 
  FileSpreadsheet, 
  Eye, 
  Download,
  Check,
  X,
  AlertTriangle,
  Utensils
} from 'lucide-react'

interface MenuItem {
  id?: string
  name: string
  description: string
  price: number
  category: string
  available: boolean
}

interface Restaurant {
  id: string
  name: string
  slug: string
}

interface ImportResult {
  success: boolean
  imported?: number
  restaurant?: string
  message?: string
  error?: string
  validationErrors?: string[]
  categories?: string[]
  summary?: {
    total: number
    available: number
    unavailable: number
  }
}

export default function RestaurantMenuPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { toast } = useToast()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [previewData, setPreviewData] = useState<MenuItem[]>([])
  const [currentMenu, setCurrentMenu] = useState<MenuItem[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // Fetch restaurant and current menu
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch restaurant details
        const restaurantResponse = await fetch(`/api/admin/restaurants/${params.id}`)
        const restaurantResult = await restaurantResponse.json()

        if (restaurantResult.success) {
          setRestaurant(restaurantResult.data)
        } else {
          toast({
            title: 'Error',
            description: 'Restaurant not found',
            variant: 'destructive'
          })
          router.push('/admin/restaurants')
          return
        }

        // Fetch current menu
        const menuResponse = await fetch(`/api/menu`, {
          headers: {
            'x-restaurant-slug': restaurantResult.data.slug
          }
        })
        const menuResult = await menuResponse.json()

        if (menuResult.success) {
          setCurrentMenu(menuResult.items || [])
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        toast({
          title: 'Error',
          description: 'Failed to load restaurant data',
          variant: 'destructive'
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [params.id, router, toast])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type === 'text/csv') {
      setCsvFile(file)
      parseCSVPreview(file)
      setValidationErrors([])
    } else {
      toast({
        title: 'Invalid file type',
        description: 'Please select a CSV file',
        variant: 'destructive'
      })
      setCsvFile(null)
      setPreviewData([])
    }
  }

  const parseCSVPreview = async (file: File) => {
    try {
      const text = await file.text()
      const lines = text.split('\n').filter(line => line.trim())
      
      if (lines.length < 2) {
        setValidationErrors(['CSV file must contain headers and at least one data row'])
        return
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, '').toLowerCase())
      const requiredHeaders = ['name', 'description', 'price', 'category', 'available']
      const missingHeaders = requiredHeaders.filter(header => !headers.includes(header))
      
      if (missingHeaders.length > 0) {
        setValidationErrors([`Missing required headers: ${missingHeaders.join(', ')}`])
        return
      }

      const items: MenuItem[] = []
      const errors: string[] = []

      for (let i = 1; i < Math.min(lines.length, 11); i++) { // Preview first 10 items
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
        
        if (values.length !== headers.length) {
          errors.push(`Row ${i + 1}: Column count mismatch`)
          continue
        }

        const rowData: Record<string, string> = {}
        headers.forEach((header, index) => {
          rowData[header] = values[index]
        })

        if (!rowData.name || !rowData.price || !rowData.category) {
          errors.push(`Row ${i + 1}: Missing required fields`)
          continue
        }

        const price = parseFloat(rowData.price)
        if (isNaN(price) || price < 0) {
          errors.push(`Row ${i + 1}: Invalid price "${rowData.price}"`)
          continue
        }

        const availableStr = rowData.available?.toLowerCase()
        if (!['true', 'false'].includes(availableStr)) {
          errors.push(`Row ${i + 1}: Available must be "true" or "false"`)
          continue
        }

        items.push({
          name: rowData.name,
          description: rowData.description || '',
          price: price,
          category: rowData.category,
          available: availableStr === 'true'
        })
      }

      setPreviewData(items)
      setValidationErrors(errors)
    } catch (error) {
      console.error('Error parsing CSV:', error)
      setValidationErrors(['Failed to parse CSV file'])
    }
  }

  const handleImport = async () => {
    if (!csvFile || !restaurant) return
    
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('csv', csvFile)
      formData.append('restaurantId', restaurant.id)
      
      const response = await fetch('/api/admin/menu/import', {
        method: 'POST',
        body: formData
      })

      const result: ImportResult = await response.json()

      if (result.success) {
        toast({ 
          title: 'Menu imported successfully!',
          description: result.message
        })
        setPreviewData([])
        setCsvFile(null)
        setValidationErrors([])
        
        // Refresh current menu
        const menuResponse = await fetch(`/api/menu`, {
          headers: {
            'x-restaurant-slug': restaurant.slug
          }
        })
        const menuResult = await menuResponse.json()
        if (menuResult.success) {
          setCurrentMenu(menuResult.items || [])
        }
        
        // Reset file input
        const fileInput = document.getElementById('csv-upload') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      } else {
        toast({
          title: 'Import failed',
          description: result.error || 'Please check your CSV format',
          variant: 'destructive'
        })
        if (result.validationErrors) {
          setValidationErrors(result.validationErrors)
        }
      }
    } catch (error) {
      console.error('Import error:', error)
      toast({
        title: 'Import failed',
        description: 'An error occurred during import',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  const downloadSampleCSV = async () => {
    try {
      const response = await fetch('/api/admin/menu/import', {
        method: 'GET'
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'sample-menu.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        
        toast({
          title: 'Sample CSV downloaded',
          description: 'Use this template for your menu import'
        })
      } else {
        throw new Error('Failed to download sample')
      }
    } catch (error) {
      console.error('Download error:', error)
      toast({
        title: 'Download failed',
        description: 'Failed to download sample CSV',
        variant: 'destructive'
      })
    }
  }

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading menu data...</p>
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
          <Link href={`/admin/restaurants/${restaurant.id}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Settings
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Menu Management</h1>
            <p className="text-gray-600 mt-2">
              Import and manage menu for {restaurant.name}
            </p>
          </div>
        </div>
        <Link href={`https://${restaurant.slug}.conaobiad.com`} target="_blank">
          <Button variant="outline">
            <Eye className="w-4 h-4 mr-2" />
            View Live Menu
          </Button>
        </Link>
      </div>

      {/* CSV Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="w-5 h-5 mr-2" />
            Import Menu from CSV
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="csv-upload">Select CSV File</Label>
                <Input
                  id="csv-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="mt-2"
                />
              </div>
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">CSV Format Requirements:</h4>
                <p className="text-sm text-blue-800 mb-2">
                  <code>name,description,price,category,available</code>
                </p>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• <strong>name</strong>: Dish name (required)</li>
                  <li>• <strong>description</strong>: Dish description (optional)</li>
                  <li>• <strong>price</strong>: Price in PLN (required, decimal)</li>
                  <li>• <strong>category</strong>: Menu category (required)</li>
                  <li>• <strong>available</strong>: true/false (required)</li>
                </ul>
              </div>

              <Button 
                variant="outline" 
                onClick={downloadSampleCSV}
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Sample CSV
              </Button>
            </div>

            <div className="space-y-4">
              {/* Validation Errors */}
              {validationErrors.length > 0 && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center mb-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 mr-2" />
                    <h4 className="font-medium text-red-900">Validation Errors:</h4>
                  </div>
                  <ul className="text-sm text-red-800 space-y-1">
                    {validationErrors.slice(0, 5).map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                    {validationErrors.length > 5 && (
                      <li className="text-red-600">... and {validationErrors.length - 5} more errors</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Import Status */}
              {csvFile && (
                <div className="p-4 bg-gray-50 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Selected File:</span>
                    <Badge variant="outline">{csvFile.name}</Badge>
                  </div>
                  <div className="text-sm text-gray-600">
                    Size: {(csvFile.size / 1024).toFixed(1)} KB
                  </div>
                  {previewData.length > 0 && (
                    <div className="text-sm text-green-600 mt-2">
                      ✓ Found {previewData.length} valid items (preview)
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Preview Table */}
          {previewData.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Preview ({previewData.length} items shown)</h3>
              <div className="max-h-64 overflow-y-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left">Name</th>
                      <th className="px-4 py-2 text-left">Price</th>
                      <th className="px-4 py-2 text-left">Category</th>
                      <th className="px-4 py-2 text-left">Available</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((item, index) => (
                      <tr key={index} className="border-t">
                        <td className="px-4 py-2">
                          <div>
                            <div className="font-medium">{item.name}</div>
                            {item.description && (
                              <div className="text-xs text-gray-500">{item.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2">{item.price.toFixed(2)} zł</td>
                        <td className="px-4 py-2">{item.category}</td>
                        <td className="px-4 py-2">
                          <Badge variant={item.available ? 'default' : 'secondary'}>
                            {item.available ? (
                              <><Check className="w-3 h-3 mr-1" />Available</>
                            ) : (
                              <><X className="w-3 h-3 mr-1" />Unavailable</>
                            )}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="flex justify-end">
                <Button 
                  onClick={handleImport} 
                  disabled={isUploading || validationErrors.length > 0}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Import Menu ({previewData.length}+ items)
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Menu Display */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileSpreadsheet className="w-5 h-5 mr-2" />
            Current Menu ({currentMenu.length} items)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentMenu.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Utensils className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No menu items yet. Import a CSV to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Categories Summary */}
              <div className="flex flex-wrap gap-2">
                {[...new Set(currentMenu.map(item => item.category))].map(category => (
                  <Badge key={category} variant="outline">
                    {category} ({currentMenu.filter(item => item.category === category).length})
                  </Badge>
                ))}
              </div>
              
              {/* Menu Items by Category */}
              <div className="grid gap-6">
                {[...new Set(currentMenu.map(item => item.category))].map(category => (
                  <div key={category}>
                    <h3 className="text-lg font-medium mb-3 text-gray-900">{category}</h3>
                    <div className="grid gap-3">
                      {currentMenu
                        .filter(item => item.category === category)
                        .map((item, index) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex-1">
                              <div className="font-medium">{item.name}</div>
                              {item.description && (
                                <div className="text-sm text-gray-600">{item.description}</div>
                              )}
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="font-medium">{item.price.toFixed(2)} zł</span>
                              <Badge variant={item.available ? 'default' : 'secondary'}>
                                {item.available ? 'Available' : 'Unavailable'}
                              </Badge>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
