import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '@api';
import { ProgramService } from './program-service';

vi.mock('@api', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

describe('exit requests', () => {
    beforeEach(() => vi.clearAllMocks());

    it('sends the decision in the shape the backend validates', () => {
        ProgramService.decideExitRequest('r1', true, 'Good luck');
        expect(apiClient.post).toHaveBeenCalledWith(
            '/program-exit-requests/r1/decide/',
            { approve: true, note: 'Good luck' },
        );
    });

    it('only asks for the requests of one nest', () => {
        ProgramService.listExitRequests({ nest: 'n1', status: 'pending' });
        expect(apiClient.get).toHaveBeenCalledWith(
            '/program-exit-requests/?nest=n1&status=pending',
        );
    });
});
