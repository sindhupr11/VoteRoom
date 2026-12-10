import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { normalizeCode, siteHost, voterLink } from '../api';
import { useRoom } from '../hooks';
import ResultBars from '../components/ResultBars';
import { Loading, NotFound } from '../components/common';

// Full-screen view for a projector: join instructions plus the current question's results.
function Present() {
  const code = normalizeCode(useParams().code);
  const { room, error } = useRoom(code);

  if (error?.kind === 'notfound') return <NotFound code={code} />;
  if (!room) return <Loading />;

  const opened = room.questions.filter((q) => q.status !== 'draft');
  const live = opened.filter((q) => q.status === 'live');
  const byOpened = (a, b) => new Date(b.opened_at) - new Date(a.opened_at);
  const current = [...live].sort(byOpened)[0] || [...opened].sort(byOpened)[0];

  return (
    <div className="present">
      <header className="present-bar">
        <Link to="/" className="wordmark">
          VoteRoom
        </Link>
        <p className="present-join">
          Go to <strong>{siteHost()}</strong> and enter <span className="present-code">{room.code}</span>
        </p>
        <div className="qr qr-present">
          <QRCodeSVG value={voterLink(room.code)} size={132} level="M" bgColor="#ffffff" fgColor="#1d1b17" />
        </div>
      </header>

      <main className="present-main">
        {current ? (
          <>
            <p className="eyebrow">
              {current.status === 'live' ? 'Voting open' : 'Final results'}
              {live.length > 1 && ` · ${live.length} questions open`}
            </p>
            <h1 className="present-question">{current.text}</h1>
            <ResultBars question={current} large />
            <p className="present-total">
              {current.total_votes} vote{current.total_votes === 1 ? '' : 's'}
              {!current.results_visible && ' · results appear when voting closes'}
            </p>
          </>
        ) : (
          <>
            <p className="eyebrow">{room.name || 'VoteRoom'}</p>
            <h1 className="present-question">Join now. The first question is coming up.</h1>
          </>
        )}
      </main>
      {error && <p className="banner present-banner">{error.message} Retrying…</p>}
    </div>
  );
}

export default Present;
