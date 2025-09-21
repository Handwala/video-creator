from rest_framework import viewsets, status, permissions, filters
from rest_framework.exceptions import PermissionDenied
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.db.models import Q, Count, Sum
from django.utils import timezone
from django.core.exceptions import ValidationError
from django_filters.rest_framework import DjangoFilterBackend
from django.conf import settings
from datetime import timedelta
import os

from .models import (
    User, Project, ProjectFile, ProjectMessage, 
    ServicePackage, ProjectMilestone, Plan, ChatRoom, ChatMessage
)
from .serializers import (
    UserSerializer, UserRegistrationSerializer, UserLoginSerializer,
    ProjectSerializer, ProjectCreateSerializer, ProjectUpdateSerializer,
    ProjectStatusUpdateSerializer, ProjectFileSerializer, ProjectMessageSerializer,
    ServicePackageSerializer, ProjectMilestoneSerializer,
    DashboardStatsSerializer, FileUploadSerializer, PlanSerializer,
    ChatRoomSerializer, ChatMessageSerializer
)


class AuthViewSet(viewsets.ViewSet):
    """Authentication endpoints"""
    permission_classes = [permissions.AllowAny]
    
    @action(detail=False, methods=['post'])
    def register(self, request):
        """User registration"""
        try:
            serializer = UserRegistrationSerializer(data=request.data)
            if serializer.is_valid():
                user = serializer.save()
                refresh = RefreshToken.for_user(user)
                return Response({
                    'user': UserSerializer(user).data,
                    'tokens': {
                        'access': str(refresh.access_token),
                        'refresh': str(refresh)
                    }
                }, status=status.HTTP_201_CREATED)
            else:
                # Handle validation errors
                error_message = 'Registration failed'
                if 'error' in serializer.errors:
                    error_message = serializer.errors['error']
                elif 'non_field_errors' in serializer.errors:
                    error_message = serializer.errors['non_field_errors'][0]
                elif 'email' in serializer.errors:
                    error_message = f"Email: {serializer.errors['email'][0]}"
                elif 'password' in serializer.errors:
                    error_message = f"Password: {serializer.errors['password'][0]}"
                elif 'username' in serializer.errors:
                    error_message = f"Username: {serializer.errors['username'][0]}"
                
                return Response({
                    'error': error_message
                }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({
                'error': 'An unexpected error occurred during registration'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['post'])
    def login(self, request):
        """User login"""
        try:
            email = request.data.get('email')
            password = request.data.get('password')
            
            if not email or not password:
                return Response({
                    'error': 'Email and password are required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Direct user lookup and password check
            try:
                user = User.objects.get(email=email)
                if user.check_password(password):
                    if user.is_active:
                        refresh = RefreshToken.for_user(user)
                        return Response({
                            'user': UserSerializer(user).data,
                            'tokens': {
                                'access': str(refresh.access_token),
                                'refresh': str(refresh)
                            }
                        })
                    else:
                        return Response({
                            'error': 'Your account has been disabled. Please contact support.'
                        }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    return Response({
                        'error': 'Invalid email or password'
                    }, status=status.HTTP_400_BAD_REQUEST)
            except User.DoesNotExist:
                return Response({
                    'error': 'Invalid email or password'
                }, status=status.HTTP_400_BAD_REQUEST)
                
        except Exception as e:
            return Response({
                'error': 'An unexpected error occurred during login'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['post'])
    def refresh(self, request):
        """Refresh access token"""
        try:
            refresh_token = request.data.get('refresh')
            if not refresh_token:
                return Response({'error': 'Refresh token is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            refresh = RefreshToken(refresh_token)
            return Response({
                'access': str(refresh.access_token)
            })
        except Exception as e:
            return Response({'error': 'Invalid refresh token'}, status=status.HTTP_400_BAD_REQUEST)


class UserViewSet(viewsets.ModelViewSet):
    """User management"""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['role', 'is_verified']
    search_fields = ['email', 'username', 'first_name', 'last_name', 'business_name']
    ordering_fields = ['created_at', 'email']
    
    @action(detail=False, methods=['get'])
    def profile(self, request):
        """Get current user profile"""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['put'])
    def update_profile(self, request):
        """Update current user profile"""
        serializer = self.get_serializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PlanViewSet(viewsets.ReadOnlyModelViewSet):
    """Plan management - read-only for clients"""
    queryset = Plan.objects.filter(is_active=True)
    serializer_class = PlanSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['name']
    ordering_fields = ['name']
    
    @action(detail=True, methods=['get'])
    def service_packages(self, request, pk=None):
        """Get service packages for a specific plan"""
        plan = self.get_object()
        service_packages = plan.service_packages.filter(is_active=True)
        serializer = ServicePackageSerializer(service_packages, many=True)
        return Response(serializer.data)


class ServicePackageViewSet(viewsets.ReadOnlyModelViewSet):
    """Service packages (read-only for clients) - now plan-specific"""
    queryset = ServicePackage.objects.filter(is_active=True)
    serializer_class = ServicePackageSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['name', 'plan']
    ordering_fields = ['delivery_time_days']
    
    def get_queryset(self):
        """Filter service packages by plan if specified"""
        queryset = super().get_queryset()
        plan_id = self.request.query_params.get('plan_id')
        if plan_id:
            queryset = queryset.filter(plan_id=plan_id)
        return queryset


class ProjectViewSet(viewsets.ModelViewSet):
    """Project management with plan isolation"""
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'project_type', 'client', 'assigned_creative', 'plan']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'deadline', 'progress']
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Project.objects.all()
        elif user.role == 'creative':
            return Project.objects.filter(
                Q(assigned_creative=user) | Q(status='submitted')
            )
        else:  # client
            return Project.objects.filter(client=user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ProjectCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return ProjectUpdateSerializer
        return ProjectSerializer
    
    def perform_create(self, serializer):
        """Create project with plan validation"""
        # Plan is already validated in the serializer
        serializer.save(client=self.request.user, status='submitted')
    
    def perform_update(self, serializer):
        """Update project with plan enforcement"""
        # Enforce edit permissions: only admin or assigned creative can edit
        project_instance = serializer.instance
        user = self.request.user
        if user.role not in ['admin', 'creative']:
            raise PermissionDenied('Permission denied')
        if user.role == 'creative' and project_instance.assigned_creative_id not in [None, user.id]:
            raise PermissionDenied('Permission denied')
        # If creative is editing an unassigned submitted project, auto-assign to them
        if user.role == 'creative' and project_instance.assigned_creative_id is None and project_instance.status == 'submitted':
            project_instance.assigned_creative = user
        # Ensure plan cannot be changed
        if 'plan' in serializer.validated_data:
            del serializer.validated_data['plan']
        serializer.save()

    def perform_destroy(self, instance):
        """Restrict delete: admin or assigned creative only"""
        user = self.request.user
        # Admins can always delete
        if user.role == 'admin':
            return instance.delete()
        # Creatives can delete only if assigned to the project
        if user.role == 'creative' and instance.assigned_creative_id == user.id:
            return instance.delete()
        # Otherwise, deny
        raise PermissionDenied('Permission denied')
    
    @action(detail=True, methods=['put'])
    def update_status(self, request, pk=None):
        """Update project status and progress with plan validation"""
        project = self.get_object()
        # Enforce permissions: only admin or assigned creative can change status
        user = request.user
        if user.role not in ['admin', 'creative']:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        if user.role == 'creative' and project.assigned_creative_id not in [None, user.id]:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        # If creative is changing status on an unassigned submitted project, auto-assign to them
        if user.role == 'creative' and project.assigned_creative_id is None and project.status == 'submitted':
            project.assigned_creative = user
        # Normalize payload before serializer validation to avoid UUIDField empty-string errors
        data = request.data.copy()
        if 'assigned_creative' in data and (data['assigned_creative'] is None or str(data['assigned_creative']).strip() == ''):
            data.pop('assigned_creative')
        serializer = ProjectStatusUpdateSerializer(data=data)
        
        if serializer.is_valid():
            # Check if this is a revision request
            if 'status' in serializer.validated_data and serializer.validated_data['status'] == 'revision':
                if not project.can_add_revision():
                    return Response({
                        'error': f'Maximum revision rounds ({project.plan.max_revision_rounds}) reached for this plan'
                    }, status=status.HTTP_400_BAD_REQUEST)
                project.increment_revision_count()
            
            # Update status
            if 'status' in serializer.validated_data:
                new_status = serializer.validated_data['status']
                project.status = new_status
                
                # Set delivered_at timestamp when status changes to delivered
                if new_status == 'delivered' and not project.delivered_at:
                    from django.utils import timezone
                    project.delivered_at = timezone.now()
            
            # Update progress
            if 'progress' in serializer.validated_data:
                project.progress = serializer.validated_data['progress']
            
            # Update assigned creative
            if 'assigned_creative' in serializer.validated_data:
                creative_id = serializer.validated_data['assigned_creative']
                try:
                    creative = User.objects.get(id=creative_id, role='creative')
                    project.assigned_creative = creative
                except User.DoesNotExist:
                    return Response({'error': 'Creative user not found'}, status=status.HTTP_400_BAD_REQUEST)
            
            project.save()
            
            # Create system message for status change
            ProjectMessage.objects.create(
                project=project,
                sender=request.user,
                message=f"Project status updated to: {project.get_status_display()}",
                is_system_message=True
            )
            
            return Response(ProjectSerializer(project).data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def add_message(self, request, pk=None):
        """Add a message to the project with plan validation"""
        project = self.get_object()
        serializer = ProjectMessageSerializer(data=request.data)
        
        if serializer.is_valid():
            # Check message length against plan limits
            message_text = serializer.validated_data.get('message', '')
            if project.plan and len(message_text) > project.plan.max_message_length:
                return Response({
                    'error': f'Message length ({len(message_text)}) exceeds plan limit ({project.plan.max_message_length} characters)'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            serializer.save(project=project, sender=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Get project messages"""
        project = self.get_object()
        messages = project.messages.all()
        serializer = ProjectMessageSerializer(messages, many=True)
        return Response(serializer.data)


class ProjectFileViewSet(viewsets.ModelViewSet):
    """Project file management with plan validation"""
    serializer_class = ProjectFileSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['project', 'file_type', 'is_approved']
    ordering_fields = ['created_at', 'filename']
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return ProjectFile.objects.all()
        elif user.role == 'creative':
            return ProjectFile.objects.filter(
                Q(project__assigned_creative=user) | Q(project__status='submitted')
            )
        else:  # client
            return ProjectFile.objects.filter(project__client=user)
    
    def perform_create(self, serializer):
        """Create file with plan validation"""
        project = serializer.validated_data['project']
        
        # Check file upload limits
        if not project.can_upload_file():
            raise ValidationError(f'Maximum file uploads ({project.plan.max_file_uploads}) reached for this plan')
        
        file_obj = serializer.validated_data['file']
        serializer.save(
            uploaded_by=self.request.user,
            filename=file_obj.name,
            file_size=file_obj.size,
            mime_type=file_obj.content_type
        )
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Approve a project file"""
        file_obj = self.get_object()
        file_obj.is_approved = True
        file_obj.save()
        
        # Create system message
        ProjectMessage.objects.create(
            project=file_obj.project,
            sender=request.user,
            message=f"File '{file_obj.filename}' approved",
            is_system_message=True
        )
        
        return Response(ProjectFileSerializer(file_obj).data)


class ProjectMessageViewSet(viewsets.ReadOnlyModelViewSet):
    """Project message viewing (read-only)"""
    serializer_class = ProjectMessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['project', 'sender', 'is_system_message']
    ordering_fields = ['created_at']
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return ProjectMessage.objects.all()
        elif user.role == 'creative':
            return ProjectMessage.objects.filter(
                Q(project__assigned_creative=user) | Q(project__status='submitted')
            )
        else:  # client
            return ProjectMessage.objects.filter(project__client=user)
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark message as read"""
        message = self.get_object()
        message.read_by.add(request.user)
        return Response({'status': 'marked as read'})




class DashboardViewSet(viewsets.ViewSet):
    """Dashboard statistics and overview"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get dashboard statistics"""
        user = request.user
        
        if user.role == 'admin':
            # Admin sees all projects
            projects = Project.objects.all()
        elif user.role == 'creative':
            # Creative sees assigned projects
            projects = Project.objects.filter(assigned_creative=user)
        else:
            # Client sees their own projects
            projects = Project.objects.filter(client=user)
        
        # Calculate statistics
        total_projects = projects.count()
        active_projects = projects.filter(status__in=['submitted', 'in-progress', 'reviewing']).count()
        completed_projects = projects.filter(status='delivered').count()
        overdue_projects = projects.filter(
            deadline__lt=timezone.now(),
            status__in=['submitted', 'in-progress', 'reviewing']
        ).count()
        
        # No revenue calculation since payment system is removed
        total_revenue = 0
        
        # Recent projects
        recent_projects = projects.order_by('-created_at')[:5]
        
        # Upcoming deadlines
        upcoming_deadlines = projects.filter(
            deadline__gte=timezone.now(),
            status__in=['submitted', 'in-progress', 'reviewing']
        ).order_by('deadline')[:5]
        
        data = {
            'total_projects': total_projects,
            'active_projects': active_projects,
            'completed_projects': completed_projects,
            'overdue_projects': overdue_projects,
            'total_revenue': total_revenue,
            'recent_projects': ProjectSerializer(recent_projects, many=True).data,
            'upcoming_deadlines': ProjectSerializer(upcoming_deadlines, many=True).data,
        }
        
        serializer = DashboardStatsSerializer(data)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def calendar(self, request):
        """Get calendar view of projects"""
        user = request.user
        
        if user.role == 'admin':
            projects = Project.objects.all()
        elif user.role == 'creative':
            projects = Project.objects.filter(assigned_creative=user)
        else:
            projects = Project.objects.filter(client=user)
        
        # Get projects for next 30 days
        end_date = timezone.now() + timedelta(days=30)
        calendar_projects = projects.filter(
            deadline__lte=end_date
        ).values('id', 'title', 'deadline', 'status', 'progress')
        
        return Response(calendar_projects)
    
    @action(detail=False, methods=['get'])
    def admin_overview(self, request):
        """Admin-only dashboard overview with all platform statistics"""
        if request.user.role != 'admin':
            return Response({'error': 'Admin access required'}, status=status.HTTP_403_FORBIDDEN)
        
        # Get all platform statistics
        total_projects = Project.objects.count()
        total_users = User.objects.count()
        total_clients = User.objects.filter(role='client').count()
        total_creatives = User.objects.filter(role='creative').count()
        
        # Project status breakdown
        project_statuses = Project.objects.values('status').annotate(count=Count('id'))
        
        # Revenue statistics
        total_revenue = 0
        monthly_revenue = 0
        
        # Recent activity
        recent_projects = Project.objects.order_by('-created_at')[:10]
        recent_users = User.objects.order_by('-created_at')[:10]
        
        data = {
            'platform_stats': {
                'total_projects': total_projects,
                'total_users': total_users,
                'total_clients': total_clients,
                'total_creatives': total_creatives,
                'total_revenue': total_revenue,
                'monthly_revenue': monthly_revenue,
            },
            'project_statuses': project_statuses,
            'recent_projects': ProjectSerializer(recent_projects, many=True).data,
            'recent_users': UserSerializer(recent_users, many=True).data,
        }
        
        return Response(data)


class FileUploadViewSet(viewsets.ViewSet):
    """File upload handling"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['post'])
    def upload(self, request):
        """Upload a file to a project with plan validation"""
        serializer = FileUploadSerializer(data=request.data)
        
        if serializer.is_valid():
            file_obj = serializer.validated_data['file']
            project_id = request.data.get('project_id')
            
            try:
                project = Project.objects.get(id=project_id)
                
                # Check permissions
                if project.client != request.user and project.assigned_creative != request.user:
                    return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
                
                # Check file upload limits
                if not project.can_upload_file():
                    return Response({
                        'error': f'Maximum file uploads ({project.plan.max_file_uploads}) reached for this plan'
                    }, status=status.HTTP_400_BAD_REQUEST)
                
                # Create project file
                project_file = ProjectFile.objects.create(
                    project=project,
                    file=file_obj,
                    filename=file_obj.name,
                    file_type=serializer.validated_data['file_type'],
                    description=serializer.validated_data.get('description', ''),
                    uploaded_by=request.user,
                    file_size=file_obj.size,
                    mime_type=file_obj.content_type
                )
                
                # Create system message
                ProjectMessage.objects.create(
                    project=project,
                    sender=request.user,
                    message=f"File '{file_obj.name}' uploaded",
                    is_system_message=True
                )
                
                return Response(ProjectFileSerializer(project_file).data, status=status.HTTP_201_CREATED)
                
            except Project.DoesNotExist:
                return Response({'error': 'Project not found'}, status=status.HTTP_404_NOT_FOUND)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChatRoomViewSet(viewsets.ModelViewSet):
    """Chat room management"""
    serializer_class = ChatRoomSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['room_type', 'is_active']
    ordering_fields = ['created_at', 'updated_at']
    
    def get_queryset(self):
        """Filter chat rooms based on user role and participation"""
        user = self.request.user
        return ChatRoom.objects.filter(
            participants=user,
            is_active=True
        ).distinct()
    
    def perform_create(self, serializer):
        """Create chat room with current user as creator and participant"""
        chat_room = serializer.save(created_by=self.request.user)
        chat_room.participants.add(self.request.user)
    
    @action(detail=False, methods=['post'])
    def create_direct_message(self, request):
        """Create or get existing direct message room with another user"""
        other_user_id = request.data.get('other_user_id')
        if not other_user_id:
            return Response({'error': 'other_user_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            other_user = User.objects.get(id=other_user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Check if direct message room already exists
        existing_room = ChatRoom.objects.filter(
            room_type='direct',
            participants=self.request.user
        ).filter(participants=other_user).first()
        
        if existing_room:
            serializer = self.get_serializer(existing_room)
            return Response(serializer.data)
        
        # Create new direct message room
        chat_room = ChatRoom.objects.create(
            room_type='direct',
            created_by=self.request.user
        )
        chat_room.participants.add(self.request.user, other_user)
        
        serializer = self.get_serializer(chat_room)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def create_support_room(self, request):
        """Create support chat room for clients"""
        if self.request.user.role != 'client':
            return Response({'error': 'Only clients can create support rooms'}, status=status.HTTP_403_FORBIDDEN)
        
        # Check if support room already exists
        existing_room = ChatRoom.objects.filter(
            room_type='support',
            participants=self.request.user
        ).first()
        
        if existing_room:
            serializer = self.get_serializer(existing_room)
            return Response(serializer.data)
        
        # Create new support room
        chat_room = ChatRoom.objects.create(
            room_type='support',
            name=f"Support Chat - {self.request.user.email}",
            created_by=self.request.user
        )
        chat_room.participants.add(self.request.user)
        
        # Add support team members (admins and creatives)
        support_users = User.objects.filter(role__in=['admin', 'creative'])
        chat_room.participants.add(*support_users)
        
        serializer = self.get_serializer(chat_room)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['get'])
    def client_rooms(self, request):
        """Get all client chat rooms (for admins/creatives)"""
        if request.user.role not in ['admin', 'creative']:
            return Response({'error': 'Access denied'}, status=status.HTTP_403_FORBIDDEN)
        
        # Get all support rooms and direct message rooms with clients
        rooms = ChatRoom.objects.filter(
            room_type__in=['support', 'direct'],
            participants__role='client'
        ).distinct()
        
        serializer = self.get_serializer(rooms, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def client_room(self, request, client_id=None):
        """Get specific client's chat room (for admins/creatives)"""
        if request.user.role not in ['admin', 'creative']:
            return Response({'error': 'Access denied'}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            client = User.objects.get(id=client_id, role='client')
        except User.DoesNotExist:
            return Response({'error': 'Client not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Get or create support room for this client
        room = ChatRoom.objects.filter(
            room_type='support',
            participants=client
        ).first()
        
        if not room:
            # Create support room
            room = ChatRoom.objects.create(
                room_type='support',
                name=f"Support Chat - {client.email}",
                created_by=client
            )
            room.participants.add(client)
            # Add current user to the room
            room.participants.add(request.user)
        
        serializer = self.get_serializer(room)
        return Response(serializer.data)


class ChatMessageViewSet(viewsets.ModelViewSet):
    """Chat message management"""
    serializer_class = ChatMessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['chat_room', 'sender', 'message_type', 'is_system_message']
    ordering_fields = ['created_at']
    
    def get_queryset(self):
        """Filter messages based on user's chat room participation"""
        user = self.request.user
        return ChatMessage.objects.filter(
            chat_room__participants=user
        ).distinct()
    
    def perform_create(self, serializer):
        """Create message with current user as sender"""
        serializer.save(sender=self.request.user)
    
    @action(detail=False, methods=['post'])
    def send_message(self, request):
        """Send a message to a chat room"""
        chat_room_id = request.data.get('chat_room_id')
        message_text = request.data.get('message')
        
        if not chat_room_id or not message_text:
            return Response({
                'error': 'chat_room_id and message are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            chat_room = ChatRoom.objects.get(id=chat_room_id, participants=request.user)
        except ChatRoom.DoesNotExist:
            return Response({'error': 'Chat room not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Create message
        message = ChatMessage.objects.create(
            chat_room=chat_room,
            sender=request.user,
            message=message_text,
            message_type=request.data.get('message_type', 'text'),
            attachments=request.data.get('attachments', [])
        )
        
        # Mark as read by sender
        message.mark_as_read(request.user)
        
        serializer = self.get_serializer(message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark message as read"""
        message = self.get_object()
        message.mark_as_read(request.user)
        return Response({'status': 'marked as read'})
    
    @action(detail=False, methods=['get'])
    def history(self, request, user_id=None):
        """Get chat history with a specific user"""
        if not user_id:
            return Response({'error': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            other_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Find direct message room with this user
        chat_room = ChatRoom.objects.filter(
            room_type='direct',
            participants=request.user
        ).filter(participants=other_user).first()
        
        if not chat_room:
            return Response({'messages': []})
        
        messages = self.get_queryset().filter(chat_room=chat_room)
        serializer = self.get_serializer(messages, many=True)
        
        # Mark messages as read
        messages.exclude(sender=request.user).update(read_by=request.user)
        
        return Response({'messages': serializer.data})


