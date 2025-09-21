from django.core.management.base import BaseCommand
from myapp.models import ServicePackage
from decimal import Decimal


class Command(BaseCommand):
    help = 'Update service package pricing'

    def handle(self, *args, **options):
        self.stdout.write('Updating service package pricing...')
        
        # Update Basic Package to $1,000
        try:
            basic_package = ServicePackage.objects.get(name='basic')
            basic_package.price = Decimal('1000.00')
            basic_package.save()
            self.stdout.write(f'Updated Basic Package price to: ${basic_package.price}')
        except ServicePackage.DoesNotExist:
            self.stdout.write('Basic Package not found')
        
        # Update Pro Package to $2,500
        try:
            pro_package = ServicePackage.objects.get(name='pro')
            pro_package.price = Decimal('2500.00')
            pro_package.save()
            self.stdout.write(f'Updated Pro Package price to: ${pro_package.price}')
        except ServicePackage.DoesNotExist:
            self.stdout.write('Pro Package not found')
        
        self.stdout.write(self.style.SUCCESS('Pricing update completed!'))
