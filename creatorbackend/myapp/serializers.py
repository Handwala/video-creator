from rest_framework import serializers
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from .models import User, Project, ProjectFile, ProjectMessage, ServicePackage, ProjectMilestone, Plan, ChatRoom, ChatMessage


class UserSerializer(serializers.ModelSerializer):
    """User serializer for general operations"""
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    full_name = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'id', 'email', 'username', 'first_name', 'last_name', 'full_name',
            'role', 'role_display', 'business_name', 'phone', 'avatar',
            'bio', 'is_verified', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_full_name(self, obj):
        if obj.first_name and obj.last_name:
            return f"{obj.first_name} {obj.last_name}"
        return obj.username or obj.email


class PlanSerializer(serializers.ModelSerializer):
    """Plan serializer with feature information"""
    available_features = serializers.SerializerMethodField()
    
    class Meta:
        model = Plan
        fields = [
            'id', 'name', 'display_name', 'description', 'max_projects', 'max_file_uploads',
            'max_message_length', 'max_revision_rounds', 'max_timeline_days',
            'allows_video_content', 'allows_print_materials', 'allows_social_media_assets',
            'allows_brand_guidelines', 'allows_custom_services', 'allows_priority_support',
            'allows_direct_creative_communication', 'allows_project_milestones',
            'allows_advanced_analytics', 'is_active',
            'available_features', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_available_features(self, obj):
        """Get list of available features for this plan"""
        return obj.get_available_features()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration"""
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = [
            'email', 'username', 'first_name', 'last_name', 'password',
            'password_confirm', 'business_name', 'phone', 'role'
        ]
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("Passwords don't match")
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class UserLoginSerializer(serializers.Serializer):
    """Serializer for user login"""
    email = serializers.EmailField()
    password = serializers.CharField()
    
    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        
        if not email or not password:
            raise serializers.ValidationError({
                'error': 'Email and password are required'
            })
        
        # Use the custom authentication backend
        from django.contrib.auth import authenticate
        user = authenticate(username=email, password=password)
        
        if not user:
            raise serializers.ValidationError({
                'error': 'Invalid email or password'
            })
        
        if not user.is_active:
            raise serializers.ValidationError({
                'error': 'Your account has been disabled. Please contact support.'
            })
        
        attrs['user'] = user
        return attrs


class ServicePackageSerializer(serializers.ModelSerializer):
    """Service package serializer with plan information"""
    name_display = serializers.CharField(source='get_name_display', read_only=True)
    plan = PlanSerializer(read_only=True)
    plan_display_name = serializers.CharField(source='plan.display_name', read_only=True)
    
    class Meta:
        model = ServicePackage
        fields = [
            'id', 'name', 'name_display', 'plan', 'plan_display_name', 'description', 
            'features', 'delivery_time_days', 'revision_rounds', 'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ProjectFileSerializer(serializers.ModelSerializer):
    """Project file serializer"""
    uploaded_by = UserSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = ProjectFile
        fields = [
            'id', 'project', 'file', 'filename', 'file_type', 'uploaded_by',
            'description', 'file_size', 'mime_type', 'is_approved',
            'created_at', 'file_url'
        ]
        read_only_fields = ['id', 'uploaded_by', 'file_size', 'mime_type', 'created_at']
    
    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
        return None


class ProjectMessageSerializer(serializers.ModelSerializer):
    """Project message serializer with plan validation"""
    sender = UserSerializer(read_only=True)
    read_by = UserSerializer(many=True, read_only=True)
    plan_display_name = serializers.CharField(source='project.plan_display_name', read_only=True)
    max_message_length = serializers.SerializerMethodField()
    
    class Meta:
        model = ProjectMessage
        fields = [
            'id', 'project', 'sender', 'message', 'is_system_message',
            'read_by', 'plan_display_name', 'max_message_length',
            'created_at', 'updated_at'
        ]
        # Mark 'project' as read-only; it's set by the view using serializer.save(project=..., sender=...)
        read_only_fields = ['id', 'project', 'sender', 'created_at', 'updated_at']
    
    def get_max_message_length(self, obj):
        """Get maximum message length for this project's plan"""
        return obj.project.plan.max_message_length if obj.project and obj.project.plan else 1000
    
    def validate_message(self, value):
        """Validate message length against plan limits"""
        # Get the project from context or instance
        project = None
        if hasattr(self, 'initial_data') and 'project' in self.initial_data:
            try:
                from .models import Project
                project = Project.objects.get(id=self.initial_data['project'])
            except Project.DoesNotExist:
                pass
        elif hasattr(self, 'instance') and self.instance:
            project = self.instance.project
        
        if project and project.plan and not self.initial_data.get('is_system_message', False):
            if len(value) > project.plan.max_message_length:
                raise serializers.ValidationError(
                    f"Message length ({len(value)}) exceeds plan limit ({project.plan.max_message_length} characters)"
                )
        
        return value


class ProjectSerializer(serializers.ModelSerializer):
    """Project serializer with plan isolation"""
    client = UserSerializer(read_only=True)
    assigned_creative = UserSerializer(read_only=True)
    project_type_display = serializers.CharField(source='get_project_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    plan = PlanSerializer(read_only=True)
    plan_display_name = serializers.SerializerMethodField()
    service_package = ServicePackageSerializer(read_only=True)
    files = ProjectFileSerializer(many=True, read_only=True)
    messages = ProjectMessageSerializer(many=True, read_only=True)
    days_remaining = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()
    available_features = serializers.SerializerMethodField()
    can_add_revision = serializers.SerializerMethodField()
    can_upload_file = serializers.SerializerMethodField()
    
    class Meta:
        model = Project
        fields = [
            'id', 'title', 'client', 'assigned_creative', 'plan', 'plan_display_name',
            'project_type', 'project_type_display', 'status', 'status_display',
            'timeline_days', 'deadline', 'progress', 'description', 'target_audience',
            'brand_guidelines', 'social_media_assets', 'video_content', 'print_materials',
            'additional_services', 'inspiration', 'technical_requirements', 'service_package',
            'revision_count', 'file_upload_count', 'available_features', 'can_add_revision',
            'can_upload_file', 'delivered_at', 'created_at', 'updated_at', 'files', 'messages',
            'days_remaining', 'is_overdue'
        ]
        read_only_fields = ['id', 'client', 'assigned_creative', 'plan', 'revision_count', 
                           'file_upload_count', 'created_at', 'updated_at']
    
    def get_available_features(self, obj):
        """Get available features for this project's plan"""
        try:
            return obj.get_plan_features() if obj.plan else []
        except Exception:
            return []
    
    def get_can_add_revision(self, obj):
        """Check if project can add another revision"""
        try:
            return obj.can_add_revision() if obj.plan else False
        except Exception:
            return False
    
    def get_can_upload_file(self, obj):
        """Check if project can upload another file"""
        try:
            return obj.can_upload_file() if obj.plan else False
        except Exception:
            return False
    
    def get_plan_display_name(self, obj):
        """Get the display name of the project's plan"""
        try:
            return obj.plan_display_name if obj.plan else "No Plan"
        except Exception:
            return "No Plan"
    
    def get_days_remaining(self, obj):
        """Get days remaining until deadline"""
        try:
            return obj.days_remaining
        except Exception:
            return 0
    
    def get_is_overdue(self, obj):
        """Check if project is overdue"""
        try:
            return obj.is_overdue
        except Exception:
            return False
    
    def validate(self, attrs):
        """Validate project data against plan limits"""
        # Get the plan from the instance or from the request context
        plan = None
        if self.instance and self.instance.plan:
            plan = self.instance.plan
        elif 'plan' in self.context:
            plan = self.context['plan']
        
        if plan:
            # Validate timeline
            if 'timeline_days' in attrs and attrs['timeline_days'] > plan.max_timeline_days:
                raise serializers.ValidationError({
                    'timeline_days': f"Timeline cannot exceed plan limit of {plan.max_timeline_days} days"
                })
            
            # Validate features against plan capabilities
            if 'video_content' in attrs and attrs['video_content'] and not plan.allows_video_content:
                raise serializers.ValidationError({
                    'video_content': "Video content is not available in this plan"
                })
            
            if 'print_materials' in attrs and attrs['print_materials'] and not plan.allows_print_materials:
                raise serializers.ValidationError({
                    'print_materials': "Print materials are not available in this plan"
                })
            
            if 'social_media_assets' in attrs and attrs['social_media_assets'] and not plan.allows_social_media_assets:
                raise serializers.ValidationError({
                    'social_media_assets': "Social media assets are not available in this plan"
                })
            
            if 'brand_guidelines' in attrs and attrs['brand_guidelines'] and not plan.allows_brand_guidelines:
                raise serializers.ValidationError({
                    'brand_guidelines': "Brand guidelines are not available in this plan"
                })
        
        return attrs


class ProjectSummarySerializer(serializers.ModelSerializer):
    """Lightweight project summary for embedding in other resources"""
    project_type_display = serializers.CharField(source='get_project_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    plan_display_name = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'project_type', 'project_type_display',
            'status', 'status_display', 'plan_display_name'
        ]
        read_only_fields = fields

    def get_plan_display_name(self, obj):
        try:
            return obj.plan_display_name if obj.plan else "No Plan"
        except Exception:
            return "No Plan"

class ProjectCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new projects with plan selection"""
    plan_id = serializers.UUIDField(write_only=True, required=True)
    
    class Meta:
        model = Project
        fields = [
            'title', 'project_type', 'timeline_days', 'deadline',
            'description', 'target_audience', 'brand_guidelines',
            'social_media_assets', 'video_content', 'print_materials',
            'additional_services', 'inspiration', 'technical_requirements',
            'service_package', 'plan_id'
        ]
    
    def validate_plan_id(self, value):
        """Validate that the plan exists and is active"""
        try:
            plan = Plan.objects.get(id=value, is_active=True)
            return value
        except Plan.DoesNotExist:
            raise serializers.ValidationError("Invalid or inactive plan selected")
    
    def validate(self, attrs):
        """Validate project data against selected plan"""
        plan_id = attrs.get('plan_id')
        if plan_id:
            try:
                plan = Plan.objects.get(id=plan_id, is_active=True)
                attrs['plan'] = plan
                
                # Validate timeline against plan limit
                if 'timeline_days' in attrs and attrs['timeline_days'] > plan.max_timeline_days:
                    raise serializers.ValidationError({
                        'timeline_days': f"Timeline cannot exceed plan limit of {plan.max_timeline_days} days"
                    })
                
                # Validate features against plan capabilities
                if 'video_content' in attrs and attrs['video_content'] and not plan.allows_video_content:
                    raise serializers.ValidationError({
                        'video_content': "Video content is not available in this plan"
                    })
                
                if 'print_materials' in attrs and attrs['print_materials'] and not plan.allows_print_materials:
                    raise serializers.ValidationError({
                        'print_materials': "Print materials are not available in this plan"
                    })
                
                if 'social_media_assets' in attrs and attrs['social_media_assets'] and not plan.allows_social_media_assets:
                    raise serializers.ValidationError({
                        'social_media_assets': "Social media assets are not available in this plan"
                    })
                
                if 'brand_guidelines' in attrs and attrs['brand_guidelines'] and not plan.allows_brand_guidelines:
                    raise serializers.ValidationError({
                        'brand_guidelines': "Brand guidelines are not available in this plan"
                    })
                
                # Validate service package belongs to the same plan
                if 'service_package' in attrs and attrs['service_package']:
                    if attrs['service_package'].plan != plan:
                        raise serializers.ValidationError({
                            'service_package': "Service package must belong to the selected plan"
                        })
                
            except Plan.DoesNotExist:
                raise serializers.ValidationError("Invalid plan selected")
        
        return attrs
    
    def create(self, validated_data):
        """Create project with plan assignment"""
        plan_id = validated_data.pop('plan_id')
        plan = validated_data.pop('plan')
        validated_data['client'] = self.context['request'].user
        validated_data['plan'] = plan
        return super().create(validated_data)


class ProjectUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating projects - plan cannot be changed"""
    
    class Meta:
        model = Project
        fields = [
            'title', 'project_type', 'timeline_days', 'deadline',
            'description', 'target_audience', 'brand_guidelines',
            'social_media_assets', 'video_content', 'print_materials',
            'additional_services', 'inspiration', 'technical_requirements',
            'service_package'
        ]
    
    def validate(self, attrs):
        """Validate project updates against current plan limits"""
        if self.instance and self.instance.plan:
            plan = self.instance.plan
            
            # Validate timeline against plan limit
            if 'timeline_days' in attrs and attrs['timeline_days'] > plan.max_timeline_days:
                raise serializers.ValidationError({
                    'timeline_days': f"Timeline cannot exceed plan limit of {plan.max_timeline_days} days"
                })
            
            # Validate features against plan capabilities
            if 'video_content' in attrs and attrs['video_content'] and not plan.allows_video_content:
                raise serializers.ValidationError({
                    'video_content': "Video content is not available in this plan"
                })
            
            if 'print_materials' in attrs and attrs['print_materials'] and not plan.allows_print_materials:
                raise serializers.ValidationError({
                    'print_materials': "Print materials are not available in this plan"
                })
            
            if 'social_media_assets' in attrs and attrs['social_media_assets'] and not plan.allows_social_media_assets:
                raise serializers.ValidationError({
                    'social_media_assets': "Social media assets are not available in this plan"
                })
            
            if 'brand_guidelines' in attrs and attrs['brand_guidelines'] and not plan.allows_brand_guidelines:
                raise serializers.ValidationError({
                    'brand_guidelines': "Brand guidelines are not available in this plan"
                })
            
            # Validate service package belongs to the same plan
            if 'service_package' in attrs and attrs['service_package']:
                if attrs['service_package'].plan != plan:
                    raise serializers.ValidationError({
                        'service_package': "Service package must belong to the same plan as the project"
                    })
        
        return attrs


class ProjectStatusUpdateSerializer(serializers.Serializer):
    """Serializer for updating project status"""
    status = serializers.ChoiceField(choices=Project.STATUS_CHOICES)
    progress = serializers.IntegerField(
        min_value=0, max_value=100, required=False
    )
    assigned_creative = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs):
        # Normalize empty string for assigned_creative to None
        if 'assigned_creative' in attrs and attrs['assigned_creative'] in ['', None]:
            attrs.pop('assigned_creative', None)
        return attrs




class ProjectMilestoneSerializer(serializers.ModelSerializer):
    """Project milestone serializer with plan validation"""
    plan_display_name = serializers.CharField(source='project.plan_display_name', read_only=True)
    
    class Meta:
        model = ProjectMilestone
        fields = [
            'id', 'project', 'title', 'description', 'due_date',
            'is_completed', 'completed_at', 'plan_display_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
    
    def validate(self, attrs):
        """Validate milestone against plan capabilities"""
        project = None
        if 'project' in attrs:
            project = attrs['project']
        elif hasattr(self, 'instance') and self.instance:
            project = self.instance.project
        
        if project and project.plan:
            if not project.plan.allows_project_milestones:
                raise serializers.ValidationError("Project milestones are not available in this plan")
        
        return attrs


class DashboardStatsSerializer(serializers.Serializer):
    """Serializer for dashboard statistics"""
    total_projects = serializers.IntegerField()
    active_projects = serializers.IntegerField()
    completed_projects = serializers.IntegerField()
    overdue_projects = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    recent_projects = ProjectSerializer(many=True)
    upcoming_deadlines = ProjectSerializer(many=True)


class FileUploadSerializer(serializers.Serializer):
    """Serializer for file uploads"""
    file = serializers.FileField()
    description = serializers.CharField(required=False, allow_blank=True)
    file_type = serializers.ChoiceField(choices=ProjectFile.FILE_TYPE_CHOICES)


class ChatRoomSerializer(serializers.ModelSerializer):
    """Chat room serializer"""
    participants = UserSerializer(many=True, read_only=True)
    created_by = UserSerializer(read_only=True)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    other_participant = serializers.SerializerMethodField()
    project_summary = serializers.SerializerMethodField()
    
    class Meta:
        model = ChatRoom
        fields = [
            'id', 'name', 'room_type', 'participants', 'created_by', 'project',
            'is_active', 'created_at', 'updated_at', 'last_message', 'unread_count',
            'other_participant', 'project_summary'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']
    
    def get_last_message(self, obj):
        """Get the last message in this chat room"""
        last_msg = obj.get_last_message()
        if last_msg:
            return ChatMessageSerializer(last_msg).data
        return None
    
    def get_unread_count(self, obj):
        """Get unread message count for current user"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.messages.exclude(read_by=request.user).count()
        return 0
    
    def get_other_participant(self, obj):
        """Get the other participant in a direct message or client in support room"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if obj.room_type == 'direct':
                other = obj.get_other_participant(request.user)
                if other:
                    return UserSerializer(other).data
            elif obj.room_type == 'support':
                # For support rooms, get the client participant
                client = obj.participants.filter(role='client').first()
                if client:
                    return UserSerializer(client).data
        return None

    def get_project_summary(self, obj):
        """Include lightweight project info for project rooms"""
        try:
            if obj.room_type == 'project' and obj.project:
                return ProjectSummarySerializer(obj.project).data
        except Exception:
            pass
        return None


class ChatMessageSerializer(serializers.ModelSerializer):
    """Chat message serializer"""
    sender = UserSerializer(read_only=True)
    read_by = UserSerializer(many=True, read_only=True)
    # Remove chat_room to avoid circular reference
    
    class Meta:
        model = ChatMessage
        fields = [
            'id', 'sender', 'message', 'message_type', 'attachments',
            'read_by', 'is_system_message', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'sender', 'created_at', 'updated_at']
    
    def create(self, validated_data):
        """Create message and mark as read by sender"""
        message = super().create(validated_data)
        message.mark_as_read(message.sender)
        return message
