// Tracks ride status changes, emits toast notifications, and computes activity lists for the bell dropdown
import { useState, useRef, useCallback, useEffect } from 'react';
import { RideRequest, BuggyStatus, User } from '../types';

interface Params {
  rides: RideRequest[];
  users: User[];
  soundEnabled: boolean;
  showCompleted: boolean;
  showAssigned: boolean;
  showActive: boolean;
}

type ActivityType = 'PENDING' | 'ASSIGNED' | 'ACTIVE' | 'COMPLETED';
type Activity = { ride: RideRequest; activityType: ActivityType };

export function useBuggyNotifications({ rides, users, soundEnabled, showCompleted, showAssigned, showActive }: Params) {
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const prevRidesRef = useRef<RideRequest[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);

  const playNotificationSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const audioContext = audioContextRef.current;
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      const duration = 0.6;
      gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.3, audioContext.currentTime + 0.2);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) { console.error('Failed to play notification sound:', error); }
  }, [soundEnabled]);

  useEffect(() => {
    const prevRides = prevRidesRef.current;
    if (prevRides.length > 0) {
      const newRequests = rides.filter(r => r.status === BuggyStatus.SEARCHING && !prevRides.some(p => p.id === r.id));
      rides.forEach(newRide => {
        const prev = prevRides.find(p => p.id === newRide.id);
        if (!prev) return;
        const driver = users.find(u => u.id === newRide.driverId);
        const dn = driver?.lastName || 'Driver';
        const gn = newRide.guestName || `Guest ${newRide.roomNumber}`;
        if (prev.status === BuggyStatus.SEARCHING && newRide.status === BuggyStatus.ASSIGNED) {
          setNotification({ message: `✅ Driver ${dn} accepted booking for ${gn}`, type: 'success' });
          playNotificationSound();
        }
        if (prev.status === BuggyStatus.ASSIGNED && (newRide.status === BuggyStatus.ARRIVING || newRide.status === BuggyStatus.ON_TRIP)) {
          const action = newRide.status === BuggyStatus.ARRIVING ? 'arrived' : 'picked up';
          setNotification({ message: `🚗 Driver ${dn} ${action} ${gn}`, type: 'info' });
          playNotificationSound();
        }
        if (prev.status !== BuggyStatus.COMPLETED && newRide.status === BuggyStatus.COMPLETED) {
          setNotification({ message: `✅ Buggy completed: ${gn} (${newRide.pickup} → ${newRide.destination})`, type: 'success' });
          playNotificationSound();
        }
      });
      if (newRequests.length === 1) {
        setNotification({ message: `🆕 New buggy request from ${newRequests[0].guestName || `Guest ${newRequests[0].roomNumber}`}`, type: 'info' });
        playNotificationSound();
      } else if (newRequests.length > 1) {
        setNotification({ message: `🆕 ${newRequests.length} new buggy requests!`, type: 'info' });
        playNotificationSound();
      }
    }
    prevRidesRef.current = rides;
  }, [rides, users, playNotificationSound]);

  useEffect(() => {
    if (notification) { const timer = setTimeout(() => setNotification(null), 5000); return () => clearTimeout(timer); }
  }, [notification]);

  const getAllActivities = useCallback((): Activity[] => {
    const activities: Activity[] = rides.filter(r => r.status === BuggyStatus.SEARCHING).map(r => ({ ride: r, activityType: 'PENDING' }));
    if (showAssigned) activities.push(...rides.filter(r => r.status === BuggyStatus.ASSIGNED).map(r => ({ ride: r, activityType: 'ASSIGNED' as ActivityType })));
    if (showActive) activities.push(...rides.filter(r => r.status === BuggyStatus.ARRIVING || r.status === BuggyStatus.ON_TRIP).map(r => ({ ride: r, activityType: 'ACTIVE' as ActivityType })));
    if (showCompleted) {
      const recent = rides.filter(r => r.status === BuggyStatus.COMPLETED && Date.now() - (r.completedAt || r.timestamp || 0) < 1800000)
        .sort((a, b) => (b.completedAt || b.timestamp || 0) - (a.completedAt || a.timestamp || 0)).slice(0, 10);
      activities.push(...recent.map(r => ({ ride: r, activityType: 'COMPLETED' as ActivityType })));
    }
    return activities.sort((a, b) => {
      const tA = a.activityType === 'COMPLETED' ? (a.ride.completedAt || 0) : a.ride.timestamp;
      const tB = b.activityType === 'COMPLETED' ? (b.ride.completedAt || 0) : b.ride.timestamp;
      return tB - tA;
    });
  }, [rides, showAssigned, showActive, showCompleted]);

  const getPendingCount = useCallback(() => rides.filter(r => r.status === BuggyStatus.SEARCHING).length, [rides]);

  return { notification, getAllActivities, getPendingCount };
}
