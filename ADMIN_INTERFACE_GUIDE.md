# 👨‍💼 ConaObiad Operator Admin Interface - Complete Guide

## 🎯 Overview

The ConaObiad Operator Admin Interface is a comprehensive management system that allows operators to efficiently manage multiple restaurants through a centralized web interface. This system implements the **simplified business model** where restaurants send CSV menus to operators, who then manage everything through the admin panel.

## 🏢 Business Model

### **Simplified Workflow:**
1. **Restaurant contacts ConaObiad** → Sends menu as CSV file
2. **Operator logs into admin panel** → Accesses centralized management interface
3. **Operator creates restaurant profile** → Sets up subdomain and configuration
4. **Operator imports CSV menu** → Menu goes live instantly
5. **Restaurant is operational** → Customers can place orders immediately

### **Key Benefits:**
- **Faster Onboarding**: New restaurants operational in minutes
- **Centralized Control**: Single interface for all restaurant management
- **Simplified Process**: CSV import eliminates complex menu management
- **Scalable Operations**: Handle unlimited restaurants efficiently

---

## 🚀 Getting Started

### **Access Requirements**

#### **Environment Setup**
```bash
# Set admin access key in environment variables
ADMIN_ACCESS_KEY=your-secure-admin-key

# The admin interface will be accessible at:
https://yoursite.com/admin
```

#### **Authentication**
- **Security**: Environment-based authentication for MVP
- **Access Control**: Only users with the correct `ADMIN_ACCESS_KEY` can access the admin interface
- **Future Enhancement**: Can be upgraded to full authentication system

### **First Login**
1. Ensure `ADMIN_ACCESS_KEY` is set in your environment
2. Navigate to `https://yoursite.com/admin`
3. You'll be automatically authenticated if the key is configured
4. If key is missing, you'll be redirected to the main site

---

## 📊 Admin Dashboard

### **Overview Statistics**
The main dashboard provides real-time insights:

#### **Key Metrics Cards**
- **Total Restaurants**: Count of all restaurants (active/inactive breakdown)
- **Today's Orders**: Orders across all restaurants today
- **Today's Revenue**: Combined revenue from all restaurants
- **System Status**: Overall system health indicator

#### **Quick Actions**
- **Add New Restaurant**: Direct link to restaurant creation
- **Manage Restaurants**: Access to restaurant list
- **View Analytics**: System-wide analytics (future feature)

#### **Recent Restaurants**
- Display of 5 most recently added restaurants
- Quick access to management functions
- Status indicators and direct links to live sites

---

## 🏢 Restaurant Management

### **Restaurant List View**

#### **Features**
- **Professional Card Layout**: Each restaurant displayed in organized cards
- **Search & Filter**: 
  - Search by name or slug
  - Filter by status (active/inactive/suspended)
- **Pagination**: Handle large numbers of restaurants efficiently
- **Quick Actions**: Direct access to settings, menu, orders, and live site

#### **Restaurant Information Displayed**
- Restaurant name and logo
- Subdomain URL (e.g., `restaurant.conaobiad.com`)
- Contact information (address, email, phone)
- Creation date and status
- Quick action buttons

### **Adding New Restaurant**

#### **Step-by-Step Process**

**1. Basic Information**
- **Restaurant Name**: Full restaurant name
- **URL Slug**: Auto-generated from name (editable)
  - Creates subdomain: `slug.conaobiad.com`
- **Address**: Full restaurant address
- **Status**: Active/Inactive selection
- **Logo URL**: Optional restaurant logo

**2. Contact Information**
- **Contact Email**: Primary contact (required)
- **Contact Phone**: Phone number
- **Auto-Population**: Email settings auto-filled from contact info

**3. Email Configuration**
- **From Email**: Format: "Restaurant Name <noreply@conaobiad.com>"
- **Reply-To Email**: Customer replies go to this address
- **Auto-Generation**: Smart defaults based on restaurant name

**4. Business Hours**
- **Ordering Hours**: When customers can place orders
  - Default: 06:00 - 11:00
- **Fulfillment Hours**: When orders are prepared/delivered
  - Default: 12:00 - 16:00
- **Time Validation**: Ensures logical hour configuration

#### **Automatic Setup**
Upon creation, the system automatically:
- ✅ Creates restaurant record in database
- ✅ Sets up subdomain mapping (`restaurant.conaobiad.com`)
- ✅ Configures email settings
- ✅ Initializes business hours
- ✅ Creates verified domain entry

### **Restaurant Settings**

#### **Comprehensive Configuration**
- **Basic Info**: Name, slug, address, logo, status
- **Contact Details**: Email, phone, timezone
- **Email Settings**: From/reply-to configuration
- **Business Hours**: Ordering and fulfillment windows
- **Domain Configuration**: Subdomain status and verification

#### **Real-Time Statistics**
Each restaurant settings page shows:
- **Menu Items Count**: Total items in menu
- **Total Orders**: All-time order count
- **Today's Orders**: Orders placed today
- **Today's Revenue**: Revenue generated today

#### **Quick Actions**
- **Manage Menu**: Direct link to CSV import
- **View Orders**: Restaurant-specific order management
- **View Live Site**: Open restaurant's live website
- **Deactivate Restaurant**: Soft-delete functionality

---

## 📋 CSV Menu Management

### **CSV Import System**

#### **File Upload Interface**
- **Drag & Drop**: Modern file upload with visual feedback
- **File Validation**: Automatic CSV format checking
- **Real-Time Preview**: See parsed data before import
- **Error Reporting**: Detailed validation error messages

#### **CSV Format Specification**

**Required Headers:**
```csv
name,description,price,category,available
```

**Example CSV:**
```csv
name,description,price,category,available
"Kotlet Schabowy","Kotlet z ziemniakami i surówką",18.50,"Dania Główne",true
"Rosół z Makaronem","Domowy rosół z makaronem",12.00,"Zupy",true
"Pierogi Ruskie","Pierogi z twarogiem i ziemniakami",15.00,"Dania Główne",false
"Sałatka Grecka","Świeża sałatka z fetą i oliwkami",14.00,"Sałatki",true
"Kawa Americano","Świeżo parzona kawa",8.00,"Napoje",true
```

#### **Field Requirements**
- **name**: Dish name (required, max 255 characters)
- **description**: Dish description (optional, max 500 characters)
- **price**: Price in PLN (required, positive decimal)
- **category**: Menu category (required, max 100 characters)
- **available**: Availability (required, true/false)

### **Import Process**

#### **1. File Selection**
- Upload CSV file through interface
- Automatic format validation
- File size and encoding checks

#### **2. Preview & Validation**
- **Real-Time Parsing**: Immediate preview of first 10 items
- **Validation Errors**: Detailed error reporting with row numbers
- **Data Summary**: Count of valid items found
- **Category Preview**: Shows all menu categories

#### **3. Import Execution**
- **Menu Replacement**: Completely replaces existing menu
- **Batch Processing**: Handles large menus efficiently
- **Progress Tracking**: Real-time import progress
- **Success Confirmation**: Detailed import results

#### **4. Post-Import**
- **Current Menu Display**: Organized by categories
- **Item Management**: View all imported items
- **Statistics**: Menu summary with item counts per category

### **Menu Management Features**

#### **Current Menu Display**
- **Category Organization**: Items grouped by category
- **Availability Status**: Clear indicators for available/unavailable items
- **Price Display**: Formatted pricing in PLN
- **Item Details**: Name, description, and category

#### **Sample CSV Download**
- **Template Generation**: Download properly formatted sample CSV
- **Example Data**: Realistic menu items for reference
- **Format Guide**: Built-in format specification

---

## 📊 Order Management

### **Restaurant Orders View**

#### **Order Statistics Dashboard**
- **Total Orders**: All orders for the restaurant
- **Total Revenue**: Cumulative revenue
- **Average Order Value**: Calculated automatically
- **Pending Orders**: Orders requiring attention

#### **Filtering & Search**
- **Date Range Filters**:
  - Today
  - Last 7 days
  - Last 30 days
  - All time
- **Status Filters**: All statuses, pending, confirmed, preparing, ready, completed, cancelled

#### **Order Display**
Each order shows comprehensive information:

**Order Header:**
- Order number (last 8 characters, uppercase)
- Order date and pickup/delivery time
- Order method (pickup, delivery, dine-in)
- Total amount and status

**Customer Information:**
- Customer name and contact details
- Delivery address (for delivery orders)
- Special notes or instructions

**Order Items:**
- Detailed item breakdown
- Quantities and individual pricing
- Total calculation
- Menu item descriptions

#### **Order Methods**
- **🥡 Pickup**: Customer collects from restaurant
- **🚚 Delivery**: Delivered to customer address
- **🍽️ Dine-in**: Customer eats at restaurant

#### **Status Management**
- **Pending**: Order placed, awaiting confirmation
- **Confirmed**: Order confirmed, payment processed
- **Preparing**: Kitchen preparing the order
- **Ready**: Order ready for pickup/delivery
- **Completed**: Order fulfilled
- **Cancelled**: Order cancelled

---

## 🔧 Technical Implementation

### **System Architecture**

#### **File Structure**
```
app/admin/
├── layout.tsx                     # Admin layout with navigation
├── page.tsx                       # Operator dashboard
├── restaurants/
│   ├── page.tsx                   # Restaurant list & management
│   ├── new/page.tsx               # Add new restaurant form
│   └── [id]/
│       ├── page.tsx               # Restaurant settings
│       ├── menu/page.tsx          # CSV import interface
│       └── orders/page.tsx        # Restaurant orders view

app/api/admin/
├── restaurants/
│   ├── route.ts                   # Restaurant CRUD operations
│   └── [id]/route.ts              # Individual restaurant operations
└── menu/import/route.ts           # CSV menu import API
```

#### **Database Integration**
- **Multi-Tenant Architecture**: Complete data isolation per restaurant
- **Restaurant Table**: Central restaurant configuration
- **Domain Mapping**: Subdomain to restaurant mapping
- **Menu Items**: Restaurant-specific menu management
- **Order Tracking**: Restaurant-scoped order management

#### **API Endpoints**

**Restaurant Management:**
- `GET /api/admin/restaurants` - List restaurants with pagination
- `POST /api/admin/restaurants` - Create new restaurant
- `PUT /api/admin/restaurants` - Update restaurant
- `DELETE /api/admin/restaurants` - Deactivate restaurant
- `GET /api/admin/restaurants/[id]` - Get restaurant details

**Menu Management:**
- `POST /api/admin/menu/import` - Import CSV menu
- `GET /api/admin/menu/import` - Download sample CSV

#### **Security Features**
- **Environment Authentication**: Secure admin access
- **Data Validation**: Comprehensive input validation
- **Error Handling**: Graceful error management
- **Multi-Tenant Security**: Restaurant data isolation

---

## 🎯 Best Practices

### **Restaurant Onboarding**

#### **Preparation Checklist**
- [ ] Collect restaurant basic information
- [ ] Obtain CSV menu file from restaurant
- [ ] Verify contact email and phone
- [ ] Confirm business hours
- [ ] Prepare logo image (optional)

#### **Onboarding Steps**
1. **Create Restaurant Profile**
   - Use clear, descriptive name
   - Generate appropriate slug (URL-friendly)
   - Set correct business hours
   - Configure email settings

2. **Import Menu**
   - Validate CSV format first
   - Review preview carefully
   - Check for pricing errors
   - Verify category organization

3. **Test & Verify**
   - Visit live subdomain
   - Test order placement
   - Verify email notifications
   - Check menu display

#### **Quality Control**
- **Menu Validation**: Ensure all required fields are complete
- **Pricing Review**: Verify pricing accuracy
- **Category Organization**: Logical menu structure
- **Contact Verification**: Test email/phone contacts

### **CSV Menu Best Practices**

#### **File Preparation**
- **UTF-8 Encoding**: Ensure proper character encoding
- **Clean Data**: Remove empty rows and invalid characters
- **Consistent Formatting**: Use consistent price formatting
- **Category Standardization**: Use clear, logical categories

#### **Common Issues & Solutions**
- **Encoding Problems**: Use UTF-8 encoding for special characters
- **Price Formatting**: Use decimal notation (18.50, not 18,50)
- **Boolean Values**: Use lowercase "true"/"false"
- **Comma Handling**: Wrap text with commas in quotes

### **Ongoing Management**

#### **Regular Tasks**
- **Menu Updates**: Process new CSV files from restaurants
- **Order Monitoring**: Check pending orders regularly
- **Status Updates**: Keep restaurant information current
- **Performance Review**: Monitor restaurant statistics

#### **Troubleshooting**
- **Import Failures**: Check CSV format and encoding
- **Domain Issues**: Verify DNS configuration
- **Email Problems**: Test email settings
- **Order Issues**: Check restaurant status and hours

---

## 📈 Analytics & Reporting

### **Dashboard Metrics**

#### **System-Wide Statistics**
- **Total Restaurants**: Active vs inactive breakdown
- **Daily Orders**: Orders across all restaurants
- **Revenue Tracking**: Combined revenue metrics
- **Growth Trends**: Restaurant addition rate

#### **Per-Restaurant Analytics**
- **Order Volume**: Daily/weekly/monthly order counts
- **Revenue Performance**: Revenue trends and averages
- **Menu Performance**: Popular items and categories
- **Customer Insights**: Order patterns and preferences

### **Reporting Features**

#### **Available Reports**
- **Daily Summary**: Orders and revenue by restaurant
- **Menu Performance**: Item popularity and revenue
- **Customer Analysis**: Order frequency and values
- **Operational Metrics**: Order fulfillment times

#### **Export Capabilities**
- **CSV Export**: Raw data for external analysis
- **Date Range Selection**: Flexible reporting periods
- **Restaurant Filtering**: Single or multiple restaurant reports
- **Automated Reports**: Future feature for scheduled reports

---

## 🚀 Future Enhancements

### **Planned Features**

#### **Phase 7: Daily Batch Processing**
- **Automated Reports**: Daily summary emails
- **Batch Operations**: Bulk restaurant management
- **Scheduled Tasks**: Automated maintenance tasks
- **Performance Monitoring**: System health tracking

#### **Advanced Features**
- **Menu Templates**: Standardized menu formats
- **Bulk Import**: Multiple restaurant CSV import
- **Advanced Analytics**: Detailed performance metrics
- **Mobile App**: Admin interface mobile application

#### **Integration Enhancements**
- **Third-Party APIs**: External service integrations
- **Webhook System**: Real-time event notifications
- **Advanced Authentication**: Role-based access control
- **API Documentation**: Complete API reference

---

## 🆘 Troubleshooting

### **Common Issues**

#### **Access Problems**
**Issue**: Cannot access admin interface
**Solutions**:
- Verify `ADMIN_ACCESS_KEY` is set correctly
- Check environment variable configuration
- Ensure you're accessing `/admin` URL
- Clear browser cache and cookies

#### **Restaurant Creation Failures**
**Issue**: Error creating new restaurant
**Solutions**:
- Check slug uniqueness (must be unique)
- Verify email format
- Ensure all required fields are filled
- Check database connectivity

#### **CSV Import Issues**
**Issue**: CSV import fails or shows errors
**Solutions**:
- Verify CSV format matches specification
- Check file encoding (use UTF-8)
- Ensure all required headers are present
- Validate price format (use decimals)
- Remove empty rows

#### **Domain/Subdomain Issues**
**Issue**: Restaurant subdomain not working
**Solutions**:
- Verify DNS wildcard configuration
- Check Vercel domain settings
- Ensure domain mapping in database
- Wait for DNS propagation (up to 24 hours)

### **Support & Maintenance**

#### **System Health Checks**
- **Database Connectivity**: Regular connection testing
- **API Endpoint Status**: Monitor all admin endpoints
- **File Upload Limits**: Ensure CSV upload capacity
- **Email Delivery**: Test notification system

#### **Performance Monitoring**
- **Response Times**: Monitor admin interface speed
- **Database Queries**: Optimize slow queries
- **File Processing**: CSV import performance
- **Memory Usage**: System resource monitoring

#### **Backup & Recovery**
- **Database Backups**: Regular automated backups
- **Configuration Backup**: Environment settings
- **Recovery Procedures**: System restoration plans
- **Data Integrity**: Regular validation checks

---

## 📞 Support

### **Getting Help**

#### **Documentation Resources**
- **[README.md](README.md)** - Main project overview
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Technical architecture
- **[VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md)** - Deployment guide

#### **Contact Information**
For technical support or questions:
1. Review this admin guide thoroughly
2. Check the main project documentation
3. Contact the development team
4. Submit issues through the project repository

---

**ConaObiad Operator Admin Interface** - Efficient multi-restaurant management made simple! 👨‍💼
