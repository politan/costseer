import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchProfileWithPlan } from '../profiles.service';
import { DEFAULT_USER_ID } from '../../db/supabase.client';
import type { SupabaseClient } from '../../db/supabase.client';

describe('profiles.service', () => {
    describe('fetchProfileWithPlan', () => {
        let mockSupabase: SupabaseClient;

        beforeEach(() => {
            // Create a fresh mock before each test
            mockSupabase = {
                from: vi.fn(),
            } as unknown as SupabaseClient;
        });

        it('should return profile with plan data when profile exists', async () => {
            // Mock data matching the expected structure
            const mockProfileData = {
                id: DEFAULT_USER_ID,
                plan_id: 1,
                created_at: '2025-01-15T10:00:00Z',
                plan: {
                    id: 1,
                    name: 'Free',
                    project_limit: 2,
                    transaction_limit: 50,
                },
            };

            // Setup mock chain
            const mockSingle = vi.fn().mockResolvedValue({
                data: mockProfileData,
                error: null,
            });

            const mockEq = vi.fn().mockReturnValue({
                single: mockSingle,
            });

            const mockSelect = vi.fn().mockReturnValue({
                eq: mockEq,
            });

            (mockSupabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
                select: mockSelect,
            });

            // Execute
            const result = await fetchProfileWithPlan(mockSupabase, DEFAULT_USER_ID);

            // Assert
            expect(result).toEqual({
                id: DEFAULT_USER_ID,
                plan_id: 1,
                created_at: '2025-01-15T10:00:00Z',
                plan: {
                    id: 1,
                    name: 'Free',
                    project_limit: 2,
                    transaction_limit: 50,
                },
            });

            // Verify the query was constructed correctly
            expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
            expect(mockSelect).toHaveBeenCalledWith(expect.stringContaining('id'));
            expect(mockEq).toHaveBeenCalledWith('id', DEFAULT_USER_ID);
            expect(mockSingle).toHaveBeenCalled();
        });

        it('should return null when profile does not exist (PGRST116)', async () => {
            // Setup mock to return PGRST116 error (no rows found)
            const mockSingle = vi.fn().mockResolvedValue({
                data: null,
                error: {
                    code: 'PGRST116',
                    message: 'No rows found',
                },
            });

            const mockEq = vi.fn().mockReturnValue({
                single: mockSingle,
            });

            const mockSelect = vi.fn().mockReturnValue({
                eq: mockEq,
            });

            (mockSupabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
                select: mockSelect,
            });

            // Execute
            const result = await fetchProfileWithPlan(mockSupabase, DEFAULT_USER_ID);

            // Assert
            expect(result).toBeNull();
        });

        it('should throw error when database query fails', async () => {
            // Setup mock to return a database error
            const mockSingle = vi.fn().mockResolvedValue({
                data: null,
                error: {
                    code: '42P01',
                    message: 'relation "profiles" does not exist',
                },
            });

            const mockEq = vi.fn().mockReturnValue({
                single: mockSingle,
            });

            const mockSelect = vi.fn().mockReturnValue({
                eq: mockEq,
            });

            (mockSupabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
                select: mockSelect,
            });

            // Execute and assert
            await expect(fetchProfileWithPlan(mockSupabase, DEFAULT_USER_ID)).rejects.toThrow(
                'Failed to fetch profile'
            );
        });

        it('should throw error when plan data is missing', async () => {
            // Mock data with missing plan (shouldn't happen with proper FK, but test defensive code)
            const mockProfileData = {
                id: DEFAULT_USER_ID,
                plan_id: 1,
                created_at: '2025-01-15T10:00:00Z',
                plan: null,
            };

            const mockSingle = vi.fn().mockResolvedValue({
                data: mockProfileData,
                error: null,
            });

            const mockEq = vi.fn().mockReturnValue({
                single: mockSingle,
            });

            const mockSelect = vi.fn().mockReturnValue({
                eq: mockEq,
            });

            (mockSupabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
                select: mockSelect,
            });

            // Execute and assert
            await expect(fetchProfileWithPlan(mockSupabase, DEFAULT_USER_ID)).rejects.toThrow(
                'Profile exists but associated plan not found'
            );
        });

        it('should handle different user IDs correctly', async () => {
            const differentUserId = 'different-user-123';
            const mockProfileData = {
                id: differentUserId,
                plan_id: 2,
                created_at: '2025-02-20T14:30:00Z',
                plan: {
                    id: 2,
                    name: 'Pro',
                    project_limit: 10,
                    transaction_limit: 1000,
                },
            };

            const mockSingle = vi.fn().mockResolvedValue({
                data: mockProfileData,
                error: null,
            });

            const mockEq = vi.fn().mockReturnValue({
                single: mockSingle,
            });

            const mockSelect = vi.fn().mockReturnValue({
                eq: mockEq,
            });

            (mockSupabase.from as ReturnType<typeof vi.fn>).mockReturnValue({
                select: mockSelect,
            });

            // Execute
            const result = await fetchProfileWithPlan(mockSupabase, differentUserId);

            // Assert
            expect(result?.id).toBe(differentUserId);
            expect(result?.plan.name).toBe('Pro');
            expect(mockEq).toHaveBeenCalledWith('id', differentUserId);
        });
    });
});
