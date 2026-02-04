import React, { useState } from 'react';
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

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import WeightSlider from '@/components/ui/WeightSlider';
import CompetitionService from '@/services/competitionService';
import { generateId } from '@/services/storageService';

/**
 * Home Page - Create Competition
 * Allows users to create a new competition with multiple weighted stages
 * Supports negative weights for penalty stages
 */
const HomePage = () => {
    const navigate = useNavigate();
    
    const [nickname, setNickname] = useState('');
    const [competitionName, setCompetitionName] = useState('');
    const [guestWeight, setGuestWeight] = useState(0.5);
    const [stages, setStages] = useState([
        { id: generateId(), name: 'Presentation', weight: 50, maxScore: 100, order: 0 },
        { id: generateId(), name: 'Creativity', weight: 50, maxScore: 100, order: 1 }
    ]);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleNicknameChange = (name, value) => {
        setNickname(value);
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
                order: prev.length 
            }
        ]);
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
                order: idx
            }));
            
            const competition = await CompetitionService.createCompetition({
                name: competitionName.trim(),
                description: '',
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
        <Box sx={{ maxWidth: 800, mx: 'auto', py: 4 }}>
            <Box sx={{ textAlign: 'center', mb: 4 }}>
                <Typography variant="h3" component="h1" gutterBottom>
                    Create a Competition
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Set up your scoring event with multiple weighted stages
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                    Use positive weights for bonus stages and negative weights for penalty stages
                </Typography>
            </Box>

            <Card>
                <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
                    <Stack spacing={3}>
                        {/* Creator Nickname */}
                        <Box>
                            <Input
                                name="nickname"
                                label="Your Nickname"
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
