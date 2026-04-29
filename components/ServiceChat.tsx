import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, X, User, Shield, Globe, Languages, ChevronLeft, CheckCheck, Zap } from 'lucide-react';
import { ChatMessage } from '../types';
import { getServiceMessages, sendServiceMessage, markServiceMessagesAsRead, getServiceUnreadCount, getUsers } from '../services/dataService';
import { apiClient } from '../services/apiClient';
import { translateForGuest } from '../services/ride/rideTranslationService';
import { useTranslation } from '../contexts/LanguageContext';
import { useAdaptivePolling } from '../hooks/useAdaptivePolling';
import { useToast } from '../hooks/useToast';

interface ServiceChatProps {
    serviceType: string;
    roomNumber: string;
    label?: string; // e.g. "Driver" or "Kitchen"
    autoOpen?: boolean;
    /** user=guest, staff=reception/hotel, driver=buggy driver app (same DB messages as staff, separate read-receipt id). */
    userRole?: 'user' | 'staff' | 'driver';
    onClose?: () => void;
    hideFloatingButton?: boolean; // Hide the floating toggle button
    isOpen?: boolean; // Control open state from parent
    onToggle?: (isOpen: boolean) => void; // Callback when chat is toggled
    onNewMessage?: (msg: ChatMessage) => void; // Callback for notification
    inline?: boolean; // If true, renders as a panel without fixed backdrop
    fullScreen?: boolean; // If true, always full screen (no modal card on larger screens)
    /** Leave space at bottom for fixed tab bar (e.g. driver bottom nav). */
    reserveBottomNav?: boolean;
}

const SUPPORTED_LANGUAGES = [
    'Original', 
    'Vietnamese', 
    'English', 
    'Korean', 
    'Japanese', 
    'Chinese', 
    'French', 
    'Russian'
];

const ServiceChat: React.FC<ServiceChatProps> = ({ 
    serviceType, 
    roomNumber, 
    label = "Staff", 
    autoOpen = false, 
    userRole = 'user',
    onClose,
    hideFloatingButton = false,
    isOpen: controlledIsOpen,
    onToggle,
    onNewMessage,
    inline = false,
    fullScreen = false,
    reserveBottomNav = false,
}) => {
    const isStaffSide = userRole === 'staff' || userRole === 'driver';
    /** Aligned with mapChatMessageToFrontend (model → staff). */
    const messageRoleMe = isStaffSide ? 'staff' : 'user';

    const { t, language } = useTranslation();
    const { showToast } = useToast();

    const getQuickMessages = () => {
        const common = [
            { label: 'Confirming', content: 'We have received your request and are processing it now.' },
            { label: 'On my way', content: 'Our staff is on the way to your room.' },
            { label: 'Completed', content: 'We have completed your request. Is there anything else you need?' },
        ];

        switch (serviceType) {
            case 'DINING':
                return [
                    { label: 'Prep Time', content: 'Your order is being prepared and will be delivered in 20-30 minutes.' },
                    { label: 'Enjoy', content: 'Your meal has been delivered. Enjoy your meal!' },
                    ...common
                ];
            case 'SPA':
                return [
                    { label: 'Availability', content: 'We are checking therapist availability for your requested time.' },
                    { label: 'Ready', content: 'Your treatment room is ready. We look forward to seeing you at the Spa.' },
                    ...common
                ];
            case 'HOUSEKEEPING':
                return [
                    { label: 'Schedule', content: 'Housekeeping will be at your room shortly to assist you.' },
                    { label: 'Replenished', content: 'The items you requested have been placed in your room.' },
                    ...common
                ];
            case 'BUTLER':
                return [
                    { label: 'Assistance', content: 'Your personal butler is attending to your request immediately.' },
                    ...common
                ];
            case 'BUGGY':
                return [
                    { label: t('quick_msg_rain'), content: t('quick_msg_rain_content') },
                    { label: t('quick_msg_way'), content: t('quick_msg_way_content') },
                    { label: t('quick_msg_arrived'), content: t('quick_msg_arrived_content') },
                    { label: t('quick_msg_wait'), content: t('quick_msg_wait_content') },
                ];
            default:
                return common;
        }
    };

    const QUICK_MESSAGES = getQuickMessages();
    const [internalIsOpen, setInternalIsOpen] = useState(autoOpen);
    const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isSending, setIsSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const prevUnreadCountRef = useRef(0);
    const isFirstFetchRef = useRef(true);
    const lastMessageIdRef = useRef<string | null>(null);

    // Map app language (ISO code, full name, or variant) to translation language name
    const mapAppLangToTranslateLang = (appLang: string): string => {
        const langMap: Record<string, string> = {
            // Full names (lowercase for case-insensitive lookup)
            'english': 'English',
            'vietnamese': 'Vietnamese',
            'korean': 'Korean',
            'japanese': 'Japanese',
            'chinese': 'Chinese',
            'french': 'French',
            'russian': 'Russian',
            // ISO codes
            'en': 'English',
            'vi': 'Vietnamese',
            'ko': 'Korean',
            'ja': 'Japanese',
            'zh': 'Chinese',
            'fr': 'French',
            'ru': 'Russian',
            // Common country code variants
            'vn': 'Vietnamese',
            'kr': 'Korean',
            'jp': 'Japanese',
            'cn': 'Chinese',
            'tw': 'Chinese',
            'gb': 'English',
            'us': 'English',
            'au': 'English',
            'ph': 'English',
            'za': 'English',
        };
        return langMap[appLang.toLowerCase().trim()] || 'Original';
    };

    // Translation State - Auto-set to app language
    const [targetLang, setTargetLang] = useState(() => mapAppLangToTranslateLang(language));
    const [showLangSelector, setShowLangSelector] = useState(false);
    const [showQuickMessages, setShowQuickMessages] = useState(false);
    const [translatedCache, setTranslatedCache] = useState<Record<string, string>>({});
    const [userManuallyChangedLang, setUserManuallyChangedLang] = useState(false);
    const [guestLanguage, setGuestLanguage] = useState<string | null>(null);
    
    // Play sound when new message arrives
    const playNewMessageSound = useCallback(() => {
        try {
            const audio = new Audio('/sounds/message-receive.mp3');
            audio.volume = 0.5;
            audio.play().catch(() => {}); // Ignore autoplay restriction errors
        } catch (e) {}
    }, []);

    // Fetch guest language from database
    useEffect(() => {
        const fetchGuestLanguage = async () => {
            if (roomNumber) {
                try {
                    const users = await getUsers();
                    const guest = users.find(u => u.roomNumber === roomNumber && u.role === 'GUEST');
                    if (guest && guest.language) {
                        const guestLang = guest.language;
                        setGuestLanguage(guestLang);
                        if (userRole === 'user' && !userManuallyChangedLang) {
                            const guestLangMapped = mapAppLangToTranslateLang(guestLang);
                            setTargetLang(guestLangMapped);
                            setTranslatedCache({});
                        }
                    }
                } catch (error) {
                    console.error('[ServiceChat] Failed to fetch guest language:', error);
                }
            }
            
            if (isStaffSide && !userManuallyChangedLang) {
                const appLangMapped = mapAppLangToTranslateLang(language);
                setTargetLang(appLangMapped);
            }
        };
        
        fetchGuestLanguage();
    }, [userRole, roomNumber, userManuallyChangedLang, language]);

    // Use Adaptive Polling for messages
    useAdaptivePolling(async () => {
        try {
            const msgs = await getServiceMessages(roomNumber, serviceType);
            
            if (msgs.length > 0) {
                const latest = msgs[msgs.length - 1];
                if (lastMessageIdRef.current && latest.id !== lastMessageIdRef.current) {
                    // New message arrived
                    if (latest.role !== messageRoleMe) {
                        playNewMessageSound();
                        if (onNewMessage) onNewMessage(latest);
                    }
                }
                lastMessageIdRef.current = latest.id;
            }

            if (msgs.length !== messages.length || JSON.stringify(msgs) !== JSON.stringify(messages)) {
                setMessages(msgs);
            }
        } catch (error) {
            console.error('Failed to fetch messages:', error);
        }
    }, { 
        enabled: isOpen,
        activeInterval: 3000, // Faster polling when open
        idleInterval: 10000,
        backgroundInterval: 60000 
    });

    // Polling for unread count when closed
    useAdaptivePolling(async () => {
        if (isOpen) return;

        try {
            const countObj = await getServiceUnreadCount(roomNumber, serviceType, userRole as 'user' | 'staff' | 'driver');
            const count = typeof countObj === 'number' ? countObj : (countObj as any).unreadCount || 0;
            const prevCount = prevUnreadCountRef.current;
            
            if (!isFirstFetchRef.current && prevCount >= 0 && count > prevCount) {
                // If unread count increased, we can notify parent
                playNewMessageSound();
            }
            
            setUnreadCount(count);
            prevUnreadCountRef.current = count;
            isFirstFetchRef.current = false;
        } catch (error) {
            console.error('Failed to fetch unread count:', error);
        }
    }, { 
        enabled: !isOpen,
        activeInterval: 5000, // Faster check
        idleInterval: 30000,
        backgroundInterval: 60000 
    });

    // Handle Manual Translation
    useEffect(() => {
        const translateIncoming = async () => {
            if (targetLang === 'Original') return;

            const msgsToTranslate = messages.filter(msg => 
                msg.role !== messageRoleMe && 
                !translatedCache[msg.id] && 
                (!msg.translatedText || msg.targetLanguage !== targetLang) && // Backend didn't translate or wrong lang
                msg.text && msg.text.trim()
            );

            if (msgsToTranslate.length === 0) return;

            const newTranslations: Record<string, string> = {};
            await Promise.all(msgsToTranslate.map(async (msg) => {
                try {
                    const result = await apiClient.post<{ translated: string }>('/chatbot/guest/translate', { text: msg.text, targetLanguage: targetLang });
                    const translated = result?.translated || msg.text;
                    if (translated && translated !== msg.text) {
                        newTranslations[msg.id] = translated;
                    }
                } catch (error) {
                    console.error(`[ServiceChat] Failed to translate message ${msg.id}:`, error);
                }
            }));

            if (Object.keys(newTranslations).length > 0) {
                setTranslatedCache(prev => ({ ...prev, ...newTranslations }));
            }
        };

        translateIncoming();
    }, [messages, targetLang, userRole, messageRoleMe]);

    // Auto-scroll and mark as read
    useEffect(() => {
        if (isOpen && messages.length > 0) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            const lastMessage = messages[messages.length - 1];
            if (lastMessage && lastMessage.id) {
                const idNum = parseInt(lastMessage.id);
                if (!isNaN(idNum)) {
                    markServiceMessagesAsRead(roomNumber, serviceType, idNum, userRole as 'user' | 'staff' | 'driver');
                }
            }
        }
    }, [messages, isOpen, roomNumber, serviceType, userRole]);

    const handleSend = async (textToSend?: string) => {
        const messageText = textToSend || input.trim();
        if (!messageText || isSending) return;

        setIsSending(true);
        if (!textToSend) setInput('');

        try {
            let translatedText: string | undefined = undefined;
            let targetLanguageForBackend: string | undefined = undefined;

            // Staff/driver sending message: attempt translation for guest
            if (isStaffSide) {
                // Determine target language for translation
                // Use English if guest language is unknown/unset
                const target = guestLanguage ? mapAppLangToTranslateLang(guestLanguage) : 'English';
                targetLanguageForBackend = target;

                if (target !== 'Original') {
                    try {
                        // Add timeout to prevent hanging if translation API is unreachable
                        const translateWithTimeout = Promise.race([
                            translateForGuest(messageText, target),
                            new Promise<string>((_, reject) => setTimeout(() => reject(new Error('Translation timeout')), 5000))
                        ]);
                        const translated = await translateWithTimeout;
                        if (translated && translated !== messageText) {
                            translatedText = translated;
                        } else if (target !== 'English') {
                            showToast('warning', t('chat_translation_fallback') || 'Could not translate, sent in original language');
                        }
                    } catch (err) {
                        showToast('warning', t('chat_translation_fallback') || 'Could not translate, sent in original language');
                    }
                }
            }

            await sendServiceMessage(
                roomNumber,
                serviceType,
                messageText,
                isStaffSide ? 'staff' : 'user',
                translatedText,
                targetLanguageForBackend
            );

            const msgs = await getServiceMessages(roomNumber, serviceType);
            setMessages(msgs);
            if (textToSend) setShowQuickMessages(false);
        } catch (error) {
            console.error('Failed to send message:', error);
            showToast('error', t('chat_send_failed') || 'Failed to send message');
            if (!textToSend) setInput(messageText);
        } finally {
            setIsSending(false);
        }
    };

    const handleClose = async () => {
        if (controlledIsOpen === undefined) setInternalIsOpen(false);
        if (onToggle) onToggle(false);
        
        if (messages.length > 0) {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage && lastMessage.id) {
                const idNum = parseInt(lastMessage.id);
                if (!isNaN(idNum)) {
                    await markServiceMessagesAsRead(roomNumber, serviceType, idNum, userRole as 'user' | 'staff' | 'driver');
                }
            }
        }
        if (onClose) onClose();
    };

    if (!isOpen) return null;

    const chatContent = (
        <div
            className={`bg-[#f8fafc] w-full h-full flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-300 ${inline ? '' : fullScreen ? 'shadow-none' : 'sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-[2.5rem] shadow-2xl sm:border sm:border-white/20'}`}
            onClick={(e) => {
                e.stopPropagation();
                // Close language selector when tapping outside it
                if (showLangSelector) setShowLangSelector(false);
            }}
        >
            {/* Header */}
            <div
                className="bg-white px-3 sm:px-5 py-3 sm:py-4 flex justify-between items-center shadow-sm border-b border-emerald-100/50 shrink-0 z-10"
                style={!inline ? { paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0.75rem))' } : undefined}
            >
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    {!inline && (
                        <button
                            type="button"
                            onClick={handleClose}
                            className="p-2 -ml-1 hover:bg-gray-100 rounded-full transition-all active:scale-90 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                        >
                            <ChevronLeft size={24} className="text-gray-600" />
                        </button>
                    )}
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-md flex-shrink-0 relative">
                        {userRole === 'user' ? <Shield size={16} className="text-white sm:w-[18px] sm:h-[18px]" /> : <User size={16} className="text-white sm:w-[18px] sm:h-[18px]" />}
                        <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-emerald-500 border-2 border-white rounded-full" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-extrabold text-sm sm:text-[15px] text-gray-900 truncate tracking-tight">{label}</h3>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Online</span>
                            {isStaffSide && guestLanguage && (
                                <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-md font-black uppercase tracking-tighter border border-emerald-100">
                                    Guest: {mapAppLangToTranslateLang(guestLanguage)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-0.5 flex-shrink-0">
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setShowLangSelector(!showLangSelector); }}
                        className={`p-2.5 rounded-2xl transition-all active:scale-90 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation ${targetLang !== 'Original' ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <Globe size={20} />
                    </button>
                    {!inline && (
                        <button type="button" onClick={handleClose} className="hidden sm:flex hover:bg-gray-100 p-2.5 rounded-2xl transition-all active:scale-90 text-gray-400 min-w-[44px] min-h-[44px] items-center justify-center"><X size={20}/></button>
                    )}
                </div>

                {/* Language Selector Overlay */}
                {showLangSelector && (
                    <div
                        className="absolute top-16 sm:top-20 right-3 sm:right-5 bg-white text-gray-800 rounded-3xl shadow-2xl border border-emerald-50 py-3 w-48 sm:w-56 animate-in fade-in slide-in-from-top-4 z-[100]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <p className="px-4 sm:px-5 py-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('chat_translate_to') || 'Translate to'}</p>
                        <div className="max-h-[40vh] sm:max-h-[300px] overflow-y-auto no-scrollbar">
                            {SUPPORTED_LANGUAGES.map(lang => (
                                <button
                                    key={lang}
                                    type="button"
                                    onClick={() => {
                                        if (lang !== targetLang) setTranslatedCache({});
                                        setTargetLang(lang);
                                        setUserManuallyChangedLang(true);
                                        setShowLangSelector(false);
                                    }}
                                    className={`w-full text-left px-4 sm:px-5 py-3 text-[13px] font-bold transition-all min-h-[44px] flex items-center touch-manipulation ${targetLang === lang ? 'text-emerald-600 bg-emerald-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
                                >
                                    <div className="flex items-center justify-between w-full">
                                        {lang}
                                        {targetLang === lang && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Messages Area */}
            <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 sm:space-y-5 scroll-smooth no-scrollbar overscroll-contain"
            >
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center p-6 sm:p-8 animate-in fade-in duration-700">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 rounded-[1.5rem] sm:rounded-[2rem] flex items-center justify-center mb-4 sm:mb-5 shadow-inner">
                            <MessageCircle size={28} className="text-emerald-500/50 sm:w-8 sm:h-8" />
                        </div>
                        <p className="text-sm sm:text-base font-bold text-gray-800">{t('chat_no_messages') || 'No messages yet'}</p>
                        <p className="text-xs sm:text-sm text-gray-400 mt-1 font-medium">
                            {t('chat_start_conversation').replace(/\{\{LABEL\}\}/g, label)}
                        </p>
                    </div>
                )}

                {messages.map((msg, idx) => {
                    const isMe = msg.role === messageRoleMe;
                    const nextIsMe = messages[idx + 1]?.role === messageRoleMe;
                    const isLastInGroup = !nextIsMe;

                    let displayText = msg.text;
                    let isTranslated = false;
                    let displayTargetLang = targetLang;

                    if (!isMe && targetLang !== 'Original') {
                        if (translatedCache[msg.id]) {
                            displayText = translatedCache[msg.id];
                            isTranslated = true;
                        } else if (msg.translatedText && msg.targetLanguage === targetLang) {
                            displayText = msg.translatedText;
                            isTranslated = true;
                        }
                    } else if (isMe && msg.translatedText && msg.targetLanguage) {
                        isTranslated = true;
                        displayTargetLang = msg.targetLanguage;
                    }

                    const timeLabel = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
                    const showLabel = idx === 0 || messages[idx-1].role !== msg.role;

                    return (
                        <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                            {showLabel && (
                                <span className={`text-[10px] font-black uppercase tracking-widest mb-1 px-1 ${isMe ? 'text-emerald-700 text-right' : 'text-gray-500 text-left'}`}>
                                    {isMe ? (t('you') || 'You') : label}
                                </span>
                            )}
                            <div className={`relative max-w-[85%] sm:max-w-[88%] rounded-[1.5rem] sm:rounded-[1.75rem] px-4 py-3 sm:px-5 sm:py-3.5 text-[14px] shadow-sm transition-all leading-relaxed ${
                                isMe
                                    ? 'bg-emerald-600 text-white rounded-tr-none'
                                    : 'bg-white text-gray-800 border border-emerald-50 rounded-tl-none'
                            }`}>
                                <p className="font-medium whitespace-pre-wrap break-words">{displayText}</p>

                                {isTranslated && (
                                    <div className={`flex items-center gap-1.5 mt-2 pt-2 border-t text-[10px] font-bold uppercase tracking-wide ${isMe ? 'border-white/10 text-emerald-100' : 'border-gray-50 text-emerald-600'}`}>
                                        <Languages size={11} className="flex-shrink-0" />
                                        <span className="truncate">{isMe ? `Sent in ${displayTargetLang}` : `Translated to ${targetLang}`}</span>
                                    </div>
                                )}

                                <div className={`flex items-center gap-1.5 mt-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <span className={`text-[9px] font-bold tracking-tighter opacity-60 ${isMe ? 'text-white' : 'text-gray-400'}`}>
                                        {timeLabel}
                                    </span>
                                    {isMe && <CheckCheck size={11} className="text-emerald-200" />}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Quick Messages Panel */}
            {isStaffSide && showQuickMessages && (
                <div className="px-3 sm:px-4 py-2 bg-white border-t border-emerald-50 animate-in slide-in-from-bottom-4 duration-300">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest px-1">{t('quick_msg_title')}</p>
                        <button type="button" onClick={() => setShowQuickMessages(false)} className="text-gray-400 hover:text-gray-600 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center touch-manipulation">
                            <X size={14} />
                        </button>
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-40 sm:max-h-48 overflow-y-auto no-scrollbar pb-2">
                        {QUICK_MESSAGES.map((q, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => handleSend(q.content)}
                                disabled={isSending}
                                className={`text-left px-3 sm:px-4 py-2.5 sm:py-3 border rounded-2xl transition-all touch-manipulation ${
                                    isSending
                                        ? 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                                        : 'bg-emerald-50/50 hover:bg-emerald-100/50 border-emerald-100/50 active:scale-[0.98]'
                                }`}
                            >
                                <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wide mb-0.5">{q.label}</p>
                                <p className="text-[13px] text-gray-700 font-medium line-clamp-1">{q.content}</p>
                            </button>
                        ))}
                        {isSending && (
                            <p className="text-center text-xs text-emerald-600 font-semibold py-1 animate-pulse">{t('sending') || 'Sending...'}</p>
                        )}
                    </div>
                </div>
            )}

            {/* Input Area */}
            <div
                className="p-3 sm:p-4 bg-white border-t border-gray-100 shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]"
                style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}
            >
                <div className="flex items-center gap-2 sm:gap-3 max-w-4xl mx-auto">
                    {isStaffSide && (
                        <button
                            type="button"
                            onClick={() => setShowQuickMessages(!showQuickMessages)}
                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-all active:scale-90 shrink-0 touch-manipulation ${showQuickMessages ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                            title={t('quick_msg_title')}
                        >
                            <Zap size={18} className={`sm:w-5 sm:h-5 ${showQuickMessages ? 'fill-current' : ''}`} />
                        </button>
                    )}
                    <div className="flex-1 relative flex items-center gap-2 bg-gray-50 rounded-[1.5rem] sm:rounded-[1.75rem] px-3 sm:px-5 py-1.5 sm:py-2 border border-transparent focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:border-emerald-200 transition-all shadow-inner">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleSend()}
                            onFocus={() => { setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 300); }}
                            placeholder={t('chat_type_message') || 'Type a message...'}
                            enterKeyHint="send"
                            disabled={isSending}
                            className="flex-1 bg-transparent border-none py-2.5 sm:py-3 text-[15px] font-medium focus:outline-none placeholder:text-gray-400 text-gray-900 disabled:opacity-50 min-w-0"
                        />
                        <button
                            type="button"
                            onClick={() => handleSend()}
                            disabled={!input.trim() || isSending}
                            className="w-10 h-10 sm:w-11 sm:h-11 bg-emerald-600 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-700 disabled:opacity-30 disabled:grayscale transition-all shadow-md shadow-emerald-200 active:scale-90 shrink-0 touch-manipulation"
                        >
                            <Send size={17} className={`sm:w-[18px] sm:h-[18px] ${input.trim() && !isSending ? 'translate-x-0.5 -translate-y-0.5' : ''}`} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    if (inline) return chatContent;

    /** Match DriverTabs: min-h-[60px] bar + bottom padding max(12px, safe-area) + small slack for shadow. */
    const reserveBottomOffset = 'calc(4rem + max(0.75rem, env(safe-area-inset-bottom, 0px)))';

    return (
        <div
            className={`fixed z-[99999] flex items-center justify-center ${reserveBottomNav ? 'top-0 left-0 right-0' : 'inset-0'} ${fullScreen ? 'bg-white' : 'bg-white sm:bg-black/40 p-0 sm:p-4'}`}
            style={reserveBottomNav ? { bottom: reserveBottomOffset } : undefined}
        >
            {chatContent}
        </div>
    );
};

export default ServiceChat;
