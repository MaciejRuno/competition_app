import React, { useEffect, useState } from 'react';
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
import { generateId } from '@/services/storageService';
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



    // Fetch competitions on mount and load nickname from session
    useEffect(() => {
        fetchCompetitions();
        // Load nickname from session storage
        const storedNickname = sessionStorage.getItem('user_nickname');
        if (storedNickname) {
            setNickname(storedNickname);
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
        
        setJoiningId(isGuest ? `guest-${competitionId}` : competitionId);
        setJoinErrors({});
        
        try {
            const user = await CompetitionService.joinCompetition(
                competitionId,
                trimmedNickname,
                isGuest
            );
            
            // Store user info in session
            const storageKey = isGuest 
                ? `competition_${competitionId}_guest`
                : `competition_${competitionId}_participant`;
            sessionStorage.setItem(storageKey, user.id);
            
            // Redirect to competition page
            navigate(`/c/${competitionId}`);
        } catch (error) {
            console.error('Failed to join competition:', error);
            setJoinErrors({ [competitionId]: 'Failed to join. Please try again.' });
        } finally {
            setJoiningId(null);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    };

    const handleNicknameChange = (name, value) => {
        setNickname(value);
        // Store nickname in session
        if (value.trim()) {
            sessionStorage.setItem('user_nickname', value.trim());
        } else {
            sessionStorage.removeItem('user_nickname');
        }
        if (errors.nickname) {
            setErrors(prev => ({ ...prev, nickname: '' }));
        }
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
            
            // Join as creator
            const user = await CompetitionService.joinCompetition(
                competition.id,
                nickname.trim()
            );
            
            // Store user info in session (use _participant key to match CompetitionPage)
            sessionStorage.setItem(`competition_${competition.id}_participant`, user.id);
            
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
                
                {/* Global Nickname Input */}
                <Paper sx={{ p: 3, mb: 3, bgcolor: 'background.default' }}>
                    <Input
                        name="nickname"
                        label="Your Nickname"
                        placeholder="Enter your nickname to join competitions"
                        value={nickname}
                        onChange={handleNicknameChange}
                        fullWidth
                        showError={!!errors.nickname}
                        errorMessage={errors.nickname}
                    />
                </Paper>
                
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
                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleJoinCompetition(competition.id, true)}
                                                    loading={joiningId === `guest-${competition.id}`}
                                                    disabled={!nickname.trim() || joiningId === competition.id}
                                                    fullWidth
                                                    endIcon={<ArrowForwardIcon />}
                                                >
                                                    Join as Guest
                                                </Button>
                                            ) : (
                                                <>
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => handleJoinCompetition(competition.id, false)}
                                                        loading={joiningId === competition.id}
                                                        disabled={!nickname.trim() || joiningId === `guest-${competition.id}`}
                                                        fullWidth
                                                        endIcon={<ArrowForwardIcon />}
                                                    >
                                                        Join
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => handleJoinCompetition(competition.id, true)}
                                                        loading={joiningId === `guest-${competition.id}`}
                                                        disabled={!nickname.trim() || joiningId === competition.id}
                                                        fullWidth
                                                    >
                                                        Join as Guest
                                                    </Button>
                                                </>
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
                        {/* Creator Nickname - Shared with global nickname */}
                        <Box>
                            <Input
                                name="nickname"
                                label="Creator Nickname"
                                placeholder="Enter your nickname"
                                value={nickname}
                                onChange={handleNicknameChange}
                                required
                                showError={!!errors.nickname}
                                errorMessage={errors.nickname}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                You will be the first participant
                            </Typography>
                        </Box>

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
                        >
                            Create Competition
                        </Button>
                    </Stack>
                </Box>
            </Card>

        </Box>
    );
};

export default HomePage;
