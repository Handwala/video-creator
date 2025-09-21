import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  Eye, 
  Calendar, 
  CheckCircle, 
  FileText, 
  Image, 
  Video,
  Archive,
  Loader2
} from 'lucide-react';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface Project {
  id: string;
  title: string;
  project_type: string;
  project_type_display: string;
  status: string;
  status_display: string;
  plan_display_name: string;
  description: string;
  deadline: string;
  delivered_at: string;
  files: ProjectFile[];
  assigned_creative?: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface ProjectFile {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  mime_type: string;
  file_url: string;
  created_at: string;
}

const DeliveredProjects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    fetchDeliveredProjects();
  }, []);

  const fetchDeliveredProjects = async () => {
    try {
      setLoading(true);
      const response = await apiService.getProjects();
      if (response.data) {
        const projectsData = (response.data as any).results || response.data;
        // Filter for delivered projects
        const deliveredProjects = projectsData.filter((project: Project) => 
          project.status === 'delivered'
        );
        setProjects(deliveredProjects);
      }
    } catch (error) {
      console.error('Error fetching delivered projects:', error);
      toast.error('Failed to load delivered projects');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (file: ProjectFile) => {
    try {
      setDownloading(file.id);
      
      // Create a temporary link to download the file
      const link = document.createElement('a');
      link.href = file.file_url;
      link.download = file.filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success(`Downloading ${file.filename}`);
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error('Failed to download file');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadAll = async (project: Project) => {
    try {
      setDownloading(project.id);
      
      // Download all files in the project
      for (const file of project.files) {
        if (file.file_type === 'deliverable') {
          const link = document.createElement('a');
          link.href = file.file_url;
          link.download = file.filename;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          // Small delay between downloads
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      toast.success(`Downloading all files for ${project.title}`);
    } catch (error) {
      console.error('Error downloading all files:', error);
      toast.error('Failed to download files');
    } finally {
      setDownloading(null);
    }
  };

  const getFileIcon = (fileType: string, mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (mimeType.startsWith('video/')) return <Video className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading delivered projects...</p>
        </CardContent>
      </Card>
    );
  }

  if (projects.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Archive className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">No Delivered Projects</h3>
          <p className="text-muted-foreground">
            Your completed projects will appear here once they're delivered.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Delivered Projects</h2>
          <p className="text-muted-foreground">
            Your completed projects are ready for download
          </p>
        </div>
        <Badge variant="secondary" className="text-sm">
          {projects.length} project{projects.length !== 1 ? 's' : ''} delivered
        </Badge>
      </div>

      <div className="grid gap-6">
        {projects.map((project) => (
          <Card key={project.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-xl">{project.title}</CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {project.plan_display_name}
                    </Badge>
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Delivered
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{project.project_type_display}</span>
                    <span>•</span>
                    <span>Delivered {formatDate(project.delivered_at || project.deadline)}</span>
                    {project.assigned_creative && (
                      <>
                        <span>•</span>
                        <span>By {project.assigned_creative.full_name}</span>
                      </>
                    )}
                  </div>
                </div>
                <Button
                  onClick={() => handleDownloadAll(project)}
                  disabled={downloading === project.id}
                  className="flex items-center gap-2"
                >
                  {downloading === project.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download All
                </Button>
              </div>
            </CardHeader>
            
            <CardContent>
              <p className="text-muted-foreground mb-4">{project.description}</p>
              
              {project.files && project.files.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-gray-700">Project Files</h4>
                  <div className="space-y-2">
                    {project.files
                      .filter(file => file.file_type === 'deliverable')
                      .map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {getFileIcon(file.file_type, file.mime_type)}
                            <div>
                              <p className="font-medium text-sm">{file.filename}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatFileSize(file.file_size)} • {file.file_type}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadFile(file)}
                            disabled={downloading === file.id}
                          >
                            {downloading === file.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No deliverable files available</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default DeliveredProjects;
