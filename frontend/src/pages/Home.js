import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { CODE_RE, errorMessage, forgetHostedRoom, getHostedRooms, normalizeCode, saveHostedRoom } from '../api';

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [rooms, setRooms] = useState(getHostedRooms);
  // Set by the host page after deleting a room.
  const location = useLocation();
  const [deletedRoom] = useState(location.state?.deletedRoom);

  useEffect(() => {
    // Clear the navigation state so a refresh doesn't show the notice again.
    if (deletedRoom) window.history.replaceState({}, '');
  }, [deletedRoom]);

  const join = async (e) => {
    e.preventDefault();
    if (!CODE_RE.test(code)) {
      setJoinError('Room codes are 6 letters and numbers.');
      return;
    }
    setJoining(true);
    try {
      await api.get(`/rooms/${code}/`);
      navigate(`/${code}`);
    } catch (err) {
      setJoinError(err?.response?.status === 404 ? `There's no room ${code}. Check the code with your host.` : errorMessage(err));
      setJoining(false);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const { data } = await api.post('/rooms/', { name: name.trim() });
      saveHostedRoom({ code: data.code, name: data.name, token: data.host_token, createdAt: data.created_at });
      navigate(`/${data.code}/host`);
    } catch (err) {
      setCreateError(errorMessage(err));
      setCreating(false);
    }
  };

  const forget = (roomCode) => {
    forgetHostedRoom(roomCode);
    setRooms(getHostedRooms());
  };

  return (
    <div className="home">
      {deletedRoom && (
        <p className="deleted-note" role="status">
          Deleted “{deletedRoom}” and all its votes.
        </p>
      )}
      <section className="home-intro">
        <h1 className="display">Put it to a vote.</h1>
        <p className="lede">
          Ask the room a question, open voting, and watch the answers come in. Nobody signs up, and nobody sees who picked
          what.
        </p>
        <ol className="steps">
          <li>Write your questions. They stay hidden as drafts.</li>
          <li>Put the code or QR on screen so people can join.</li>
          <li>Open a question. Results fill in as votes arrive.</li>
        </ol>
      </section>

      <section className="slip slip-join" aria-labelledby="join-title">
        <h2 id="join-title" className="eyebrow">
          Voting
        </h2>
        <form onSubmit={join} noValidate>
          <label htmlFor="join-code" className="label">
            Enter the code on the host's screen
          </label>
          <div className="join-row">
            <input
              id="join-code"
              className="code-input"
              value={code}
              onChange={(e) => {
                setCode(normalizeCode(e.target.value).slice(0, 6));
                setJoinError('');
              }}
              placeholder="ABC123"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              aria-invalid={Boolean(joinError)}
              aria-describedby={joinError ? 'join-error' : undefined}
            />
            <button type="submit" className="btn btn-primary btn-lg" disabled={joining}>
              {joining ? 'Joining…' : 'Join'}
            </button>
          </div>
          {joinError && (
            <p id="join-error" className="field-error">
              {joinError}
            </p>
          )}
        </form>
      </section>

      <section className="slip slip-host" aria-labelledby="host-title">
        <h2 id="host-title" className="eyebrow">
          Hosting
        </h2>
        <form onSubmit={create}>
          <label htmlFor="room-name" className="label">
            Room name <span className="optional">(optional)</span>
          </label>
          <div className="row">
            <input
              id="room-name"
              className="input"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder="Friday retro"
            />
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating…' : 'Create room'}
            </button>
          </div>
          {createError && <p className="field-error">{createError}</p>}
        </form>
      </section>

      {rooms.length > 0 && (
        <section className="your-rooms" aria-labelledby="rooms-title">
          <h2 id="rooms-title" className="eyebrow">
            Rooms you host on this device
          </h2>
          <ul className="room-list">
            {rooms.map((r) => (
              <li key={r.code}>
                <Link to={`/${r.code}/host`} className="room-link">
                  <span className="room-link-name">{r.name || 'Untitled room'}</span>
                  <span className="mono">{r.code}</span>
                  <span className="muted">{formatDate(r.createdAt)}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => forget(r.code)}
                  aria-label={`Remove ${r.code} from this list`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default Home;
