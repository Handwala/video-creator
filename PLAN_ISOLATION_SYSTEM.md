# Plan Isolation System

This document describes the comprehensive plan isolation system implemented for the Spark Creator Panel, ensuring that Basic, Pro, and Custom plans operate as completely isolated environments.

## Overview

The plan isolation system ensures that:
- Users in Basic, Pro, and Custom plans only access features, prices, and limits defined by their plan
- No plan inherits or mixes features from another plan
- Plan integrity is maintained - Basic plan projects remain basic
- If users want a different plan, they must start a new project under that plan
- Every project includes messaging, payment, and delivery status tracking
- The system tracks which plan a project belongs to and applies restrictions automatically
- Admins/creators have clear visibility into what plan each project belongs to

## Plan Structure

### Basic Plan
- **Max Projects**: 1
- **Max File Uploads**: 5
- **Max Message Length**: 500 characters
- **Max Revision Rounds**: 1
- **Max Timeline**: 14 days
- **Max Budget**: $500
- **Features**: Social media assets, brand guidelines
- **Price**: $99 per project

### Pro Plan
- **Max Projects**: 3
- **Max File Uploads**: 20
- **Max Message Length**: 2000 characters
- **Max Revision Rounds**: 3
- **Max Timeline**: 30 days
- **Max Budget**: $2000
- **Features**: All Basic features + video content, print materials, custom services, priority support, project milestones, advanced analytics
- **Price**: $49 base + $199 per project

### Custom Plan
- **Max Projects**: 10
- **Max File Uploads**: 100
- **Max Message Length**: 5000 characters
- **Max Revision Rounds**: 10
- **Max Timeline**: 90 days
- **Max Budget**: $10000
- **Features**: All Pro features + unlimited capabilities
- **Price**: $199 base + $499 per project

## Database Models

### Plan Model
```python
class Plan(models.Model):
    name = models.CharField(max_length=20, choices=PLAN_CHOICES, unique=True)
    display_name = models.CharField(max_length=50)
    description = models.TextField()
    
    # Plan-specific limits
    max_projects = models.IntegerField(default=1)
    max_file_uploads = models.IntegerField(default=10)
    max_message_length = models.IntegerField(default=1000)
    max_revision_rounds = models.IntegerField(default=2)
    max_timeline_days = models.IntegerField(default=30)
    max_budget = models.DecimalField(max_digits=10, decimal_places=2, default=1000.00)
    
    # Feature flags
    allows_video_content = models.BooleanField(default=False)
    allows_print_materials = models.BooleanField(default=False)
    allows_social_media_assets = models.BooleanField(default=True)
    allows_brand_guidelines = models.BooleanField(default=True)
    allows_custom_services = models.BooleanField(default=False)
    allows_priority_support = models.BooleanField(default=False)
    allows_direct_creative_communication = models.BooleanField(default=True)
    allows_project_milestones = models.BooleanField(default=False)
    allows_advanced_analytics = models.BooleanField(default=False)
    
    # Pricing
    base_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    price_per_project = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
```

### Project Model Updates
```python
class Project(models.Model):
    # Plan isolation - CRITICAL: Once set, plan cannot be changed
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='projects')
    service_package = models.ForeignKey(ServicePackage, on_delete=models.SET_NULL, null=True, blank=True)
    
    # Plan enforcement tracking
    revision_count = models.IntegerField(default=0)
    file_upload_count = models.IntegerField(default=0)
    
    # Plan-specific features - only available if plan allows
    brand_guidelines = models.BooleanField(default=False)
    social_media_assets = models.BooleanField(default=False)
    video_content = models.BooleanField(default=False)
    print_materials = models.BooleanField(default=False)
```

### ServicePackage Model Updates
```python
class ServicePackage(models.Model):
    plan = models.ForeignKey(Plan, on_delete=models.CASCADE, related_name='service_packages')
    # ... other fields
```

## API Endpoints

### Plan Management
- `GET /api/plans/` - List all available plans
- `GET /api/plans/{id}/` - Get specific plan details
- `GET /api/plans/{id}/service-packages/` - Get service packages for a plan

### Project Creation with Plan Selection
```json
POST /api/projects/
{
    "title": "My Project",
    "plan_id": "uuid-of-selected-plan",
    "project_type": "brand-management",
    "budget": 199.00,
    "timeline_days": 14,
    "deadline": "2024-02-01T00:00:00Z",
    "description": "Project description",
    "service_package": "uuid-of-service-package"
}
```

### Plan-Specific Service Packages
- `GET /api/service-packages/?plan_id={plan_id}` - Get service packages for specific plan

## Validation and Enforcement

### Model-Level Validation
```python
def clean(self):
    """Validate project against plan limits and features"""
    if self.plan:
        # Validate budget against plan limit
        if self.budget > self.plan.max_budget:
            raise ValidationError(f"Budget exceeds plan limit")
        
        # Validate features against plan capabilities
        if self.video_content and not self.plan.allows_video_content:
            raise ValidationError("Video content not available in this plan")
```

### API-Level Validation
```python
@validate_plan_feature('video_content')
def create_video_content(self, request, pk=None):
    # This endpoint only works if the project's plan allows video content
    pass

@validate_plan_limit('file_uploads')
def upload_file(self, request, pk=None):
    # This endpoint checks if the project can still upload files
    pass
```

### Serializer Validation
```python
def validate(self, attrs):
    """Validate project data against plan limits"""
    if self.plan:
        if attrs['budget'] > self.plan.max_budget:
            raise serializers.ValidationError({
                'budget': f"Budget cannot exceed plan limit of ${self.plan.max_budget}"
            })
```

## Admin Interface

The Django admin interface has been updated to clearly display plan information:

- **Plan Admin**: Manage plan features, limits, and pricing
- **Project Admin**: Shows plan information for each project
- **Service Package Admin**: Displays which plan each package belongs to
- **File Admin**: Shows plan information for uploaded files
- **Message Admin**: Displays plan information for messages
- **Payment Admin**: Shows plan information for payments

## Setup Instructions

### 1. Run Database Migrations
```bash
python manage.py makemigrations myapp
python manage.py migrate
```

### 2. Set Up Default Plans
```bash
python manage.py setup_plans
```

This command creates:
- Basic Plan with basic service packages
- Pro Plan with advanced service packages
- Custom Plan with enterprise service packages

### 3. Verify Plan Isolation
- Create projects under different plans
- Verify that plan limits are enforced
- Test that features are restricted based on plan
- Confirm that plan cannot be changed after project creation

## Key Features

### Plan Integrity
- Once a project is created with a plan, the plan cannot be changed
- All project operations are validated against the assigned plan
- Service packages must belong to the same plan as the project

### Feature Isolation
- Video content only available in Pro and Custom plans
- Print materials only available in Pro and Custom plans
- Project milestones only available in Pro and Custom plans
- Advanced analytics only available in Pro and Custom plans

### Limit Enforcement
- File upload limits enforced per project
- Message length limits enforced per plan
- Revision round limits enforced per project
- Budget limits enforced per project
- Timeline limits enforced per project

### Clear Plan Identification
- All models display plan information in their string representation
- Admin interface clearly shows plan for each object
- API responses include plan information
- Error messages specify plan limitations

## Scalability

The system is designed to be easily extensible:

1. **Adding New Plans**: Simply create new Plan instances with different configurations
2. **Adding New Features**: Add new boolean fields to the Plan model and update validation logic
3. **Adding New Limits**: Add new integer/decimal fields to the Plan model and update validation
4. **Adding New Service Packages**: Create new ServicePackage instances linked to specific plans

## Security Considerations

- Plan validation happens at multiple levels (model, serializer, view)
- Plan information is included in all relevant API responses
- Admin interface provides clear visibility into plan assignments
- All plan-related operations are logged and auditable

## Testing

To test the plan isolation system:

1. Create projects under different plans
2. Verify that plan limits are enforced
3. Test that features are restricted based on plan
4. Confirm that cross-plan operations are prevented
5. Verify that plan information is displayed correctly in admin and API

## Troubleshooting

### Common Issues

1. **Plan not assigned to project**: Ensure plan_id is provided when creating projects
2. **Feature not available**: Check that the plan allows the specific feature
3. **Limit exceeded**: Verify that the project hasn't exceeded plan limits
4. **Service package mismatch**: Ensure service package belongs to the same plan as project

### Debugging

- Check plan assignment in admin interface
- Verify plan limits in project details
- Review validation errors in API responses
- Check plan feature flags in plan configuration
