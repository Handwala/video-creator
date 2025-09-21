import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Send, 
  Paperclip, 
  Image as ImageIcon, 
  FileText, 
  X,
  Search,
  Phone,
  Video,
  Info,
  MessageSquare,
  MoreVertical,
  HelpCircle
} from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useAuth } from '@/contexts/AuthContext';
import { ChatRoom, ChatMessage } from '@/contexts/ChatContext';
import { toast } from 'sonner';

interface ChatProps {
  chatRoom?: ChatRoom;
  onClose?: () => void;
}

const Chat: React.FC<ChatProps> = ({ chatRoom, onClose }) => {
  const { user } = useAuth();
  const { 
    activeChatRoom, 
    messages, 
    sendMessage, 
    markAsRead, 
    startTyping, 
    stopTyping,
    typingUsers,
    loadChatHistory
  } = useChat();
  
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAttachments, setShowAttachments] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const currentChatRoom = chatRoom || activeChatRoom;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load chat history when chat room changes
  useEffect(() => {
    if (currentChatRoom) {
      loadChatHistory(currentChatRoom.id);
    }
  }, [currentChatRoom, loadChatHistory]);

  // Clear input field when chat room changes
  useEffect(() => {
    setNewMessage('');
    setIsTyping(false);
  }, [currentChatRoom]);

  // Handle typing indicators
  useEffect(() => {
    if (isTyping && currentChatRoom) {
      startTyping(currentChatRoom.id);
    } else if (currentChatRoom) {
      stopTyping(currentChatRoom.id);
    }
  }, [isTyping, currentChatRoom, startTyping, stopTyping]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentChatRoom) return;

    // Store the message content before clearing
    const messageToSend = newMessage.trim();
    
    // Clear the input field immediately
    setNewMessage('');
    setIsTyping(false);
    
    // Send the message
    await sendMessage(messageToSend, currentChatRoom.id);
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = (file: File) => {
    // Handle file upload logic
    toast.info('File upload feature coming soon');
  };

  // Debug the filtering logic
  console.log('Filtering messages:', {
    totalMessages: messages.length,
    currentChatRoomId: currentChatRoom?.id,
    messages: messages.map(msg => ({
      id: msg.id,
      chat_room: msg.chat_room,
      message: msg.message,
      matches: msg.chat_room === currentChatRoom?.id
    }))
  });

  // Temporarily bypass filtering to see if messages display
  const filteredMessages = messages.filter(msg => {
    // First try exact match
    let matches = msg.chat_room === currentChatRoom?.id;
    
    // If no exact match, try string comparison
    if (!matches) {
      matches = String(msg.chat_room) === String(currentChatRoom?.id);
    }
    
    // If still no match, show all messages for debugging
    if (!matches && messages.length > 0) {
      console.log('No exact match found, showing all messages for debugging');
      matches = true;
    }
    
    const searchMatches = searchTerm === '' || 
      msg.message.toLowerCase().includes(searchTerm.toLowerCase());
    
    console.log(`Message ${msg.id} matches:`, matches, {
      chat_room: msg.chat_room,
      currentChatRoomId: currentChatRoom?.id,
      searchTerm: searchTerm,
      searchMatches: searchMatches
    });
    
    return matches && searchMatches;
  });

  if (!currentChatRoom) {
    return (
      <Card className="w-full h-full">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-center text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Setting up your support chat...</p>
            <p className="text-sm">Please wait while we connect you to support</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full h-full flex flex-col">
      {/* Chat Header */}
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={currentChatRoom.other_participant?.avatar} />
              <AvatarFallback>
                {user?.role === 'client' ? (
                  <HelpCircle className="h-5 w-5" />
                ) : (
                  currentChatRoom.other_participant?.full_name?.charAt(0) || currentChatRoom.other_participant?.username?.charAt(0) || 'C'
                )}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">
                {user?.role === 'client' 
                  ? 'Support Team' 
                  : (currentChatRoom.other_participant?.full_name || currentChatRoom.other_participant?.username || 'Unknown Client')
                }
              </CardTitle>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                {user?.role === 'client' ? (
                  <>
                    <span>•</span>
                    <span>24/7 Support Available</span>
                  </>
                ) : (
                  <>
                    <span>•</span>
                    <span>{currentChatRoom.other_participant?.role_display || currentChatRoom.other_participant?.role || 'Client'}</span>
                    {currentChatRoom.other_participant?.business_name && (
                      <>
                        <span>•</span>
                        <span>{currentChatRoom.other_participant.business_name}</span>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {user?.role !== 'client' && (
              <>
                <Button size="sm" variant="ghost">
                  <Phone className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  <Video className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost">
              <Info className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost">
              <MoreVertical className="h-4 w-4" />
            </Button>
            {onClose && (
              <Button size="sm" variant="ghost" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      {/* Search Messages */}
      <div className="px-4 py-2 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search messages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Messages Area */}
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full px-4">
          <div className="py-4 space-y-4">
            {filteredMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No messages yet</p>
                <p className="text-sm">Start a conversation!</p>
              </div>
            ) : (
              filteredMessages.map((message) => {
              // Debug the message structure
              console.log('Rendering message:', {
                id: message.id,
                message: message.message,
                messageType: typeof message.message,
                isArray: Array.isArray(message.message),
                sender: message.sender
              });
              
              // Handle different message formats
              let messageText = '';
              try {
                if (Array.isArray(message.message)) {
                  messageText = message.message.join('');
                } else if (typeof message.message === 'string') {
                  messageText = message.message;
                } else if (message.message && typeof message.message === 'object') {
                  // If it's an object, try to extract text
                  messageText = message.message.text || message.message.content || JSON.stringify(message.message);
                } else {
                  messageText = String(message.message || 'No message content');
                }
              } catch (error) {
                console.error('Error processing message:', error, message);
                messageText = 'Error displaying message';
              }
              
              return (
                <div
                  key={message.id}
                  className={`flex ${message.sender.id === user?.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${message.sender.id === user?.id ? 'order-2' : 'order-1'}`}>
                    <div className={`rounded-lg px-4 py-2 ${
                      message.sender.id === user?.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}>
                      <p className="text-sm">{messageText}</p>
                    </div>
                  <div className={`flex items-center space-x-2 mt-1 text-xs text-muted-foreground ${
                    message.sender.id === user?.id ? 'justify-end' : 'justify-start'
                  }`}>
                    <span>{new Date(message.created_at).toLocaleTimeString()}</span>
                    {message.sender.id === user?.id && (
                      <span>
                        {message.read_by && message.read_by.length > 0 ? '✓✓' : '✓'}
                      </span>
                    )}
                  </div>
                </div>
                
                {message.sender.id !== user?.id && (
                  <Avatar className="h-8 w-8 ml-2 order-1">
                    <AvatarImage src={message.sender?.avatar} />
                    <AvatarFallback>
                      {message.sender?.full_name?.charAt(0) || message.sender?.username?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
              );
            })
            )}
            
            {/* Typing Indicator */}
            {typingUsers.length > 0 && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg px-4 py-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </CardContent>

      {/* Message Input - ALWAYS VISIBLE FOR CLIENTS */}
      <div className="p-4 border-t">
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowAttachments(!showAttachments)}
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          
          <div className="flex-1 relative">
            <Input
              placeholder={user?.role === 'client' ? "Type your message to support..." : "Type your message..."}
              value={newMessage}
              onChange={handleTyping}
              onKeyPress={handleKeyPress}
              className="pr-12"
            />
            
            {/* Attachment Menu */}
            {showAttachments && (
              <div className="absolute bottom-full left-0 mb-2 bg-card border rounded-lg shadow-lg p-2">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="flex flex-col items-center p-2 h-auto"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) handleFileUpload(file);
                      };
                      input.click();
                    }}
                  >
                    <ImageIcon className="h-4 w-4 mb-1" />
                    <span className="text-xs">Image</span>
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    className="flex flex-col items-center p-2 h-auto"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) handleFileUpload(file);
                      };
                      input.click();
                    }}
                  >
                    <FileText className="h-4 w-4 mb-1" />
                    <span className="text-xs">File</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
          
          <Button
            size="sm"
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default Chat;