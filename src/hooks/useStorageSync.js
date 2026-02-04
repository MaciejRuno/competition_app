import { useEffect, useCallback } from 'react';
import { getCompetition } from '@/services/storageService';

/**
 * Custom hook to sync competition data across browser tabs
 * Uses storage events for cross-tab communication
 * @param {string} competitionId - Competition ID to sync
 * @param {Function} onUpdate - Callback when data updates
 */
export function useStorageSync(competitionId, onUpdate) {
    const loadData = useCallback(() => {
        if (!competitionId) return;
        
        const data = getCompetition(competitionId);
        if (data) {
            onUpdate(data);
        }
    }, [competitionId, onUpdate]);

    useEffect(() => {
        if (!competitionId) return;

        // Handle storage changes from other tabs
        const handleStorageChange = (e) => {
            if (e.key === 'scoring_app_competitions') {
                loadData();
            }
        };

        window.addEventListener('storage', handleStorageChange);

        // Also poll for changes every 3 seconds (as fallback)
        const interval = setInterval(loadData, 3000);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            clearInterval(interval);
        };
    }, [competitionId, loadData]);
}

export default useStorageSync;
