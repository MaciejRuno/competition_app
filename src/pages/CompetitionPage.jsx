import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { getCompetition, saveCompetition, generateId } from '@/services/storageService';
import { getVotingProgress } from '@/services/scoringService';
import useStorageSync from '@/hooks/useStorageSync';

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
    
    // Votes state
    const [votes, setVotes] = useState({}); // { [stageId_participantId]: score }
    const [progress, setProgress] = useState({ votesCast: 0, totalPossibleVotes: 0, percentage: 0 });

    // Load competition data
    useEffect(() => {
        const loadCompetition = () => {
            const data = getCompetition(id);
            
            if (!data) {
                setError('Competition not found');
                setLoading(false);
                return;
            }
            
            setCompetition(data);
            
            // Check if user already has a participant ID for this competition
            const storedId = sessionStorage.getItem(`competition_${id}_participant`);
            
            if (storedId && data.participants.some(p => p.id === storedId)) {
                setCurrentParticipantId(storedId);
            } else {
                // New user - show join modal
                setShowJoinModal(true);
            }
            
            // Load existing votes
            const existingVotes = {};
            data.votes?.forEach(vote => {
                existingVotes[`${vote.stageId}_${vote.targetId}`] = vote.score;
            });
            setVotes(existingVotes);
            
            setLoading(false);
        };
        
        loadCompetition();
        
        // Cleanup debounce timeout on unmount
        return () => {
            if (saveTimeoutRef.current) {
                clearTimeout(saveTimeoutRef.current);
            }
        };
    }, [id]);

    // Calculate progress when votes or participants change
    useEffect(() => {
        if (competition && currentParticipantId) {
            const voteArray = Object.entries(votes).map(([key, score]) => {
                const [stageId, targetId] = key.split('_');
                return { stageId, targetId, voterId: currentParticipantId, score };
            });
            
            const prog = getVotingProgress(
                voteArray,
                currentParticipantId,
                competition.stages,
                competition.participants
            );
            setProgress(prog);
        }
    }, [votes, competition, currentParticipantId]);

    // Handle joining as participant or guest
    const handleJoin = (asGuest = false) => {
        if (!asGuest && !joinNickname.trim()) {
            setJoinError('Please enter a nickname or join as guest');
            return;
        }
        
        if (!asGuest && joinNickname.trim().length < 2) {
            setJoinError('Nickname must be at least 2 characters');
            return;
        }
        
        const newParticipantId = generateId();
        const participant = {
            id: newParticipantId,
            nickname: asGuest ? null : joinNickname.trim(),
            joinedAt: new Date(),
            isGuest: asGuest
        };
        
        const updatedCompetition = {
            ...competition,
            participants: [...competition.participants, participant]
        };
        
        try {
            saveCompetition(updatedCompetition);
            setCompetition(updatedCompetition);
            setCurrentParticipantId(newParticipantId);
            sessionStorage.setItem(`competition_${id}_participant`, newParticipantId);
            setShowJoinModal(false);
        } catch (error) {
            console.error('Failed to join competition:', error);
            setJoinError('Failed to join. Storage may be full. Try clearing old competitions.');
        }
    };

    const handleNicknameChange = (name, value) => {
        setJoinNickname(value);
        setJoinError('');
    };

    // Debounced save ref
    const saveTimeoutRef = useRef(null);

    // Sync competition data across tabs
    useStorageSync(id, (updatedData) => {
        setCompetition(updatedData);
        
        // Reload votes from storage
        const existingVotes = {};
        updatedData.votes?.forEach(vote => {
            if (vote.voterId === currentParticipantId) {
                existingVotes[`${vote.stageId}_${vote.targetId}`] = vote.score;
            }
        });
        setVotes(existingVotes);
    });

    // Handle vote submission with debounce
    const handleVoteChange = useCallback((stageId, targetId, value) => {
        const numValue = parseInt(value, 10);
        
        // Validate score (0-100)
        if (isNaN(numValue) || numValue < 0 || numValue > 100) {
            return;
        }
        
        // Prevent self-voting
        if (targetId === currentParticipantId) {
            return;
        }
        
        const voteKey = `${stageId}_${targetId}`;
        
        setVotes(prev => ({
            ...prev,
            [voteKey]: numValue
        }));
        
        // Debounce save to storage
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        
        saveTimeoutRef.current = setTimeout(() => {
            const updatedCompetition = { ...competition };
            const existingVoteIndex = updatedCompetition.votes.findIndex(
                v => v.stageId === stageId && v.voterId === currentParticipantId && v.targetId === targetId
            );
            
            const newVote = {
                id: generateId(),
                stageId,
                voterId: currentParticipantId,
                targetId,
                score: numValue,
                createdAt: new Date()
            };
            
            if (existingVoteIndex >= 0) {
                updatedCompetition.votes[existingVoteIndex] = newVote;
            } else {
                updatedCompetition.votes.push(newVote);
            }
            
            try {
                saveCompetition(updatedCompetition);
                setCompetition(updatedCompetition);
            } catch (error) {
                console.error('Failed to save vote:', error);
                alert('Failed to save vote. Storage may be full.');
            }
        }, 500); // 500ms debounce
    }, [competition, currentParticipantId]);

    // Get participant display name
    const getParticipantName = (participant) => {
        if (participant.nickname) return participant.nickname;
        const guestNumber = competition.participants
            .filter(p => p.isGuest)
            .findIndex(p => p.id === participant.id) + 1;
        return `Guest #${guestNumber}`;
    };

    // Check if current user is a guest
    const isCurrentUserGuest = () => {
        const participant = competition?.participants.find(p => p.id === currentParticipantId);
        return participant?.isGuest || false;
    };

    // Copy invite link to clipboard
    const copyInviteLink = () => {
        const link = `${window.location.origin}/c/${id}`;
        navigator.clipboard.writeText(link);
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
                            {competition.participants.length} participant{competition.participants.length !== 1 ? 's' : ''}
                        </span>
                        {currentParticipant && (
                            <span className={styles.youBadge}>
                                You: {getParticipantName(currentParticipant)}
                                {isCurrentUserGuest() && ' (Guest)'}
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
                </div>
            </header>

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

            {/* Voting Grid */}
            <Card className={styles.votingCard}>
                {competition.participants.length <= 1 ? (
                    <div className={styles.waitingMessage}>
                        <h3>Waiting for more participants...</h3>
                        <p>Share the invite link to bring more people in!</p>
                    </div>
                ) : (
                    <div className={styles.votingGrid}>
                        <div className={styles.gridHeader}>
                            <div className={styles.gridCell}>Participant</div>
                            {competition.stages.map(stage => (
                                <div key={stage.id} className={styles.gridCell}>
                                    {stage.name}
                                    <span className={styles.weight}>({stage.weight})</span>
                                </div>
                            ))}
                        </div>
                        
                        {competition.participants
                            .filter(p => p.id !== currentParticipantId) // Don't show self in voting grid
                            .map(participant => (
                                <div key={participant.id} className={styles.gridRow}>
                                    <div className={styles.participantCell}>
                                        <span className={styles.participantName}>
                                            {getParticipantName(participant)}
                                        </span>
                                        {participant.isGuest && (
                                            <span className={styles.guestBadge}>Guest</span>
                                        )}
                                    </div>
                                    {competition.stages.map(stage => (
                                        <div key={stage.id} className={styles.scoreCell}>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={votes[`${stage.id}_${participant.id}`] || ''}
                                                onChange={(e) => handleVoteChange(stage.id, participant.id, e.target.value)}
                                                placeholder="0-100"
                                                className={styles.scoreInput}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ))}
                    </div>
                )}
            </Card>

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
                    <p className={styles.joinDescription}>
                        Enter a nickname to join as a participant, or join as a guest.
                        Guest votes count at half weight.
                    </p>
                    
                    <Input
                        name="joinNickname"
                        label="Nickname (optional)"
                        placeholder="Enter your nickname"
                        value={joinNickname}
                        defaultValue={joinNickname}
                        onChange={handleNicknameChange}
                        className={styles.joinInput}
                    />
                    
                    {joinError && (
                        <p className={styles.joinError}>{joinError}</p>
                    )}
                    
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
                            disabled={!joinNickname.trim()}
                            className={styles.joinButton}
                        >
                            Join as Participant
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CompetitionPage;
