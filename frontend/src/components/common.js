import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STATUS_LABEL = { draft: 'Draft', live: 'Voting open', closed: 'Closed' };

export function StatusTag({ status }) {
  return (
    <span className={`tag tag-${status}`}>
      {status === 'live' && <span className="live-dot" aria-hidden="true" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function CopyButton({ text, label, className = 'btn btn-secondary' }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
  };

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {copied ? 'Copied' : label}
    </button>
  );
}

// Two-step button for destructive actions, instead of a browser confirm() dialog.
export function ConfirmButton({ label, question, confirmLabel, onConfirm, disabled }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn btn-quiet" onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </button>
    );
  }
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-q">{question}</span>
      <button
        type="button"
        className="btn btn-danger"
        disabled={disabled}
        onClick={async () => {
          await onConfirm();
          setAsking(false);
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

export function Loading({ label = 'Loading room' }) {
  return (
    <p className="loading" role="status">
      {label}…
    </p>
  );
}

export function ConnectionBanner({ error }) {
  if (error?.kind !== 'network') return null;
  return (
    <p className="banner" role="alert">
      {error.message} Retrying…
    </p>
  );
}

export function NotFound({ code }) {
  return (
    <div className="notice">
      <h1 className="notice-title">{code ? `No room called ${code}` : 'Page not found'}</h1>
      <p className="lede">
        {code
          ? 'Check the code with your host. Codes are six letters and numbers, and a room disappears if its host deletes it.'
          : "There's nothing at this address."}
      </p>
      <Link className="btn btn-primary" to="/">
        Back to VoteRoom
      </Link>
    </div>
  );
}
