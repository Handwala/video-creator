import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Upload, 
  CheckCircle, 
  Download, 
  FileText, 
  Video, 
  Image,
  ArrowRight,
  Clock
} from 'lucide-react';

const DeliveryGuide: React.FC = () => {
  const steps = [
    {
      step: 1,
      title: "Upload Your Finished Work",
      description: "Go to the project detail page and use the file upload section to add your completed video, images, or other deliverables.",
      icon: Upload,
      color: "bg-blue-100 text-blue-800"
    },
    {
      step: 2,
      title: "Mark as 'Final Deliverable'",
      description: "Select 'Final Deliverable' as the file type so clients know these are the finished files ready for download.",
      icon: FileText,
      color: "bg-green-100 text-green-800"
    },
    {
      step: 3,
      title: "Update Project Status",
      description: "Change the project status to 'Delivered' to notify the client that their project is ready.",
      icon: CheckCircle,
      color: "bg-purple-100 text-purple-800"
    },
    {
      step: 4,
      title: "Client Downloads Files",
      description: "The client will receive a notification and can download all files from their 'Delivered Projects' section.",
      icon: Download,
      color: "bg-orange-100 text-orange-800"
    }
  ];

  const fileTypes = [
    { type: 'Final Deliverable', description: 'Completed videos, designs, or final work', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
    { type: 'Draft', description: 'Work-in-progress or preview versions', icon: FileText, color: 'bg-blue-100 text-blue-800' },
    { type: 'Reference Material', description: 'Inspiration, examples, or source materials', icon: Image, color: 'bg-gray-100 text-gray-800' },
    { type: 'Client Feedback', description: 'Client comments or revision requests', icon: Clock, color: 'bg-yellow-100 text-yellow-800' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">How to Deliver Projects to Clients</h2>
        <p className="text-muted-foreground">
          Follow these steps to upload finished work and deliver it to your clients.
        </p>
      </div>

      {/* Steps */}
      <div className="grid gap-4 md:grid-cols-2">
        {steps.map((step) => (
          <Card key={step.step} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  {step.step}
                </div>
                <CardTitle className="text-lg">{step.title}</CardTitle>
                <Badge className={step.color}>
                  <step.icon className="h-3 w-3 mr-1" />
                  Step {step.step}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{step.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* File Types Guide */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            File Types Explained
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {fileTypes.map((fileType) => (
              <div key={fileType.type} className="flex items-start gap-3 p-3 border rounded-lg">
                <Badge className={fileType.color}>
                  <fileType.icon className="h-3 w-3 mr-1" />
                  {fileType.type}
                </Badge>
                <div>
                  <p className="text-sm font-medium">{fileType.type}</p>
                  <p className="text-xs text-muted-foreground">{fileType.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-sm font-bold">
              💡
            </div>
            <div>
              <h4 className="font-medium text-blue-900 mb-1">Pro Tips</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Always upload final deliverables as "Final Deliverable" type</li>
                <li>• Add descriptions to help clients understand what each file contains</li>
                <li>• Check file sizes - large videos may take time to upload</li>
                <li>• Clients will get notified automatically when you mark the project as "Delivered"</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeliveryGuide;
