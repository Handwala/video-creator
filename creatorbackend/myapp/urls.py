from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'auth', views.AuthViewSet, basename='auth')
router.register(r'users', views.UserViewSet, basename='user')
router.register(r'plans', views.PlanViewSet, basename='plan')
router.register(r'service-packages', views.ServicePackageViewSet, basename='service-package')
router.register(r'projects', views.ProjectViewSet, basename='project')
router.register(r'project-files', views.ProjectFileViewSet, basename='project-file')
router.register(r'project-messages', views.ProjectMessageViewSet, basename='project-message')
router.register(r'dashboard', views.DashboardViewSet, basename='dashboard')
router.register(r'file-upload', views.FileUploadViewSet, basename='file-upload')
router.register(r'chat-rooms', views.ChatRoomViewSet, basename='chat-room')
router.register(r'chat-messages', views.ChatMessageViewSet, basename='chat-message')

urlpatterns = [
    path('api/', include(router.urls)),
]
