import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from .models import ChatRoom, ChatMessage

User = get_user_model()


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['url_route']['kwargs']['user_id']
        self.room_group_name = f'chat_{self.user_id}'

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    # Receive message from WebSocket
    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            message_type = data.get('type')
            
            if message_type == 'send_message':
                await self.handle_send_message(data)
            elif message_type == 'typing_start':
                await self.handle_typing_start(data)
            elif message_type == 'typing_stop':
                await self.handle_typing_stop(data)
            elif message_type == 'mark_read':
                await self.handle_mark_read(data)
                
        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON'
            }))

    async def handle_send_message(self, data):
        chat_room_id = data.get('chat_room_id')
        message_text = data.get('message')
        sender_id = data.get('sender_id')
        
        if not all([chat_room_id, message_text, sender_id]):
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Missing required fields'
            }))
            return

        # Create message in database
        message = await self.create_message(chat_room_id, sender_id, message_text)
        
        if message:
            # Send message to room group
            await self.channel_layer.group_send(
                f'chat_room_{chat_room_id}',
                {
                    'type': 'new_message',
                    'message': message
                }
            )

    async def handle_typing_start(self, data):
        chat_room_id = data.get('chat_room_id')
        sender_id = data.get('sender_id')
        
        if chat_room_id and sender_id:
            # Send typing indicator to room group
            await self.channel_layer.group_send(
                f'chat_room_{chat_room_id}',
                {
                    'type': 'typing_start',
                    'sender_id': sender_id,
                    'chat_room_id': chat_room_id
                }
            )

    async def handle_typing_stop(self, data):
        chat_room_id = data.get('chat_room_id')
        sender_id = data.get('sender_id')
        
        if chat_room_id and sender_id:
            # Send typing stop to room group
            await self.channel_layer.group_send(
                f'chat_room_{chat_room_id}',
                {
                    'type': 'typing_stop',
                    'sender_id': sender_id,
                    'chat_room_id': chat_room_id
                }
            )

    async def handle_mark_read(self, data):
        message_id = data.get('message_id')
        user_id = data.get('user_id')
        
        if message_id and user_id:
            await self.mark_message_as_read(message_id, user_id)

    # Receive message from room group
    async def new_message(self, event):
        message = event['message']
        
        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'new_message',
            'message': message
        }))

    async def typing_start(self, event):
        # Send typing indicator to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'typing_start',
            'sender_id': event['sender_id'],
            'chat_room_id': event['chat_room_id']
        }))

    async def typing_stop(self, event):
        # Send typing stop to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'typing_stop',
            'sender_id': event['sender_id'],
            'chat_room_id': event['chat_room_id']
        }))

    @database_sync_to_async
    def create_message(self, chat_room_id, sender_id, message_text):
        try:
            chat_room = ChatRoom.objects.get(id=chat_room_id)
            sender = User.objects.get(id=sender_id)
            
            message = ChatMessage.objects.create(
                chat_room=chat_room,
                sender=sender,
                message=message_text,
                message_type='text'
            )
            
            # Mark as read by sender
            message.mark_as_read(sender)
            
            # Return serialized message
            return {
                'id': str(message.id),
                'chat_room': str(message.chat_room.id),
                'sender_id': str(message.sender.id),
                'sender': {
                    'id': str(message.sender.id),
                    'email': message.sender.email,
                    'first_name': message.sender.first_name,
                    'last_name': message.sender.last_name,
                    'full_name': f"{message.sender.first_name} {message.sender.last_name}".strip() or message.sender.username or message.sender.email,
                    'username': message.sender.username,
                    'role': message.sender.role,
                    'role_display': message.sender.get_role_display(),
                    'business_name': message.sender.business_name,
                    'avatar': message.sender.avatar.url if message.sender.avatar else None,
                    'is_verified': message.sender.is_verified,
                    'created_at': message.sender.created_at.isoformat(),
                    'updated_at': message.sender.updated_at.isoformat()
                },
                'message': message.message,
                'message_type': message.message_type,
                'is_system_message': message.is_system_message,
                'read_by': [str(user.id) for user in message.read_by.all()],
                'attachments': message.attachments,
                'created_at': message.created_at.isoformat(),
                'updated_at': message.updated_at.isoformat()
            }
        except (ChatRoom.DoesNotExist, User.DoesNotExist):
            return None

    @database_sync_to_async
    def mark_message_as_read(self, message_id, user_id):
        try:
            message = ChatMessage.objects.get(id=message_id)
            user = User.objects.get(id=user_id)
            message.mark_as_read(user)
        except (ChatMessage.DoesNotExist, User.DoesNotExist):
            pass
