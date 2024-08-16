import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import CreateRoom from './components/CreateRoom';
import JoinRoom from './components/JoinRoom';
import ManageQuestions from './components/ManageQuestions';
import Vote from './components/Vote';
import Results from './components/Results';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <header className="App-header">
          <h1>Anonymous Voting App</h1>
        </header>
        <Routes>
          {/* Home page with options to create or join a room */}
          <Route path="/" element={
            <div>
              <CreateRoom />
              <JoinRoom />
            </div>
          } />

          {/* Route to manage questions for a specific room */}
          <Route path="/room/:roomCode/manage" element={<ManageQuestions />} />

          {/* Route to vote in a specific room */}
          <Route path="/room/:roomCode/vote" element={<Vote />} />

          {/* Route to view results of a specific room */}
          <Route path="/room/:roomCode/results" element={<Results />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
