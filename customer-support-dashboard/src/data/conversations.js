import { customers } from './customers';
import { messages } from './messages';

export const conversations = [
  {
    id: 1,
    customer: customers[0],
    channel: 'Email',
    lastMessage: messages[2].text,
    time: '10:02 AM',
    unreadCount: 0,
    priority: 'High',
    status: 'Waiting',
  },
  {
    id: 2,
    customer: customers[1],
    channel: 'Website Chat',
    lastMessage: messages[4].text,
    time: '11:30 AM',
    unreadCount: 1,
    priority: 'Medium',
    status: 'Unread',
  },
  {
    id: 3,
    customer: customers[2],
    channel: 'WhatsApp',
    lastMessage: messages[5].text,
    time: '12:00 PM',
    unreadCount: 0,
    priority: 'Low',
    status: 'Resolved',
  },
];
