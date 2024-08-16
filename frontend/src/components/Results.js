import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Results({ roomCode }) {
  const [results, setResults] = useState([]);

  useEffect(() => {
    axios.get(`http://localhost:8000/api/results/?room_code=${roomCode}`)
      .then(response => setResults(response.data))
      .catch(error => console.error(error));
  }, [roomCode]);

  return (
    <div>
      <h1>Results for Room {roomCode}</h1>
      <ul>
        {results.map((result, index) => (
          <li key={index}>{result.question.text}: {result.votes}</li>
        ))}
      </ul>
    </div>
  );
}

export default Results;
