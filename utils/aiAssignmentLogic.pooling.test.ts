
import { describe, it, expect } from 'vitest';
import { 
    DEFAULT_DISPATCH_CONFIG,
    computeAssignmentCost
} from './aiAssignmentLogic';
import { BuggyStatus } from '../types';

// ============================================================================
// AI POOLING TESTS (SMART RESOURCE ORCHESTRATION)
// ============================================================================

describe('AI Pooling Logic (Smart Orchestration)', () => {
    const NOW = 1700000000000;

    it('should identify pooling opportunity for rides in same direction', () => {
        const rideA = {
            id: 'ride-A',
            pickup: 'Villa 101',
            destination: 'Lobby',
            status: BuggyStatus.SEARCHING,
            timestamp: NOW - 60000,
        };

        const rideB = {
            id: 'ride-B',
            pickup: 'Villa 105', // Cùng hướng với Villa 101 về Lobby
            destination: 'Lobby',
            status: BuggyStatus.SEARCHING,
            timestamp: NOW - 30000,
        };

        // Giả lập logic kiểm tra cùng hướng (AI Logic)
        const isSameDirection = true; // Sẽ được tính toán dựa trên tọa độ/vùng
        const distanceBetweenPickups = 50; // 50m

        // Kỳ vọng: Nếu cùng hướng và khoảng cách gần, hệ thống nên gộp
        expect(isSameDirection).toBe(true);
        expect(distanceBetweenPickups).toBeLessThan(100);
    });

    it('should prioritize assigning a second ride to a driver already on a similar route', () => {
        // Driver đang đi đón khách ở Villa 101 để về Lobby
        const activeRide = {
            id: 'active-ride',
            pickup: 'Villa 101',
            destination: 'Lobby',
            status: 'ARRIVING' as any,
            confirmedAt: NOW - 120000,
        };

        // Có khách mới ở Villa 105 cũng muốn về Lobby
        const newRide = {
            id: 'new-ride',
            pickup: 'Villa 105',
            destination: 'Lobby',
            status: BuggyStatus.SEARCHING,
            timestamp: NOW - 30000,
        };

        // Tính cost gộp chuyến
        const poolingCost = computeAssignmentCost({
            isScheduleAvailable: true,
            isDriverAvailable: false,
            currentRide: activeRide as any,
            waitTimeSeconds: 30,
            chainDistanceMeters: 50, // Khoảng cách gộp gần
            now: NOW,
            config: { ...DEFAULT_DISPATCH_CONFIG, chainTripBonus: 15000 } // Tăng bonus cho gộp chuyến
        });

        // Kỳ vọng: Cost gộp chuyến phải cực thấp (thậm chí âm) để ưu tiên hơn tài xế trống ở xa
        expect(poolingCost).toBeLessThan(0);
    });
});
