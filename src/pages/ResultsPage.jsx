import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import CompetitionService from '@/services/competitionService';
import { getLeaderboardFromApi } from '@/services/scoringService';
import { getPlacementMedal, getStageTypeIcon, calculateRankingScore } from '@/types/stage';

import styles from './ResultsPage.module.css';

/**
 * Results Page - Live Leaderboard
 * Displays real-time leaderboard with stage breakdown
 */
const ResultsPage = () => {
    const { id } = useParams();
    const _navigate = useNavigate();
    
    const [competition, setCompetition] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expandedParticipant, setExpandedParticipant] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(new Date());
    const [currentParticipantId, setCurrentParticipantId] = useState(null);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

    // Load competition and scores
    const loadData = useCallback(async () => {
        try {
            // Fetch competition data and scores in parallel
            const [competitionData, scoresData] = await Promise.all([
                CompetitionService.getCompetitionById(id),
                getLeaderboardFromApi(id)
            ]);
            
            // Transform competition data to match frontend structure
            const transformedData = {
                ...competitionData,
                participants: competitionData.users || [],
                stages: competitionData.stages || [],
                matches: competitionData.matches || [],
                status: competitionData.status || 'active'
            };
            
            setCompetition(transformedData);
            
            // Get current participant ID from session storage
            const storedId = sessionStorage.getItem(`competition_${id}_participant`)
                || sessionStorage.getItem(`competition_${id}_user`);
            if (storedId) {
                setCurrentParticipantId(storedId);
            }
            
            // Transform scores data to leaderboard format (exclude guests)
            if (scoresData && scoresData.userScores) {
                // Get participant count for ranking calculations (exclude guests)
                const eligibleParticipants = (competitionData.users || [])
                    .filter(u => !u.isGuest && u.isParticipant !== false);
                const participantCount = eligibleParticipants.length;
                
                const board = scoresData.userScores
                    .filter(userScore => !userScore.isGuest && userScore.isParticipant !== false)
                    .map((userScore, index) => ({
                        participantId: userScore.userId,
                        nickname: userScore.nickname,
                        isGuest: false, // API doesn't track guest status for results
                        finalScore: userScore.hasVotes ? userScore.finalScore : null,
                        totalVotes: userScore.stageScores.reduce((sum, s) => {
                            // Count votes for normal/ranking stages, and placements for matchmaking stages
                            if (s.stageType === 'matchmaking') {
                                return sum + (s.placement !== null ? 1 : 0);
                            }
                            return sum + s.votesCount;
                        }, 0),
                        stageScores: userScore.stageScores.map(s => {
                            // Find the stage to check if it's a ranking stage
                            const stage = (competitionData.stages || []).find(st => st.id === s.stageId);
                            const isRankingStage = stage?.type === 'ranking';
                            
                            // For normal stages: need votes; for matchmaking/ranking: need placement
                            const isMatchmakingStage = stage?.type === 'matchmaking';
                            let score = (s.votesCount > 0 || ((isRankingStage || isMatchmakingStage) && s.placement !== null)) ? s.averageScore : null;
                            
                            // For ranking/matchmaking stages, recalculate score if API returned raw placement
                            if ((isRankingStage || isMatchmakingStage) && score !== null && s.placement) {
                                const rankingConfig = stage.rankingConfig || {};
                                const calculatedScore = calculateRankingScore(
                                    Math.round(s.placement),
                                    rankingConfig.method || 'placement',
                                    {
                                        ...rankingConfig,
                                        participantCount
                                    }
                                );
                                
                                // Use calculated score if API returned wrong value (placement instead of score)
                                // This handles cases where the server doesn't properly calculate ranking scores
                                if (Math.abs(score - s.placement) < 0.01) {
                                    score = calculatedScore;
                                }
                            }
                            
                            return {
                                stageId: s.stageId,
                                stageName: s.stageName,
                                score: score,
                                voteCount: s.votesCount,
                                weight: s.weight,
                                weightedScore: s.weightedScore,
                                votes: s.votes || [], // Individual votes
                                placement: s.placement
                            };
                        }),
                        rank: index + 1,
                        hasVotes: userScore.hasVotes
                    }));
                setLeaderboard(board);
            } else {
                setLeaderboard([]);
            }
            
            setLastUpdated(new Date());
            setLoading(false);
        } catch {
            setError('Competition not found');
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadData();
        
        // Poll for changes every 3 seconds
        const interval = setInterval(loadData, 3000);
        
        return () => {
            clearInterval(interval);
        };
    }, [id, loadData]);

    // Get participant display name
    const getParticipantName = (participant) => {
        if (participant.nickname) return participant.nickname;
        const guestNumber = competition?.participants
            ?.filter(p => p.isGuest)
            ?.findIndex(p => p.id === participant.participantId) + 1;
        return `Guest #${guestNumber || 1}`;
    };

    // Check if current user is the creator
    const isCreator = () => {
        return competition?.createdBy === currentParticipantId;
    };

    // Check if competition is archived
    const isArchived = () => {
        return competition?.status === 'archived';
    };

    // Handle archive competition
    const handleArchive = async () => {
        if (!isCreator()) return;
        
        const confirmed = window.confirm(
            'Are you sure you want to archive this competition?\n\n' +
            'Once archived, the competition will be read-only and voting will be disabled.'
        );
        
        if (!confirmed) return;
        
        try {
            await CompetitionService.archiveCompetition(id, currentParticipantId);
            
            // Refresh competition data
            const data = await CompetitionService.getCompetitionById(id);
            setCompetition({
                ...data,
                participants: data.users || [],
                stages: data.stages || [],
                matches: data.matches || [],
                status: 'archived'
            });
        } catch (error) {
            console.error('Failed to archive competition:', error);
            alert('Failed to archive competition. Please try again.');
        }
    };

    // Toggle stage breakdown
    const toggleExpand = (participantId) => {
        setExpandedParticipant(prev => 
            prev === participantId ? null : participantId
        );
    };

    // Toggle description expand/collapse
    const toggleDescription = () => {
        setIsDescriptionExpanded(prev => !prev);
    };

    // Get rank style (for top 3)
    const getRankStyle = (rank) => {
        switch (rank) {
            case 1: return styles.rankFirst;
            case 2: return styles.rankSecond;
            case 3: return styles.rankThird;
            default: return '';
        }
    };

    // Get rank icon
    const getRankIcon = (rank) => {
        switch (rank) {
            case 1: return '🥇';
            case 2: return '🥈';
            case 3: return '🥉';
            default: return rank;
        }
    };

    // Calculate normalized stage weights for display
    const getNormalizedWeight = (stage) => {
        const totalWeight = competition.stages.reduce((sum, s) => sum + s.weight, 0);
        if (totalWeight === 0) return 0;
        return Math.round((stage.weight / totalWeight) * 100);
    };

    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>Loading results...</p>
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

    // Check if we have any scores - either from votes (normal/ranking stages) or matchmaking results
    const hasScores = leaderboard.some(entry => entry.totalVotes > 0 || entry.finalScore !== null);

    return (
        <div className={styles.resultsPage}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <h1 className={styles.title}>{competition.name}</h1>
                    <div className={styles.subtitle}>
                        <span className={styles.liveBadge}>● Live</span>
                        <span className={styles.updateTime}>
                            Updated: {lastUpdated.toLocaleTimeString()}
                        </span>
                    </div>
                </div>
                <div className={styles.headerActions}>
                    {!isArchived() && (
                        <Link to={`/c/${id}`}>
                            <Button variant="outline">
                                Back to Voting
                            </Button>
                        </Link>
                    )}
                    {isCreator() && !isArchived() && (
                        <Button 
                            variant="secondary" 
                            onClick={handleArchive}
                            className={styles.archiveButton}
                        >
                            📦 Archive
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

            {/* Leaderboard */}
            <Card className={styles.leaderboardCard}>
                {leaderboard.length === 0 ? (
                    <div className={styles.emptyState}>
                        <h3>No participants yet</h3>
                        <p>Share the invite link to bring people in!</p>
                    </div>
                ) : !hasScores ? (
                    <div className={styles.emptyState}>
                        <h3>No votes yet</h3>
                        <p>Waiting for the first votes to be cast...</p>
                    </div>
                ) : (
                    <div className={styles.leaderboard}>
                        {/* Table Header */}
                        <div className={styles.tableHeader}>
                            <div className={styles.rankCol}>Rank</div>
                            <div className={styles.nameCol}>Participant</div>
                            <div className={styles.votesCol}>Results</div>
                            <div className={styles.scoreCol}>Final Score</div>
                            <div className={styles.expandCol}></div>
                        </div>
                        
                        {/* Table Rows */}
                        {leaderboard.map((entry) => (
                            <React.Fragment key={entry.participantId}>
                                <div 
                                    className={`${styles.tableRow} ${getRankStyle(entry.rank)}`}
                                    onClick={() => toggleExpand(entry.participantId)}
                                >
                                    <div className={styles.rankCol}>
                                        <span className={styles.rankBadge}>
                                            {getRankIcon(entry.rank)}
                                        </span>
                                    </div>
                                    <div className={styles.nameCol}>
                                        <span className={styles.participantName}>
                                            {getParticipantName(entry)}
                                        </span>
                                        {entry.isGuest && (
                                            <span className={styles.guestBadge}>Guest</span>
                                        )}
                                    </div>
                                    <div className={styles.votesCol}>
                                        {entry.totalVotes}
                                    </div>
                                    <div className={styles.scoreCol}>
                                        {entry.finalScore !== null ? (
                                            <span className={styles.finalScore}>
                                                {entry.finalScore.toFixed(2)}
                                            </span>
                                        ) : (
                                            <span className={styles.noScore}>—</span>
                                        )}
                                    </div>
                                    <div className={styles.expandCol}>
                                        <button 
                                            className={styles.expandButton}
                                            aria-label={expandedParticipant === entry.participantId ? 'Collapse' : 'Expand'}
                                        >
                                            {expandedParticipant === entry.participantId ? '▼' : '▶'}
                                        </button>
                                    </div>
                                </div>
                                
                                {/* Stage Breakdown */}
                                {expandedParticipant === entry.participantId && (
                                    <div className={styles.breakdown}>
                                        <div className={styles.breakdownHeader}>
                                            <span>Stage</span>
                                            <span>Weight</span>
                                            <span>Score</span>
                                            <span>Votes</span>
                                        </div>
                                        {entry.stageScores.map((stageScore) => {
                                            const stage = competition.stages.find(s => s.id === stageScore.stageId);
                                            const isRankingStage = stage?.type === 'ranking';
                                            const isMatchmakingStage = stage?.type === 'matchmaking';
                                            const hasPlacement = stageScore.placement !== null && stageScore.placement !== undefined;
                                            
                                            return (
                                            <React.Fragment key={stageScore.stageId}>
                                                <div className={styles.breakdownRow}>
                                                    <span className={styles.breakdownStage}>
                                                        <span className={styles.stageTypeIcon}>
                                                            {getStageTypeIcon(stage?.type || 'normal')}
                                                        </span>
                                                        {stageScore.stageName}
                                                    </span>
                                                    <span className={styles.breakdownWeight}>
                                                        {getNormalizedWeight(stage)}%
                                                    </span>
                                                    <span className={styles.breakdownScore}>
                                                        {(isRankingStage || isMatchmakingStage) && hasPlacement ? (
                                                            <span className={styles.placementBadge}>
                                                                {getPlacementMedal(Math.round(stageScore.placement))}
                                                                {' '}
                                                                {stageScore.score !== null 
                                                                    ? stageScore.score.toFixed(2) 
                                                                    : '—'
                                                                }
                                                            </span>
                                                        ) : (
                                                            stageScore.score !== null 
                                                                ? stageScore.score.toFixed(2) 
                                                                : '—'
                                                        )}
                                                    </span>
                                                    <span className={styles.breakdownVotes}>
                                                        {isMatchmakingStage ? '—' : stageScore.voteCount}
                                                    </span>
                                                </div>
                                                {/* Individual votes for this stage */}
                                                {stageScore.votes && stageScore.votes.length > 0 && (
                                                    <div className={styles.voteDetails}>
                                                        {stageScore.votes.map((vote, idx) => (
                                                            <div key={idx} className={styles.voteDetailItem}>
                                                                <span className={styles.voteDetailVoter}>
                                                                    {vote.voterNickname}
                                                                </span>
                                                                <span className={styles.voteDetailScore}>
                                                                    {isRankingStage 
                                                                        ? `#${vote.score}` 
                                                                        : vote.score
                                                                    }
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </React.Fragment>
                                            );
                                        })}
                                        <div className={styles.breakdownFormula}>
                                            Final Score = Σ(Stage Score × Stage Weight)
                                        </div>
                                    </div>
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </Card>

            {/* Legend / Info */}
            <div className={styles.infoSection}>
                <Card className={styles.infoCard}>
                    <h3>How Scoring Works</h3>
                    <ul className={styles.infoList}>
                        <li>
                            <strong>Stage Scores:</strong> Weighted average of all votes for that stage.
                            Guest votes count at 0.5× weight.
                        </li>
                        <li>
                            <strong>Final Score:</strong> Sum of stage scores multiplied by normalized stage weights.
                        </li>
                        <li>
                            <strong>Tie Breaking:</strong> If scores are tied, the participant with more votes wins. 
                            If still tied, sorted alphabetically.
                        </li>
                    </ul>
                </Card>

                <Card className={styles.stagesCard}>
                    <h3>Stages</h3>
                    <div className={styles.stagesList}>
                        {competition.stages.map(stage => (
                            <div key={stage.id} className={styles.stageItem}>
                                <span className={styles.stageName}>
                                    <span className={styles.stageTypeIcon}>
                                        {getStageTypeIcon(stage?.type || 'normal')}
                                    </span>
                                    {stage.name}
                                </span>
                                <span className={styles.stageWeight}>
                                    Weight: {getNormalizedWeight(stage)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default ResultsPage;
