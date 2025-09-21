import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Save, Loader2, Edit3 } from 'lucide-react';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface ProjectStatusUpdateProps {
  project: any;
  onUpdate: () => void;
  canEdit?: boolean;
}

const ProjectStatusUpdate: React.FC<ProjectStatusUpdateProps> = ({ 
  project, 
  onUpdate, 
  canEdit = false 
}) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState({
    status: project.status,
    progress: project.progress,
    assigned_creative: project.assigned_creative?.id || ''
  });

  const handleSave = async () => {
    try {
      setSaving(true);
      await apiService.updateProjectStatus(project.id, statusUpdate);
      toast.success('Project status updated successfully');
      setEditing(false);
      onUpdate();
    } catch (error) {
      console.error('Error updating project status:', error);
      toast.error('Failed to update project status');
    } finally {
      setSaving(false);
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

  if (!canEdit) {
    return (
      <div className="flex items-center space-x-2">
        <Badge className={getStatusColor(project.status)}>
          {project.status_display}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {project.progress}%
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {editing ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Update Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="status" className="text-xs">Status</Label>
              <Select
                value={statusUpdate.status}
                onValueChange={(value) => setStatusUpdate(prev => ({
                  ...prev,
                  status: value
                }))}
              >
                <SelectTrigger className="h-8">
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

            <div>
              <Label htmlFor="progress" className="text-xs">Progress (%)</Label>
              <Input
                id="progress"
                type="number"
                min="0"
                max="100"
                value={statusUpdate.progress}
                onChange={(e) => setStatusUpdate(prev => ({
                  ...prev,
                  progress: parseInt(e.target.value) || 0
                }))}
                className="h-8"
              />
            </div>

            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="flex-1"
              >
                {saving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Save className="h-3 w-3" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Badge className={getStatusColor(project.status)}>
              {project.status_display}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {project.progress}%
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEditing(true)}
            className="h-6 w-6 p-0"
          >
            <Edit3 className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProjectStatusUpdate;
