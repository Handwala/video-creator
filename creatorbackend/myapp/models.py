from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from django.core.exceptions import ValidationError
import uuid


class User(AbstractUser):
    """Custom user model for CreativePro"""
    ROLE_CHOICES = [
        ('client', 'Client'),
        ('creative', 'Creative Professional'),
        ('admin', 'Administrator'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='client')
    business_name = models.CharField(max_length=200, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Use email as username
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    def __str__(self):
        return f"{self.email} ({self.get_role_display()})"
    
    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'


class Plan(models.Model):
    """Plan model for Basic, Pro, and Custom tiers with isolated features"""
    PLAN_CHOICES = [
        ('basic', 'Basic'),
        ('pro', 'Pro'),
        ('custom', 'Custom'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=20, choices=PLAN_CHOICES, unique=True)
    display_name = models.CharField(max_length=50)
    description = models.TextField()
    
    # Plan-specific limits and features
    max_projects = models.IntegerField(default=1, help_text="Maximum number of active projects")
    max_file_uploads = models.IntegerField(default=10, help_text="Maximum file uploads per project")
    max_message_length = models.IntegerField(default=1000, help_text="Maximum message length in characters")
    max_revision_rounds = models.IntegerField(default=2, help_text="Maximum revision rounds")
    max_timeline_days = models.IntegerField(default=30, help_text="Maximum project timeline in days")
    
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
    
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.display_name} Plan"
    
    class Meta:
        ordering = ['name']
    
    def clean(self):
        """Validate plan configuration"""
        if self.max_projects < 1:
            raise ValidationError("Maximum projects must be at least 1")
        if self.max_file_uploads < 1:
            raise ValidationError("Maximum file uploads must be at least 1")
        if self.max_revision_rounds < 0:
            raise ValidationError("Maximum revision rounds cannot be negative")
        if self.max_timeline_days < 1:
            raise ValidationError("Maximum timeline days must be at least 1")
    
    def get_available_features(self):
        """Return list of available features for this plan"""
        features = []
        if self.allows_video_content:
            features.append('video_content')
        if self.allows_print_materials:
            features.append('print_materials')
        if self.allows_social_media_assets:
            features.append('social_media_assets')
        if self.allows_brand_guidelines:
            features.append('brand_guidelines')
        if self.allows_custom_services:
            features.append('custom_services')
        if self.allows_priority_support:
            features.append('priority_support')
        if self.allows_direct_creative_communication:
            features.append('direct_communication')
        if self.allows_project_milestones:
            features.append('project_milestones')
        if self.allows_advanced_analytics:
            features.append('advanced_analytics')
        return features


class ServicePackage(models.Model):
    """Service packages and pricing - now plan-specific"""
    PACKAGE_CHOICES = [
        ('brand-management', 'Brand Management'),
        ('video-production', 'Video Production'),
        ('creative-ideas', 'Creative Ideas'),
        ('full-campaign', 'Full Campaign'),
        ('social-media', 'Social Media'),
        ('print-design', 'Print Design'),
        ('custom-service', 'Custom Service'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=50, choices=PACKAGE_CHOICES)
    plan = models.ForeignKey(Plan, on_delete=models.CASCADE, related_name='service_packages', null=True, blank=True)
    description = models.TextField()
    features = models.JSONField(default=list)  # List of feature strings
    delivery_time_days = models.IntegerField()
    revision_rounds = models.IntegerField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        plan_name = self.plan.display_name if self.plan else "No Plan"
        return f"{plan_name} - {self.get_name_display()}"
    
    class Meta:
        ordering = ['plan__name', 'name']
        # Note: unique_together removed since plan can be null
    
    def clean(self):
        """Validate service package against plan limits"""
        if self.plan:
            if self.revision_rounds > self.plan.max_revision_rounds:
                raise ValidationError(f"Revision rounds ({self.revision_rounds}) exceeds plan limit ({self.plan.max_revision_rounds})")
            if self.delivery_time_days > self.plan.max_timeline_days:
                raise ValidationError(f"Delivery time ({self.delivery_time_days} days) exceeds plan limit ({self.plan.max_timeline_days} days)")


class Project(models.Model):
    """Creative projects with plan isolation"""
    PROJECT_TYPE_CHOICES = [
        ('brand-management', 'Brand Management'),
        ('video-production', 'Video Production'),
        ('creative-ideas', 'Creative Ideas'),
        ('full-campaign', 'Full Campaign'),
    ]
    
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('in-progress', 'In Progress'),
        ('reviewing', 'Reviewing'),
        ('revision', 'Revision'),
        ('delivered', 'Delivered'),
        ('archived', 'Archived'),
        ('edited', 'Edited'),
        ('creative', 'Creative'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    client = models.ForeignKey(User, on_delete=models.CASCADE, related_name='client_projects')
    assigned_creative = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_projects')
    
    # Plan isolation - CRITICAL: Once set, plan cannot be changed
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='projects', null=True, blank=True)
    service_package = models.ForeignKey(ServicePackage, on_delete=models.SET_NULL, null=True, blank=True)
    
    project_type = models.CharField(max_length=50, choices=PROJECT_TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    timeline_days = models.IntegerField()
    deadline = models.DateTimeField()
    progress = models.IntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        default=0
    )
    description = models.TextField()
    target_audience = models.TextField(blank=True, null=True)
    
    # Plan-specific features - only available if plan allows
    brand_guidelines = models.BooleanField(default=False)
    social_media_assets = models.BooleanField(default=False)
    video_content = models.BooleanField(default=False)
    print_materials = models.BooleanField(default=False)
    additional_services = models.JSONField(default=list)
    
    inspiration = models.TextField(blank=True, null=True)
    technical_requirements = models.TextField(blank=True, null=True)
    
    # Plan enforcement tracking
    revision_count = models.IntegerField(default=0)
    file_upload_count = models.IntegerField(default=0)
    
    # Delivery tracking
    delivered_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        plan_name = self.plan.display_name if self.plan else "No Plan"
        return f"[{plan_name}] {self.title} - {self.client.business_name or self.client.email}"
    
    class Meta:
        ordering = ['-created_at']
    
    def clean(self):
        """Validate project against plan limits and features"""
        if self.plan:
            # Validate timeline against plan limit
            if self.timeline_days > self.plan.max_timeline_days:
                raise ValidationError(f"Timeline ({self.timeline_days} days) exceeds plan limit ({self.plan.max_timeline_days} days)")
            
            # Validate features against plan capabilities
            if self.video_content and not self.plan.allows_video_content:
                raise ValidationError("Video content is not available in this plan")
            
            if self.print_materials and not self.plan.allows_print_materials:
                raise ValidationError("Print materials are not available in this plan")
            
            if self.social_media_assets and not self.plan.allows_social_media_assets:
                raise ValidationError("Social media assets are not available in this plan")
            
            if self.brand_guidelines and not self.plan.allows_brand_guidelines:
                raise ValidationError("Brand guidelines are not available in this plan")
            
            # Validate service package belongs to the same plan
            if self.service_package and self.service_package.plan != self.plan:
                raise ValidationError("Service package must belong to the same plan as the project")
    
    def can_add_revision(self):
        """Check if project can add another revision based on plan limits"""
        if not self.plan:
            return False  # No plan means no revisions allowed
        return self.revision_count < self.plan.max_revision_rounds
    
    def can_upload_file(self):
        """Check if project can upload another file based on plan limits"""
        if not self.plan:
            return True  # Allow uploads if no plan is set (for testing/development)
        return self.file_upload_count < self.plan.max_file_uploads
    
    def increment_revision_count(self):
        """Increment revision count and validate against plan limits"""
        if not self.can_add_revision():
            if not self.plan:
                raise ValidationError("No plan assigned to this project")
            raise ValidationError(f"Maximum revision rounds ({self.plan.max_revision_rounds}) reached for this plan")
        self.revision_count += 1
        self.save(update_fields=['revision_count'])
    
    def increment_file_upload_count(self):
        """Increment file upload count and validate against plan limits"""
        if not self.can_upload_file():
            if not self.plan:
                raise ValidationError("No plan assigned to this project")
            raise ValidationError(f"Maximum file uploads ({self.plan.max_file_uploads}) reached for this plan")
        self.file_upload_count += 1
        self.save(update_fields=['file_upload_count'])
    
    def get_plan_features(self):
        """Get available features for this project's plan"""
        if not self.plan:
            return []
        return self.plan.get_available_features()
    
    @property
    def is_overdue(self):
        return timezone.now() > self.deadline and self.status not in ['delivered', 'archived']
    
    @property
    def days_remaining(self):
        if self.status in ['delivered', 'archived']:
            return 0
        remaining = self.deadline - timezone.now()
        return max(0, remaining.days)
    
    @property
    def plan_display_name(self):
        """Get the display name of the project's plan"""
        return self.plan.display_name if self.plan else "No Plan"


class ProjectFile(models.Model):
    """Files associated with projects with plan-specific upload limits"""
    FILE_TYPE_CHOICES = [
        ('brief', 'Project Brief'),
        ('reference', 'Reference Material'),
        ('inspiration', 'Inspiration'),
        ('draft', 'Draft'),
        ('deliverable', 'Final Deliverable'),
        ('feedback', 'Client Feedback'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='files')
    file = models.FileField(upload_to='project_files/')
    filename = models.CharField(max_length=255)
    file_type = models.CharField(max_length=20, choices=FILE_TYPE_CHOICES)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    description = models.TextField(blank=True, null=True)
    file_size = models.BigIntegerField()  # Size in bytes
    mime_type = models.CharField(max_length=100)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"[{self.project.plan_display_name}] {self.filename} - {self.project.title}"
    
    class Meta:
        ordering = ['-created_at']
    
    def clean(self):
        """Validate file upload against plan limits"""
        if self.project and self.project.plan:
            # Check if project has reached file upload limit
            current_file_count = self.project.files.count()
            if not self.pk:  # Only check for new files
                if current_file_count >= self.project.plan.max_file_uploads:
                    raise ValidationError(f"Maximum file uploads ({self.project.plan.max_file_uploads}) reached for this plan")
    
    def save(self, *args, **kwargs):
        """Override save to validate file upload limits and increment counter"""
        self.clean()
        is_new = not self.pk
        super().save(*args, **kwargs)
        
        # Increment file upload count for new files
        if is_new:
            self.project.increment_file_upload_count()


class ProjectMessage(models.Model):
    """Communication between clients and creatives with plan-specific limits"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    message = models.TextField()
    is_system_message = models.BooleanField(default=False)  # For status changes, etc.
    read_by = models.ManyToManyField(User, related_name='read_project_messages', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"[{self.project.plan_display_name}] {self.sender.email} - {self.project.title}"
    
    class Meta:
        ordering = ['created_at']
    
    def clean(self):
        """Validate message against plan limits"""
        if self.project and self.project.plan and not self.is_system_message:
            if len(self.message) > self.project.plan.max_message_length:
                raise ValidationError(f"Message length ({len(self.message)}) exceeds plan limit ({self.project.plan.max_message_length} characters)")
    
    def save(self, *args, **kwargs):
        """Override save to validate message length"""
        self.clean()
        super().save(*args, **kwargs)




class ProjectMilestone(models.Model):
    """Project milestones and checkpoints - only available in Pro and Custom plans"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='milestones')
    title = models.CharField(max_length=200)
    description = models.TextField()
    due_date = models.DateTimeField()
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"[{self.project.plan_display_name}] {self.title} - {self.project.title}"
    
    class Meta:
        ordering = ['due_date']
    
    def clean(self):
        """Validate milestone against plan capabilities"""
        if self.project and self.project.plan:
            if not self.project.plan.allows_project_milestones:
                raise ValidationError("Project milestones are not available in this plan")
    
    def save(self, *args, **kwargs):
        """Override save to validate plan capabilities"""
        self.clean()
        super().save(*args, **kwargs)


class ChatRoom(models.Model):
    """Chat rooms for communication between users"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, blank=True, null=True)
    room_type = models.CharField(max_length=20, choices=[
        ('direct', 'Direct Message'),
        ('support', 'Support Chat'),
        ('project', 'Project Chat'),
    ], default='direct')
    participants = models.ManyToManyField(User, related_name='chat_rooms')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_chat_rooms')
    project = models.ForeignKey(Project, on_delete=models.CASCADE, null=True, blank=True, related_name='chat_rooms')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        if self.room_type == 'project' and self.project:
            return f"Project Chat: {self.project.title}"
        elif self.name:
            return self.name
        else:
            return f"Chat Room {self.id}"
    
    class Meta:
        ordering = ['-updated_at']
    
    def get_other_participant(self, user):
        """Get the other participant in a direct message"""
        if self.room_type == 'direct':
            return self.participants.exclude(id=user.id).first()
        return None
    
    def get_last_message(self):
        """Get the last message in this chat room"""
        return self.messages.order_by('-created_at').first()


class ChatMessage(models.Model):
    """Messages in chat rooms"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    chat_room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    message = models.TextField()
    message_type = models.CharField(max_length=20, choices=[
        ('text', 'Text'),
        ('file', 'File'),
        ('image', 'Image'),
        ('system', 'System'),
    ], default='text')
    attachments = models.JSONField(default=list, blank=True)
    read_by = models.ManyToManyField(User, related_name='read_chat_messages', blank=True)
    is_system_message = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.sender.email}: {self.message[:50]}..."
    
    class Meta:
        ordering = ['created_at']
    
    def mark_as_read(self, user):
        """Mark message as read by a user"""
        self.read_by.add(user)
    
    def is_read_by(self, user):
        """Check if message is read by a user"""
        return self.read_by.filter(id=user.id).exists()
