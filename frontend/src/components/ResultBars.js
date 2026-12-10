import React from 'react';
import { letter } from '../api';

// Options with their results. Counts are hidden (null) until the viewer may see them.
function ResultBars({ question, large = false }) {
  const { options, my_vote: myVote, total_votes: total } = question;
  // Drafts have no results yet, so just list the options.
  const visible = question.results_visible && question.status !== 'draft';
  const top = Math.max(0, ...options.map((o) => o.votes_count || 0));

  return (
    <ol className={`results${large ? ' results-lg' : ''}`}>
      {options.map((o, i) => {
        const count = o.votes_count || 0;
        const pct = visible && total ? Math.round((count / total) * 100) : 0;
        const leading = visible && count > 0 && count === top;
        const mine = myVote === o.id;
        return (
          <li key={o.id} className={`result${leading ? ' is-leading' : ''}${mine ? ' is-mine' : ''}`}>
            <span className="result-letter" aria-hidden="true">
              {letter(i)}
            </span>
            <div className="result-body">
              <div className="result-line">
                <span className="result-text">
                  {o.text}
                  {mine && <span className="mine-tag">your vote</span>}
                </span>
                {visible && (
                  <span className="result-num">
                    {pct}%<span className="result-count"> · {count}</span>
                  </span>
                )}
              </div>
              {visible && (
                <div className="result-track" aria-hidden="true">
                  <div className="result-fill" style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default ResultBars;
