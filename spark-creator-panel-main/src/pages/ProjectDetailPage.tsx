import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  Clock, 
  FileText, 
  MessageSquare, 
  Upload, 
  Save, 
  Edit3,
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye,
  Download,
  Image,
  Video
} from 'lucide-react';
import { apiService } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import ProjectFileUpload from '@/components/ProjectFileUpload';

interface ProjectDetailPageProps {}

const ProjectDetailPage: React.FC<ProjectDetailPageProps> = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Status update state
  const [statusUpdate, setStatusUpdate] = useState({
    status: '',
    progress: 0,
    assigned_creative: ''
  });

  useEffect(() => {
    if (id) {
      fetchProject();
    }
  }, [id]);

  // Load creatives for admin assignment
  useEffect(() => {
    const loadCreatives = async () => {
      try {
        const res = await apiService.getCreatives();
        if (res.data) {
          setProject((prev: any) => ({
            ...prev,
            available_creatives: Array.isArray(res.data) ? res.data : [],
          }));
        }
      } catch (e) {
        console.error('Failed to load creatives', e);
      }
    };
    if (user?.role === 'admin') {
      loadCreatives();
    }
  }, [user?.role]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      const response = await apiService.getProject(id!);
      if (response.data) {
        setProject(response.data);
        setStatusUpdate({
          status: response.data.status,
          progress: response.data.progress,
          assigned_creative: response.data.assigned_creative?.id || ''
        });
      }
    } catch (error) {
      console.error('Error fetching project:', error);
      toast.error('Failed to load project');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!project || !id) return;

    try {
      setSaving(true);
      const response = await apiService.updateProjectStatus(id, statusUpdate);
      if (response.data) {
        setProject(response.data);
        toast.success('Project status updated successfully');
        setEditing(false);
      }
    } catch (error) {
      console.error('Error updating project status:', error);
      toast.error('Failed to update project status');
    } finally {
      setSaving(false);
    }
  };

  const handleSendMessage = async () => {
    if (!project || !id || !newMessage.trim()) return;

    try {
      setSendingMessage(true);
      const response = await apiService.addProjectMessage(id, {
        message: newMessage.trim()
      });
      if (response.data) {
        setNewMessage('');
        toast.success('Message sent successfully');
        // Refresh project to get updated messages
        fetchProject();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'reviewing':
        return 'bg-yellow-100 text-yellow-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'submitted':
        return 'bg-purple-100 text-purple-800';
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'revision':
        return 'bg-orange-100 text-orange-800';
      case 'archived':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 90) return 'bg-green-500';
    if (progress >= 60) return 'bg-blue-500';
    if (progress >= 30) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading project...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-2">Project Not Found</h2>
          <p className="text-muted-foreground mb-4">The project you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  const canEdit = user?.role === 'admin' || user?.role === 'creative';
  const canDelete = user?.role === 'admin' || (user?.role === 'creative' && project.assigned_creative && project.assigned_creative.id === user.id);

  const handleDelete = async () => {
    if (!id) return;
    const confirmed = window.confirm('Delete this project? This cannot be undone.');
    if (!confirmed) return;
    try {
      const res = await apiService.deleteProject(id);
      if (!res.error) {
        toast.success('Project deleted');
        navigate('/dashboard');
      } else {
        toast.error(res.error);
      }
    } catch (e) {
      console.error('Failed to delete project:', e);
      toast.error('Failed to delete project');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="flex items-center"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Projects
              </Button>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
                  {project.plan_display_name && (
                    <Badge variant="secondary" className="text-sm">
                      {project.plan_display_name}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-4 mt-2">
                  <Badge className={getStatusColor(project.status)}>
                    {project.status_display}
                  </Badge>
                  <span className="text-sm text-gray-500">
                    Created {formatDate(project.created_at)}
                  </span>
                  {canDelete && (
                    <Button variant="destructive" size="sm" onClick={handleDelete}>
                      Delete Project
                    </Button>
                  )}
                </div>
              </div>
            </div>
            {canEdit && (
              <div className="flex items-center space-x-2">
                {editing ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setEditing(false)}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleStatusUpdate}
                      disabled={saving}
                      className="flex items-center"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Changes
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => setEditing(true)}
                    className="flex items-center"
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Edit Status
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Project Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Project Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Description</Label>
                  <p className="mt-1 text-gray-900">{project.description}</p>
                </div>
                
                {project.target_audience && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Target Audience</Label>
                    <p className="mt-1 text-gray-900">{project.target_audience}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Project Type</Label>
                    <p className="mt-1 text-gray-900">{project.project_type_display}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Timeline</Label>
                    <p className="mt-1 text-gray-900">{project.timeline_days} days</p>
                  </div>
                </div>

                {/* Progress Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium text-gray-700">Progress</Label>
                    <span className="text-sm font-medium text-gray-900">{project.progress}%</span>
                  </div>
                  {editing ? (
                    <div className="space-y-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={statusUpdate.progress}
                        onChange={(e) => setStatusUpdate(prev => ({
                          ...prev,
                          progress: parseInt(e.target.value) || 0
                        }))}
                        className="w-24"
                      />
                      <Progress 
                        value={statusUpdate.progress} 
                        className="h-2"
                      />
                    </div>
                  ) : (
                    <Progress 
                      value={project.progress} 
                      className="h-2"
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Status Management */}
            {editing && (
              <Card>
                <CardHeader>
                  <CardTitle>Status Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={statusUpdate.status}
                      onValueChange={(value) => setStatusUpdate(prev => ({
                        ...prev,
                        status: value
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="submitted">Submitted</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="reviewing">Reviewing</SelectItem>
                        <SelectItem value="revision">Revision</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {user?.role === 'admin' && (
                    <div>
                      <Label htmlFor="assigned_creative">Assigned Creative</Label>
                      <Select
                        value={statusUpdate.assigned_creative}
                        onValueChange={(value) => setStatusUpdate(prev => ({
                          ...prev,
                          assigned_creative: value
                        }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select creative" />
                        </SelectTrigger>
                        <SelectContent>
                          {/* Options loaded below */}
                          {Array.isArray(project.available_creatives) ? project.available_creatives.map((u: any) => (
                            <SelectItem key={u.id} value={u.id}>{u.full_name || u.username || u.email}</SelectItem>
                          )) : (
                            <SelectItem value="loading" disabled>Loading creatives...</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Messages */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2" />
                  Messages
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Send Message */}
                  <div className="flex space-x-2">
                    <Textarea
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="flex-1"
                      rows={3}
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || sendingMessage}
                      className="self-end"
                    >
                      {sendingMessage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageSquare className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  {/* Messages List */}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {project.messages && project.messages.length > 0 ? (
                      project.messages.map((message: any) => (
                        <div
                          key={message.id}
                          className={cn(
                            "p-3 rounded-lg",
                            message.sender.id === user?.id
                              ? "bg-blue-50 ml-8"
                              : "bg-gray-50 mr-8"
                          )}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="font-medium text-sm">
                                  {message.sender.full_name || message.sender.username}
                                </span>
                                {message.is_system_message && (
                                  <Badge variant="secondary" className="text-xs">
                                    System
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-700">{message.message}</p>
                            </div>
                            <span className="text-xs text-gray-500">
                              {formatDateTime(message.created_at)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No messages yet</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Project Info */}
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Deadline</p>
                    <p className="text-sm text-gray-900">{formatDate(project.deadline)}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <User className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Client</p>
                    <p className="text-sm text-gray-900">
                      {project.client.business_name || project.client.full_name || project.client.email}
                    </p>
                  </div>
                </div>

                {project.assigned_creative && (
                  <div className="flex items-center space-x-3">
                    <User className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Assigned Creative</p>
                      <p className="text-sm text-gray-900">
                        {project.assigned_creative.full_name || project.assigned_creative.username}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-3">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Days Remaining</p>
                    <p className={cn(
                      "text-sm font-medium",
                      project.days_remaining < 0 ? "text-red-600" : 
                      project.days_remaining < 3 ? "text-yellow-600" : "text-gray-900"
                    )}>
                      {project.days_remaining < 0 ? `${Math.abs(project.days_remaining)} days overdue` : 
                       `${project.days_remaining} days left`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            <Card>
              <CardHeader>
                <CardTitle>Project Features</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {project.brand_guidelines && (
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Brand Guidelines</span>
                    </div>
                  )}
                  {project.social_media_assets && (
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Social Media Assets</span>
                    </div>
                  )}
                  {project.video_content && (
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Video Content</span>
                    </div>
                  )}
                  {project.print_materials && (
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Print Materials</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Files */}
            <div className="space-y-4">
              {/* File Upload - Only show for creatives and admins */}
              {(user?.role === 'creative' || user?.role === 'admin') && (
                <ProjectFileUpload
                  projectId={project.id}
                  onFileUploaded={fetchProject}
                  canUpload={project.can_upload_file !== false}
                  maxFiles={project.plan?.max_file_uploads || 10}
                  currentFileCount={project.file_upload_count || 0}
                />
              )}

              {/* File List */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Project Files</span>
                    {project.files && project.files.length > 0 && (
                      <Badge variant="secondary">
                        {project.files.length} file{project.files.length !== 1 ? 's' : ''}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {project.files && project.files.length > 0 ? (
                    <div className="space-y-3">
                      {project.files.map((file: any) => (
                        <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-center space-x-3">
                            {file.mime_type?.startsWith('image/') ? (
                              <Image className="h-5 w-5 text-blue-500" />
                            ) : file.mime_type?.startsWith('video/') ? (
                              <Video className="h-5 w-5 text-purple-500" />
                            ) : (
                              <FileText className="h-5 w-5 text-gray-500" />
                            )}
                            <div>
                              <p className="text-sm font-medium">{file.filename}</p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Badge 
                                  variant="secondary" 
                                  className={file.file_type === 'deliverable' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                                >
                                  {file.file_type.replace('_', ' ')}
                                </Badge>
                                <span>{Math.round(file.file_size / 1024)} KB</span>
                                <span>•</span>
                                <span>{new Date(file.created_at).toLocaleDateString()}</span>
                              </div>
                              {file.description && (
                                <p className="text-xs text-muted-foreground mt-1">{file.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {file.is_approved && (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                if (file.file_url) {
                                  window.open(file.file_url, '_blank');
                                }
                              }}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">No files uploaded yet</p>
                      {(user?.role === 'creative' || user?.role === 'admin') && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Upload files using the form above
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailPage;
