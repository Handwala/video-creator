import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Download, 
  X, 
  ArrowRight,
  Package
} from 'lucide-react';
import { apiService } from '@/lib/api';
import { useNavigate } from 'react-router-dom';

interface DeliveryNotificationProps {
  onDismiss?: () => void;
}

const DeliveryNotification: React.FC<DeliveryNotificationProps> = ({ onDismiss }) => {
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDeliveredCount();
  }, []);

  const fetchDeliveredCount = async () => {
    try {
      setLoading(true);
      const response = await apiService.getProjects();
      if (response.data) {
        const projectsData = (response.data as any).results || response.data;
        const deliveredProjects = projectsData.filter((project: any) => 
          project.status === 'delivered'
        );
        setDeliveredCount(deliveredProjects.length);
      }
    } catch (error) {
      console.error('Error fetching delivered projects count:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null;
  }

  if (deliveredCount === 0) {
    return null;
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <Package className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <h3 className="font-medium text-green-900">
                {deliveredCount} Project{deliveredCount !== 1 ? 's' : ''} Ready for Download
              </h3>
              <p className="text-sm text-green-700">
                Your completed projects are waiting in the delivered section
              </p>
            </div>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              {deliveredCount} new
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate('/dashboard/delivered')}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Download className="h-4 w-4 mr-1" />
              View Delivered
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
            {onDismiss && (
              <Button
                onClick={onDismiss}
                variant="ghost"
                size="sm"
                className="text-green-600 hover:text-green-700"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DeliveryNotification;
