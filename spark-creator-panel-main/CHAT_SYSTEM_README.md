# Instagram-Style Support Chat System

This document describes the Instagram-style support chat system built for the Spark Creator Panel, enabling persistent support chat rooms between clients and support team (admins/creators) similar to Instagram DMs or Meta support chat.

## Features

### 🚀 Instagram-Style Support Chat Experience
- **Client View**: Each client has ONE persistent support chat room
- **Admin/Creator View**: See all client chat rooms like Instagram DMs
- **Persistent Chat History**: Chat history goes on forever, never gets deleted
- **Unlimited Messages**: Clients can send as many messages as they want
- **Support Team Access**: Admins and creators can respond to all client chats

### 💬 Real-time Communication
- **WebSocket Integration**: Real-time messaging using WebSocket connections
- **Instant Delivery**: Messages are delivered instantly to all participants
- **Typing Indicators**: Shows when someone is typing
- **Read Receipts**: Tracks message read status

### 🔍 Chat Interface
- **Client Sidebar**: Shows "Support Team" chat room
- **Admin Sidebar**: Shows all client chat rooms with search
- **Message Search**: Search through conversation history
- **File Attachments**: Support for images and documents
- **Mobile Responsive**: Works seamlessly on all devices

### 🔐 Security & Privacy
- **Client Isolation**: Clients only see their own support chat
- **Admin Access**: Admins/creators can see all client conversations
- **Authentication Required**: All chat access requires valid authentication
- **Persistent Storage**: Chat history is permanently stored

## How It Works

### For Clients
1. **One Support Chat**: Each client automatically gets one support chat room
2. **Unlimited Messaging**: Send as many messages as needed
3. **Persistent History**: All messages are saved forever
4. **Support Team**: Chat with admins/creators for help

### For Admins/Creators
1. **See All Clients**: View all client support chat rooms
2. **Respond to Any**: Can respond to any client's support request
3. **Client Management**: Monitor and manage all support conversations
4. **Search & Filter**: Find specific client conversations

### Chat Room Structure
```
Client Chat Room {
  id: "chat_client123",
  user_id: "client123",
  user: Client User object,
  last_message: ChatMessage,
  unread_count: 3,
  updated_at: "2024-01-15T10:30:00Z"
}
```

## User Experience by Role

### Client Experience
- **Navigation**: Shows "Support" instead of "Messages"
- **Chat List**: Single "Support Team" chat room
- **Header**: Shows "Support Team" with 24/7 availability
- **Actions**: "New Ticket" button for additional support

### Admin/Creator Experience
- **Navigation**: Shows "Messages" for client support
- **Chat List**: All client chat rooms with search
- **Header**: Shows client name, role, and business info
- **Actions**: "Find Client" button to search for users

## API Endpoints

### WebSocket
- **Connection**: `ws://localhost:8000/ws/chat/{user_id}/`
- **Message Types**:
  - `send_message`: Send a new message
  - `typing_start`: Start typing indicator
  - `typing_stop`: Stop typing indicator
  - `mark_read`: Mark message as read

### REST API
- **GET** `/api/chat/client-room/{client_id}/` - Get client's own chat room
- **GET** `/api/chat/client-rooms/` - Get all client chat rooms (admin/creator)
- **GET** `/api/chat/history/{user_id}/` - Get chat history with specific user
- **POST** `/api/chat/send_message/` - Send new message

## Key Differences from Previous System

| Feature | Old System | New Support Chat |
|---------|------------|------------------|
| **Chat Structure** | User-based conversations | Client support chat rooms |
| **Client View** | Multiple chat rooms | One support chat room |
| **Admin View** | All user conversations | All client support chats |
| **Message Limit** | Standard limits | Unlimited for clients |
| **Purpose** | General messaging | Support and help desk |
| **User Experience** | Like Instagram DMs | Like Meta support chat |

## Setup & Configuration

### Frontend Dependencies
- React 18+ with TypeScript
- WebSocket API for real-time communication
- Tailwind CSS for styling
- Lucide React for icons

### Backend Requirements
- WebSocket server support
- Message persistence in database
- User authentication and authorization
- Support chat room management

### Environment Variables
```env
# WebSocket URL (adjust for production)
REACT_APP_WS_URL=ws://localhost:8000/ws/chat/
# API Base URL
REACT_APP_API_URL=http://localhost:8000/api
```

## Security Considerations

1. **Authentication**: All chat access requires valid JWT tokens
2. **Authorization**: Clients can only access their own support chat
3. **Admin Access**: Admins/creators can access all client chats
4. **Input Validation**: Message content is validated before processing
5. **Rate Limiting**: Implemented to prevent spam and abuse

## Performance Optimizations

1. **Message Pagination**: Load messages in chunks for better performance
2. **WebSocket Reconnection**: Automatic reconnection with exponential backoff
3. **Message Caching**: Cache recent messages to reduce API calls
4. **Lazy Loading**: Load chat components only when needed

## Future Enhancements

- [ ] **Support Ticket System**: Integrate with ticketing system
- [ ] **Chat Categories**: Group support chats by priority/type
- [ ] **Auto-Response**: Bot responses for common questions
- [ ] **Chat Transfer**: Transfer chats between support agents
- [ ] **Push Notifications**: Browser and mobile push notifications
- [ ] **Support Analytics**: Detailed support metrics and insights
- [ ] **Multi-language Support**: Internationalization for global users

## Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**
   - Check if backend WebSocket server is running
   - Verify WebSocket URL configuration
   - Check network connectivity

2. **Messages Not Loading**
   - Verify authentication token is valid
   - Check API endpoint accessibility
   - Review browser console for errors

3. **Real-time Updates Not Working**
   - Ensure WebSocket connection is established
   - Check if user has proper permissions
   - Verify message format in WebSocket payload

### Debug Mode
Enable debug logging by setting:
```typescript
localStorage.setItem('chat_debug', 'true');
```

## Contributing

When contributing to the support chat system:

1. Follow the existing code structure and patterns
2. Add proper TypeScript types for new features
3. Include error handling and loading states
4. Test WebSocket functionality thoroughly
5. Update this documentation for new features

## Support

For technical support or questions about the support chat system:
- Check the browser console for error messages
- Review the WebSocket connection status
- Verify user permissions and chat room access
- Contact the development team with specific error details
