import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ProjectMessage, User } from '@/lib/api';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

export interface ChatMessage {
  id: string;
  chat_room: string;
  sender: User;
  sender_id: string;
  message: string;
  message_type?: string;
  is_system_message?: boolean;
  read_by: string[];
  attachments?: string[];
  created_at: string;
  updated_at?: string;
}

export interface ChatRoom {
  id: string;
  name?: string;
  room_type: string;
  participants: User[];
  created_by: User;
  project?: any;
  project_summary?: {
    id: string;
    title: string;
    project_type: string;
    project_type_display: string;
    status: string;
    status_display: string;
    plan_display_name: string;
  } | null;
  is_active: boolean;
  last_message?: ChatMessage;
  unread_count: number;
  other_participant?: User;
  created_at: string;
  updated_at: string;
}

interface ChatContextType {
  // Chat state
  activeChatRoom: ChatRoom | null;
  messages: ChatMessage[];
  unreadCount: number;
  isTyping: boolean;
  typingUsers: string[];
  
  // Chat actions
  setActiveChatRoom: (chatRoom: ChatRoom | null) => void;
  sendMessage: (message: string, receiverId: string) => Promise<void>;
  markAsRead: (messageId: string) => Promise<void>;
  startTyping: (receiverId: string) => void;
  stopTyping: (receiverId: string) => void;
  
  // Chat data
  chatRooms: ChatRoom[];
  getUnreadCount: (userId: string) => number;
  loadChatHistory: (userId: string) => Promise<void>;
  loadClientChatRooms: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

interface ChatProviderProps {
  children: React.ReactNode;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [activeChatRoom, setActiveChatRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);

  // WebSocket connection for real-time chat
  const [ws, setWs] = useState<WebSocket | null>(null);

  // Initialize WebSocket connection
  useEffect(() => {
    if (!user) return;

    const wsUrl = `ws://localhost:8000/ws/chat/${user.id}/`;
    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket connected');
    };

    websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
      toast.error('Chat connection error');
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      // Attempt to reconnect after 5 seconds
      setTimeout(() => {
        setWs(null);
      }, 5000);
    };

    setWs(websocket);

    return () => {
      websocket.close();
    };
  }, [user]);

  // Handle incoming WebSocket messages
  const handleWebSocketMessage = useCallback((data: any) => {
    switch (data.type) {
      case 'new_message':
        if (data.message) {
          setMessages(prev => [...prev, data.message]);
          if (activeChatRoom && data.message.chat_room === activeChatRoom.id) {
            markAsRead(data.message.id);
          }
          // Update chat rooms with new message
          updateChatRoomsWithMessage(data.message);
        }
        break;
      
      case 'typing_start':
        if (activeChatRoom && 
            data.chat_room_id === activeChatRoom.id && 
            data.sender_id !== user?.id) {
          setTypingUsers(prev => [...prev, data.sender_id]);
        }
        break;
      
      case 'typing_stop':
        if (activeChatRoom && data.chat_room_id === activeChatRoom.id) {
          setTypingUsers(prev => prev.filter(id => id !== data.sender_id));
        }
        break;
      
      case 'message_read':
        setMessages(prev => 
          prev.map(msg => 
            msg.id === data.message_id 
              ? { ...msg, read_by: [...(msg.read_by || []), data.user_id] }
              : msg
          )
        );
        break;
    }
  }, [activeChatRoom, user]);

  // Update chat rooms when new message arrives
  const updateChatRoomsWithMessage = useCallback((message: ChatMessage) => {
    setChatRooms(prev => {
      const existingRoom = prev.find(room => room.id === message.chat_room);
      
      if (existingRoom) {
        // Update existing room
        return prev.map(room => 
          room.id === message.chat_room 
            ? {
                ...room,
                last_message: message,
                unread_count: message.sender_id !== user?.id ? room.unread_count + 1 : room.unread_count,
                updated_at: message.created_at
              }
            : room
        );
      }
      // If room doesn't exist, it will be loaded when the user refreshes
    });
  }, [user]);

  // Send message
  const sendMessage = useCallback(async (message: string, receiverId: string) => {
    if (!user || !message.trim() || !activeChatRoom) return;

    // Create message locally first
    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random()}`,
      chat_room: activeChatRoom.id,
      sender: user,
      sender_id: user.id,
      message: message.trim(),
      message_type: 'text',
      created_at: new Date().toISOString(),
      read_by: [],
      is_system_message: false,
      updated_at: new Date().toISOString(),
      attachments: []
    };

    // Add message to local state immediately
    setMessages(prev => [...prev, newMessage]);

    try {
      // Try to send via WebSocket for real-time delivery
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'send_message',
          chat_room_id: activeChatRoom.id,
          message: message.trim(),
          sender_id: user.id
        }));
      }

      // Try to send via API for persistence
      const response = await fetch(`http://localhost:8000/api/chat-messages/send_message/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          message: message.trim(),
          chat_room_id: activeChatRoom.id
        })
      });

      if (response.ok) {
        const savedMessage = await response.json();
        // Update the message with the real ID from backend
        setMessages(prev => 
          prev.map(msg => 
            msg.id === newMessage.id ? { ...msg, id: savedMessage.id } : msg
          )
        );
      } else {
        console.log('Message sent locally (backend not available)');
        // Message stays in local state
      }
      
    } catch (error) {
      console.log('Message sent locally (backend not available)');
      // Message stays in local state
    }
  }, [user, ws, activeChatRoom]);

  // Mark message as read
  const markAsRead = useCallback(async (messageId: string) => {
    if (!user) return;

    try {
      // Send read receipt via WebSocket
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'mark_read',
          message_id: messageId,
          user_id: user.id
        }));
      }

      // Update via API
      await fetch(`http://localhost:8000/api/chat-messages/${messageId}/mark_read/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      // Update local state
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, read_by: [...(msg.read_by || []), user.id] }
            : msg
        )
      );
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }, [user, ws]);

  // Start typing indicator
  const startTyping = useCallback((receiverId: string) => {
    if (!user || !ws || ws.readyState !== WebSocket.OPEN || !activeChatRoom) return;

    ws.send(JSON.stringify({
      type: 'typing_start',
      chat_room_id: activeChatRoom.id,
      sender_id: user.id
    }));
  }, [user, ws, activeChatRoom]);

  // Stop typing indicator
  const stopTyping = useCallback((receiverId: string) => {
    if (!user || !ws || ws.readyState !== WebSocket.OPEN || !activeChatRoom) return;

    ws.send(JSON.stringify({
      type: 'typing_stop',
      chat_room_id: activeChatRoom.id,
      sender_id: user.id
    }));
  }, [user, ws, activeChatRoom]);

  // Get unread count for a specific chat room
  const getUnreadCount = useCallback((chatRoomId: string) => {
    const room = chatRooms.find(room => room.id === chatRoomId);
    return room?.unread_count || 0;
  }, [chatRooms]);

  // Load chat history for a specific chat room
  const loadChatHistory = useCallback(async (chatRoomId: string) => {
    if (!user) return;

    try {
      console.log('Loading chat history for room:', chatRoomId);
      const response = await fetch(`http://localhost:8000/api/chat-messages/?chat_room=${chatRoomId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      console.log('Chat history response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Chat history response data:', data);
        // Handle paginated response format
        const messages = data.results || data;
        console.log('Processed messages:', messages);
        
        // Debug each message to see its structure
        if (Array.isArray(messages)) {
          messages.forEach((msg, index) => {
            console.log(`Message ${index}:`, {
              id: msg.id,
              message: msg.message,
              messageType: typeof msg.message,
              sender: msg.sender,
              created_at: msg.created_at
            });
          });
        }
        
        setMessages(Array.isArray(messages) ? messages : []);
        console.log('Messages set in state:', Array.isArray(messages) ? messages : []);
        
        // Mark messages as read
        if (Array.isArray(messages)) {
          messages.forEach((msg: ChatMessage) => {
            if (msg.sender.id !== user.id && !msg.read_by.includes(user.id)) {
              markAsRead(msg.id);
            }
          });
        }
      } else {
        console.error('Failed to load chat history:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      toast.error('Failed to load chat history');
    }
  }, [user, markAsRead]);

  // Load chat rooms based on user role
  const loadClientChatRooms = useCallback(async () => {
    if (!user) return;

    try {
      let endpoint = '';
      
      if (user.role === 'client') {
        // Client gets their chat rooms
        endpoint = 'http://localhost:8000/api/chat-rooms/';
      } else {
        // Admin/Creator sees all client chat rooms
        endpoint = 'http://localhost:8000/api/chat-rooms/client_rooms/';
      }

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Handle paginated response format
        const rooms = data.results || data;
        setChatRooms(Array.isArray(rooms) ? rooms : []);
        
        // For clients, automatically set their support chat room as active
        if (user.role === 'client' && Array.isArray(rooms) && rooms.length > 0) {
          setActiveChatRoom(rooms[0]);
          // Load chat history for the support room
          loadChatHistory(rooms[0].id);
        }
        
        // Calculate total unread count
        if (Array.isArray(rooms)) {
          const totalUnread = rooms.reduce((sum: number, room: ChatRoom) => sum + (room.unread_count || 0), 0);
          setUnreadCount(totalUnread);
        }
      } else {
        console.error('Failed to load chat rooms:', response.status);
        setChatRooms([]);
      }
    } catch (error) {
      console.error('Error loading chat rooms:', error);
      setChatRooms([]);
    }
  }, [user, loadChatHistory]);



  // Load chat rooms on component mount
  useEffect(() => {
    loadClientChatRooms();
  }, [loadClientChatRooms]);

  // Auto-create support room for clients if none exists
  useEffect(() => {
    if (user?.role === 'client' && chatRooms.length === 0) {
      createSupportRoom();
    }
  }, [user, chatRooms.length]);

  // Create support room for clients
  const createSupportRoom = useCallback(async () => {
    if (!user || user.role !== 'client') return;

    try {
      const response = await fetch('http://localhost:8000/api/chat-rooms/create_support_room/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const room = await response.json();
        setChatRooms([room]);
        setActiveChatRoom(room);
        loadChatHistory(room.id);
      }
    } catch (error) {
      console.error('Error creating support room:', error);
    }
  }, [user, loadChatHistory]);


  const value: ChatContextType = {
    activeChatRoom,
    messages,
    unreadCount,
    isTyping,
    typingUsers,
    setActiveChatRoom,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping,
    chatRooms,
    getUnreadCount,
    loadChatHistory,
    loadClientChatRooms
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
