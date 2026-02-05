import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import CompetitionService from '@/services/competitionService';
import AuthService from '@/services/authService';
import VoteService from '@/services/voteService';
import { voteQueue } from '@/services/voteQueueService';
import { getVotingProgress } from '@/services/scoringService';
import { getStageTypeIcon, getStageTypeLabel } from '@/types/stage';
import RankingInput from '@/components/stages/RankingInput';
import BracketViewer from '@/components/stages/BracketViewer';
import MatchResultModal from '@/components/stages/MatchResultModal';
import PasswordPromptModal from '@/components/auth/PasswordPromptModal';
import { 
    generateBracket, 
    recordMatchResult, 
    getTournamentProgress,
    isTournamentComplete
} from '@/services/matchmakingService';
import { debounce } from '@/utils/helpers';

import styles from './CompetitionPage.module.css';

/**
 * Competition Page - Join & Vote
 * Handles joining competition and voting on participants
 */
const CompetitionPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [competition, setCompetition] = useState(null);
    const [currentParticipantId, setCurrentParticipantId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Join modal state
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [joinNickname, setJoinNickname] = useState('');
    const [joinError, setJoinError] = useState('');

    // Nickname reservation check state
    const [nicknameCheck, setNicknameCheck] = useState({
        isReserved: false,
        isOwnNickname: false,
        isChecking: false
    });

    // Track auth state
    const [authState, setAuthState] = useState(() => AuthService.getCurrentUser());
    const isLoggedIn = !!authState;
    const loggedInUser = authState;

    // Password prompt modal state for reserved nicknames
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [pendingJoinAsGuest, setPendingJoinAsGuest] = useState(false);

    // Subscribe to auth state changes
    useEffect(() => {
        const unsubscribe = AuthService.onAuthStateChange((user) => {
            setAuthState(user);
            if (user && showJoinModal) {
                // User logged in while join modal is open - auto-fill nickname
                setJoinNickname(user.nickname);
                checkNicknameReservation(user.nickname);
            } else if (!user && showJoinModal) {
                // User logged out while join modal is open - clear nickname
                setJoinNickname('');
                setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
            }
        });
        return unsubscribe;
    }, [showJoinModal]);

    // Delete modal state
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Copy fallback modal state
    const [showCopyFallbackModal, setShowCopyFallbackModal] = useState(false);
    const [fallbackLink, setFallbackLink] = useState('');
    
    // Votes state
    const [votes, setVotes] = useState({}); // { [stageId_participantId]: score }
    const [progress, setProgress] = useState({ votesCast: 0, totalPossibleVotes: 0, percentage: 0 });
    
    // Vote queue status for UI feedback
    const [, setVoteQueueStatus] = useState({ pendingCount: 0, pendingFields: [] });

    // Matchmaking state
    const [matches, setMatches] = useState({}); // { [stageId]: match[] }
    const [selectedMatch, setSelectedMatch] = useState(null);
    const [showMatchModal, setShowMatchModal] = useState(false);
    const [generatingBracket, setGeneratingBracket] = useState({}); // { [stageId]: boolean }

    // Collapsible sections state
    const [collapsedSections, setCollapsedSections] = useState({}); // { [sectionId]: boolean }
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

    // Load competition data
    useEffect(() => {
        const loadCompetition = async () => {
            try {
                const data = await CompetitionService.getCompetitionById(id);
                
                // Transform API data to match frontend structure
                const transformedData = {
                    ...data,
                    participants: data.users || [],
                    votes: data.votes || [],
                    matches: data.matches || [],
                    status: data.status || 'active'
                };
                
                setCompetition(transformedData);
                
                // Check if user already has a participant ID for this competition
                // Check both keys for backward compatibility: _participant (new) and _user (legacy)
                let storedId = localStorage.getItem(`competition_${id}_participant`);
                if (!storedId) {
                    storedId = localStorage.getItem(`competition_${id}_user`);
                }
                
                if (storedId && transformedData.participants.some(p => p.id === storedId)) {
                    setCurrentParticipantId(storedId);
                    // Migrate legacy key to new key if needed
                    if (!localStorage.getItem(`competition_${id}_participant`)) {
                        localStorage.setItem(`competition_${id}_participant`, storedId);
                    }
                } else {
                    // New user - show join modal
                    setShowJoinModal(true);
                    // Auto-fill nickname if user is logged in
                    const currentUser = AuthService.getCurrentUser();
                    if (currentUser) {
                        setJoinNickname(currentUser.nickname);
                        checkNicknameReservation(currentUser.nickname);
                    }
                }
                
                // Load current user's votes from API
                if (storedId) {
                    try {
                        const userVotes = await VoteService.getUserVotesForCompetition(storedId, id);
                        const existingVotes = {};
                        userVotes.forEach(vote => {
                            existingVotes[`${vote.stage_id}_${vote.target_id}`] = vote.score;
                        });
                        setVotes(existingVotes);
                    } catch {
                        // Silently ignore vote fetch errors
                        setVotes({});
                    }
                }
                
                setLoading(false);
            } catch {
                setError('Competition not found');
                setLoading(false);
            }
        };
        
        loadCompetition();
        
    }, [id]);

    // Subscribe to vote queue status changes
    useEffect(() => {
        const unsubscribe = voteQueue.subscribe((status) => {
            setVoteQueueStatus(status);
        });
        return unsubscribe;
    }, []);

    // Check if current user is the creator - defined early for use in effects
    const isCreatorCheck = useCallback(() => {
        return competition?.createdBy === currentParticipantId;
    }, [competition, currentParticipantId]);

    // Calculate progress when votes or participants change
    useEffect(() => {
        if (competition && currentParticipantId) {
            const voteArray = Object.entries(votes).map(([key, score]) => {
                const [stageId, targetId] = key.split('_');
                return { stageId, targetId, voterId: currentParticipantId, score };
            });
            
            const isCreator = isCreatorCheck();
            const prog = getVotingProgress(
                voteArray,
                currentParticipantId,
                competition.stages,
                competition.participants,
                isCreator // Pass creator boolean
            );
            setProgress(prog);
        }
    }, [votes, competition, currentParticipantId, isCreatorCheck]);

    // Force immediate nickname check
    const forceNicknameCheck = async (name) => {
        const trimmedName = name.trim();
        if (trimmedName.length < 2) {
            setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
            return { isReserved: false, isOwnNickname: false };
        }

        setNicknameCheck(prev => ({ ...prev, isChecking: true }));
        
        try {
            const result = await AuthService.checkNickname(trimmedName);
            const currentUser = AuthService.getCurrentUser();
            const isOwnNickname = currentUser && currentUser.nickname === trimmedName;
            
            const checkResult = {
                isReserved: result.isRegistered,
                isOwnNickname,
                isChecking: false
            };
            setNicknameCheck(checkResult);
            return checkResult;
        } catch {
            setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
            return { isReserved: false, isOwnNickname: false };
        }
    };

    // Handle joining as participant or guest
    const handleJoin = async (asGuest = false) => {
        if (!asGuest && !joinNickname.trim()) {
            setJoinError('Please enter a nickname or join as guest');
            return;
        }
        
        if (!asGuest && joinNickname.trim().length < 2) {
            setJoinError('Nickname must be at least 2 characters');
            return;
        }
        
        // Force an immediate check if nickname hasn't been checked yet or is currently checking
        let currentCheck = nicknameCheck;
        if (joinNickname.trim().length >= 2 && (!nicknameCheck.isReserved || nicknameCheck.isChecking)) {
            currentCheck = await forceNicknameCheck(joinNickname);
        }
        
        // Check if nickname is reserved and not owned by current user
        if (currentCheck.isReserved && !currentCheck.isOwnNickname) {
            setJoinError('This nickname is reserved. Please login or use a different nickname.');
            return;
        }
        
        // Join via API (both guests and participants)
        try {
            await performJoin(asGuest);
        } catch (error) {
            console.error('Failed to join competition:', error);
            const errorMessage = error.message || 'Failed to join. Please try again.';
            
            // Check if this is a reserved nickname error
            if (errorMessage.includes('reserved') || errorMessage.includes('password')) {
                // Show password prompt modal
                setPendingJoinAsGuest(asGuest);
                setPasswordModalOpen(true);
                setJoinError('');
            } else {
                setJoinError(errorMessage);
            }
        }
    };

    // Perform the actual join operation
    const performJoin = async (asGuest, joinPassword = null) => {
        const nickname = joinNickname.trim();
        
        // Get registered user ID if logged in and nickname matches
        const currentUser = AuthService.getCurrentUser();
        const registeredUserId = (currentUser && currentUser.nickname === nickname) 
            ? currentUser.id 
            : null;
        
        const user = await CompetitionService.joinCompetition(id, nickname, asGuest, joinPassword, registeredUserId);
        
        // The server returns the user with a persistent ID
        setCurrentParticipantId(user.id);
        localStorage.setItem(`competition_${id}_participant`, user.id);
        
        // Refresh competition data to include the new participant
        const data = await CompetitionService.getCompetitionById(id);
        const transformedData = {
            ...data,
            participants: data.users || [],
            votes: data.votes || [],
            matches: data.matches || []
        };
        setCompetition(transformedData);
        
        // Load the new user's votes
        try {
            const userVotes = await VoteService.getUserVotesForCompetition(user.id, id);
            const existingVotes = {};
            userVotes.forEach(vote => {
                existingVotes[`${vote.stage_id}_${vote.target_id}`] = vote.score;
            });
            setVotes(existingVotes);
        } catch {
            // Silently ignore vote fetch errors
            setVotes({});
        }
        
        setShowJoinModal(false);
        setJoinNickname(''); // Clear nickname for next time
        setPasswordModalOpen(false);
        setPendingJoinAsGuest(false);
    };

    const handlePasswordSubmit = async (password) => {
        // performJoin will throw on error, which will be caught by PasswordPromptModal
        await performJoin(pendingJoinAsGuest, password);
    };

    // Debounced function to check if nickname is reserved
    const checkNicknameReservation = useMemo(() =>
        debounce(async (name) => {
            const trimmedName = name.trim();
            if (trimmedName.length < 2) {
                setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
                return;
            }

            setNicknameCheck(prev => ({ ...prev, isChecking: true }));
            
            try {
                const result = await AuthService.checkNickname(trimmedName);
                const currentUser = AuthService.getCurrentUser();
                const isOwnNickname = currentUser && currentUser.nickname === trimmedName;
                
                setNicknameCheck({
                    isReserved: result.isRegistered,
                    isOwnNickname,
                    isChecking: false
                });
            } catch {
                setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
            }
        }, 300),
        []
    );

    const handleNicknameChange = (name, value) => {
        setJoinNickname(value);
        setJoinError('');
        // Check if nickname is reserved
        checkNicknameReservation(value);
    };



    // Poll for updates every 3 seconds
    useEffect(() => {
        if (!id) return;
        
        const interval = setInterval(async () => {
            try {
                const data = await CompetitionService.getCompetitionById(id);
                
                const transformedData = {
                    ...data,
                    participants: data.users || [],
                    votes: data.votes || [],
                    matches: data.matches || []
                };
                setCompetition(transformedData);
                
                // Also refresh current user's votes to ensure consistency
                const storedId = localStorage.getItem(`competition_${id}_participant`)
                    || localStorage.getItem(`competition_${id}_user`);
                if (storedId) {
                    const userVotes = await VoteService.getUserVotesForCompetition(storedId, id);
                    const existingVotes = {};
                    userVotes.forEach(vote => {
                        existingVotes[`${vote.stage_id}_${vote.target_id}`] = vote.score;
                    });
                    setVotes(prev => {
                        // Merge server votes with local state, preserving pending (unsaved) votes
                        const merged = { ...existingVotes };
                        
                        // Keep any votes that are currently in the vote queue (pending)
                        Object.keys(prev).forEach(key => {
                            const [stageId, targetId] = key.split('_');
                            if (voteQueue.isPending(stageId, targetId)) {
                                merged[key] = prev[key];
                            }
                        });
                        
                        // Only update if different to avoid unnecessary re-renders
                        const prevStr = JSON.stringify(prev);
                        const newStr = JSON.stringify(merged);
                        return prevStr === newStr ? prev : merged;
                    });
                }
            } catch {
                // Silently ignore poll errors
            }
        }, 3000);
        
        return () => clearInterval(interval);
    }, [id]);

    // Check if a specific vote field is pending (being saved)
    const isVotePending = (stageId, targetId) => {
        return voteQueue.isPending(stageId, targetId);
    };

    // Handle vote submission using the queue
    const handleVoteChange = useCallback((stageId, targetId, value) => {
        const numValue = parseInt(value, 10);
        
        // Validate score (0-100)
        if (isNaN(numValue) || numValue < 0 || numValue > 100) {
            return;
        }
        
        // Check if this is a creator-only stage
        const stage = competition?.stages?.find(s => s.id === stageId);
        const isCreatorOnlyStage = stage?.allowParticipantScoring === false;
        
        // Prevent self-voting, except for creators on creator-only stages
        if (targetId === currentParticipantId && !(isCreator() && isCreatorOnlyStage)) {
            return;
        }
        
        const voteKey = `${stageId}_${targetId}`;
        
        setVotes(prev => ({
            ...prev,
            [voteKey]: numValue
        }));
        
        // Add to vote queue instead of debounced direct API call
        voteQueue.add({
            stageId,
            voterId: currentParticipantId,
            targetId,
            score: numValue
        });
    }, [currentParticipantId, competition]);

    // Handle ranking stage submission
    // For ranking stages, we store the placement as the score (1st = 100, 2nd = 90, etc.)
    const handleRankingChange = useCallback((stageId, orderedParticipantIds) => {
        // Store placement position (1-based) as the vote value for all participants
        orderedParticipantIds.forEach((targetId, index) => {
            const voteKey = `${stageId}_${targetId}`;
            
            setVotes(prevVotes => ({
                ...prevVotes,
                [voteKey]: index + 1
            }));
        });
        
        // Add all ranking votes to queue
        orderedParticipantIds.forEach((targetId, index) => {
            voteQueue.add({
                stageId,
                voterId: currentParticipantId,
                targetId,
                score: index + 1
            });
        });
    }, [currentParticipantId]);

    // Get ranking order from votes for a stage
    const getRankingOrder = (stageId) => {
        const stageVotes = Object.entries(votes)
            .filter(([key]) => key.startsWith(`${stageId}_`))
            .map(([key, placement]) => {
                const targetId = key.split('_')[1];
                return { targetId, placement };
            })
            .sort((a, b) => a.placement - b.placement);
        
        return stageVotes.map(v => v.targetId);
    };

    // Get normal (non-ranking, non-matchmaking) votable stages
    const getNormalVotableStages = () => {
        return getVotableStages().filter(s => s.type !== 'ranking' && s.type !== 'matchmaking');
    };

    // Get ranking votable stages
    const getRankingVotableStages = () => {
        return getVotableStages().filter(s => s.type === 'ranking');
    };

    // Get matchmaking votable stages
    const getMatchmakingVotableStages = () => {
        return getVotableStages().filter(s => s.type === 'matchmaking');
    };

    // Generate bracket for a matchmaking stage
    const handleGenerateBracket = async (stageId) => {
        const stage = competition.stages.find(s => s.id === stageId);
        if (!stage) return;

        setGeneratingBracket(prev => ({ ...prev, [stageId]: true }));
        
        try {
            const format = stage.matchmakingConfig?.format || 'single_elimination';
            const newMatches = await generateBracket(id, stageId, format);
            setMatches(prev => ({ ...prev, [stageId]: newMatches }));
            
            // Refresh competition data to get updated matches
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition(prev => ({
                ...data,
                participants: data.users || [],
                votes: data.votes || [],
                matches: data.matches || []
            }));
        } catch (error) {
            console.error('Failed to generate bracket:', error);
        } finally {
            setGeneratingBracket(prev => ({ ...prev, [stageId]: false }));
        }
    };

    // Regenerate bracket for a matchmaking stage (with confirmation)
    const handleRegenerateBracket = async (stageId) => {
        const stage = competition.stages.find(s => s.id === stageId);
        if (!stage) return;

        // Check if any matches have results
        const stageMatches = matches[stageId] || [];
        const hasResults = stageMatches.some(m => m.status === 'completed' && !m.isBye);
        
        if (hasResults) {
            const confirmed = window.confirm(
                `Warning: This will reset all match results for "${stage.name}" and create a new bracket.\n\nAre you sure you want to continue?`
            );
            if (!confirmed) return;
        }

        setGeneratingBracket(prev => ({ ...prev, [stageId]: true }));
        
        try {
            const format = stage.matchmakingConfig?.format || 'single_elimination';
            const newMatches = await generateBracket(id, stageId, format);
            setMatches(prev => ({ ...prev, [stageId]: newMatches }));
            
            // Refresh competition data to get updated matches
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition(prev => ({
                ...data,
                participants: data.users || [],
                votes: data.votes || [],
                matches: data.matches || []
            }));
        } catch (error) {
            console.error('Failed to regenerate bracket:', error);
        } finally {
            setGeneratingBracket(prev => ({ ...prev, [stageId]: false }));
        }
    };

    // Handle match click to record result
    const handleMatchClick = (match, stage) => {
        if (!isCreator() && stage.allowParticipantScoring === false) return;
        if (match.status === 'completed' || match.isBye) return;
        
        setSelectedMatch({ ...match, stage });
        setShowMatchModal(true);
    };

    // Handle clicking on a participant to give them a win
    const handleParticipantClick = async (match, participant, stage) => {
        if (!isCreator() && stage.allowParticipantScoring === false) return;
        if (match.status === 'completed' || match.isBye) return;
        
        const isParticipantA = participant === 'A';
        const currentScoreA = match.scoreA || 0;
        const currentScoreB = match.scoreB || 0;
        
        const newScoreA = isParticipantA ? currentScoreA + 1 : currentScoreA;
        const newScoreB = !isParticipantA ? currentScoreB + 1 : currentScoreB;
        
        const bestOf = stage.matchmakingConfig?.bestOf || 1;
        const winsNeeded = Math.ceil(bestOf / 2);
        
        // Check if match is now complete
        const isComplete = newScoreA >= winsNeeded || newScoreB >= winsNeeded;
        const winner = isComplete ? (newScoreA > newScoreB ? match.participantA : match.participantB) : null;
        
        try {
            await recordMatchResult(id, match.id, {
                scoreA: newScoreA,
                scoreB: newScoreB,
                winner: winner,
                status: isComplete ? 'completed' : 'in_progress'
            });
            
            // Update local matches state
            const stageId = stage.id;
            setMatches(prev => {
                const stageMatches = prev[stageId] || [];
                const updatedMatches = stageMatches.map(m => {
                    if (m.id === match.id) {
                        return { 
                            ...m, 
                            scoreA: newScoreA, 
                            scoreB: newScoreB,
                            winner: winner,
                            status: isComplete ? 'completed' : 'in_progress'
                        };
                    }
                    // Advance winner to next match
                    if (m.id === match.nextMatchId && winner) {
                        const isParticipantA = match.matchNumber % 2 === 1;
                        return {
                            ...m,
                            participantA: isParticipantA ? winner : m.participantA,
                            participantB: !isParticipantA ? winner : m.participantB
                        };
                    }
                    return m;
                });
                return { ...prev, [stageId]: updatedMatches };
            });
            
            // Refresh competition data
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition(prev => ({
                ...data,
                participants: data.users || [],
                votes: data.votes || [],
                matches: data.matches || []
            }));
        } catch (error) {
            console.error('Failed to record match result:', error);
        }
    };

    // Handle saving match result
    const handleSaveMatchResult = async (result) => {
        if (!selectedMatch) return;
        
        try {
            await recordMatchResult(id, selectedMatch.id, result);
            
            // Update local matches state
            const stageId = selectedMatch.stage.id;
            setMatches(prev => {
                const stageMatches = prev[stageId] || [];
                const updatedMatches = stageMatches.map(m => {
                    if (m.id === selectedMatch.id) {
                        return { ...m, ...result };
                    }
                    // Advance winner to next match
                    if (m.id === selectedMatch.nextMatchId && result.winner) {
                        const isParticipantA = selectedMatch.matchNumber % 2 === 1;
                        return {
                            ...m,
                            participantA: isParticipantA ? result.winner : m.participantA,
                            participantB: !isParticipantA ? result.winner : m.participantB
                        };
                    }
                    return m;
                });
                return { ...prev, [stageId]: updatedMatches };
            });
            
            // Refresh competition data
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition(prev => ({
                ...data,
                participants: data.users || [],
                votes: data.votes || [],
                matches: data.matches || []
            }));
            
            setShowMatchModal(false);
            setSelectedMatch(null);
        } catch (error) {
            console.error('Failed to save match result:', error);
        }
    };

    // Toggle section collapse state
    const toggleSection = (sectionId) => {
        setCollapsedSections(prev => ({
            ...prev,
            [sectionId]: !prev[sectionId]
        }));
    };

    // Toggle description expand/collapse
    const toggleDescription = () => {
        setIsDescriptionExpanded(prev => !prev);
    };

    // Load existing matches when competition loads
    useEffect(() => {
        if (competition?.matches) {
            const matchesByStage = {};
            competition.matches.forEach(match => {
                if (!matchesByStage[match.stageId]) {
                    matchesByStage[match.stageId] = [];
                }
                matchesByStage[match.stageId].push(match);
            });
            setMatches(matchesByStage);
        }
    }, [competition?.matches]);

    // Get participant display name
    const getParticipantName = (participant) => {
        const baseName = participant.nickname || 'Guest';
        // Show "NAME (Guest)" for guests, just "NAME" for participants
        if (participant.isGuest || (participant.isParticipant !== undefined && !participant.isParticipant)) {
            return `${baseName} (Guest)`;
        }
        return baseName;
    };

    // Check if current user is a guest
    const isCurrentUserGuest = () => {
        const participant = competition?.participants.find(p => p.id === currentParticipantId);
        return participant?.isGuest || participant?.isParticipant === false || false;
    };

    // Check if competition is in lobby mode
    const isLobbyMode = () => {
        return competition?.status === 'lobby';
    };

    // Check if competition is archived
    const isArchived = () => {
        return competition?.status === 'archived';
    };

    // Handle start competition (creator only)
    const handleStartCompetition = async () => {
        if (!isCreator()) return;
        
        try {
            await CompetitionService.startCompetition(id, currentParticipantId);
            
            // Refresh competition data
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition({
                ...data,
                participants: data.users || [],
                votes: data.votes || [],
                matches: data.matches || [],
                status: 'active'
            });
        } catch (error) {
            console.error('Failed to start competition:', error);
            alert('Failed to start competition. Please try again.');
        }
    };

    // Handle delete competition (creator only)
    const handleDeleteCompetition = async () => {
        if (!isCreator()) return;
        
        setIsDeleting(true);
        try {
            await CompetitionService.deleteCompetition(id);
            navigate('/');
        } catch (error) {
            console.error('Failed to delete competition:', error);
            alert('Failed to delete competition. Please try again.');
            setIsDeleting(false);
            setShowDeleteModal(false);
        }
    };

    // Check if current user is the creator (wrapper for use in JSX)
    const isCreator = () => isCreatorCheck();

    // Get stages that the current user can vote on
    const getVotableStages = () => {
        if (!competition?.stages) return [];
        if (isCreator()) return competition.stages;
        return competition.stages.filter(s => s.allowParticipantScoring !== false);
    };

    // Get stages that are creator-only (for display purposes)
    const getCreatorOnlyStages = () => {
        if (!competition?.stages) return [];
        if (isCreator()) return [];
        return competition.stages.filter(s => s.allowParticipantScoring === false);
    };

    // Copy invite link to clipboard
    const copyInviteLink = async () => {
        const link = `${window.location.origin}/c/${id}`;
        try {
            await navigator.clipboard.writeText(link);
            // Show success feedback (you can enhance this with a toast notification)
            alert('Invite link copied to clipboard!');
        } catch (err) {
            console.error('Failed to copy link:', err);
            // Fallback: show modal with the link
            setFallbackLink(link);
            setShowCopyFallbackModal(true);
        }
    };

    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>Loading competition...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.error}>
                <h2>Error</h2>
                <p>{error}</p>
                <Link to="/">
                    <Button variant="primary">Go Home</Button>
                </Link>
            </div>
        );
    }

    const currentParticipant = competition.participants.find(p => p.id === currentParticipantId);

    return (
        <div className={styles.competitionPage}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <h1 className={styles.title}>{competition.name}</h1>
                    <div className={styles.meta}>
                        <span className={styles.participantCount}>
                            {(() => {
                                const nonGuestCount = competition.participants.filter(
                                    p => !p.isGuest && p.isParticipant !== false
                                ).length;
                                return `${nonGuestCount} participant${nonGuestCount !== 1 ? 's' : ''}`;
                            })()}
                        </span>
                        {currentParticipant && (
                            <span className={styles.youBadge}>
                                You: {getParticipantName(currentParticipant)}
                            </span>
                        )}
                    </div>
                </div>
                <div className={styles.headerActions}>
                    <Button 
                        variant="outline" 
                        onClick={copyInviteLink}
                        className={styles.inviteButton}
                    >
                        Copy Invite Link
                    </Button>
                    <Link to={`/c/${id}/results`}>
                        <Button variant="secondary">
                            View Results
                        </Button>
                    </Link>
                    {isCreator() && (
                        <Button 
                            variant="outline" 
                            onClick={() => setShowDeleteModal(true)}
                            className={styles.deleteButton}
                        >
                            🗑️ Delete
                        </Button>
                    )}
                </div>
            </header>

            {/* Collapsible Description */}
            {competition.description && (
                <div className={styles.descriptionSection}>
                    <button 
                        className={styles.descriptionToggle}
                        onClick={toggleDescription}
                        aria-expanded={isDescriptionExpanded}
                    >
                        <span className={styles.descriptionLabel}>Description</span>
                        <span className={styles.descriptionIcon}>
                            {isDescriptionExpanded ? '▼' : '▶'}
                        </span>
                    </button>
                    {isDescriptionExpanded && (
                        <div className={styles.descriptionContent}>
                            {competition.description}
                        </div>
                    )}
                </div>
            )}

            {/* Progress Bar */}
            <div className={styles.progressSection}>
                <div className={styles.progressHeader}>
                    <span className={styles.progressLabel}>Voting Progress</span>
                    <span className={styles.progressValue}>
                        {progress.votesCast}/{progress.totalPossibleVotes} votes
                    </span>
                </div>
                <div className={styles.progressBar}>
                    <div 
                        className={styles.progressFill}
                        style={{ width: `${progress.percentage}%` }}
                    />
                </div>
            </div>

            {/* Lobby Mode */}
            {isLobbyMode() && (
                <Card className={styles.lobbyCard}>
                    <div className={styles.lobbyContent}>
                        <div className={styles.lobbyIcon}>🎮</div>
                        <h2 className={styles.lobbyTitle}>Waiting to Start</h2>
                        <p className={styles.lobbyText}>
                            This competition is in lobby mode. The creator will start the competition soon.
                        </p>
                        <div className={styles.lobbyInfo}>
                            {(() => {
                                const nonGuestParticipants = competition.participants.filter(
                                    p => !p.isGuest && p.isParticipant !== false
                                );
                                return (
                                    <>
                                        <span className={styles.lobbyBadge}>
                                            {nonGuestParticipants.length} participant{nonGuestParticipants.length !== 1 ? 's' : ''} joined
                                        </span>
                                        {nonGuestParticipants.length > 0 && (
                                            <div className={styles.participantBadges}>
                                                {nonGuestParticipants.map(participant => (
                                                    <span key={participant.id} className={styles.participantBadge}>
                                                        {participant.nickname || 'Guest'}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                        {isCreator() && (
                            <div className={styles.lobbyActions}>
                                <Button
                                    variant="primary"
                                    size="large"
                                    onClick={handleStartCompetition}
                                    className={styles.startButton}
                                >
                                    ▶ Start Competition
                                </Button>
                                <p className={styles.startHint}>
                                    Once started, no new participants can join (guests can still join).
                                </p>
                            </div>
                        )}
                    </div>
                </Card>
            )}

            {/* Archived Mode Notice */}
            {isArchived() && (
                <Card className={styles.archivedCard}>
                    <div className={styles.archivedContent}>
                        <div className={styles.archivedIcon}>📦</div>
                        <h2 className={styles.archivedTitle}>Competition Archived</h2>
                        <p className={styles.archivedText}>
                            This competition has been archived and is now read-only.
                        </p>
                    </div>
                </Card>
            )}

            {/* Voting Grid - only shown when active and not archived */}
            {!isLobbyMode() && !isArchived() && (
            <Card className={styles.votingCard}>
                {competition.participants.length <= 1 ? (
                    <div className={styles.waitingMessage}>
                        <h3>Waiting for more participants...</h3>
                        <p>Share the invite link to bring more people in!</p>
                    </div>
                ) : (
                    <>
                        {/* Normal Stages Voting Grid */}
                        {getNormalVotableStages().length > 0 && (
                            <div className={styles.votingGrid}>
                                <div className={styles.gridHeader}>
                                    <div className={styles.gridCell}>Participant</div>
                                    {getNormalVotableStages().map(stage => (
                                        <div key={stage.id} className={styles.gridCell}>
                                            <span title={stage.type ? getStageTypeIcon(stage.type) : '🗳️'}>
                                                {stage.name}
                                            </span>
                                            <span className={styles.weight}>({stage.weight})</span>
                                        </div>
                                    ))}
                                </div>
                                
                                {competition.participants
                                    .filter(p => {
                                        // For normal stages, don't show self in voting grid
                                        // For creator-only stages, creator CAN vote on themselves
                                        const isCreatorStage = getNormalVotableStages().some(s => s.allowParticipantScoring === false);
                                        if (p.id === currentParticipantId && !isCreator()) {
                                            return false; // Non-creators can't vote on themselves
                                        }
                                        if (p.id === currentParticipantId && isCreator() && !isCreatorStage) {
                                            return false; // Creator in normal stage can't vote on themselves
                                        }
                                        return true;
                                    })
                                    .filter(p => !p.isGuest && p.isParticipant !== false) // Don't show guests
                                    .map(participant => (
                                        <div key={participant.id} className={styles.gridRow}>
                                            <div className={styles.participantCell}>
                                                <span className={styles.participantName}>
                                                    {getParticipantName(participant)}
                                                </span>
                                                {(participant.isGuest || participant.isParticipant === false) && (
                                                    <span className={styles.guestBadge}>Guest</span>
                                                )}
                                            </div>
                                            {getNormalVotableStages().map(stage => {
                                                // Check if this competition has any creator-only stages
                                                const hasCreatorOnlyStages = competition?.stages?.some(
                                                    s => s.allowParticipantScoring === false
                                                );
                                                // For creator's own row: show em dash on normal stages when creator-only stages exist
                                                // (creator should only see their editable score in creator-only stages)
                                                const isNormalStage = stage.allowParticipantScoring !== false;
                                                const isTargetSelf = participant.id === currentParticipantId;
                                                const showNotApplicable = isCreator() && isTargetSelf && isNormalStage && hasCreatorOnlyStages;
                                                
                                                const voteKey = `${stage.id}_${participant.id}`;
                                                const isPending = isVotePending(stage.id, participant.id);
                                                
                                                return (
                                                    <div key={stage.id} className={styles.scoreCell}>
                                                        {showNotApplicable ? (
                                                            <span className={styles.notApplicable}>—</span>
                                                        ) : (
                                                            <div className={styles.inputWrapper}>
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    max="100"
                                                                    value={votes[voteKey] ?? ''}
                                                                    onChange={(e) => handleVoteChange(stage.id, participant.id, e.target.value)}
                                                                    placeholder="0-100"
                                                                    className={`${styles.scoreInput} ${isPending ? styles.scoreInputPending : ''}`}
                                                                />
                                                                {isPending && (
                                                                    <span className={styles.pendingIndicator} title="Saving...">
                                                                        ⏳
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ))}
                            </div>
                        )}

                        {/* Ranking Stages */}
                        {getRankingVotableStages().length > 0 && (
                            <div className={styles.rankingStagesSection}>
                                {getRankingVotableStages().map(stage => {
                                    const sectionId = `ranking-${stage.id}`;
                                    const isCollapsed = collapsedSections[sectionId];
                                    
                                    return (
                                        <div key={stage.id} className={styles.rankingStage}>
                                            <div 
                                                className={styles.rankingStageHeader}
                                                onClick={() => toggleSection(sectionId)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <h4 className={styles.rankingStageTitle}>
                                                    <span className={styles.rankingStageIcon}>
                                                        {getStageTypeIcon('ranking')}
                                                    </span>
                                                    {stage.name}
                                                    <span className={styles.weight}>({stage.weight})</span>
                                                </h4>
                                                <div className={styles.stageHeaderMeta}>
                                                    <span className={styles.rankingStageLabel}>
                                                        {getStageTypeLabel('ranking')}
                                                    </span>
                                                    <span className={styles.collapseToggle}>
                                                        {isCollapsed ? '▶' : '▼'}
                                                    </span>
                                                </div>
                                            </div>
                                            {!isCollapsed && (
                                                <RankingInput
                                                    participantIds={getRankingOrder(stage.id)}
                                                    participants={competition.participants
                                                        // Show ALL participants (including creator) in ranking stages
                                                        // Everyone should be rankable, including the creator themselves
                                                        .filter(p => !p.isGuest)}
                                                    onChange={(orderedIds) => handleRankingChange(stage.id, orderedIds)}
                                                    disabled={false}
                                                    readOnly={!isCreator() && stage.allowParticipantScoring === false}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Matchmaking Stages */}
                        {getMatchmakingVotableStages().length > 0 && (
                            <div className={styles.matchmakingStagesSection}>
                                {getMatchmakingVotableStages().map(stage => {
                                    const stageMatches = matches[stage.id] || competition.matches?.filter(m => m.stageId === stage.id) || [];
                                    const canEdit = isCreator() || stage.allowParticipantScoring !== false;
                                    const progress = getTournamentProgress(stageMatches);
                                    const isComplete = isTournamentComplete(stageMatches, stage.matchmakingConfig?.format);
                                    const sectionId = `matchmaking-${stage.id}`;
                                    const isCollapsed = collapsedSections[sectionId];
                                    
                                    return (
                                        <div key={stage.id} className={styles.matchmakingStage}>
                                            <div 
                                                className={styles.matchmakingStageHeader}
                                                onClick={() => toggleSection(sectionId)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <h4 className={styles.matchmakingStageTitle}>
                                                    <span className={styles.matchmakingStageIcon}>
                                                        {getStageTypeIcon('matchmaking')}
                                                    </span>
                                                    {stage.name}
                                                    <span className={styles.weight}>({stage.weight})</span>
                                                </h4>
                                                <div className={styles.stageHeaderMeta}>
                                                    {stageMatches.length > 0 && (
                                                        <span className={styles.progressBadge}>
                                                            {progress.completed}/{progress.total} matches
                                                            {isComplete && ' ✓'}
                                                        </span>
                                                    )}
                                                    <span className={styles.matchmakingStageLabel}>
                                                        {getStageTypeLabel('matchmaking')}
                                                    </span>
                                                    <span className={styles.collapseToggle}>
                                                        {isCollapsed ? '▶' : '▼'}
                                                    </span>
                                                </div>
                                            </div>
                                            
                                            {!isCollapsed && (
                                                <>
                                                    {stageMatches.length === 0 && canEdit && (
                                                        <div className={styles.generateBracketSection}>
                                                            <p className={styles.bracketPrompt}>
                                                                Generate tournament bracket to start the matches.
                                                            </p>
                                                            <Button
                                                                variant="primary"
                                                                onClick={() => handleGenerateBracket(stage.id)}
                                                                loading={generatingBracket[stage.id]}
                                                                disabled={generatingBracket[stage.id]}
                                                            >
                                                                Generate Bracket
                                                            </Button>
                                                        </div>
                                                    )}
                                                    
                                                    {stageMatches.length > 0 && (
                                                        <>
                                                            <BracketViewer
                                                                matches={stageMatches}
                                                                participants={competition.participants}
                                                                format={stage.matchmakingConfig?.format || 'single_elimination'}
                                                                onMatchClick={(match) => handleMatchClick(match, stage)}
                                                                canEdit={canEdit}
                                                                onParticipantClick={(match, participant) => handleParticipantClick(match, participant, stage)}
                                                            />
                                                            {/* Regenerate bracket button - only for creator */}
                                                            {isCreator() && (
                                                                <div className={styles.regenerateBracketSection}>
                                                                    <Button
                                                                        variant="outline"
                                                                        onClick={() => handleRegenerateBracket(stage.id)}
                                                                        loading={generatingBracket[stage.id]}
                                                                        disabled={generatingBracket[stage.id]}
                                                                        size="small"
                                                                    >
                                                                        🔄 Regenerate Bracket
                                                                    </Button>
                                                                    <span className={styles.regenerateHint}>
                                                                        Resets all match results and creates a new bracket
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Creator-Only Stages Notice */}
                        {getCreatorOnlyStages().length > 0 && !isCreator() && (
                            <div className={styles.creatorOnlyNotice}>
                                <h4>📝 Creator-Managed Stages</h4>
                                <p>The following stages are managed by the competition creator:</p>
                                <ul>
                                    {getCreatorOnlyStages().map(stage => (
                                        <li key={stage.id}>
                                            <strong>{stage.name}</strong> ({stage.weight})
                                            <span className={styles.stageTypeBadge}>
                                                {getStageTypeIcon(stage.type || 'normal')}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <p className={styles.creatorOnlyNote}>
                                    Only the creator can enter scores for these stages.
                                </p>
                            </div>
                        )}

                        {/* No Votable Stages Message */}
                        {getVotableStages().length === 0 && !isCreator() && (
                            <div className={styles.waitingMessage}>
                                <h3>All stages are creator-managed</h3>
                                <p>The competition creator will enter all scores.</p>
                                <p>You can view results on the results page.</p>
                                <Link to={`/c/${id}/results`}>
                                    <Button variant="primary" style={{ marginTop: '1rem' }}>
                                        View Results
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </>
                )}
            </Card>
            )}  {/* End of voting grid conditional */}

            {/* Guest weight notice */}
            {isCurrentUserGuest() && (
                <div className={styles.guestNotice}>
                    Your votes count at 0.5× weight as a guest.
                    <button 
                        className={styles.joinAsParticipant}
                        onClick={() => setShowJoinModal(true)}
                    >
                        Join with nickname
                    </button>
                </div>
            )}

            {/* Match Result Modal */}
            <MatchResultModal
                isOpen={showMatchModal}
                onClose={() => {
                    setShowMatchModal(false);
                    setSelectedMatch(null);
                }}
                match={selectedMatch}
                participants={competition?.participants || []}
                onSave={handleSaveMatchResult}
                bestOf={selectedMatch?.stage?.matchmakingConfig?.bestOf || 1}
            />

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteModal}
                title="Delete Competition?"
                onClose={() => setShowDeleteModal(false)}
                actions={
                    <>
                        <Button 
                            variant="outline" 
                            onClick={() => setShowDeleteModal(false)}
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>
                        <Button 
                            variant="primary"
                            onClick={handleDeleteCompetition}
                            disabled={isDeleting}
                            style={{ backgroundColor: '#d32f2f', marginLeft: '8px' }}
                        >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                        </Button>
                    </>
                }
            >
                <p>Are you sure you want to delete <strong>{competition?.name}</strong>?</p>
                <p style={{ color: '#666', marginTop: '8px' }}>
                    This action cannot be undone. All participants, votes, and results will be permanently removed.
                </p>
            </Modal>

            {/* Copy Link Fallback Modal */}
            <Modal
                isOpen={showCopyFallbackModal}
                title="Copy Invite Link"
                onClose={() => setShowCopyFallbackModal(false)}
                size="small"
                actions={
                    <Button 
                        variant="primary" 
                        onClick={() => setShowCopyFallbackModal(false)}
                    >
                        Close
                    </Button>
                }
            >
                <p style={{ marginBottom: '16px' }}>
                    Unable to copy automatically. Please copy the link below:
                </p>
                <Input
                    name="fallbackLink"
                    value={fallbackLink}
                    readOnly={true}
                    onFocus={(name, value, target) => target.select()}
                />
            </Modal>

            {/* Join Modal */}
            <Modal
                isOpen={showJoinModal}
                title="Join Competition"
                onClose={() => {
                    if (currentParticipantId) {
                        setShowJoinModal(false);
                    }
                }}
                closeOnBackdropClick={!!currentParticipantId}
                closeOnEscape={!!currentParticipantId}
                showCloseButton={!!currentParticipantId}
            >
                <div className={styles.joinModal}>
                    {isLoggedIn && loggedInUser ? (
                        // Logged in view - show welcome message
                        <>
                            <p className={styles.joinDescription}>
                                Welcome back, <strong>{loggedInUser.nickname}</strong>!
                                <br />
                                You can join as a participant using your reserved nickname, or join as a guest.
                            </p>
                            <div className={styles.joinActions}>
                                <Button
                                    variant="outline"
                                    onClick={() => handleJoin(true)}
                                    className={styles.guestButton}
                                >
                                    Join as Guest
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={() => handleJoin(false)}
                                    className={styles.joinButton}
                                >
                                    Join as {loggedInUser.nickname}
                                </Button>
                            </div>
                        </>
                    ) : (
                        // Not logged in view - show nickname input
                        <>
                            <p className={styles.joinDescription}>
                                Enter a nickname to join as a participant, or join as a guest.
                                Guests can also enter a name (shown as "Name (Guest)").
                            </p>
                            
                            <Input
                                name="joinNickname"
                                label="Nickname (optional for guests)"
                                placeholder="Enter your nickname"
                                value={joinNickname}
                                defaultValue={joinNickname}
                                onChange={handleNicknameChange}
                                className={styles.joinInput}
                                showError={nicknameCheck.isReserved && !nicknameCheck.isOwnNickname}
                                errorMessage={nicknameCheck.isReserved && !nicknameCheck.isOwnNickname ? 'This nickname is reserved. Login or use a different nickname.' : ''}
                            />
                            
                            {nicknameCheck.isChecking && (
                                <p style={{ color: '#666', fontSize: '0.875rem', marginTop: '4px' }}>
                                    Checking...
                                </p>
                            )}
                            {nicknameCheck.isReserved && nicknameCheck.isOwnNickname && (
                                <p style={{ color: '#2e7d32', fontSize: '0.875rem', marginTop: '4px' }}>
                                    ✓ This is your reserved nickname
                                </p>
                            )}
                            {nicknameCheck.isReserved && !nicknameCheck.isOwnNickname && (
                                <p style={{ color: '#d32f2f', fontSize: '0.875rem', marginTop: '4px' }}>
                                    ⚠ This nickname is reserved by another user
                                </p>
                            )}
                            
                            {joinError && (
                                <p className={styles.joinError}>{joinError}</p>
                            )}
                            
                            <div className={styles.joinActions}>
                                <Button
                                    variant="outline"
                                    onClick={() => handleJoin(true)}
                                    className={styles.guestButton}
                                    disabled={nicknameCheck.isReserved && !nicknameCheck.isOwnNickname}
                                >
                                    Join as Guest
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={() => handleJoin(false)}
                                    disabled={!joinNickname.trim() || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                                    className={styles.joinButton}
                                >
                                    Join as Participant
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </Modal>

            {/* Password Prompt Modal for Reserved Nicknames */}
            <PasswordPromptModal
                open={passwordModalOpen}
                onClose={() => {
                    setPasswordModalOpen(false);
                    setPendingJoinAsGuest(false);
                }}
                onSubmit={handlePasswordSubmit}
                nickname={joinNickname}
            />
        </div>
    );
};

export default CompetitionPage;
