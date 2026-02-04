import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import HomePage from '@/pages/HomePage';
import CompetitionPage from '@/pages/CompetitionPage';
import ResultsPage from '@/pages/ResultsPage';

import './App.css';

/**
 * Main Application Component
 * Root component with routing configuration
 */
function App() {
    return (
        <BrowserRouter>
            <div className="app">
                <Header />
                <main className="app-main">
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/c/:id" element={<CompetitionPage />} />
                        <Route path="/c/:id/results" element={<ResultsPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </BrowserRouter>
    );
}

export default App;
