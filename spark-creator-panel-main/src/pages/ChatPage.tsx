import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  MessageSquare, 
  Users, 
  Search,
  Filter,
  Plus,
  ArrowLeft,
  UserPlus
} from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useAuth } from '@/contexts/AuthContext';
import { ChatRoom } from '@/contexts/ChatContext';
import ChatList from '@/components/ChatList';
import Chat from '@/components/Chat';
import { useNavigate } from 'react-router-dom';

const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { chatRooms, unreadCount, activeChatRoom } = useChat();
  const [selectedChatRoom, setSelectedChatRoom] = useState<ChatRoom | null>(null);
  const [view, setView] = useState<'list' | 'chat'>('list');

  // For clients, automatically show chat view if they have a support room
  React.useEffect(() => {
    if (user?.role === 'client' && activeChatRoom) {
      setSelectedChatRoom(activeChatRoom);
      setView('chat');
    }
  }, [user?.role, activeChatRoom]);

  const handleSelectChat = (chatRoom: ChatRoom) => {
    setSelectedChatRoom(chatRoom);
    setView('chat');
  };

  const handleBackToList = () => {
    setSelectedChatRoom(null);
    setView('list');
  };

  const handleNewChat = () => {
    if (user?.role === 'client') {
      // For clients, this could open a support ticket form
      console.log('Open support ticket form');
    } else {
      // For admins/creators, this could open user search
      console.log('Search for users to chat with');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-4">
            Please log in to access the chat system.
          </p>
          <Button onClick={() => navigate('/login')}>Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-foreground">
                  {user?.role === 'client' ? 'Support Chat' : 'Client Support'}
                </h1>
                <p className="text-muted-foreground">
                  {user?.role === 'client' 
                    ? 'Get help from our support team 24/7' 
                    : 'Provide support to clients and manage conversations'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-sm">
                  {unreadCount} unread
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
          {/* Chat List Sidebar */}
          <div className={`${view === 'chat' ? 'hidden lg:block' : 'lg:col-span-1'}`}>
            <ChatList 
              onSelectChat={handleSelectChat}
              selectedChatRoom={selectedChatRoom}
            />
          </div>

          {/* Chat Area */}
          <div className={`${view === 'list' ? 'hidden lg:block' : 'lg:col-span-2'}`}>
            {selectedChatRoom ? (
              <div className="h-full">
                <div className="flex items-center justify-between mb-4 lg:hidden">
                  <Button variant="ghost" onClick={handleBackToList}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Messages
                  </Button>
                </div>
                <Chat 
                  chatRoom={selectedChatRoom}
                  onClose={handleBackToList}
                />
              </div>
            ) : (
              <Card className="h-full">
                <CardContent className="flex items-center justify-center h-full">
                  <div className="text-center text-muted-foreground">
                    <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">
                      {user?.role === 'client' ? 'Setting up your support chat...' : 'Select a conversation'}
                    </h3>
                    <p className="text-sm">
                      {user?.role === 'client' 
                        ? 'Please wait while we connect you to our support team' 
                        : 'Choose a user from the left to start chatting'
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Mobile Chat View */}
        {view === 'chat' && selectedChatRoom && (
          <div className="lg:hidden fixed inset-0 z-50 bg-background">
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <Button variant="ghost" onClick={handleBackToList}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <h3 className="font-medium">
                  {user?.role === 'client' 
                    ? 'Support Team' 
                    : (selectedChatRoom.other_participant?.full_name || selectedChatRoom.other_participant?.username || selectedChatRoom.name || 'Unknown User')
                  }
                </h3>
                <div className="w-10"></div> {/* Spacer for centering */}
              </div>
              <div className="flex-1">
                <Chat 
                  chatRoom={selectedChatRoom}
                  onClose={handleBackToList}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
