import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FolderOpen, 
  Plus, 
  CreditCard, 
  HelpCircle, 
  Menu, 
  X,
  Eye,
  Calendar,
  DollarSign,
  TrendingUp,
  LogOut,
  User,
  Settings,
  Activity,
  MessageSquare,
  CheckCircle,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useChat } from '@/contexts/ChatContext';
import { toast } from 'sonner';
import ChatPanel from './ChatPanel';
import DeliveryNotification from './DeliveryNotification';
import DeliveryGuide from './DeliveryGuide';

interface DashboardProps {
  children?: React.ReactNode;
}

const Dashboard = ({ children }: DashboardProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [showDeliveryNotification, setShowDeliveryNotification] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { unreadCount, setActiveChatRoom } = useChat();

  const navigation = [
    { name: 'Projects', href: '/dashboard', icon: FolderOpen },
    { name: 'New Request', href: '/dashboard/new-project', icon: Plus },
    // Show delivered projects only for clients
    ...(user?.role === 'client' ? [{ name: 'Delivered', href: '/dashboard/delivered', icon: CheckCircle }] : []),
    { name: user?.role === 'client' ? 'Support' : 'Messages', href: '/chat', icon: MessageSquare },
    { name: 'Help Center', href: '/dashboard/support', icon: HelpCircle },
    // Admin navigation - only show for admin users
    ...(user?.role === 'admin' ? [{ name: 'Admin Panel', href: '/admin', icon: Activity }] : []),
  ];

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(href);
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  // Real data will be fetched from API when needed
  const stats = [
    { name: 'Active Projects', value: '0', icon: FolderOpen, change: 'No data available' },
    { name: 'Completed', value: '0', icon: TrendingUp, change: 'No data available' },
    { name: 'Total Spent', value: '$0', icon: DollarSign, change: 'No data available' },
    { name: 'Next Deadline', value: 'N/A', icon: Calendar, change: 'No upcoming deadlines' },
  ];

  const recentProjects: any[] = [];

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-border">
          <Link to="/" className="text-xl font-bold gradient-text">
            CreativePro
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* User Profile Section */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold">
              {user?.first_name?.[0] || user?.username?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {user?.full_name || user?.username || 'User'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user?.role_display || 'User'}
              </p>
              {user?.business_name && (
                <p className="text-xs text-muted-foreground truncate">
                  {user.business_name}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-6 py-4 space-y-2">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        {/* User Actions */}
        <div className="p-6 border-t border-border space-y-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => navigate('/dashboard/profile')}
          >
            <User className="h-4 w-4 mr-2" />
            Profile
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => navigate('/dashboard/settings')}
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-destructive hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Top bar */}
        <div className="sticky top-0 z-30 bg-background border-b border-border">
          <div className="flex items-center justify-between h-16 px-6">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-muted-foreground">
                Welcome back, {user?.first_name || 'User'}!
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="p-6">
          {children || (
            <div className="space-y-6">
              {/* Delivery Notification - only show for clients */}
              {user?.role === 'client' && showDeliveryNotification && (
                <DeliveryNotification 
                  onDismiss={() => setShowDeliveryNotification(false)} 
                />
              )}
              
              {/* Dashboard Overview */}
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">
                  Welcome to your CreativePro dashboard. Here's an overview of your projects and activities.
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat) => (
                  <Card key={stat.name}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        {stat.name}
                      </CardTitle>
                      <stat.icon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <p className="text-xs text-muted-foreground">
                        {stat.change}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Delivery Guide for Creatives */}
              {user?.role === 'creative' && (
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-900">
                      <CheckCircle className="h-5 w-5" />
                      How to Deliver Projects
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <p className="text-blue-800 text-sm">
                        Learn how to upload finished work and deliver it to clients.
                      </p>
                      <div className="flex items-center gap-2 text-xs text-blue-700">
                        <span>1. Upload files as "Final Deliverable"</span>
                        <ArrowRight className="h-3 w-3" />
                        <span>2. Mark project as "Delivered"</span>
                        <ArrowRight className="h-3 w-3" />
                        <span>3. Client gets notification</span>
                      </div>
                      <Button variant="outline" size="sm" className="text-blue-800 border-blue-300 hover:bg-blue-100">
                        View Full Guide
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Projects */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="md:col-span-2 lg:col-span-3">
                  <CardHeader>
                    <CardTitle>Recent Projects</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentProjects.length > 0 ? (
                        recentProjects.map((project) => (
                          <div key={project.id} className="flex items-center space-x-4">
                            <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium leading-none">
                                {project.name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {project.status} • Due {project.deadline}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-muted rounded-full h-2">
                                <div 
                                  className="bg-primary h-2 rounded-full" 
                                  style={{ width: `${project.progress}%` }}
                                />
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {project.progress}%
                              </span>
                            </div>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No recent projects found.</p>
                          <p className="text-sm">Create your first project to get started!</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Chat Panel */}
      <ChatPanel 
        isOpen={chatOpen}
        onToggle={() => setChatOpen(!chatOpen)}
      />
    </div>
  );
};

export default Dashboard;