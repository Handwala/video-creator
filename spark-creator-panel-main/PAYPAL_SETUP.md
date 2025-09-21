# PayPal Payment Integration Setup

This document provides instructions for setting up PayPal payment integration with the Spark Creator Panel.

## Backend Setup (Django)

### 1. Install Required Packages

```bash
pip install requests
```

### 2. Configure PayPal Settings

Add the following to your Django `settings.py`:

```python
# PayPal Configuration
PAYPAL_CLIENT_ID = 'your-paypal-client-id-here'
PAYPAL_CLIENT_SECRET = 'your-paypal-client-secret-here'
PAYPAL_MODE = 'sandbox'  # Change to 'live' for production

# Environment-specific settings
if PAYPAL_MODE == 'sandbox':
    PAYPAL_BASE_URL = 'https://api-m.sandbox.paypal.com'
else:
    PAYPAL_BASE_URL = 'https://api-m.paypal.com'
```

### 3. Update Service Package Prices

The system has been updated with the new pricing structure:
- **Basic Package**: $1,000
- **Pro Package**: $2,500
- **Custom Package**: Custom pricing (contact for quote)

### 4. Run Database Migration

```bash
python manage.py makemigrations
python manage.py migrate
```

### 5. Update Service Package Data

```bash
python manage.py setup_data
```

## Frontend Setup (React)

### 1. Install PayPal SDK

```bash
npm install @paypal/react-paypal-js
```

### 2. Environment Variables

Create a `.env` file in the frontend root directory:

```env
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id-here
VITE_PAYPAL_MODE=sandbox
VITE_API_BASE_URL=http://localhost:8000/api
```

### 3. PayPal Developer Account Setup

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/)
2. Create a new application
3. Get your Client ID and Client Secret
4. Configure webhook URLs (optional)

## Payment Flow

1. User fills out the project form
2. User selects a service package (Basic $1,000, Pro $2,500, or Custom)
3. User is redirected to the payment page
4. PayPal payment button is displayed
5. User completes payment through PayPal
6. Payment is captured and project is created
7. User is redirected to dashboard with success message

## API Endpoints

- `POST /api/paypal/create-order/` - Create PayPal order
- `POST /api/paypal/capture-order/` - Capture PayPal payment
- `GET /api/paypal/service-packages/` - Get available service packages
- `GET /api/paypal/success/` - Payment success redirect
- `GET /api/paypal/cancel/` - Payment cancel redirect

## Testing

### Sandbox Testing

1. Use PayPal sandbox credentials
2. Create test accounts in PayPal Developer Dashboard
3. Test with sandbox buyer accounts

### Production Deployment

1. Change `PAYPAL_MODE` to `'live'`
2. Use production PayPal credentials
3. Update webhook URLs to production URLs
4. Test thoroughly before going live

## Security Considerations

- Never expose PayPal Client Secret in frontend code
- Use HTTPS in production
- Validate all payment data on backend
- Implement proper error handling
- Log payment events for audit trail

## Troubleshooting

### Common Issues

1. **PayPal SDK not loading**: Check if PayPal Client ID is correct
2. **Payment creation fails**: Verify backend PayPal credentials
3. **CORS errors**: Ensure backend allows frontend domain
4. **Payment capture fails**: Check PayPal order status

### Debug Mode

Enable debug logging in Django:

```python
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'file': {
            'level': 'DEBUG',
            'class': 'logging.FileHandler',
            'filename': 'paypal_debug.log',
        },
    },
    'loggers': {
        'myapp.paypal_views': {
            'handlers': ['file'],
            'level': 'DEBUG',
            'propagate': True,
        },
    },
}
```

## Support

For issues with PayPal integration, check:
1. PayPal Developer Documentation
2. Django logs for backend errors
3. Browser console for frontend errors
4. PayPal transaction logs in developer dashboard
