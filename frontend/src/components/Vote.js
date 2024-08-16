import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Vote({ roomCode }) {
  const [question, setQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');

  useEffect(() => {
    axios.get(`http://localhost:8000/api/questions/live/?room_code=${roomCode}`)
      .then(response => setQuestion(response.data[0]))
      .catch(error => console.error(error));
  }, [roomCode]);

  const submitVote = () => {
    axios.post(`http://localhost:8000/api/votes/`, {
      question: question.id,
      option: selectedOption
    })
    .then(() => alert('Vote submitted!'))
    .catch(error => console.error(error));
  };

  return (
    <div>
      <h1>Vote in Room {roomCode}</h1>
      {question ? (
        <div>
          <p>{question.text}</p>
          {question.options.map((option, index) => (
            <label key={index}>
              <input 
                type="radio" 
                value={option} 
                checked={selectedOption === option} 
                onChange={(e) => setSelectedOption(e.target.value)} 
              />
              {option}
            </label>
          ))}
          <button onClick={submitVote}>Submit Vote</button>
        </div>
      ) : (
        <p>No live question at the moment.</p>
      )}
    </div>
  );
}

export default Vote;
