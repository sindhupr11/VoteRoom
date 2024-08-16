import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';

function ManageQuestions() {
  const { roomCode } = useParams();
  const [questionText, setQuestionText] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`http://localhost:8000/api/questions/?room_code=${roomCode}`)
      .then(response => {
        setQuestions(response.data);
        setLoading(false);
      })
      .catch(error => console.error('Error fetching questions:', error));
  }, [roomCode]);

  const handleCreateQuestion = () => {
    if (questionText.trim()) {
      axios.post('http://localhost:8000/api/add-question/', {
        room_code: roomCode,
        text: questionText,
      })
      .then(response => {
        setQuestions([...questions, response.data]);
        setQuestionText('');
      })
      .catch(error => console.error('Error adding question:', error));
    }
  };

  const toggleLiveStatus = (questionId, isLive) => {
    axios.post(`http://localhost:8000/api/toggle-live/${questionId}/`, {
      is_live: !isLive,
    })
    .then(response => {
      setQuestions(questions.map(q =>
        q.id === questionId ? { ...q, is_live: !isLive } : q
      ));
    })
    .catch(error => console.error('Error toggling live status:', error));
  };

  return (
    <div>
      <h2>Manage Questions for Room: {roomCode}</h2>

      <div>
        <input
          type="text"
          placeholder="Enter question text"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
        />
        <button onClick={handleCreateQuestion}>Add Question</button>
      </div>

      {loading ? (
        <p>Loading questions...</p>
      ) : (
        <ul>
          {questions.map(question => (
            <li key={question.id}>
              <p>{question.text}</p>
              <button onClick={() => toggleLiveStatus(question.id, question.is_live)}>
                {question.is_live ? 'Unlive' : 'Make Live'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ManageQuestions;
