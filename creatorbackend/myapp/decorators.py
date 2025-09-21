from functools import wraps
from rest_framework.response import Response
from rest_framework import status
from django.core.exceptions import ValidationError


def validate_plan_feature(feature_name):
    """
    Decorator to validate that a project's plan supports a specific feature.
    
    Usage:
    @validate_plan_feature('video_content')
    def my_view(self, request, pk=None):
        # This view will only work if the project's plan allows video_content
        pass
    """
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(self, request, pk=None, *args, **kwargs):
            # Get the project from the view
            if hasattr(self, 'get_object'):
                try:
                    project = self.get_object()
                    if not project.plan:
                        return Response({
                            'error': 'Project has no plan assigned'
                        }, status=status.HTTP_400_BAD_REQUEST)
                    
                    # Check if the plan supports the feature
                    feature_attr = f'allows_{feature_name}'
                    if not hasattr(project.plan, feature_attr):
                        return Response({
                            'error': f'Invalid feature: {feature_name}'
                        }, status=status.HTTP_400_BAD_REQUEST)
                    
                    if not getattr(project.plan, feature_attr):
                        return Response({
                            'error': f'{feature_name.replace("_", " ").title()} is not available in the {project.plan.display_name} plan'
                        }, status=status.HTTP_403_FORBIDDEN)
                    
                except Exception as e:
                    return Response({
                        'error': 'Failed to validate plan feature'
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            return view_func(self, request, pk=pk, *args, **kwargs)
        return wrapper
    return decorator


def validate_plan_limit(limit_name):
    """
    Decorator to validate that a project hasn't exceeded a plan limit.
    
    Usage:
    @validate_plan_limit('file_uploads')
    def upload_file(self, request, pk=None):
        # This view will check if the project can still upload files
        pass
    """
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(self, request, pk=None, *args, **kwargs):
            # Get the project from the view
            if hasattr(self, 'get_object'):
                try:
                    project = self.get_object()
                    if not project.plan:
                        return Response({
                            'error': 'Project has no plan assigned'
                        }, status=status.HTTP_400_BAD_REQUEST)
                    
                    # Check the specific limit
                    if limit_name == 'file_uploads':
                        if not project.can_upload_file():
                            return Response({
                                'error': f'Maximum file uploads ({project.plan.max_file_uploads}) reached for this plan'
                            }, status=status.HTTP_400_BAD_REQUEST)
                    
                    elif limit_name == 'revisions':
                        if not project.can_add_revision():
                            return Response({
                                'error': f'Maximum revision rounds ({project.plan.max_revision_rounds}) reached for this plan'
                            }, status=status.HTTP_400_BAD_REQUEST)
                    
                    else:
                        return Response({
                            'error': f'Invalid limit: {limit_name}'
                        }, status=status.HTTP_400_BAD_REQUEST)
                    
                except Exception as e:
                    return Response({
                        'error': 'Failed to validate plan limit'
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            return view_func(self, request, pk=pk, *args, **kwargs)
        return wrapper
    return decorator


def enforce_plan_isolation(view_func):
    """
    Decorator to ensure plan isolation - prevents cross-plan operations.
    
    Usage:
    @enforce_plan_isolation
    def my_view(self, request, pk=None):
        # This view will ensure plan isolation is maintained
        pass
    """
    @wraps(view_func)
    def wrapper(self, request, pk=None, *args, **kwargs):
        # Get the project from the view
        if hasattr(self, 'get_object'):
            try:
                project = self.get_object()
                if not project.plan:
                    return Response({
                        'error': 'Project has no plan assigned'
                    }, status=status.HTTP_400_BAD_REQUEST)
                
                # Ensure the plan cannot be changed in updates
                if request.method in ['PUT', 'PATCH'] and 'plan' in request.data:
                    return Response({
                        'error': 'Plan cannot be changed once assigned to a project'
                    }, status=status.HTTP_400_BAD_REQUEST)
                
            except Exception as e:
                return Response({
                    'error': 'Failed to enforce plan isolation'
                }, status=status.HTTP_400_BAD_REQUEST)
        
        return view_func(self, request, pk=pk, *args, **kwargs)
    return wrapper
