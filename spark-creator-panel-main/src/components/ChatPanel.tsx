import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  MessageSquare, 
  X, 
  Maximize2, 
  Minimize2,
  Phone,
  Video,
  Info
} from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useAuth } from '@/contexts/AuthContext';
import { ChatRoom } from '@/contexts/ChatContext';
import ChatList from './ChatList';
import Chat from './Chat';

interface ChatPanelProps {
  isOpen?: boolean;
  onToggle?: () => void;
  className?: string;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ 
  isOpen = false, 
  onToggle, 
  className = '' 
}) => {
  const { user } = useAuth();
  const { unreadCount, setActiveChatRoom } = useChat();
  const [selectedChatRoom, setSelectedChatRoom] = useState<ChatRoom | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleSelectChat = (chatRoom: ChatRoom) => {
    setSelectedChatRoom(chatRoom);
    setActiveChatRoom(chatRoom);
  };

  const handleCloseChat = () => {
    setSelectedChatRoom(null);
    setActiveChatRoom(null);
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  if (!isOpen) {
    return (
      <Button
        onClick={onToggle}
        className="fixed bottom-4 right-4 h-12 w-12 rounded-full shadow-lg z-50"
        size="lg"
      >
        <MessageSquare className="h-6 w-6" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>
    );
  }

  if (isMinimized) {
    return (
      <Card className="fixed bottom-4 right-4 w-80 shadow-lg z-50">
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-3 border-b">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-4 w-4" />
              <span className="font-medium">Chat</span>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {unreadCount}
                </Badge>
              )}
            </div>
            <div className="flex items-center space-x-1">
              <Button size="sm" variant="ghost" onClick={toggleMinimize}>
                <Maximize2 className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={onToggle}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const panelClasses = isFullscreen 
    ? 'fixed inset-0 z-50 bg-background'
    : 'fixed bottom-4 right-4 w-96 h-[600px] shadow-lg z-50';

  return (
    <Card className={`${panelClasses} ${className}`}>
      <CardContent className="p-0 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b bg-card">
          <div className="flex items-center space-x-2">
            <MessageSquare className="h-5 w-5" />
            <span className="font-medium">Chat</span>
            {selectedChatRoom?.room_type === 'project' && selectedChatRoom?.project_summary?.plan_display_name && (
              <Badge variant="secondary" className="text-xs">
                {selectedChatRoom.project_summary.plan_display_name}
              </Badge>
            )}
            {unreadCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {unreadCount}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center space-x-1">
            {selectedChatRoom && (
              <>
                <Button size="sm" variant="ghost">
                  <Phone className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  <Video className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  <Info className="h-4 w-4" />
                </Button>
              </>
            )}
            
            <Button size="sm" variant="ghost" onClick={toggleMinimize}>
              <Minimize2 className="h-4 w-4" />
            </Button>
            
            <Button size="sm" variant="ghost" onClick={toggleFullscreen}>
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            
            <Button size="sm" variant="ghost" onClick={onToggle}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Chat Content */}
        <div className="flex-1 flex overflow-hidden">
          {!selectedChatRoom ? (
            <ChatList 
              onSelectChat={handleSelectChat}
              selectedChatRoom={selectedChatRoom}
            />
          ) : (
            <Chat 
              chatRoom={selectedChatRoom}
              onClose={handleCloseChat}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ChatPanel;
