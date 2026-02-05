import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Slider from '@mui/material/Slider';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import PeopleIcon from '@mui/icons-material/People';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import VisibilityIcon from '@mui/icons-material/Visibility';


import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import WeightSlider from '@/components/ui/WeightSlider';
import CompetitionService from '@/services/competitionService';
import AuthService from '@/services/authService';
import { generateId } from '@/services/storageService';
import { debounce } from '@/utils/helpers';
import { 
    getStageTypeLabel, 
    getStageTypeIcon, 
    getStageTypeDescription,
    DEFAULT_ALLOW_PARTICIPANT_SCORING,
    DEFAULT_RANKING_METHOD,
    DEFAULT_PLACEMENT_DECREMENT,
    getDefaultMatchmakingConfig
} from '@/types/stage';
import RankingStageConfig from '@/components/stages/RankingStageConfig';
import MatchmakingStageConfig from '@/components/stages/MatchmakingStageConfig';
import PasswordPromptModal from '@/components/auth/PasswordPromptModal';

/**
 * Home Page - Create Competition and Browse Joinable Competitions
 * Allows users to create a new competition or join existing ones
 */
const HomePage = () => {
    const navigate = useNavigate();
    
    // Create competition state
    const [nickname, setNickname] = useState('');
    const [competitionName, setCompetitionName] = useState('');
    const [description, setDescription] = useState('');
    const [guestWeight, setGuestWeight] = useState(0.5);
    const [stages, setStages] = useState([
        { 
            id: generateId(), 
            name: 'Presentation', 
            weight: 50, 
            maxScore: 100, 
            order: 0, 
            type: 'normal', 
            allowParticipantScoring: true 
        },
        { 
            id: generateId(), 
            name: 'Creativity', 
            weight: 50, 
            maxScore: 100, 
            order: 1, 
            type: 'normal', 
            allowParticipantScoring: true 
        }
    ]);

    // Default ranking configuration
    const getDefaultRankingConfig = () => ({
        method: DEFAULT_RANKING_METHOD,
        expectedParticipantCount: 5, // Default expected participants for preview
        points: []
    });
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Competitions list state
    const [competitions, setCompetitions] = useState([]);
    const [isLoadingCompetitions, setIsLoadingCompetitions] = useState(true);
    const [joiningId, setJoiningId] = useState(null);
    const [joinErrors, setJoinErrors] = useState({});

    // Password prompt modal state
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [pendingJoin, setPendingJoin] = useState(null);

    // Nickname reservation check state
    const [nicknameCheck, setNicknameCheck] = useState({
        isReserved: false,
        isOwnNickname: false,
        isChecking: false
    });

    // Track auth state
    const [authState, setAuthState] = useState(() => AuthService.getCurrentUser());
    const isLoggedIn = !!authState;
    const currentUser = authState;

    // Subscribe to auth state changes
    useEffect(() => {
        const unsubscribe = AuthService.onAuthStateChange((user) => {
            setAuthState(user);
            if (user) {
                // User logged in - auto-fill nickname
                setNickname(user.nickname);
                localStorage.setItem('user_nickname', user.nickname);
                checkNicknameReservation(user.nickname);
            } else {
                // User logged out - clear nickname if it was from the logged-in user
                const storedNickname = localStorage.getItem('user_nickname');
                if (storedNickname && storedNickname === nickname) {
                    setNickname('');
                    localStorage.removeItem('user_nickname');
                    setNicknameCheck({ isReserved: false, isOwnNickname: false, isChecking: false });
                }
            }
        });
        return unsubscribe;
    }, [nickname]);

    // Fetch competitions on mount and load nickname from session or auth
    useEffect(() => {
        fetchCompetitions();
        // If logged in, use the registered nickname
        const currentUser = AuthService.getCurrentUser();
        if (currentUser) {
            setNickname(currentUser.nickname);
            localStorage.setItem('user_nickname', currentUser.nickname);
            checkNicknameReservation(currentUser.nickname);
        } else {
            // Load nickname from session storage for non-logged in users
            const storedNickname = localStorage.getItem('user_nickname');
            if (storedNickname) {
                setNickname(storedNickname);
                checkNicknameReservation(storedNickname);
            }
        }
    }, []);

    const fetchCompetitions = async () => {
        try {
            setIsLoadingCompetitions(true);
            const data = await CompetitionService.getCompetitions();
            setCompetitions(data);
        } catch (error) {
            console.error('Failed to fetch competitions:', error);
        } finally {
            setIsLoadingCompetitions(false);
        }
    };

    const performJoin = async (competitionId, isGuest, joinPassword = null) => {
        const trimmedNickname = nickname.trim();
        
        setJoiningId(isGuest ? `guest-${competitionId}` : competitionId);
        setJoinErrors({});
        
        // Get registered user ID if logged in and nickname matches
        const currentUser = AuthService.getCurrentUser();
        const registeredUserId = (currentUser && currentUser.nickname === trimmedNickname) 
            ? currentUser.id 
            : null;
        
        try {
            const user = await CompetitionService.joinCompetition(
                competitionId,
                trimmedNickname,
                isGuest,
                joinPassword,
                registeredUserId
            );
            
            // Store user info in session
            const storageKey = isGuest 
                ? `competition_${competitionId}_guest`
                : `competition_${competitionId}_participant`;
            localStorage.setItem(storageKey, user.id);
            
            // Close password modal if open
            setPasswordModalOpen(false);
            setPendingJoin(null);
            
            // Redirect to competition page
            navigate(`/c/${competitionId}`);
        } catch (error) {
            console.error('Failed to join competition:', error);
            const errorMessage = error.message || 'Failed to join. Please try again.';
            
            // Check if this is a reserved nickname error
            if (errorMessage.includes('reserved') || errorMessage.includes('password')) {
                // Show password prompt modal
                setPendingJoin({ competitionId, isGuest });
                setPasswordModalOpen(true);
                setJoinErrors({});
            } else {
                setJoinErrors({ [competitionId]: errorMessage });
            }
            
            throw error;
        } finally {
            setJoiningId(null);
        }
    };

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

    const handleJoinCompetition = async (competitionId, isGuest = false) => {
        const trimmedNickname = nickname.trim();
        
        // Validate nickname
        if (!trimmedNickname) {
            setJoinErrors({ [competitionId]: 'Please enter your nickname above' });
            return;
        }
        if (trimmedNickname.length < 2) {
            setJoinErrors({ [competitionId]: 'Nickname must be at least 2 characters' });
            return;
        }
        if (trimmedNickname.length > 30) {
            setJoinErrors({ [competitionId]: 'Nickname must be less than 30 characters' });
            return;
        }
        
        // Force an immediate check if nickname hasn't been checked yet or is currently checking
        let currentCheck = nicknameCheck;
        if (trimmedNickname.length >= 2 && (!nicknameCheck.isReserved || nicknameCheck.isChecking)) {
            currentCheck = await forceNicknameCheck(nickname);
        }
        
        // Check if nickname is reserved and not owned by current user
        if (currentCheck.isReserved && !currentCheck.isOwnNickname) {
            setJoinErrors({ [competitionId]: 'This nickname is reserved. Please login or use a different nickname.' });
            return;
        }
        
        await performJoin(competitionId, isGuest);
    };

    const handlePasswordSubmit = async (password) => {
        if (!pendingJoin) return;
        await performJoin(pendingJoin.competitionId, pendingJoin.isGuest, password);
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    };

    /**
     * Check if the current user has already joined a competition
     * @param {string} competitionId - Competition ID
     * @returns {boolean} True if user has joined as participant or guest
     */
    const hasJoinedCompetition = (competitionId) => {
        const participantId = localStorage.getItem(`competition_${competitionId}_participant`);
        const guestId = localStorage.getItem(`competition_${competitionId}_guest`);
        return !!(participantId || guestId);
    };

    // Debounced function to check if nickname is reserved
    const checkNicknameReservation = useCallback(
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
        setNickname(value);
        // Store nickname in session
        if (value.trim()) {
            localStorage.setItem('user_nickname', value.trim());
        } else {
            localStorage.removeItem('user_nickname');
        }
        if (errors.nickname) {
            setErrors(prev => ({ ...prev, nickname: '' }));
        }
        // Check if nickname is reserved
        checkNicknameReservation(value);
    };

    const handleCompetitionNameChange = (name, value) => {
        setCompetitionName(value);
        if (errors.competitionName) {
            setErrors(prev => ({ ...prev, competitionName: '' }));
        }
    };

    const handleDescriptionChange = (name, value) => {
        setDescription(value);
        if (errors.description) {
            setErrors(prev => ({ ...prev, description: '' }));
        }
    };

    const handleGuestWeightChange = (event, value) => {
        setGuestWeight(value);
    };

    const handleStageNameChange = (stageId, value) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, name: value } : s
        ));
        if (errors.stages) {
            setErrors(prev => ({ ...prev, stages: '' }));
        }
    };

    const handleStageWeightChange = (stageId, value) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, weight: value } : s
        ));
    };

    const addStage = () => {
        setStages(prev => [
            ...prev,
            { 
                id: generateId(), 
                name: '', 
                weight: 10, 
                maxScore: 100,
                order: prev.length,
                type: 'normal',
                allowParticipantScoring: DEFAULT_ALLOW_PARTICIPANT_SCORING.normal,
                rankingConfig: null
            }
        ]);
    };

    const handleStageTypeChange = (stageId, type) => {
        setStages(prev => prev.map(s => {
            if (s.id !== stageId) return s;
            
            const updates = { 
                type, 
                allowParticipantScoring: DEFAULT_ALLOW_PARTICIPANT_SCORING[type]
            };
            
            // Add default ranking config when switching to ranking type
            if (type === 'ranking' && !s.rankingConfig) {
                updates.rankingConfig = getDefaultRankingConfig();
            }
            
            // Add default matchmaking config when switching to matchmaking type
            if (type === 'matchmaking' && !s.matchmakingConfig) {
                updates.matchmakingConfig = getDefaultMatchmakingConfig();
            }
            
            return { ...s, ...updates };
        }));
    };

    const handleRankingConfigChange = (stageId, rankingConfig) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, rankingConfig } : s
        ));
    };

    const handleMatchmakingConfigChange = (stageId, matchmakingConfig) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, matchmakingConfig } : s
        ));
    };

    const handleStageAllowParticipantScoringChange = (stageId, allow) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, allowParticipantScoring: allow } : s
        ));
    };

    const removeStage = (stageId) => {
        if (stages.length <= 1) {
            setErrors(prev => ({ 
                ...prev, 
                stages: 'At least one stage is required' 
            }));
            return;
        }
        setStages(prev => prev.filter(s => s.id !== stageId).map((s, idx) => ({ ...s, order: idx })));
    };

    const validateForm = () => {
        const newErrors = {};
        
        // Validate nickname (2-30 chars)
        if (!nickname.trim()) {
            newErrors.nickname = 'Nickname is required';
        } else if (nickname.trim().length < 2) {
            newErrors.nickname = 'Nickname must be at least 2 characters';
        } else if (nickname.trim().length > 30) {
            newErrors.nickname = 'Nickname must be less than 30 characters';
        } else if (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname) {
            newErrors.nickname = 'This nickname is reserved. Please login or use a different nickname.';
        }
        
        // Validate competition name (3-50 chars)
        if (!competitionName.trim()) {
            newErrors.competitionName = 'Competition name is required';
        } else if (competitionName.trim().length < 3) {
            newErrors.competitionName = 'Competition name must be at least 3 characters';
        } else if (competitionName.trim().length > 50) {
            newErrors.competitionName = 'Competition name must be less than 50 characters';
        }
        
        // Validate stages
        if (stages.length === 0) {
            newErrors.stages = 'At least one stage is required';
        } else {
            const invalidStage = stages.find(s => !s.name.trim());
            if (invalidStage) {
                newErrors.stages = 'All stages must have a name';
            }
            // Note: Weight can now be negative (penalty) or positive (bonus)
            // Weight of 0 means the stage has no impact on final score
        }
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Force nickname check before validation
        const trimmedNickname = nickname.trim();
        if (trimmedNickname.length >= 2) {
            const checkResult = await forceNicknameCheck(nickname);
            if (checkResult.isReserved && !checkResult.isOwnNickname) {
                setErrors(prev => ({ 
                    ...prev, 
                    nickname: 'This nickname is reserved. Please login or use a different nickname.' 
                }));
                setIsSubmitting(false);
                return;
            }
        }
        
        if (!validateForm()) {
            return;
        }
        
        setIsSubmitting(true);
        
        try {
            // Create competition with stages
            const stageConfigs = stages.map((s, idx) => ({
                name: s.name.trim(),
                weight: s.weight,
                maxScore: 100,
                order: idx,
                type: s.type,
                allowParticipantScoring: s.allowParticipantScoring,
                rankingConfig: s.rankingConfig,
                matchmakingConfig: s.matchmakingConfig
            }));
            
            const competition = await CompetitionService.createCompetition({
                name: competitionName.trim(),
                description: description.trim(),
                createdBy: nickname.trim(),
                guestWeight: guestWeight,
                stages: stageConfigs
            });
            
            // Join as creator - pass registered user ID if logged in
            const currentUser = AuthService.getCurrentUser();
            const registeredUserId = (currentUser && currentUser.nickname === nickname.trim()) 
                ? currentUser.id 
                : null;
            
            const user = await CompetitionService.joinCompetition(
                competition.id,
                nickname.trim(),
                false,
                null,
                registeredUserId
            );
            
            // Store user info in session (use _participant key to match CompetitionPage)
            localStorage.setItem(`competition_${competition.id}_participant`, user.id);
            
            // Redirect to competition page
            navigate(`/c/${competition.id}`);
        } catch (error) {
            console.error('Failed to create competition:', error);
            setErrors(prev => ({ 
                ...prev, 
                submit: 'Failed to create competition. Please try again.' 
            }));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 1000, mx: 'auto', py: 4 }}>
            {/* Competitions List Section */}
            <Box sx={{ mb: 6 }}>
                <Typography variant="h4" component="h1" gutterBottom>
                    Join a Competition
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                    Browse existing competitions and join with your nickname
                </Typography>
                
                {/* Global Nickname Input - hidden when logged in */}
                {!isLoggedIn && (
                    <Paper sx={{ p: 3, mb: 3, bgcolor: 'background.default' }}>
                        <Input
                            name="nickname"
                            label="Your Nickname"
                            placeholder="Enter your nickname to join competitions"
                            value={nickname}
                            onChange={handleNicknameChange}
                            fullWidth
                            showError={!!errors.nickname || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                            errorMessage={errors.nickname || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname ? 'This nickname is reserved. Login or use a different nickname.' : '')}
                        />
                        {nicknameCheck.isChecking && (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                Checking...
                            </Typography>
                        )}
                        {nicknameCheck.isReserved && nicknameCheck.isOwnNickname && (
                            <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                                ✓ This is your reserved nickname
                            </Typography>
                        )}
                        {nicknameCheck.isReserved && !nicknameCheck.isOwnNickname && (
                            <Typography variant="caption" color="error.main" sx={{ mt: 0.5, display: 'block' }}>
                                ⚠ This nickname is reserved by another user
                            </Typography>
                        )}
                    </Paper>
                )}
                
                {/* Show logged-in user info */}
                {isLoggedIn && currentUser && (
                    <Paper sx={{ p: 3, mb: 3, bgcolor: 'background.default' }}>
                        <Typography variant="body1">
                            Welcome, <strong>{currentUser.nickname}</strong> 
                            <Typography component="span" variant="caption" color="success.main" sx={{ ml: 1 }}>
                                (logged in)
                            </Typography>
                        </Typography>
                    </Paper>
                )}
                
                {isLoadingCompetitions ? (
                    <Typography color="text.secondary">Loading competitions...</Typography>
                ) : competitions.length === 0 ? (
                    <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'background.default' }}>
                        <Typography variant="h6" color="text.secondary" gutterBottom>
                            No competitions yet
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Create one below to get started!
                        </Typography>
                    </Paper>
                ) : (
                    <Grid container spacing={2}>
                        {competitions.map((competition) => (
                            <Grid item xs={12} md={6} key={competition.id}>
                                <Paper 
                                    elevation={1}
                                    sx={{ 
                                        p: 3,
                                        transition: 'box-shadow 0.2s',
                                        '&:hover': { boxShadow: 3 }
                                    }}
                                >
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                        <Box>
                                            <Typography variant="h6" component="h3" gutterBottom>
                                                {competition.name}
                                            </Typography>
                                            <Box sx={{ display: 'flex', gap: 2, color: 'text.secondary', fontSize: '0.875rem' }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                    <PeopleIcon fontSize="small" />
                                                    <span>{competition.user_count || 0} participants</span>
                                                </Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                    <EmojiEventsIcon fontSize="small" />
                                                    <span>{competition.stage_count || 0} stages</span>
                                                </Box>
                                            </Box>
                                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                                                Created {formatDate(competition.created_at)}
                                            </Typography>
                                        </Box>
                                    </Box>
                                    
                                    <Box sx={{ mt: 2 }}>
                                        {joinErrors[competition.id] && (
                                            <Alert severity="error" sx={{ mb: 2 }}>
                                                {joinErrors[competition.id]}
                                            </Alert>
                                        )}
                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                            {(competition.status || 'lobby') === 'archived' ? (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => navigate(`/c/${competition.id}/results`)}
                                                    fullWidth
                                                    endIcon={<VisibilityIcon />}
                                                >
                                                    View Results
                                                </Button>
                                            ) : (competition.status || 'lobby') === 'active' ? (
                                                hasJoinedCompetition(competition.id) ? (
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => navigate(`/c/${competition.id}`)}
                                                        fullWidth
                                                        endIcon={<ArrowForwardIcon />}
                                                    >
                                                        Open
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => handleJoinCompetition(competition.id, true)}
                                                        loading={joiningId === `guest-${competition.id}`}
                                                        disabled={!nickname.trim() || joiningId === competition.id || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                                                        fullWidth
                                                        endIcon={<ArrowForwardIcon />}
                                                    >
                                                        Join as Guest
                                                    </Button>
                                                )
                                            ) : (
                                                hasJoinedCompetition(competition.id) ? (
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => navigate(`/c/${competition.id}`)}
                                                        fullWidth
                                                        endIcon={<ArrowForwardIcon />}
                                                    >
                                                        Open
                                                    </Button>
                                                ) : (
                                                    <>
                                                        <Button
                                                            variant="primary"
                                                            onClick={() => handleJoinCompetition(competition.id, false)}
                                                            loading={joiningId === competition.id}
                                                            disabled={!nickname.trim() || joiningId === `guest-${competition.id}` || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                                                            fullWidth
                                                            endIcon={<ArrowForwardIcon />}
                                                        >
                                                            Join
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            onClick={() => handleJoinCompetition(competition.id, true)}
                                                            loading={joiningId === `guest-${competition.id}`}
                                                            disabled={!nickname.trim() || joiningId === competition.id || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                                                            fullWidth
                                                        >
                                                            Join as Guest
                                                        </Button>
                                                    </>
                                                )
                                            )}
                                        </Box>
                                    </Box>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </Box>

            <Divider sx={{ my: 4 }} />

            {/* Create Competition Section */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
                <Typography variant="h4" component="h2" gutterBottom>
                    Create a Competition
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Set up your own scoring event with multiple weighted stages
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                    Use positive weights for bonus stages and negative weights for penalty stages
                </Typography>
            </Box>

            <Card sx={{ maxWidth: 800, mx: 'auto' }}>
                <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                    <Stack spacing={3}>
                        {/* Creator Nickname - Hidden when logged in, auto-filled */}
                        {!isLoggedIn ? (
                            <Box>
                                <Input
                                    name="nickname"
                                    label="Creator Nickname"
                                    placeholder="Enter your nickname"
                                    value={nickname}
                                    onChange={handleNicknameChange}
                                    required
                                    showError={!!errors.nickname || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname)}
                                    errorMessage={errors.nickname || (nicknameCheck.isReserved && !nicknameCheck.isOwnNickname ? 'This nickname is reserved. Login or use a different nickname.' : '')}
                                />
                                {nicknameCheck.isChecking && (
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        Checking...
                                    </Typography>
                                )}
                                {nicknameCheck.isReserved && nicknameCheck.isOwnNickname && (
                                    <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                                        ✓ This is your reserved nickname
                                    </Typography>
                                )}
                                {nicknameCheck.isReserved && !nicknameCheck.isOwnNickname && (
                                    <Typography variant="caption" color="error.main" sx={{ mt: 0.5, display: 'block' }}>
                                        ⚠ This nickname is reserved by another user
                                    </Typography>
                                )}
                                {!nicknameCheck.isReserved && !nicknameCheck.isChecking && (
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        You will be the first participant
                                    </Typography>
                                )}
                            </Box>
                        ) : (
                            <Box>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                    Creator
                                </Typography>
                                <Typography variant="body1" fontWeight={500}>
                                    {currentUser?.nickname}
                                    <Typography component="span" variant="caption" color="success.main" sx={{ ml: 1 }}>
                                        (logged in)
                                    </Typography>
                                </Typography>
                            </Box>
                        )}

                        {/* Competition Name */}
                        <Box>
                            <Input
                                name="competitionName"
                                label="Competition Name"
                                placeholder="Enter competition name"
                                value={competitionName}
                                onChange={handleCompetitionNameChange}
                                required
                                showError={!!errors.competitionName}
                                errorMessage={errors.competitionName}
                            />
                        </Box>

                        {/* Competition Description */}
                        <Box>
                            <Input
                                name="description"
                                label="Description (Optional)"
                                placeholder="Enter a description for the competition"
                                value={description}
                                onChange={handleDescriptionChange}
                                multiline
                                rows={3}
                                showError={!!errors.description}
                                errorMessage={errors.description}
                            />
                        </Box>

                        {/* Guest Vote Weight Configuration */}
                        <Box>
                            <Typography variant="subtitle1" gutterBottom>
                                Guest Vote Weight
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                How much should guest votes count compared to participants? 
                                0 = guests can't vote, 0.5 = half weight, 1.0 = same as participants.
                            </Typography>
                            <Box sx={{ px: 1, mt: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                    <Box sx={{ flex: 1 }}>
                                        <Slider
                                            value={guestWeight}
                                            onChange={handleGuestWeightChange}
                                            min={0}
                                            max={1}
                                            step={0.1}
                                            marks={[
                                                { value: 0, label: '0' },
                                                { value: 0.25, label: '0.25' },
                                                { value: 0.5, label: '0.5' },
                                                { value: 0.75, label: '0.75' },
                                                { value: 1, label: '1.0' },
                                            ]}
                                            valueLabelDisplay="auto"
                                            valueLabelFormat={(val) => val.toFixed(1)}
                                        />
                                    </Box>
                                    <Chip 
                                        label={guestWeight.toFixed(1)} 
                                        color="primary" 
                                        sx={{ fontWeight: 600, minWidth: 50 }}
                                    />
                                </Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography variant="caption" color="text.secondary">
                                        No voting power
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Half weight
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Full weight
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>

                        <Divider />

                        {/* Stage Configuration */}
                        <Box>
                            <Typography variant="subtitle1" gutterBottom>
                                Stages
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Configure stages with weights. Positive weights add points, negative weights subtract points.
                            </Typography>
                            
                            <Stack spacing={3} sx={{ mt: 2 }}>
                                {stages.map((stage, index) => (
                                    <Box 
                                        key={stage.id} 
                                        sx={{ 
                                            p: 2, 
                                            bgcolor: 'background.default',
                                            borderRadius: 2,
                                            border: 1,
                                            borderColor: 'divider',
                                        }}
                                    >
                                        <Stack spacing={2}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography 
                                                    variant="caption" 
                                                    sx={{ 
                                                        minWidth: 24,
                                                        height: 24,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        bgcolor: 'primary.main',
                                                        color: 'primary.contrastText',
                                                        borderRadius: '50%',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    {index + 1}
                                                </Typography>
                                                <Box sx={{ flex: 1 }}>
                                                    <Input
                                                        name={`stage-${stage.id}-name`}
                                                        placeholder="Stage name"
                                                        value={stage.name}
                                                        onChange={(name, value) => handleStageNameChange(stage.id, value)}
                                                        fullWidth
                                                    />
                                                </Box>
                                                <IconButton
                                                    onClick={() => removeStage(stage.id)}
                                                    color="error"
                                                    size="small"
                                                    aria-label="Remove stage"
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Box>
                                            
                                            {/* Stage Type Selector */}
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography variant="body2" sx={{ minWidth: 45 }}>
                                                    Type:
                                                </Typography>
                                                <Box 
                                                    component="select"
                                                    value={stage.type}
                                                    onChange={(e) => handleStageTypeChange(stage.id, e.target.value)}
                                                    sx={{
                                                        flex: 1,
                                                        p: 1,
                                                        borderRadius: 1,
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                        bgcolor: 'background.paper',
                                                        fontSize: '0.875rem',
                                                        cursor: 'pointer',
                                                        '&:focus': {
                                                            outline: 'none',
                                                            borderColor: 'primary.main',
                                                        }
                                                    }}
                                                >
                                                    <option value="normal">
                                                        {getStageTypeIcon('normal')} {getStageTypeLabel('normal')}
                                                    </option>
                                                    <option value="ranking">
                                                        {getStageTypeIcon('ranking')} {getStageTypeLabel('ranking')}
                                                    </option>
                                                    <option value="matchmaking">
                                                        {getStageTypeIcon('matchmaking')} {getStageTypeLabel('matchmaking')}
                                                    </option>
                                                </Box>
                                            </Box>
                                            
                                            {/* Stage Type Description */}
                                            <Typography variant="caption" color="text.secondary">
                                                {getStageTypeDescription(stage.type)}
                                            </Typography>

                                            {/* Ranking Stage Configuration */}
                                            {stage.type === 'ranking' && (
                                                <RankingStageConfig
                                                    config={stage.rankingConfig || getDefaultRankingConfig()}
                                                    onChange={(config) => handleRankingConfigChange(stage.id, config)}
                                                />
                                            )}

                                            {/* Matchmaking Stage Configuration */}
                                            {stage.type === 'matchmaking' && (
                                                <MatchmakingStageConfig
                                                    config={stage.matchmakingConfig || getDefaultMatchmakingConfig()}
                                                    onChange={(config) => handleMatchmakingConfigChange(stage.id, config)}
                                                />
                                            )}
                                            
                                            {/* Participant Scoring Toggle - Only for normal stages */}
                                            {stage.type === 'normal' && (
                                                <Box 
                                                    sx={{ 
                                                        display: 'flex', 
                                                        alignItems: 'center', 
                                                        justifyContent: 'space-between',
                                                        p: 1.5,
                                                        bgcolor: 'background.paper',
                                                        borderRadius: 1,
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                    }}
                                                >
                                                    <Box>
                                                        <Typography variant="body2" fontWeight={500}>
                                                            Allow Participant Scoring
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {stage.allowParticipantScoring 
                                                                ? 'Participants can submit scores' 
                                                                : 'Only you (creator) can enter scores'}
                                                        </Typography>
                                                    </Box>
                                                    <Box
                                                        component="input"
                                                        type="checkbox"
                                                        checked={stage.allowParticipantScoring}
                                                        onChange={(e) => handleStageAllowParticipantScoringChange(stage.id, e.target.checked)}
                                                        sx={{
                                                            width: 20,
                                                            height: 20,
                                                            cursor: 'pointer',
                                                        }}
                                                    />
                                                </Box>
                                            )}
                                            
                                            <WeightSlider
                                                value={stage.weight}
                                                onChange={(value) => handleStageWeightChange(stage.id, value)}
                                                min={-100}
                                                max={100}
                                                step={1}
                                            />
                                        </Stack>
                                    </Box>
                                ))}
                            </Stack>
                            
                            <Button
                                type="button"
                                variant="outline"
                                onClick={addStage}
                                sx={{ mt: 2 }}
                            >
                                + Add Stage
                            </Button>
                            
                            {errors.stages && (
                                <Alert severity="error" sx={{ mt: 2 }}>
                                    {errors.stages}
                                </Alert>
                            )}
                        </Box>

                        {errors.submit && (
                            <Alert severity="error">
                                {errors.submit}
                            </Alert>
                        )}

                        <Button
                            type="submit"
                            variant="primary"
                            loading={isSubmitting}
                            size="large"
                            disabled={nicknameCheck.isReserved && !nicknameCheck.isOwnNickname}
                        >
                            Create Competition
                        </Button>
                    </Stack>
                </Box>
            </Card>

            {/* Password Prompt Modal for Reserved Nicknames */}
            <PasswordPromptModal
                open={passwordModalOpen}
                onClose={() => {
                    setPasswordModalOpen(false);
                    setPendingJoin(null);
                }}
                onSubmit={handlePasswordSubmit}
                nickname={nickname}
            />

        </Box>
    );
};

export default HomePage;
