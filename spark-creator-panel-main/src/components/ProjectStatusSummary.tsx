import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, AlertCircle, Archive } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProjectStatusSummaryProps {
  projects: any[];
}

const ProjectStatusSummary: React.FC<ProjectStatusSummaryProps> = ({ projects }) => {
  const getStatusCounts = () => {
    const counts = {
      draft: 0,
      submitted: 0,
      'in-progress': 0,
      reviewing: 0,
      revision: 0,
      delivered: 0,
      archived: 0
    };

    projects.forEach(project => {
      if (counts.hasOwnProperty(project.status)) {
        counts[project.status as keyof typeof counts]++;
      }
    });

    return counts;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in-progress':
      case 'reviewing':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'revision':
        return <AlertCircle className="h-4 w-4 text-orange-500" />;
      case 'archived':
        return <Archive className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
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

  const statusCounts = getStatusCounts();
  const totalProjects = projects.length;
  const completedProjects = statusCounts.delivered + statusCounts.archived;
  const inProgressProjects = statusCounts['in-progress'] + statusCounts.reviewing + statusCounts.revision;
  const completionRate = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;

  const statusLabels = {
    draft: 'Draft',
    submitted: 'Submitted',
    'in-progress': 'In Progress',
    reviewing: 'Reviewing',
    revision: 'Revision',
    delivered: 'Delivered',
    archived: 'Archived'
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Overall Stats */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalProjects}</div>
          <div className="text-xs text-muted-foreground">
            {completedProjects} completed
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{completionRate}%</div>
          <Progress value={completionRate} className="mt-2 h-2" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">In Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{inProgressProjects}</div>
          <div className="text-xs text-muted-foreground">
            Active projects
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Status Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(statusCounts).map(([status, count]) => (
              count > 0 && (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(status)}
                    <span className="text-xs text-muted-foreground">
                      {statusLabels[status as keyof typeof statusLabels]}
                    </span>
                  </div>
                  <Badge 
                    variant="secondary" 
                    className={cn("text-xs", getStatusColor(status))}
                  >
                    {count}
                  </Badge>
                </div>
              )
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectStatusSummary;
