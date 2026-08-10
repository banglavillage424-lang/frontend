import { conversations } from '../data/conversations';
import { customers } from '../data/customers';
import { messages } from '../data/messages';

// Simulate API delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const getConversations = async () => {
  await delay(500);
  return conversations;
};

export const getConversation = async (id) => {
  await delay(500);
  return conversations.find(c => c.id === id);
};

export const getCustomers = async () => {
  await delay(500);
  return customers;
};

export const getCustomer = async (id) => {
  await delay(500);
  return customers.find(c => c.id === id);
};

export const getMessages = async (conversationId) => {
  await delay(500);
  return messages.filter(m => m.conversationId === conversationId);
};
