import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { generateId, saveCompetition } from '@/services/storageService';

import styles from './HomePage.module.css';

/**
 * Home Page - Create Competition
 * Allows users to create a new competition with multiple weighted stages
 */
const HomePage = () => {
    const navigate = useNavigate();
    
    const [nickname, setNickname] = useState('');
    const [competitionName, setCompetitionName] = useState('');
    const [stages, setStages] = useState([
        { id: generateId(), name: 'Presentation', weight: 50, order: 0 },
        { id: generateId(), name: 'Creativity', weight: 50, order: 1 }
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

    const handleStageNameChange = (stageId, value) => {
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, name: value } : s
        ));
        if (errors.stages) {
            setErrors(prev => ({ ...prev, stages: '' }));
        }
    };

    const handleStageWeightChange = (stageId, value) => {
        const numValue = parseFloat(value) || 0;
        setStages(prev => prev.map(s => 
            s.id === stageId ? { ...s, weight: numValue } : s
        ));
    };

    const addStage = () => {
        setStages(prev => [
            ...prev,
            { 
                id: generateId(), 
                name: '', 
                weight: 10, 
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
            const invalidWeight = stages.find(s => s.weight <= 0);
            if (invalidWeight) {
                newErrors.stages = 'All stages must have a positive weight';
            }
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
            // Create the creator as first participant
            const creatorId = generateId();
            const participant = {
                id: creatorId,
                nickname: nickname.trim(),
                joinedAt: new Date(),
                isGuest: false
            };
            
            // Create competition
            const competitionId = generateId();
            const competition = {
                id: competitionId,
                name: competitionName.trim(),
                createdBy: creatorId,
                createdAt: new Date(),
                stages: stages.map((s, idx) => ({
                    id: s.id,
                    name: s.name.trim(),
                    weight: s.weight,
                    order: idx
                })),
                participants: [participant],
                votes: []
            };
            
            // Save to storage
            saveCompetition(competition);
            
            // Store creator info in session (for identification)
            sessionStorage.setItem(`competition_${competitionId}_participant`, creatorId);
            
            // Redirect to competition page
            navigate(`/c/${competitionId}`);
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
        <div className={styles.homePage}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <h1 className={styles.title}>Create a Competition</h1>
                    <p className={styles.subtitle}>
                        Set up your scoring event with multiple weighted stages
                    </p>
                </header>

                <Card className={styles.formCard}>
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {/* Creator Nickname */}
                        <div className={styles.formGroup}>
                            <Input
                                name="nickname"
                                label="Your Nickname"
                                placeholder="Enter your nickname"
                                value={nickname}
                                defaultValue={nickname}
                                onChange={handleNicknameChange}
                                required
                                showError={!!errors.nickname}
                                errorMessage={errors.nickname}
                                className={styles.input}
                            />
                            <span className={styles.hint}>
                                You will be the first participant
                            </span>
                        </div>

                        {/* Competition Name */}
                        <div className={styles.formGroup}>
                            <Input
                                name="competitionName"
                                label="Competition Name"
                                placeholder="Enter competition name"
                                value={competitionName}
                                defaultValue={competitionName}
                                onChange={handleCompetitionNameChange}
                                required
                                showError={!!errors.competitionName}
                                errorMessage={errors.competitionName}
                                className={styles.input}
                            />
                        </div>

                        {/* Stage Configuration */}
                        <div className={styles.formGroup}>
                            <label className={styles.stagesLabel}>Stages</label>
                            <p className={styles.stagesHint}>
                                Configure stages with weights. Weights are automatically normalized.
                            </p>
                            
                            <div className={styles.stagesList}>
                                {stages.map((stage, index) => (
                                    <div key={stage.id} className={styles.stageRow}>
                                        <div className={styles.stageNumber}>
                                            {index + 1}
                                        </div>
                                        <input
                                            type="text"
                                            value={stage.name}
                                            onChange={(e) => handleStageNameChange(stage.id, e.target.value)}
                                            placeholder="Stage name"
                                            className={styles.stageInput}
                                        />
                                        <input
                                            type="number"
                                            value={stage.weight}
                                            onChange={(e) => handleStageWeightChange(stage.id, e.target.value)}
                                            placeholder="Weight"
                                            min="1"
                                            step="1"
                                            className={styles.weightInput}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeStage(stage.id)}
                                            className={styles.removeButton}
                                            aria-label="Remove stage"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                            
                            <Button
                                type="button"
                                variant="outline"
                                onClick={addStage}
                                className={styles.addStageButton}
                            >
                                + Add Stage
                            </Button>
                            
                            {errors.stages && (
                                <p className={styles.error}>{errors.stages}</p>
                            )}
                        </div>

                        {errors.submit && (
                            <div className={styles.submitError}>
                                {errors.submit}
                            </div>
                        )}

                        <Button
                            type="submit"
                            variant="primary"
                            loading={isSubmitting}
                            className={styles.createButton}
                        >
                            Create Competition
                        </Button>
                    </form>
                </Card>
            </div>
        </div>
    );
};

export default HomePage;
