import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api, {
  errorMessage,
  forgetHostedRoom,
  getHostToken,
  getHostedRooms,
  hostHeaders,
  hostLink,
  letter,
  normalizeCode,
  saveHostedRoom,
  siteHost,
  updateHostedRoom,
  voterLink,
} from '../api';
import { useRoom } from '../hooks';
import ResultBars from '../components/ResultBars';
import { ConfirmButton, ConnectionBanner, CopyButton, Loading, NotFound, StatusTag } from '../components/common';

const MAX_OPTIONS = 10;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function HostRoom() {
  const code = normalizeCode(useParams().code);
  const navigate = useNavigate();

  // A host link carries the key in the URL hash (#key=...): store it, then strip it from the address bar.
  const [token] = useState(() => {
    const match = window.location.hash.match(/key=([\w-]+)/);
    if (match) {
      const existing = getHostedRooms().find((r) => r.code === code) || {};
      saveHostedRoom({ ...existing, code, token: match[1] });
    }
    return getHostToken(code);
  });
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  // null, 'working' (request in flight) or 'done' (deleted, about to leave the page)
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState('');
  // Stop polling while deleting, or the 404 would replace the animation with "room not found".
  const { room, setRoom, error } = useRoom(code, { enabled: deleting === null });

  useEffect(() => {
    if (room?.is_host) updateHostedRoom(code, { name: room.name });
  }, [code, room?.is_host, room?.name]);

  if (error?.kind === 'notfound') return <NotFound code={code} />;
  if (!room) return error ? <ConnectionBanner error={error} /> : <Loading />;
  if (!room.is_host) {
    return (
      <div className="notice">
        <h1 className="notice-title">You're not the host here</h1>
        <p className="lede">
          This browser doesn't have the host key for room <span className="mono">{code}</span>. To run it from this
          device, open the host link from the device where the room was created.
        </p>
        <Link className="btn btn-primary" to={`/${code}`}>
          Go to the voting page
        </Link>
      </div>
    );
  }

  const replaceQuestion = (q) => setRoom((r) => ({ ...r, questions: r.questions.map((x) => (x.id === q.id ? q : x)) }));
  const removeQuestion = (id) => setRoom((r) => ({ ...r, questions: r.questions.filter((x) => x.id !== id) }));
  const addQuestion = (q) => setRoom((r) => ({ ...r, questions: [...r.questions, q] }));

  const deleteRoom = async () => {
    setDeleting('working');
    setDeleteError('');
    try {
      // Keep the animation on screen long enough to read, even when the request is instant.
      await Promise.all([api.delete(`/rooms/${code}/`, { headers: hostHeaders(code) }), wait(1300)]);
      forgetHostedRoom(code);
      setDeleting('done');
      await wait(900);
      navigate('/', { state: { deletedRoom: room.name || code } });
    } catch (err) {
      setDeleting(null);
      setDeleteError(errorMessage(err));
    }
  };

  const bulk = async (action) => {
    setBulkBusy(true);
    setBulkError('');
    try {
      const { data } = await api.post(`/rooms/${code}/questions/${action}/`, null, { headers: hostHeaders(code) });
      setRoom(data);
    } catch (err) {
      setBulkError(errorMessage(err));
    } finally {
      setBulkBusy(false);
    }
  };

  const liveCount = room.questions.filter((q) => q.status === 'live').length;
  const notLiveCount = room.questions.length - liveCount;

  return (
    <>
      {deleting && <DeletingOverlay code={code} done={deleting === 'done'} />}
      <div className={`host-layout${deleting ? ' is-deleting' : ''}`} aria-hidden={deleting ? true : undefined}>
        <div className="host-main">
          <RoomTitle room={room} code={code} onRenamed={setRoom} />
          <p className="muted host-summary">
            {room.questions.length} question{room.questions.length === 1 ? '' : 's'}
            {liveCount > 0 && ` · ${liveCount} open for voting`}
          </p>
          <ConnectionBanner error={error} />

          <QuestionComposer code={code} onAdded={addQuestion} />

          <section aria-labelledby="questions-title">
            <div className="section-head">
              <h2 id="questions-title" className="section-title">
                Questions
              </h2>
              {room.questions.length > 1 && (
                <div className="bulk-actions" role="group" aria-label="All questions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={bulkBusy || notLiveCount === 0}
                    onClick={() => bulk('open-all')}
                  >
                    Open all{notLiveCount > 0 && ` (${notLiveCount})`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={bulkBusy || liveCount === 0}
                    onClick={() => bulk('close-all')}
                  >
                    Close all{liveCount > 0 && ` (${liveCount})`}
                  </button>
                </div>
              )}
            </div>
            {bulkError && <p className="field-error">{bulkError}</p>}
            {room.questions.length === 0 ? (
              <p className="empty">
                Nothing here yet. Questions you add appear here as drafts. Voters only see them once you open voting.
              </p>
            ) : (
              <ol className="question-list">
                {room.questions.map((q, i) => (
                  <QuestionItem
                    key={q.id}
                    question={q}
                    index={i}
                    code={code}
                    onChange={replaceQuestion}
                    onDelete={removeQuestion}
                  />
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="host-side">
          <section className="ticket" aria-label="How to join">
            <p className="eyebrow">Join at {siteHost()}</p>
            <p className="ticket-code" aria-label={`Room code ${code.split('').join(' ')}`}>
              {code}
            </p>
            <div className="qr">
              <QRCodeSVG value={voterLink(code)} size={152} level="M" bgColor="#ffffff" fgColor="#1d1b17" />
            </div>
            <CopyButton text={voterLink(code)} label="Copy voter link" />
          </section>

          <section className="side-block">
            <h2 className="side-title">Host on another device</h2>
            <p className="muted small">
              This link opens these controls anywhere. Keep it to yourself: anyone who has it can run the room.
            </p>
            <CopyButton text={hostLink(code, token)} label="Copy host link" />
          </section>

          <section className="side-block">
            <ConfirmButton
              label="Delete room"
              question="Delete the room and every vote?"
              confirmLabel="Delete"
              onConfirm={deleteRoom}
              disabled={Boolean(deleting)}
            />
            {deleteError && <p className="field-error">{deleteError}</p>}
          </section>
        </aside>
      </div>
    </>
  );
}

// The room code's letters fall away while the request runs, then a "deleted" stamp lands.
function DeletingOverlay({ code, done }) {
  return (
    <div className="deleting" role="status" aria-live="assertive">
      <div className="deleting-card">
        <div className="deleting-slot">
          {done ? (
            <p className="stamp deleting-stamp">Room deleted</p>
          ) : (
            <p className="deleting-code" aria-hidden="true">
              {code.split('').map((ch, i) => (
                <span key={i} style={{ '--i': i, '--tilt': `${(i % 2 ? 1 : -1) * (8 + i * 3)}deg` }}>
                  {ch}
                </span>
              ))}
            </p>
          )}
        </div>
        <p className="deleting-label">{done ? 'Taking you back home…' : `Deleting room ${code}…`}</p>
      </div>
    </div>
  );
}

function RoomTitle({ room, code, onRenamed }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(room.name);
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/rooms/${code}/`, { name: value }, { headers: hostHeaders(code) });
      onRenamed(data);
      setEditing(false);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (editing) {
    return (
      <form className="rename" onSubmit={save}>
        <label htmlFor="rename" className="visually-hidden">
          Room name
        </label>
        <input
          id="rename"
          className="input input-title"
          value={value}
          maxLength={120}
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
        />
        <button type="submit" className="btn btn-primary">
          Save
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setEditing(false)}>
          Cancel
        </button>
        {error && <p className="field-error">{error}</p>}
      </form>
    );
  }

  return (
    <div className="room-title-row">
      <h1 className="room-title">{room.name || 'Untitled room'}</h1>
      <button
        type="button"
        className="btn btn-quiet"
        onClick={() => {
          setValue(room.name);
          setEditing(true);
        }}
      >
        Rename
      </button>
    </div>
  );
}

function QuestionComposer({ code, onAdded }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const optionRefs = useRef([]);
  const [focusIndex, setFocusIndex] = useState(null);

  useEffect(() => {
    if (focusIndex !== null) {
      optionRefs.current[focusIndex]?.focus();
      setFocusIndex(null);
    }
  }, [focusIndex]);

  const setOption = (i, value) => setOptions(options.map((o, j) => (j === i ? value : o)));

  const onOptionKey = (e, i) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (i === options.length - 1 && options[i].trim() && options.length < MAX_OPTIONS) {
      setOptions([...options, '']);
    }
    setFocusIndex(Math.min(i + 1, MAX_OPTIONS - 1));
  };

  const submit = async (openNow) => {
    setBusy(true);
    setError('');
    try {
      const headers = hostHeaders(code);
      let { data } = await api.post(`/rooms/${code}/questions/`, { text, options }, { headers });
      if (openNow) ({ data } = await api.post(`/questions/${data.id}/open/`, null, { headers }));
      onAdded(data);
      setText('');
      setOptions(['', '']);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const filled = options.filter((o) => o.trim()).length;
  const ready = text.trim() && filled >= 2;

  return (
    <form
      className="composer"
      aria-labelledby="composer-title"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) submit(false);
      }}
    >
      <h2 id="composer-title" className="section-title">
        New question
      </h2>
      <label htmlFor="q-text" className="visually-hidden">
        Question
      </label>
      <input
        id="q-text"
        className="input input-question"
        placeholder="What should we ask?"
        value={text}
        maxLength={500}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            setFocusIndex(0);
          }
        }}
      />
      <ol className="composer-options">
        {options.map((o, i) => (
          <li key={i} className="composer-option">
            <span className="result-letter" aria-hidden="true">
              {letter(i)}
            </span>
            <label htmlFor={`opt-${i}`} className="visually-hidden">
              Option {letter(i)}
            </label>
            <input
              id={`opt-${i}`}
              ref={(el) => (optionRefs.current[i] = el)}
              className="input"
              placeholder={i < 2 ? `Option ${letter(i)}` : 'Another option'}
              value={o}
              maxLength={255}
              onChange={(e) => setOption(i, e.target.value)}
              onKeyDown={(e) => onOptionKey(e, i)}
            />
            {options.length > 2 && (
              <button
                type="button"
                className="btn btn-quiet btn-icon"
                aria-label={`Remove option ${letter(i)}`}
                onClick={() => setOptions(options.filter((_, j) => j !== i))}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ol>
      {options.length < MAX_OPTIONS && (
        <button type="button" className="btn btn-quiet add-option" onClick={() => setOptions([...options, ''])}>
          + Add option
        </button>
      )}
      {error && <p className="field-error">{error}</p>}
      <div className="composer-actions">
        <button type="submit" className="btn btn-secondary" disabled={!ready || busy}>
          Save as draft
        </button>
        <button type="button" className="btn btn-primary" disabled={!ready || busy} onClick={() => submit(true)}>
          Save and open voting
        </button>
      </div>
    </form>
  );
}

function QuestionItem({ question: q, index, code, onChange, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const call = async (request) => {
    setBusy(true);
    setError('');
    try {
      await request();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const action = (name) =>
    call(async () => {
      const { data } = await api.post(`/questions/${q.id}/${name}/`, null, { headers: hostHeaders(code) });
      onChange(data);
    });

  const remove = () =>
    call(async () => {
      await api.delete(`/questions/${q.id}/`, { headers: hostHeaders(code) });
      onDelete(q.id);
    });

  return (
    <li className={`question question-${q.status}`}>
      <div className="question-head">
        <span className="question-num">Q{index + 1}</span>
        <StatusTag status={q.status} />
        <span className="question-total">
          {q.total_votes} vote{q.total_votes === 1 ? '' : 's'}
        </span>
      </div>
      <h3 className="question-text">{q.text}</h3>
      <ResultBars question={q} />
      {error && <p className="field-error">{error}</p>}
      <div className="question-actions">
        {q.status === 'live' ? (
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => action('close')}>
            Close voting
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => action('open')}>
            {q.status === 'closed' ? 'Reopen voting' : 'Open voting'}
          </button>
        )}
        {q.total_votes > 0 && (
          <ConfirmButton
            label="Clear votes"
            question="Clear all votes on this question?"
            confirmLabel="Clear"
            onConfirm={() => action('reset')}
            disabled={busy}
          />
        )}
        <ConfirmButton
          label="Delete"
          question="Delete this question?"
          confirmLabel="Delete"
          onConfirm={remove}
          disabled={busy}
        />
      </div>
    </li>
  );
}

export default HostRoom;
