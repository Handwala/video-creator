from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from .models import (
    User, Project, ProjectFile, ProjectMessage, 
    ServicePackage, ProjectMilestone, Plan
)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    """Custom user admin"""
    list_display = ['email', 'username', 'full_name', 'role', 'business_name', 'is_verified', 'is_active', 'created_at']
    list_filter = ['role', 'is_verified', 'is_active', 'created_at']
    search_fields = ['email', 'username', 'first_name', 'last_name', 'business_name']
    ordering = ['-created_at']
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('username', 'first_name', 'last_name', 'business_name', 'phone', 'avatar', 'bio')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'is_verified', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'created_at', 'updated_at')}),
    )
    readonly_fields = ['created_at', 'updated_at']
    
    def full_name(self, obj):
        if obj.first_name and obj.last_name:
            return f"{obj.first_name} {obj.last_name}"
        return obj.username or obj.email
    full_name.short_description = 'Full Name'


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    """Plan admin with feature management"""
    list_display = ['display_name', 'name', 'max_projects', 'is_active']
    list_filter = ['name', 'is_active', 'allows_video_content', 'allows_print_materials', 'allows_project_milestones']
    search_fields = ['display_name', 'description']
    ordering = ['name']
    
    fieldsets = (
        ('Basic Info', {'fields': ('name', 'display_name', 'description', 'is_active')}),
        ('Limits', {'fields': ('max_projects', 'max_file_uploads', 'max_message_length', 'max_revision_rounds', 'max_timeline_days')}),
        ('Features', {'fields': ('allows_video_content', 'allows_print_materials', 'allows_social_media_assets', 'allows_brand_guidelines', 'allows_custom_services', 'allows_priority_support', 'allows_direct_creative_communication', 'allows_project_milestones', 'allows_advanced_analytics')}),
    )
    
    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('service_packages')


@admin.register(ServicePackage)
class ServicePackageAdmin(admin.ModelAdmin):
    """Service package admin with plan information"""
    list_display = ['name', 'plan', 'delivery_time_days', 'revision_rounds', 'is_active', 'created_at']
    list_filter = ['name', 'plan', 'is_active', 'created_at']
    search_fields = ['name', 'description', 'plan__display_name']
    ordering = ['plan__name', 'name']
    
    fieldsets = (
        (None, {'fields': ('name', 'plan', 'description')}),
        ('Features', {'fields': ('features', 'delivery_time_days', 'revision_rounds')}),
        ('Status', {'fields': ('is_active',)}),
    )


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    """Project admin with plan isolation display"""
    list_display = ['title', 'client', 'plan', 'project_type', 'status', 'progress', 'deadline', 'days_remaining', 'is_overdue_display']
    list_filter = ['status', 'project_type', 'plan', 'created_at', 'deadline']
    search_fields = ['title', 'description', 'client__email', 'client__business_name', 'plan__display_name']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'updated_at', 'days_remaining', 'is_overdue', 'plan', 'revision_count', 'file_upload_count']
    
    fieldsets = (
        ('Basic Info', {'fields': ('title', 'client', 'assigned_creative', 'plan', 'project_type', 'status')}),
        ('Details', {'fields': ('description', 'target_audience', 'inspiration', 'technical_requirements')}),
        ('Services', {'fields': ('brand_guidelines', 'social_media_assets', 'video_content', 'print_materials', 'additional_services')}),
        ('Timeline', {'fields': ('timeline_days', 'deadline', 'progress', 'service_package')}),
        ('Plan Usage', {'fields': ('revision_count', 'file_upload_count')}),
        ('Metadata', {'fields': ('created_at', 'updated_at')}),
    )
    
    def days_remaining(self, obj):
        return obj.days_remaining
    days_remaining.short_description = 'Days Remaining'
    
    def is_overdue_display(self, obj):
        if obj.is_overdue:
            return format_html('<span style="color: red;">OVERDUE</span>')
        return format_html('<span style="color: green;">On Time</span>')
    is_overdue_display.short_description = 'Status'


@admin.register(ProjectFile)
class ProjectFileAdmin(admin.ModelAdmin):
    """Project file admin with plan information"""
    list_display = ['filename', 'project', 'plan_display', 'file_type', 'uploaded_by', 'file_size_mb', 'is_approved', 'created_at']
    list_filter = ['file_type', 'is_approved', 'project__plan', 'created_at']
    search_fields = ['filename', 'project__title', 'uploaded_by__email', 'project__plan__display_name']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'file_size', 'mime_type']
    
    def plan_display(self, obj):
        return obj.project.plan_display_name if obj.project else "No Plan"
    plan_display.short_description = 'Plan'
    
    def file_size_mb(self, obj):
        return f"{obj.file_size / (1024*1024):.2f} MB"
    file_size_mb.short_description = 'File Size'


@admin.register(ProjectMessage)
class ProjectMessageAdmin(admin.ModelAdmin):
    """Project message admin with plan information"""
    list_display = ['project', 'plan_display', 'sender', 'message_preview', 'is_system_message', 'created_at']
    list_filter = ['is_system_message', 'project__plan', 'created_at']
    search_fields = ['message', 'project__title', 'sender__email', 'project__plan__display_name']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'updated_at']
    
    def plan_display(self, obj):
        return obj.project.plan_display_name if obj.project else "No Plan"
    plan_display.short_description = 'Plan'
    
    def message_preview(self, obj):
        return obj.message[:100] + '...' if len(obj.message) > 100 else obj.message
    message_preview.short_description = 'Message'




@admin.register(ProjectMilestone)
class ProjectMilestoneAdmin(admin.ModelAdmin):
    """Project milestone admin with plan information"""
    list_display = ['title', 'project', 'plan_display', 'due_date', 'is_completed', 'completed_at', 'created_at']
    list_filter = ['is_completed', 'project__plan', 'created_at', 'due_date']
    search_fields = ['title', 'description', 'project__title', 'project__plan__display_name']
    ordering = ['due_date']
    readonly_fields = ['created_at']
    
    def plan_display(self, obj):
        return obj.project.plan_display_name if obj.project else "No Plan"
    plan_display.short_description = 'Plan'
    
    fieldsets = (
        ('Milestone Info', {'fields': ('project', 'title', 'description')}),
        ('Timeline', {'fields': ('due_date', 'is_completed', 'completed_at')}),
        ('Metadata', {'fields': ('created_at',)}),
    )
