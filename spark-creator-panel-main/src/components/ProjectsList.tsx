import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Eye, Search, Filter, Calendar, DollarSign, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';
import ProjectStatusSummary from './ProjectStatusSummary';

interface Project {
  id: string;
  title: string;
  project_type: string;
  status: string;
  deadline: string;
  progress: number;
  description: string;
  created_at: string;
  client: {
    id: string;
    email: string;
    username: string;
    first_name: string;
    last_name: string;
    full_name: string;
    role: string;
    role_display: string;
    business_name?: string;
    phone?: string;
    avatar?: string;
    bio?: string;
    is_verified: boolean;
    created_at: string;
    updated_at: string;
  };
  assigned_creative?: any;
  plan?: any;
  plan_display_name: string;
  project_type_display: string;
  status_display: string;
  timeline_days: number;
  target_audience?: string;
  brand_guidelines: boolean;
  social_media_assets: boolean;
  video_content: boolean;
  print_materials: boolean;
  additional_services: any[];
  inspiration?: string;
  technical_requirements?: string;
  service_package?: any;
  revision_count: number;
  file_upload_count: number;
  available_features: any[];
  can_add_revision: boolean;
  can_upload_file: boolean;
  updated_at: string;
  files: any[];
  messages: any[];
  days_remaining: number;
  is_overdue: boolean;
}

const ProjectsList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      console.log('Fetching projects...');
      const response = await apiService.getProjects();
      console.log('Projects response:', response);
      console.log('Response has data?', !!response.data);
      console.log('Response data type:', typeof response.data);
      console.log('Response data keys:', response.data ? Object.keys(response.data) : 'no data');
      
      if (response.data) {
        // Handle paginated response - projects are in the 'results' array
        const projectsData = (response.data as any).results || response.data;
        console.log('Projects data extracted:', projectsData);
        console.log('Projects data length:', Array.isArray(projectsData) ? projectsData.length : 'not an array');
        console.log('Setting projects with data:', projectsData);
        setProjects(projectsData);
      } else {
        console.log('No projects data in response:', response);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.client.business_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.client.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || project.status.toLowerCase().replace(' ', '-') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Debug logging
  console.log('Current projects state:', projects);
  console.log('Projects length:', projects.length);
  console.log('Filtered projects:', filteredProjects);
  console.log('Filtered projects length:', filteredProjects.length);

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
    if (progress >= 90) return 'bg-success';
    if (progress >= 60) return 'bg-primary';
    if (progress >= 30) return 'bg-warning';
    return 'bg-muted-foreground';
  };

  const canDeleteProject = (project: Project) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'creative') {
      return !!project.assigned_creative && project.assigned_creative.id === user.id;
    }
    return false;
  };

  const handleDelete = async (project: Project) => {
    const confirmed = window.confirm(`Delete project "${project.title}"? This cannot be undone.`);
    if (!confirmed) return;
    try {
      const res = await apiService.deleteProject(project.id);
      // For DELETE requests, success means no error
      if (!res.error) {
        setProjects(prev => prev.filter(p => p.id !== project.id));
        toast.success('Project deleted');
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      console.error('Failed to delete project:', err);
      toast.error('Failed to delete project');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Projects</h1>
        <p className="text-muted-foreground">
          Manage and track all your creative projects in one place.
        </p>
      </div>

      {/* Status Summary */}
      {projects.length > 0 && (
        <ProjectStatusSummary projects={projects} />
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search projects or clients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="reviewing">Reviewing</SelectItem>
                <SelectItem value="revision">Revision</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Projects Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading projects...</span>
        </div>
      ) : (
        <div className="grid gap-6">
          {filteredProjects.map((project, index) => (
            <Card 
              key={project.id} 
              className="card-feature animate-fade-in hover:shadow-large transition-all duration-300"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-xl">{project.title}</CardTitle>
                      {project.plan_display_name && (
                        <Badge variant="secondary" className="text-xs">
                          {project.plan_display_name}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Client: {project.client.business_name || project.client.full_name || project.client.email}</span>
                      <span>•</span>
                      <span>{project.project_type_display}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusColor(project.status)}>
                      {project.status_display}
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    {canDeleteProject(project) && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(project)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">{project.description}</p>
                
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <div className="w-full bg-border rounded-full h-2">
                    <div 
                      className={cn("rounded-full h-2 transition-all duration-500", getProgressColor(project.progress))}
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {/* Project Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Deadline</p>
                      <p className="font-medium">{new Date(project.deadline).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Created</p>
                      <p className="font-medium">{new Date(project.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredProjects.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="text-muted-foreground mb-4">
              <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No projects found</h3>
              <p>Try adjusting your search or filter criteria.</p>
            </div>
            <Button variant="outline" onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
            }}>
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProjectsList;