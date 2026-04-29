// Extracted from components/ServiceBooking.tsx — cart state management.
import { useState, useCallback, useMemo } from 'react';
import type { MenuItem, ServiceType, QrLocationData } from '../types';
import { addServiceRequest } from '../services/serviceRequestService';

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

interface UseServiceCartProps {
  serviceType: ServiceType;
  roomNumber: string;
  qrLocation?: QrLocationData | null;
  onOrderPlaced: () => void;
  onError?: (msg: string) => void;
}

export const useServiceCart = ({ serviceType, roomNumber, qrLocation, onOrderPlaced, onError }: UseServiceCartProps) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOrderPlaced, setIsOrderPlaced] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const addToCart = useCallback((item: MenuItem) => {
    setAddingItemId(item.id);
    setCartItems(prev => {
      const existing = prev.find(c => c.item.id === item.id);
      if (existing) {
        return prev.map(c => c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { item, quantity: 1 }];
    });
    if ('vibrate' in navigator) navigator.vibrate(50);
    setTimeout(() => setAddingItemId(null), 1000);
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCartItems(prev => {
      const existing = prev.find(c => c.item.id === id);
      if (!existing) return prev;
      if (existing.quantity > 1) {
        return prev.map(c => c.item.id === id ? { ...c, quantity: c.quantity - 1 } : c);
      }
      return prev.filter(c => c.item.id !== id);
    });
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  // Flatten cart for API submission (backward-compatible)
  const cart = useMemo(() => cartItems.flatMap(c => Array(c.quantity).fill(c.item)), [cartItems]);

  const totalPrice = useMemo(() => cartItems.reduce((sum, c) => sum + c.item.price * c.quantity, 0), [cartItems]);
  const totalCount = useMemo(() => cartItems.reduce((sum, c) => sum + c.quantity, 0), [cartItems]);

  const handlePlaceOrder = useCallback(() => {
    if (cartItems.length === 0 || isSubmitting) return;
    setShowConfirm(true);
  }, [cartItems.length, isSubmitting]);

  const confirmAndPlace = useCallback(async () => {
    if (cartItems.length === 0 || isSubmitting) return;
    setShowConfirm(false);
    setIsSubmitting(true);
    try {
      await addServiceRequest({
        id: Date.now().toString(),
        type: serviceType,
        status: 'PENDING',
        details: '',
        items: cart,
        roomNumber,
        timestamp: Date.now(),
        qrLocation: qrLocation ?? undefined,
      });
      setIsOrderPlaced(true);
      setTimeout(onOrderPlaced, 3000);
    } catch (error: any) {
      const msg = error?.response?.data?.error || error?.message || 'Something went wrong. Please try again.';
      if (onError) onError(msg);
      else console.error('Failed to place order:', msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [cart, cartItems.length, isSubmitting, serviceType, roomNumber, onOrderPlaced, onError]);

  return { cart, cartItems, addToCart, removeFromCart, clearCart, addingItemId, totalPrice, totalCount, isSubmitting, isOrderPlaced, handlePlaceOrder, showConfirm, setShowConfirm, confirmAndPlace };
};
