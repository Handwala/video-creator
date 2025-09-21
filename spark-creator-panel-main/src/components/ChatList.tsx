import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  MessageSquare, 
  Plus,
  MoreVertical,
  UserPlus,
  HelpCircle
} from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useAuth } from '@/contexts/AuthContext';
import { ChatRoom } from '@/contexts/ChatContext';

interface ChatListProps {
  onSelectChat: (chatRoom: ChatRoom) => void;
  selectedChatRoom?: ChatRoom;
}

const ChatList: React.FC<ChatListProps> = ({ onSelectChat, selectedChatRoom }) => {
  const { user } = useAuth();
  const { chatRooms, getUnreadCount } = useChat();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredChatRooms = chatRooms.filter(room => {
    // Get the other participant for direct messages or use room name for support rooms
    const otherParticipant = room.other_participant;
    const roomName = room.name || '';
    
    return (
      otherParticipant?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      otherParticipant?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      otherParticipant?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      roomName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getLastMessagePreview = (room: ChatRoom) => {
    if (room.last_message) {
      const isOwnMessage = room.last_message.sender_id === user?.id;
      const prefix = isOwnMessage ? 'You: ' : '';
      return prefix + room.last_message.message;
    }
    return 'No messages yet';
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

  // If user is a client, show their own chat room
  if (user?.role === 'client') {
    return (
      <Card className="w-full h-full flex flex-col">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Support Chat</CardTitle>
            <Button size="sm" variant="outline" onClick={handleNewChat}>
              <HelpCircle className="h-4 w-4 mr-2" />
              New Ticket
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-1">
              {filteredChatRooms.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Setting up your support chat...</p>
                  <p className="text-sm">This may take a moment</p>
                </div>
              ) : (
                filteredChatRooms.map((room) => {
                  const unreadCount = room.unread_count || 0;
                  const isSelected = selectedChatRoom?.id === room.id;

                  return (
                    <div
                      key={room.id}
                      className={`p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                        isSelected ? 'bg-muted border-l-2 border-l-primary' : ''
                      }`}
                      onClick={() => onSelectChat(room)}
                    >
                      <div className="flex items-start space-x-3">
                        <Avatar className="h-12 w-12 flex-shrink-0">
                          <AvatarImage src={room.other_participant?.avatar || ''} />
                          <AvatarFallback>
                            <HelpCircle className="h-6 w-6" />
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium truncate">
                              Support Team
                            </h4>
                            <div className="flex items-center space-x-2">
                              {room.last_message && (
                                <span className="text-xs text-muted-foreground">
                                  {formatLastMessageTime(room.last_message.created_at)}
                                </span>
                              )}
                              {unreadCount > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                  {unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground truncate">
                              {getLastMessagePreview(room)}
                            </p>
                            
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    );
  }

  // For admins/creators, show all client chat rooms
  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Client Support Chats</CardTitle>
          <Button size="sm" variant="outline" onClick={handleNewChat}>
            <UserPlus className="h-4 w-4 mr-2" />
            Find Client
          </Button>
        </div>
      </CardHeader>

      {/* Search */}
      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search client conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Chat List */}
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="space-y-1">
            {filteredChatRooms.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No client conversations found</p>
                <p className="text-sm">Clients will appear here when they start chatting</p>
              </div>
            ) : (
              filteredChatRooms.map((room) => {
                const unreadCount = room.unread_count || 0;
                const isSelected = selectedChatRoom?.id === room.id;

                return (
                  <div
                    key={room.id}
                    className={`p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                      isSelected ? 'bg-muted border-l-2 border-l-primary' : ''
                    }`}
                    onClick={() => onSelectChat(room)}
                  >
                    <div className="flex items-start space-x-3">
                      <Avatar className="h-12 w-12 flex-shrink-0">
                        <AvatarImage src={room.other_participant?.avatar || ''} />
                        <AvatarFallback>
                          {room.other_participant?.full_name?.charAt(0) || room.other_participant?.username?.charAt(0) || 'C'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium truncate">
                            {room.other_participant?.full_name || room.other_participant?.username || 'Unknown Client'}
                          </h4>
                          <div className="flex items-center space-x-2">
                            {room.last_message && (
                              <span className="text-xs text-muted-foreground">
                                {formatLastMessageTime(room.last_message.created_at)}
                              </span>
                            )}
                            {unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {unreadCount}
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-muted-foreground truncate">
                              {getLastMessagePreview(room)}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {room.other_participant?.role_display || room.other_participant?.role || 'Client'}
                              </Badge>
                              {room.other_participant?.business_name && (
                                <span className="text-xs text-muted-foreground truncate">
                                  {room.other_participant.business_name}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                            <MoreVertical className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default ChatList;
