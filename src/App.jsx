import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import HomePage from '@/pages/HomePage';
import CompetitionPage from '@/pages/CompetitionPage';
import ResultsPage from '@/pages/ResultsPage';

/**
 * Main Application Component
 * Root component with routing configuration using MUI layout
 */
function App() {
    return (
        <BrowserRouter>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '100vh',
                }}
            >
                <Header />
                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        py: 4,
                        backgroundColor: 'background.default',
                    }}
                >
                    <Container maxWidth="lg">
                        <Routes>
                            <Route path="/" element={<HomePage />} />
                            <Route path="/c/:id" element={<CompetitionPage />} />
                            <Route path="/c/:id/results" element={<ResultsPage />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </Container>
                </Box>
                <Footer />
            </Box>
        </BrowserRouter>
    );
}

export default App;
