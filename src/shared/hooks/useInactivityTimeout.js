/**
 * useInactivityTimeout Hook
 *
 * Monitors user activity and triggers logout after specified inactivity period.
 * Security feature: Protects user sessions from unauthorized access on unattended devices.
 *
 * @param {number} timeoutMs - Inactivity timeout in milliseconds (default: 15 minutes)
 * @param {number} warningMs - Warning before logout in milliseconds (default: 2 minutes)
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import { useAuthStore } from '@store';

const DEFAULT_TIMEOUT = 15 * 60 * 1000; // 15 minutes
const DEFAULT_WARNING = 2 * 60 * 1000;  // 2 minutes before timeout

const ACTIVITY_EVENTS = [
  'mousedown',
  'mousemove',
  'keydown',
  'scroll',
  'touchstart',
  'click',
  'wheel',
];

export const useInactivityTimeout = ({
  timeoutMs = DEFAULT_TIMEOUT,
  warningMs = DEFAULT_WARNING,
  onWarning,
  onTimeout,
  enabled = true,
} = {}) => {
  const { isAuthenticated, logout } = useAuthStore();
  const timeoutRef = useRef(null);
  const warningRef = useRef(null);
  const lastActivityRef = useRef(Date.now()); // eslint-disable-line react-hooks/purity
  const [showWarning, setShowWarning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(warningMs);
  const countdownRef = useRef(null);

  const resetTimers = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (warningRef.current) clearTimeout(warningRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);

    if (!enabled || !isAuthenticated) return;

    warningRef.current = setTimeout(() => {
      setShowWarning(true);
      setRemainingTime(warningMs);
      onWarning?.();

      countdownRef.current = setInterval(() => {
        setRemainingTime((prev) => {
          const newTime = prev - 1000;
          if (newTime <= 0) {
            clearInterval(countdownRef.current);
          }
          return Math.max(0, newTime);
        });
      }, 1000);
    }, timeoutMs - warningMs);

    timeoutRef.current = setTimeout(async () => {
      setShowWarning(false);
      if (countdownRef.current) clearInterval(countdownRef.current);

      window.dispatchEvent(
        new CustomEvent('auth:logout', { detail: { reason: 'session_expired' } })
      );

      await logout();
      onTimeout?.();
    }, timeoutMs);
  }, [enabled, isAuthenticated, logout, onWarning, onTimeout, timeoutMs, warningMs]);

  // Handle user activity in this tab, and tell the other tabs about it.
  // Only real activity may be broadcast: a timer here would keep every tab
  // alive forever as soon as two were open.
  const handleActivity = useCallback(() => {
    // Throttle activity handling (max once per second)
    const now = Date.now();
    if (now - lastActivityRef.current < 1000) return;

    resetTimers();
    try {
      localStorage.setItem('lastActivity', now.toString());
    } catch {
      // Ignore localStorage errors
    }
  }, [resetTimers]);

  const extendSession = useCallback(() => {
    resetTimers();
  }, [resetTimers]);

  useEffect(() => {
    if (!enabled || !isAuthenticated) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
      setShowWarning(false);
      return;
    }

    resetTimers();

    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Listen for activity from other tabs
    const handleStorage = (e) => {
      if (e.key === 'lastActivity') {
        resetTimers();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
      window.removeEventListener('storage', handleStorage);

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [enabled, isAuthenticated, handleActivity, resetTimers]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  return {
    showWarning,
    remainingTime,
    extendSession,
    resetTimers,
  };
};
