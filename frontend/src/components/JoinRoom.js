import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function JoinRoom() {
  const [roomCode, setRoomCode] = useState('');
  const navigate = useNavigate();

  const joinRoom = () => {
    if (roomCode.trim()) {
      // Navigate to the room management or voting page
      navigate(`/room/${roomCode}/vote`);
    } else {
      alert('Please enter a valid room code.');
    }
  };

  return (
    <div>
      <h2>Join a Room</h2>
      <input
        type="text"
        placeholder="Enter Room Code"
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value)}
      />
      <button onClick={joinRoom}>Join Room</button>
    </div>
  );
}

export default JoinRoom;
