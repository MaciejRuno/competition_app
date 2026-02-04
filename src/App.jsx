import React, { useState } from 'react';
import './App.css';

/**
 * Main Application Component
 * Root component for the scoring application
 */
function App() {
  const [currentView, setCurrentView] = useState('home');
  const [user, setUser] = useState(null);
  const [competition, setCompetition] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content container">
          <h1 className="app-title">Scoring App</h1>
          <nav className="app-nav">
            {user ? (
              <span className="user-display">Welcome, {user.nickname}</span>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => setCurrentView('login')}
              >
                Login
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          {currentView === 'home' && !competition && (
            <div className="home-view">
              <h2 className="view-title">Welcome to Scoring App</h2>
              <p className="view-description">
                Join competitions and vote for your favorite participants
              </p>
              <button
                className="btn btn-primary btn-large"
                onClick={() => setCurrentView('competitions')}
              >
                Browse Competitions
              </button>
            </div>
          )}

          {currentView === 'competitions' && !competition && (
            <div className="competitions-view">
              <h2 className="view-title">Available Competitions</h2>
              {/* Competition list would go here */}
              <div className="no-competitions">
                <p>No competitions available at the moment.</p>
              </div>
            </div>
          )}

          {competition && (
            <div className="competition-view">
              <button
                className="btn btn-outline"
                onClick={() => setCompetition(null)}
              >
                Back to Competitions
              </button>
              <div className="competition-header">
                <h2 className="competition-name">{competition.name}</h2>
                <p className="competition-description">{competition.description}</p>
              </div>
              <div className="stages-container">
                {competition.stages?.map((stage) => (
                  <StageCard
                    key={stage.id}
                    stage={stage}
                    competitionId={competition.id}
                    userId={user?.id}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="error-message">
              <p>{error}</p>
              <button
                className="btn btn-outline"
                onClick={() => setError(null)}
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="footer-content container">
          <p className="footer-text">
            © 2024 Scoring App. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

/**
 * Stage Card Component
 * Displays a stage with voting interface
 */
function StageCard({ stage, competitionId, userId }) {
  const [selectedScore, setSelectedScore] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [voted, setVoted] = useState(false);

  return (
    <div className="stage-card">
      <div className="stage-header">
        <h3 className="stage-name">{stage.name}</h3>
        <span className="stage-weight">Weight: {stage.weight}</span>
      </div>
      <div className="stage-description">{stage.description}</div>
      <div className="stage-scores">
        <h4 className="section-title">Average Score</h4>
        <div className="average-score">
          {stage.averageScore ? (
            <span className="score-value">{stage.averageScore.toFixed(2)}</span>
          ) : (
            <span className="score-value">0.00</span>
          )}
        </div>
      </div>
      <div className="stage-voting">
        <h4 className="section-title">Your Vote</h4>
        {voted ? (
          <div className="vote-thank-you">
            <p>Thank you for voting!</p>
          </div>
        ) : (
          <div className="score-input">
            <label htmlFor={`score-${stage.id}`}>Enter score (0-{stage.maxScore}):</label>
            <input
              id={`score-${stage.id}`}
              type="number"
              min="0"
              max={stage.maxScore}
              step="0.1"
              value={selectedScore || ''}
              onChange={(e) => setSelectedScore(parseFloat(e.target.value))}
            />
            <button
              className="btn btn-primary"
              onClick={() => handleVote(stage, selectedScore)}
              disabled={submitting || !selectedScore}
            >
              {submitting ? 'Submitting...' : 'Submit Vote'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Handle vote submission
 */
function handleVote(stage, score) {
  // API call would go here
  console.log(`Voting for stage ${stage.id} with score ${score}`);
  setVoted(true);
}

export default App;