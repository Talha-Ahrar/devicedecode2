'use client';

import { useState } from 'react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushSubscribeButton({ className = '' }) {
  const [status, setStatus] = useState('idle');

  const handleSubscribe = async () => {
    try {
      if (!('serviceWorker' in navigator)) return;
      if (!('PushManager' in window)) return;

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) return;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });

      setStatus('saving');
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription)
      });
      setStatus('subscribed');
    } catch {
      setStatus('error');
    }
  };

  return (
    <button
      onClick={handleSubscribe}
      className={`px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition ${className}`}
      aria-label="Enable news notifications"
      type="button"
    >
      {status === 'subscribed' ? 'Notifications Enabled' : 'Enable Notifications'}
    </button>
  );
}
