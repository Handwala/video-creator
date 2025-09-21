from django.core.management.base import BaseCommand
from django.db import transaction
from myapp.models import Plan, ServicePackage


class Command(BaseCommand):
    help = 'Set up default plans (Basic, Pro, Custom) with their service packages'

    def handle(self, *args, **options):
        with transaction.atomic():
            # Create Basic Plan
            basic_plan, created = Plan.objects.get_or_create(
                name='basic',
                defaults={
                    'display_name': 'Basic Plan',
                    'description': 'Perfect for small projects and startups. Get essential creative services with basic support.',
                    'max_projects': 1,
                    'max_file_uploads': 5,
                    'max_message_length': 500,
                    'max_revision_rounds': 1,
                    'max_timeline_days': 14,
                    'max_budget': 500.00,
                    'allows_video_content': False,
                    'allows_print_materials': False,
                    'allows_social_media_assets': True,
                    'allows_brand_guidelines': True,
                    'allows_custom_services': False,
                    'allows_priority_support': False,
                    'allows_direct_creative_communication': True,
                    'allows_project_milestones': False,
                    'allows_advanced_analytics': False,
                    'base_price': 0.00,
                    'price_per_project': 99.00,
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS('Created Basic Plan'))
            else:
                self.stdout.write(self.style.WARNING('Basic Plan already exists'))

            # Create Pro Plan
            pro_plan, created = Plan.objects.get_or_create(
                name='pro',
                defaults={
                    'display_name': 'Pro Plan',
                    'description': 'Ideal for growing businesses. Advanced features, priority support, and extended project capabilities.',
                    'max_projects': 3,
                    'max_file_uploads': 20,
                    'max_message_length': 2000,
                    'max_revision_rounds': 3,
                    'max_timeline_days': 30,
                    'max_budget': 2000.00,
                    'allows_video_content': True,
                    'allows_print_materials': True,
                    'allows_social_media_assets': True,
                    'allows_brand_guidelines': True,
                    'allows_custom_services': True,
                    'allows_priority_support': True,
                    'allows_direct_creative_communication': True,
                    'allows_project_milestones': True,
                    'allows_advanced_analytics': True,
                    'base_price': 49.00,
                    'price_per_project': 199.00,
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS('Created Pro Plan'))
            else:
                self.stdout.write(self.style.WARNING('Pro Plan already exists'))

            # Create Custom Plan
            custom_plan, created = Plan.objects.get_or_create(
                name='custom',
                defaults={
                    'display_name': 'Custom Plan',
                    'description': 'Enterprise-level solution with unlimited features, dedicated support, and custom pricing.',
                    'max_projects': 10,
                    'max_file_uploads': 100,
                    'max_message_length': 5000,
                    'max_revision_rounds': 10,
                    'max_timeline_days': 90,
                    'max_budget': 10000.00,
                    'allows_video_content': True,
                    'allows_print_materials': True,
                    'allows_social_media_assets': True,
                    'allows_brand_guidelines': True,
                    'allows_custom_services': True,
                    'allows_priority_support': True,
                    'allows_direct_creative_communication': True,
                    'allows_project_milestones': True,
                    'allows_advanced_analytics': True,
                    'base_price': 199.00,
                    'price_per_project': 499.00,
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS('Created Custom Plan'))
            else:
                self.stdout.write(self.style.WARNING('Custom Plan already exists'))

            # Create service packages for each plan
            self.create_service_packages(basic_plan, 'basic')
            self.create_service_packages(pro_plan, 'pro')
            self.create_service_packages(custom_plan, 'custom')

        self.stdout.write(self.style.SUCCESS('Plan setup completed successfully!'))

    def create_service_packages(self, plan, plan_type):
        """Create service packages for a specific plan"""
        
        # Basic plan service packages
        if plan_type == 'basic':
            packages = [
                {
                    'name': 'brand-management',
                    'price': 99.00,
                    'description': 'Basic brand identity and logo design',
                    'features': ['Logo design', 'Basic brand guidelines', '2 color variations'],
                    'delivery_time_days': 7,
                    'revision_rounds': 1,
                },
                {
                    'name': 'social-media',
                    'price': 149.00,
                    'description': 'Social media graphics and content',
                    'features': ['5 social media posts', 'Basic templates', '1 platform focus'],
                    'delivery_time_days': 5,
                    'revision_rounds': 1,
                },
            ]
        
        # Pro plan service packages
        elif plan_type == 'pro':
            packages = [
                {
                    'name': 'brand-management',
                    'price': 199.00,
                    'description': 'Comprehensive brand identity and guidelines',
                    'features': ['Logo design', 'Complete brand guidelines', 'Color palette', 'Typography', 'Business card design'],
                    'delivery_time_days': 10,
                    'revision_rounds': 3,
                },
                {
                    'name': 'video-production',
                    'price': 499.00,
                    'description': 'Professional video content creation',
                    'features': ['30-second promotional video', 'Script writing', 'Basic animation', '2 revisions'],
                    'delivery_time_days': 14,
                    'revision_rounds': 2,
                },
                {
                    'name': 'creative-ideas',
                    'price': 299.00,
                    'description': 'Creative campaign concepts and strategies',
                    'features': ['Campaign strategy', 'Creative concepts', 'Implementation guide', '3 concept variations'],
                    'delivery_time_days': 7,
                    'revision_rounds': 2,
                },
                {
                    'name': 'full-campaign',
                    'price': 799.00,
                    'description': 'Complete marketing campaign package',
                    'features': ['Brand strategy', 'Visual identity', 'Social media content', 'Print materials', 'Campaign timeline'],
                    'delivery_time_days': 21,
                    'revision_rounds': 3,
                },
            ]
        
        # Custom plan service packages
        else:  # custom
            packages = [
                {
                    'name': 'brand-management',
                    'price': 499.00,
                    'description': 'Premium brand identity and comprehensive guidelines',
                    'features': ['Logo design', 'Complete brand guidelines', 'Extended color palette', 'Typography system', 'Stationery suite', 'Brand book'],
                    'delivery_time_days': 14,
                    'revision_rounds': 5,
                },
                {
                    'name': 'video-production',
                    'price': 1299.00,
                    'description': 'High-end video production and animation',
                    'features': ['60-second promotional video', 'Professional script', 'Advanced animation', 'Multiple formats', '5 revisions'],
                    'delivery_time_days': 21,
                    'revision_rounds': 5,
                },
                {
                    'name': 'creative-ideas',
                    'price': 699.00,
                    'description': 'Strategic creative consulting and campaign development',
                    'features': ['Market research', 'Strategic planning', 'Creative concepts', 'Implementation roadmap', 'Performance metrics'],
                    'delivery_time_days': 14,
                    'revision_rounds': 5,
                },
                {
                    'name': 'full-campaign',
                    'price': 1999.00,
                    'description': 'Enterprise-level marketing campaign',
                    'features': ['Comprehensive strategy', 'Multi-platform content', 'Advanced analytics', 'Ongoing support', 'Performance tracking'],
                    'delivery_time_days': 30,
                    'revision_rounds': 5,
                },
                {
                    'name': 'print-design',
                    'price': 899.00,
                    'description': 'Professional print design and production',
                    'features': ['Brochure design', 'Business cards', 'Posters', 'Print-ready files', 'Production guidance'],
                    'delivery_time_days': 14,
                    'revision_rounds': 3,
                },
                {
                    'name': 'custom-service',
                    'price': 999.00,
                    'description': 'Tailored creative services for unique needs',
                    'features': ['Custom consultation', 'Flexible deliverables', 'Dedicated creative team', 'Unlimited revisions', 'Priority support'],
                    'delivery_time_days': 21,
                    'revision_rounds': 10,
                },
            ]

        # Create the service packages
        for package_data in packages:
            service_package, created = ServicePackage.objects.get_or_create(
                name=package_data['name'],
                plan=plan,
                defaults={
                    'price': package_data['price'],
                    'description': package_data['description'],
                    'features': package_data['features'],
                    'delivery_time_days': package_data['delivery_time_days'],
                    'revision_rounds': package_data['revision_rounds'],
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created {package_data["name"]} package for {plan.display_name}'))
            else:
                self.stdout.write(self.style.WARNING(f'{package_data["name"]} package for {plan.display_name} already exists'))
