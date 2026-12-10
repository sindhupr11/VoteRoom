import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { CODE_RE, errorMessage, getVoterId, letter, normalizeCode } from '../api';
import { useRoom } from '../hooks';
import ResultBars from '../components/ResultBars';
import { ConnectionBanner, Loading, NotFound } from '../components/common';

function VoterRoom() {
  const rawCode = useParams().code;
  const code = normalizeCode(rawCode);
  const validCode = CODE_RE.test(code) && rawCode.length <= 8;
  const voter = useMemo(() => getVoterId(), []);
  const { room, error, reload } = useRoom(code, { voter, enabled: validCode });

  if (!validCode) return <NotFound />;
  if (error?.kind === 'notfound') return <NotFound code={code} />;
  if (!room) return error ? <ConnectionBanner error={error} /> : <Loading />;

  const live = room.questions.filter((q) => q.status === 'live');
  const past = room.questions.filter((q) => q.status === 'closed').reverse();

  return (
    <div className="voter">
      <header className="voter-head">
        <p className="eyebrow">
          Room <span className="mono">{room.code}</span>
        </p>
        <h1 className="room-title">{room.name || 'Vote'}</h1>
      </header>
      <ConnectionBanner error={error} />

      {live.length === 0 ? (
        <div className="waiting" role="status">
          <span className="waiting-dot" aria-hidden="true" />
          <div>
            <p className="waiting-title">Nothing to vote on yet</p>
            <p className="muted">Keep this page open. The next question will show up here when the host opens it.</p>
          </div>
        </div>
      ) : (
        live.map((q) => <Ballot key={q.id} question={q} voter={voter} onVoted={reload} />)
      )}

      {past.length > 0 && (
        <section className="past" aria-labelledby="past-title">
          <h2 id="past-title" className="section-title">
            Earlier questions
          </h2>
          {past.map((q) => (
            <article key={q.id} className="past-question">
              <h3 className="question-text">{q.text}</h3>
              <ResultBars question={q} />
              <p className="muted small">
                {q.total_votes} vote{q.total_votes === 1 ? '' : 's'}
              </p>
            </article>
          ))}
        </section>
      )}

      {room.is_host && (
        <p className="small">
          <Link to={`/${room.code}/host`}>Back to host controls</Link>
        </p>
      )}
    </div>
  );
}

function Ballot({ question: q, voter, onVoted }) {
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (q.my_vote) {
    return (
      <article className="ballot ballot-cast" aria-live="polite">
        <p className="stamp">Vote counted</p>
        <h2 className="ballot-question">{q.text}</h2>
        <ResultBars question={q} />
        <p className="muted small">
          {q.total_votes} vote{q.total_votes === 1 ? '' : 's'} so far. Results update live.
        </p>
      </article>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/votes/', { option: choice, voter_id: voter });
    } catch (err) {
      // 409 means this device already voted; the reload below shows that vote.
      if (err?.response?.status !== 409) setError(errorMessage(err));
    }
    await onVoted();
    setBusy(false);
  };

  return (
    <form className="ballot" onSubmit={submit}>
      <fieldset>
        <legend className="ballot-question">{q.text}</legend>
        <div className="choices">
          {q.options.map((o, i) => (
            <label key={o.id} className={`choice${choice === o.id ? ' is-picked' : ''}`}>
              <input
                type="radio"
                className="visually-hidden"
                name={`question-${q.id}`}
                checked={choice === o.id}
                onChange={() => setChoice(o.id)}
              />
              <span className="choice-box" aria-hidden="true">
                {choice === o.id ? '✓' : letter(i)}
              </span>
              <span className="choice-text">{o.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="field-error">{error}</p>}
      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!choice || busy}>
        {busy ? 'Sending…' : 'Cast vote'}
      </button>
      <p className="muted small ballot-note">
        Anonymous. You'll see results after you vote · {q.total_votes} voted so far
      </p>
    </form>
  );
}

export default VoterRoom;
