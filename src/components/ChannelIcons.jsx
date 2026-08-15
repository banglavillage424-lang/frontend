// Brand channel glyphs + a reusable ChannelChip indicator.
import React from 'react';
import { MailIcon, GlobeIcon, SmsIcon } from './Icons';

export const WhatsAppIcon = (p) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={16} height={16} {...p} aria-hidden>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.3 14.3c-.2.6-1.3 1.2-1.9 1.3-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.7-1.1c-1.6-1.1-2.8-2.6-3.7-4.4-.3-.6-.6-1.2-.6-1.8 0-.6.2-1 .5-1.4.2-.2.4-.3.6-.3h.5c.2 0 .4-.1.6.4l.8 1.9c.1.2 0 .4-.1.5l-.5.6c-.2.2-.3.4-.1.6.7 1.2 1.6 2.2 2.7 3 .3.2.5.2.7 0l.6-.7c.2-.2.4-.3.7-.2l1.8.9c.3.1.5.2.6.4 0 .2 0 .4-.1.6z" />
  </svg>
);
export const MessengerIcon = (p) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={16} height={16} {...p} aria-hidden>
    <path d="M12 2C6.5 2 2 6 2 11c0 2.8 1.4 5.3 3.6 6.9L5 22l4.3-2.2c.8.2 1.8.4 2.7.4 5.5 0 10-4 10-9s-4.5-9-10-9zm5.6 7.6l-2.9 4.6a1 1 0 0 1-1.5.2l-2.1-1.8-3 1.7a.5.5 0 0 1-.7-.6l2.9-4.6a1 1 0 0 1 1.5-.2l2.1 1.8 3-1.7a.5.5 0 0 1 .7.6z" />
  </svg>
);
export const InstagramIcon = (p) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width={16} height={16} {...p} aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <line x1="17.4" y1="6.6" x2="17.4" y2="6.6" />
  </svg>
);

const channelConfig = {
  Email: { Icon: MailIcon, color: '#64748b', bg: '#f1f5f9' },
  'Website Chat': { Icon: GlobeIcon, color: '#4f46e5', bg: '#eef2ff' },
  WhatsApp: { Icon: WhatsAppIcon, color: '#22a546', bg: '#ecfdf5' },
  Messenger: { Icon: MessengerIcon, color: '#1289fe', bg: '#eff6ff' },
  Instagram: { Icon: InstagramIcon, color: '#e6457c', bg: '#fdf2f8' },
  SMS: { Icon: SmsIcon, color: '#d97706', bg: '#fffbeb' },
};

const ChannelChip = ({ channel, size = 14, showLabel = true }) => {
  const cfg = channelConfig[channel] || { Icon: SmsIcon, color: '#64748b', bg: '#f1f5f9' };
  const { Icon, color, bg } = cfg;
  return (
    <span className="channel-chip">
      <span className="ico" style={{ background: bg, color }}>
        <Icon width={size} height={size} />
      </span>
      {showLabel && <span>{channel}</span>}
    </span>
  );
};

export default ChannelChip;
