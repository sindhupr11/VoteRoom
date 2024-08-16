import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function CreateRoom() {
  const [roomCode, setRoomCode] = useState('');
  const navigate = useNavigate();

  const handleCreateRoom = () => {
    axios.post('http://localhost:8000/api/create-room/')
      .then(response => {
        const roomCode = response.data.room_code;
        setRoomCode(roomCode);
        navigate(`/room/${roomCode}/manage`);  // Navigate to manage questions page
      })
      .catch(error => console.error('There was an error creating the room!', error));
  };

  return (
    <div>
      <h2>Create a Room</h2>
      <button onClick={handleCreateRoom}>Create Room</button>
      {roomCode && <p>Room created with code: {roomCode}</p>}
    </div>
  );
}

export default CreateRoom;
