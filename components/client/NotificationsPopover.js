'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, X, Volume2, VolumeX } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { wsService } from '@/lib/websocket';

// Format time ago
const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const NotificationsPopover = ({ user }) => {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [isClient, setIsClient] = useState(false);
    const [audioUnlocked, setAudioUnlocked] = useState(false);

    const router = useRouter();
    const audioRef = useRef(null);
    const popoverRef = useRef(null);

    useEffect(() => {
        setIsClient(true);
        const saved = localStorage.getItem('notifSound');
        if (saved !== null) setSoundEnabled(JSON.parse(saved));
    }, []);

    // Unlock audio context silently (no sound) on first user interaction
    useEffect(() => {
        if (audioUnlocked) return;

        const unlockAudio = () => {
            if (audioRef.current && !audioUnlocked) {
                // Create a silent audio context unlock without playing
                audioRef.current.volume = 0;
                audioRef.current.play()
                    .then(() => {
                        audioRef.current.pause();
                        audioRef.current.currentTime = 0;
                        audioRef.current.volume = 1; // Restore volume
                        setAudioUnlocked(true);
                    })
                    .catch(() => {});

                // Remove listeners after first successful unlock attempt
                window.removeEventListener('click', unlockAudio);
                window.removeEventListener('touchstart', unlockAudio);
            }
        };

        window.addEventListener('click', unlockAudio, { once: true });
        window.addEventListener('touchstart', unlockAudio, { once: true });

        return () => {
            window.removeEventListener('click', unlockAudio);
            window.removeEventListener('touchstart', unlockAudio);
        };
    }, [audioUnlocked]);

    useEffect(() => {
        if (isClient) localStorage.setItem('notifSound', JSON.stringify(soundEnabled));
    }, [soundEnabled, isClient]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            if (window.innerWidth < 640) {
                document.body.style.overflow = 'hidden'; 
            }
            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
                document.body.style.overflow = 'auto';
            };
        }
    }, [isOpen]);

    const playSound = useCallback(() => {
        if (soundEnabled && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play()
                .then(() => {
                    // Sound played successfully
                    console.log('Notification sound played');
                })
                .catch(err => {
                    console.log('Audio play failed:', err.message);
                });
        }
    }, [soundEnabled]);

    useEffect(() => {
        if (!isClient || !user?.token) return;

        const initWS = async () => {
            // Ensure WebSocket is connected
            if (!wsService.isConnected) {
                await wsService.connect(user.token);
            }

            // Subscribe to real-time notifications
            const unsubscribe = wsService.subscribe('new_notification', (payload) => {
                if (payload.userId.toString() === user._id.toString()) {
                    const incomingNotif = {
                        ...payload.notification,
                        user: payload.notification.user || { name: 'Someone', avatar: '/default-avatar.png' },
                        _id: payload.notification._id || Date.now() // Ensure unique ID
                    };
                    setNotifications(prev => [incomingNotif, ...prev]);
                    setUnreadCount(prev => prev + 1);
                    playSound();
                }
            });
            return unsubscribe;
        };

        let cleanup;
        initWS().then(unsub => { cleanup = unsub; });
        
        return () => {
            if (cleanup) cleanup();
        };
    }, [isClient, user, playSound]);

    const load = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            const res = await fetch('/ClientApi/notifications');
            const data = await res.json();
            if (data.success) {
                setNotifications(data.notifications || []);
                setUnreadCount(data.unreadCount || 0);
            }
        } catch (err) {
            console.error("Failed load", err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => { load(); }, [load]);

    const markAll = async (e) => {
        e.stopPropagation();
        try {
            await fetch('/ClientApi/notifications', { method: 'PATCH' });
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (e) { console.error(e); }
    };

    const markAsRead = async (id) => {
        try {
            await fetch('/ClientApi/notifications', {
                method: 'PUT',
                body: JSON.stringify({ notificationId: id })
            });
            setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (e) { console.error(e); }
    };

    if (!user) return null;

    return (
        <div className="relative flex items-center" ref={popoverRef}>
            <audio ref={audioRef} src="/notification-sound.mp3" preload="auto" />
            
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-1.5 text-white bg-white/10 rounded-full hover:bg-white/20 transition-all focus:outline-none"
                aria-label="Notifications"
                aria-expanded={isOpen}
                aria-haspopup="dialog"
            >
                <Bell className="size-4 sm:size-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] bg-red-500 text-white text-[9px] flex items-center justify-center font-bold rounded-full ring-2 ring-indigo-600">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[999] sm:hidden" />

                    <div className={`
                        fixed inset-x-4 top-[12%] bottom-[12%] 
                        sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 
                        w-auto sm:w-[340px] bg-white rounded-2xl shadow-2xl 
                        border border-gray-100 z-[1000] flex flex-col overflow-hidden 
                        max-h-[70vh] sm:max-h-[520px]
                        animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-300
                    `}>
                        
                        <div className="p-3 bg-gray-50 border-b flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                                {unreadCount > 0 && (
                                    <button 
                                        onClick={markAll} 
                                        className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded transition-colors hover:bg-blue-100"
                                        aria-label="Mark all notifications as read"
                                    >
                                        Mark All
                                    </button>
                                )}
                            </div>
                            <div className="flex items-center gap-1">
                                <button 
                                    onClick={() => setSoundEnabled(!soundEnabled)} 
                                    className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                                    aria-label={soundEnabled ? "Disable notification sound" : "Enable notification sound"}
                                    aria-pressed={soundEnabled}
                                >
                                    {soundEnabled ? <Volume2 size={16}/> : <VolumeX size={16}/>}
                                </button>
                                <button 
                                    onClick={() => setIsOpen(false)}
                                    className="p-1 text-gray-400 hover:text-red-500 sm:hidden transition-colors"
                                    aria-label="Close notifications"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-white scrollbar-thin scrollbar-thumb-gray-200">
                            {loading ? (
                                <div className="py-14 text-center flex flex-col items-center">
                                    <div className="size-8 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
                                    <p className="text-xs text-gray-400 font-medium">Syncing...</p>
                                </div>
                            ) : notifications.length === 0 ? (
                                <div className="py-12 text-center px-8">
                                    <Bell className="text-gray-200 size-7 mx-auto mb-2" />
                                    <p className="text-gray-500 font-bold text-xs">All caught up!</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-50">
                                    {notifications.map(n => (
                                        <div 
                                            key={n._id} 
                                            onClick={() => { 
                                                if (!n.read) markAsRead(n._id);
                                                
                                                // NAVIGATION LOGIC BASED ON CONTENTTYPE
                                                if (n.contentSlug) {
                                                    let route = '/mobiles/'; // Default
                                                    if (n.contentType === 'news') route = '/news/';
                                                    else if (n.contentType === 'article') route = '/articles/';
                                                    else if (n.contentType === 'gadget') route = '/gadgets/';
                                                    
                                                    router.push(`${route}${n.contentSlug}`);
                                                }
                                                
                                                setIsOpen(false); 
                                            }} 
                                            className={`p-3 flex gap-2 cursor-pointer transition-all duration-200 ${!n.read ? 'bg-indigo-50/40 hover:bg-indigo-50/60' : 'hover:bg-gray-50'}`}
                                        >
                                            <div className="relative shrink-0">
                                                <div className="size-9 rounded-full border-2 border-white shadow-sm overflow-hidden bg-gray-100">
                                                    <Image 
                                                        src={n.user?.avatar || '/default-avatar.png'} 
                                                        width={36} height={36} 
                                                        className="size-full object-cover" 
                                                        alt="User" unoptimized
                                                    />
                                                </div>
                                                {!n.read && (
                                                    <span className="absolute top-0 right-0 size-2.5 bg-blue-600 rounded-full border-2 border-white"></span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-[12px] text-gray-800 leading-tight">
                                                    <span className="font-bold text-gray-900">{n.user?.name}</span> {
                                                        n.type === 'comment_reply' ? 'replied to you' : 
                                                        n.type === 'commentlike' ? 'liked your comment' : 
                                                        'interacted with you'
                                                    }
                                                </p>
                                                <p className="text-[10px] text-gray-400 mt-1 font-medium">{formatTimeAgo(n.createdAt)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-2 bg-gray-50 border-t text-center">
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest italic">DeviceDecode Live</p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationsPopover;