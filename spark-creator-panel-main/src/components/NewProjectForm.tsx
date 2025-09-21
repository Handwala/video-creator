import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronLeft, ChevronRight, CheckCircle, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { API_ENDPOINTS } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const NewProjectForm = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    contactEmail: '',
    projectType: '',
    timeline: '',
    description: '',
    targetAudience: '',
    brandGuidelines: false,
    socialMediaAssets: false,
    additionalServices: [],
    inspiration: '',
    technicalRequirements: ''
  });

  const totalSteps = 4;

  const steps = [
    { id: 1, title: 'Business Info', description: 'Tell us about your business' },
    { id: 2, title: 'Project Details', description: 'Define your project scope' },
    { id: 3, title: 'Requirements', description: 'Specify your needs' },
    { id: 4, title: 'Review', description: 'Review and submit' }
  ];

  const projectTypes = [
    { value: 'brand-management', label: 'Brand Management', description: 'Logo, branding, identity design' },
    { value: 'video-production', label: 'Video Production', description: 'Commercial videos, explainers, social content' },
    { value: 'creative-ideas', label: 'Creative Ideas', description: 'Campaign concepts, creative strategy' },
    { value: 'full-campaign', label: 'Full Campaign', description: 'End-to-end marketing campaign' }
  ];

  // No payment packages needed - projects are free

  const timelineOptions = [
    { value: '1-week', label: '1 Week', description: 'Rush delivery' },
    { value: '2-weeks', label: '2 Weeks', description: 'Standard delivery' },
    { value: '1-month', label: '1 Month', description: 'Comprehensive project' },
    { value: 'flexible', label: 'Flexible', description: 'No strict deadline' }
  ];

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      toast.error('Please log in to create a project');
      navigate('/login');
      return;
    }

    // Validate required fields
    if (!formData.businessName || !formData.contactEmail || !formData.projectType || !formData.timeline || !formData.description) {
      toast.error('Please fill in all required fields');
      return;
    }

    // Prevent multiple submissions
    if (isSubmitting) {
      return;
    }

    try {
      setIsSubmitting(true);
      // First, get the Basic plan ID
      const plansResponse = await fetch(API_ENDPOINTS.PLANS, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
      });
      
      let basicPlanId = null;
      if (plansResponse.ok) {
        const response = await plansResponse.json();
        // Handle paginated response from DRF
        const plans = response.results || response;
        const basicPlan = plans.find((plan: any) => plan.name === 'basic');
        if (basicPlan) {
          basicPlanId = basicPlan.id;
        }
      }

      if (!basicPlanId) {
        toast.error('Basic plan not found. Please contact support.');
        return;
      }

      // No service package needed for free projects

      // Create project in backend first
      const projectData = {
        title: `${formData.businessName} - ${formData.projectType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}`,
        project_type: formData.projectType,
        timeline_days: formData.timeline === '1-week' ? 7 : formData.timeline === '2-weeks' ? 14 : formData.timeline === '1-month' ? 30 : 14,
        deadline: new Date(Date.now() + (formData.timeline === '1-week' ? 7 : formData.timeline === '2-weeks' ? 14 : formData.timeline === '1-month' ? 30 : 14) * 24 * 60 * 60 * 1000).toISOString(),
        description: formData.description,
        target_audience: formData.targetAudience,
        brand_guidelines: formData.brandGuidelines,
        social_media_assets: formData.socialMediaAssets,
        video_content: false, // Not available in Basic plan
        print_materials: false, // Not available in Basic plan
        additional_services: [], // Empty array for Basic plan
        inspiration: formData.inspiration,
        technical_requirements: formData.technicalRequirements,
        service_package: null,
        plan_id: basicPlanId // Add the required plan_id
      };

      const response = await fetch(API_ENDPOINTS.PROJECTS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
        body: JSON.stringify(projectData),
      });

      if (response.ok) {
        const createdProject = await response.json();
        console.log('Project created successfully:', createdProject);
        toast.success('Project created successfully! Redirecting to dashboard...');
        
        // Small delay to show the success message
        setTimeout(() => {
          // Navigate to dashboard instead of payment
          navigate('/dashboard', {
            state: { 
              formData,
              projectId: createdProject.id,
              project: createdProject
            }
          });
        }, 1500);
      } else {
        const errorText = await response.text();
        console.error('Project creation failed:', response.status, errorText);
        toast.error('Failed to create project. Please try again.');
      }
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('Failed to create project. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <Label htmlFor="businessName">Business Name *</Label>
              <Input
                id="businessName"
                value={formData.businessName}
                onChange={(e) => handleInputChange('businessName', e.target.value)}
                placeholder="Enter your business name"
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="contactEmail">Contact Email *</Label>
              <Input
                id="contactEmail"
                type="email"
                value={formData.contactEmail}
                onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                placeholder="your@email.com"
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="targetAudience">Target Audience</Label>
              <Textarea
                id="targetAudience"
                value={formData.targetAudience}
                onChange={(e) => handleInputChange('targetAudience', e.target.value)}
                placeholder="Describe your target audience, demographics, and customer personas..."
                className="mt-2"
                rows={4}
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-base font-semibold">Project Type *</Label>
              <RadioGroup
                value={formData.projectType}
                onValueChange={(value) => handleInputChange('projectType', value)}
                className="mt-4"
              >
                {projectTypes.map((type) => (
                  <div key={type.value} className="flex items-start space-x-3 p-4 rounded-xl border border-border hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value={type.value} id={type.value} className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor={type.value} className="font-medium cursor-pointer">
                        {type.label}
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">{type.description}</p>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>


            <div>
              <Label className="text-base font-semibold">Timeline *</Label>
              <RadioGroup
                value={formData.timeline}
                onValueChange={(value) => handleInputChange('timeline', value)}
                className="mt-4"
              >
                {timelineOptions.map((timeline) => (
                  <div key={timeline.value} className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value={timeline.value} id={timeline.value} className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor={timeline.value} className="font-medium cursor-pointer">
                        {timeline.label}
                      </Label>
                      <p className="text-sm text-muted-foreground">{timeline.description}</p>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-base font-semibold">Additional Services</Label>
              <div className="mt-4 space-y-3">
                {[
                  { id: 'brandGuidelines', label: 'Brand Guidelines Document', description: 'Comprehensive brand style guide' },
                  { id: 'socialMediaAssets', label: 'Social Media Assets', description: 'Templates and content for social platforms' }
                ].map((service) => (
                  <div key={service.id} className="flex items-start space-x-3 p-3 rounded-lg border border-border">
                    <Checkbox
                      id={service.id}
                      checked={formData[service.id as keyof typeof formData] as boolean}
                      onCheckedChange={(checked) => handleInputChange(service.id, checked)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor={service.id} className="font-medium cursor-pointer">
                        {service.label}
                      </Label>
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="description">Project Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Provide a detailed description of your project goals, vision, and any specific requirements..."
                className="mt-2"
                rows={5}
              />
            </div>

            <div>
              <Label htmlFor="inspiration">Inspiration & References</Label>
              <Textarea
                id="inspiration"
                value={formData.inspiration}
                onChange={(e) => handleInputChange('inspiration', e.target.value)}
                placeholder="Share any inspiration, competitor examples, or reference materials that guide your vision..."
                className="mt-2"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="technicalRequirements">Technical Requirements</Label>
              <Textarea
                id="technicalRequirements"
                value={formData.technicalRequirements}
                onChange={(e) => handleInputChange('technicalRequirements', e.target.value)}
                placeholder="Any technical specifications, file formats, dimensions, or platform requirements..."
                className="mt-2"
                rows={3}
              />
            </div>

            <div className="p-4 bg-muted/50 rounded-xl border border-dashed border-border">
              <div className="text-center">
                <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm font-medium">Upload Reference Files</p>
                <p className="text-xs text-muted-foreground">Drag & drop files here or click to browse</p>
                <Button variant="outline" size="sm" className="mt-2">
                  Choose Files
                </Button>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-muted/50 p-6 rounded-xl">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <CheckCircle className="h-5 w-5 text-success mr-2" />
                Review Your Project Request
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-2">Business Information</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Business:</span> {formData.businessName}</p>
                    <p><span className="text-muted-foreground">Email:</span> {formData.contactEmail}</p>
                    <p><span className="text-muted-foreground">Target Audience:</span> {formData.targetAudience || 'Not specified'}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Project Details</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Type:</span> {projectTypes.find(t => t.value === formData.projectType)?.label}</p>
                    <p><span className="text-muted-foreground">Timeline:</span> {timelineOptions.find(t => t.value === formData.timeline)?.label}</p>
                  </div>
                </div>
              </div>
              
              {formData.description && (
                <div className="mt-6">
                  <h4 className="font-medium mb-2">Project Description</h4>
                  <p className="text-sm text-muted-foreground">{formData.description}</p>
                </div>
              )}

              <div className="mt-6">
                <h4 className="font-medium mb-2">Additional Services</h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(formData).filter(([key, value]) => 
                    ['brandGuidelines', 'socialMediaAssets'].includes(key) && value
                  ).map(([key]) => (
                    <span key={key} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                      {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl border border-primary/20">
              <h4 className="font-semibold mb-2 text-primary">Next Steps</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 text-success mr-2 mt-0.5 flex-shrink-0" />
                  We'll review your request within 24 hours
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 text-success mr-2 mt-0.5 flex-shrink-0" />
                  Our team will schedule a consultation call to discuss details
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 text-success mr-2 mt-0.5 flex-shrink-0" />
                  Receive a detailed project proposal and timeline
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 text-success mr-2 mt-0.5 flex-shrink-0" />
                  Project kickoff once approved
                </li>
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">New Project Request</h1>
        <p className="text-muted-foreground">
          Let's bring your creative vision to life. Fill out the details below to get started.
        </p>
      </div>

      {/* Progress Steps */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center">
                  <div className={cn(
                    "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300",
                    step.id <= currentStep
                      ? "bg-primary border-primary text-primary-foreground"
                      : "bg-background border-muted-foreground text-muted-foreground"
                  )}>
                    {step.id < currentStep ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-semibold">{step.id}</span>
                    )}
                  </div>
                  <div className="ml-3 hidden md:block">
                    <p className={cn(
                      "text-sm font-medium",
                      step.id <= currentStep ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {step.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{step.description}</p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    "w-12 md:w-24 h-0.5 mx-4 transition-all duration-300",
                    step.id < currentStep ? "bg-primary" : "bg-muted"
                  )} />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Form Content */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[currentStep - 1].title}</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {renderStep()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={prevStep}
          disabled={currentStep === 1}
          className="flex items-center"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>
        
        {currentStep < totalSteps ? (
          <Button onClick={nextStep} className="flex items-center">
            Next
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            className="bg-success hover:bg-success/90"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating Project...
              </>
            ) : (
              <>
                Create Project
                <CheckCircle className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default NewProjectForm;