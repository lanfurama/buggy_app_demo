import { useRef, useCallback } from 'react';
import { useToast } from './useToast';

interface ErrorRecoveryOptions {
    maxRetries?: number;
    baseDelay?: number;
    maxDelay?: number;
    backoffMultiplier?: number;
    enableToast?: boolean;
    debugMode?: boolean;
}

interface RetryState {
    attempts: number;
    lastError: Error | null;
    isRetrying: boolean;
}

const DEFAULT_OPTIONS: Required<ErrorRecoveryOptions> = {
    maxRetries: 3,
    baseDelay: 1000, // 1 second
    maxDelay: 30000, // 30 seconds
    backoffMultiplier: 2,
    enableToast: true,
    debugMode: false,
};

/**
 * Advanced error recovery hook with exponential backoff, circuit breaker pattern
 * Perfect for network operations in driver portal
 */
export const useErrorRecovery = (options: Partial<ErrorRecoveryOptions> = {}) => {
    const config = { ...DEFAULT_OPTIONS, ...options };
    const toast = useToast();
    const retryStates = useRef<Map<string, RetryState>>(new Map());
    const circuitBreakers = useRef<Map<string, {
        failures: number;
        lastFailure: number;
        state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
    }>>(new Map());

    // Calculate delay with exponential backoff and jitter
    const calculateDelay = useCallback((attempt: number): number => {
        const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
        const clampedDelay = Math.min(exponentialDelay, config.maxDelay);
        // Add jitter (±25%) to prevent thundering herd
        const jitter = clampedDelay * 0.25 * (Math.random() * 2 - 1);
        return Math.max(500, clampedDelay + jitter);
    }, [config.baseDelay, config.backoffMultiplier, config.maxDelay]);

    // Check circuit breaker state
    const checkCircuitBreaker = useCallback((operationId: string): boolean => {
        const breaker = circuitBreakers.current.get(operationId);
        if (!breaker) return true; // No breaker = allow

        const now = Date.now();
        const timeSinceLastFailure = now - breaker.lastFailure;

        switch (breaker.state) {
            case 'OPEN':
                // Check if we should try half-open
                if (timeSinceLastFailure > 60000) { // 1 minute timeout
                    breaker.state = 'HALF_OPEN';
                    if (config.debugMode) {
                        console.log(`[ErrorRecovery] Circuit breaker ${operationId} -> HALF_OPEN`);
                    }
                    return true;
                }
                return false;
            case 'HALF_OPEN':
            case 'CLOSED':
                return true;
            default:
                return true;
        }
    }, [config.debugMode]);

    // Update circuit breaker on success/failure
    const updateCircuitBreaker = useCallback((operationId: string, success: boolean) => {
        let breaker = circuitBreakers.current.get(operationId);
        if (!breaker) {
            breaker = { failures: 0, lastFailure: 0, state: 'CLOSED' };
            circuitBreakers.current.set(operationId, breaker);
        }

        if (success) {
            breaker.failures = 0;
            breaker.state = 'CLOSED';
            if (config.debugMode) {
                console.log(`[ErrorRecovery] Circuit breaker ${operationId} reset to CLOSED`);
            }
        } else {
            breaker.failures++;
            breaker.lastFailure = Date.now();
            
            // Open circuit after 5 consecutive failures
            if (breaker.failures >= 5) {
                breaker.state = 'OPEN';
                if (config.debugMode) {
                    console.log(`[ErrorRecovery] Circuit breaker ${operationId} -> OPEN (${breaker.failures} failures)`);
                }
            }
        }
    }, [config.debugMode]);

    // Check if error is retryable
    const isRetryableError = useCallback((error: any): boolean => {
        // Network errors are retryable
        if (error?.message?.includes('Failed to fetch') || 
            error?.message?.includes('Network request failed') ||
            error?.name === 'NetworkError') {
            return true;
        }

        // HTTP 5xx errors are retryable
        if (error?.status >= 500 && error?.status < 600) {
            return true;
        }

        // Timeout errors are retryable
        if (error?.name === 'TimeoutError' || 
            error?.message?.includes('timeout') ||
            error?.code === 'ECONNABORTED') {
            return true;
        }

        // Rate limiting (429) is retryable with backoff
        if (error?.status === 429) {
            return true;
        }

        // Client errors (4xx) are generally not retryable
        if (error?.status >= 400 && error?.status < 500) {
            return false;
        }

        return false; // Conservative approach
    }, []);

    // Main retry function with circuit breaker
    const withRetry = useCallback(async <T>(
        operationId: string,
        operation: () => Promise<T>,
        customOptions: Partial<ErrorRecoveryOptions> = {}
    ): Promise<T> => {
        const mergedConfig = { ...config, ...customOptions };
        
        // Check circuit breaker
        if (!checkCircuitBreaker(operationId)) {
            const error = new Error(`Circuit breaker is OPEN for operation: ${operationId}`);
            if (config.enableToast) {
                toast.error('Service temporarily unavailable. Please try again later.');
            }
            throw error;
        }

        let retryState = retryStates.current.get(operationId);
        if (!retryState) {
            retryState = { attempts: 0, lastError: null, isRetrying: false };
            retryStates.current.set(operationId, retryState);
        }

        // Prevent concurrent retries for the same operation
        if (retryState.isRetrying) {
            throw new Error(`Operation ${operationId} is already being retried`);
        }

        retryState.isRetrying = true;

        try {
            for (let attempt = 1; attempt <= mergedConfig.maxRetries; attempt++) {
                retryState.attempts = attempt;

                try {
                    const result = await operation();
                    
                    // Success - reset state and update circuit breaker
                    retryStates.current.delete(operationId);
                    updateCircuitBreaker(operationId, true);
                    
                    if (config.debugMode && attempt > 1) {
                        console.log(`[ErrorRecovery] Operation ${operationId} succeeded on attempt ${attempt}`);
                    }
                    
                    return result;

                } catch (error: any) {
                    retryState.lastError = error;
                    updateCircuitBreaker(operationId, false);

                    if (config.debugMode) {
                        console.log(`[ErrorRecovery] Operation ${operationId} failed on attempt ${attempt}:`, error.message);
                    }

                    // Check if error is retryable
                    if (!isRetryableError(error)) {
                        if (config.debugMode) {
                            console.log(`[ErrorRecovery] Error not retryable for ${operationId}:`, error);
                        }
                        throw error;
                    }

                    // Don't wait after the last attempt
                    if (attempt === mergedConfig.maxRetries) {
                        throw error;
                    }

                    // Calculate and apply delay
                    const delay = calculateDelay(attempt);
                    if (config.debugMode) {
                        console.log(`[ErrorRecovery] Retrying ${operationId} in ${delay}ms (attempt ${attempt}/${mergedConfig.maxRetries})`);
                    }

                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }

            // This should never be reached, but TypeScript requires it
            throw retryState.lastError || new Error('Unknown error');

        } finally {
            retryState.isRetrying = false;
        }
    }, [config, checkCircuitBreaker, updateCircuitBreaker, isRetryableError, calculateDelay, toast]);

    // Optimistic update with rollback
    const withOptimisticUpdate = useCallback(async <T, U>(
        operationId: string,
        optimisticUpdate: () => void,
        rollbackUpdate: () => void,
        operation: () => Promise<T>
    ): Promise<T> => {
        // Apply optimistic update
        optimisticUpdate();

        try {
            const result = await withRetry(operationId, operation);
            return result;
        } catch (error) {
            // Rollback on error
            rollbackUpdate();
            throw error;
        }
    }, [withRetry]);

    // Get retry statistics for debugging
    const getRetryStats = useCallback((operationId?: string) => {
        if (operationId) {
            return {
                retryState: retryStates.current.get(operationId),
                circuitBreaker: circuitBreakers.current.get(operationId)
            };
        }

        return {
            totalOperations: retryStates.current.size,
            activeRetries: Array.from(retryStates.current.values()).filter(s => s.isRetrying).length,
            openCircuits: Array.from(circuitBreakers.current.values()).filter(b => b.state === 'OPEN').length
        };
    }, []);

    // Reset all retry states and circuit breakers
    const reset = useCallback((operationId?: string) => {
        if (operationId) {
            retryStates.current.delete(operationId);
            circuitBreakers.current.delete(operationId);
        } else {
            retryStates.current.clear();
            circuitBreakers.current.clear();
        }
    }, []);

    return {
        withRetry,
        withOptimisticUpdate,
        isRetryableError,
        getRetryStats,
        reset,
    };
};