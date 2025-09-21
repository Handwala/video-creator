from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from myapp.models import ServicePackage
from decimal import Decimal

User = get_user_model()


class Command(BaseCommand):
    help = 'Set up initial data for CreativePro app'

    def handle(self, *args, **options):
        self.stdout.write('Setting up initial data...')
        
        # Create service packages
        packages_data = [
            {
                'name': 'basic',
                'price': Decimal('1000.00'),
                'description': 'Perfect for small businesses and startups',
                'features': [
                    '1 Creative concept',
                    'Basic video editing',
                    'Social media assets',
                    '2 revision rounds',
                    '7-day delivery'
                ],
                'delivery_time_days': 7,
                'revision_rounds': 2,
                'is_active': True
            },
            {
                'name': 'pro',
                'price': Decimal('2500.00'),
                'description': 'Ideal for growing companies',
                'features': [
                    '3 Creative concepts',
                    'Professional video production',
                    'Complete brand package',
                    'Unlimited revisions',
                    '5-day delivery',
                    'Dedicated project manager'
                ],
                'delivery_time_days': 5,
                'revision_rounds': -1,  # Unlimited
                'is_active': True
            },
            {
                'name': 'custom',
                'price': Decimal('0.00'),
                'description': 'For large organizations and agencies',
                'features': [
                    'Unlimited concepts',
                    'Full production team',
                    'Multi-platform campaigns',
                    'Priority support',
                    'Custom timeline',
                    'Advanced analytics'
                ],
                'delivery_time_days': 0,
                'revision_rounds': -1,  # Unlimited
                'is_active': True
            }
        ]
        
        for package_data in packages_data:
            package, created = ServicePackage.objects.get_or_create(
                name=package_data['name'],
                defaults=package_data
            )
            if created:
                self.stdout.write(f'Created service package: {package.name}')
            else:
                # Update existing package with new data
                for key, value in package_data.items():
                    setattr(package, key, value)
                package.save()
                self.stdout.write(f'Updated service package: {package.name} - ${package.price}')
        
        # Create admin user if it doesn't exist
        if not User.objects.filter(email='admin@creativepro.com').exists():
            admin_user = User.objects.create_superuser(
                username='admin',
                email='admin@creativepro.com',
                password='admin123',
                first_name='Admin',
                last_name='User',
                role='admin',
                business_name='CreativePro Admin'
            )
            self.stdout.write('Created admin user: admin@creativepro.com (password: admin123)')
        else:
            self.stdout.write('Admin user already exists')
        
        # Create sample creative user
        if not User.objects.filter(email='creative@creativepro.com').exists():
            creative_user = User.objects.create_user(
                username='creative',
                email='creative@creativepro.com',
                password='creative123',
                first_name='Creative',
                last_name='Professional',
                role='creative',
                business_name='CreativePro Team',
                is_verified=True
            )
            self.stdout.write('Created creative user: creative@creativepro.com (password: creative123)')
        else:
            self.stdout.write('Creative user already exists')
        
        self.stdout.write(self.style.SUCCESS('Initial data setup completed!'))
