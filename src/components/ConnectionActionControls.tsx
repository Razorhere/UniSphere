import { useState } from 'react';
import { UserProfile } from '../data/campusData';

interface ConnectionActionControlsProps {
  member: UserProfile;
  currentUid: string;
  size?: 'sm' | 'lg';
  onSendRequest: (memberId: string) => void;
  onAcceptRequest: (memberId: string) => void;
  onRemoveConnection: (memberId: string) => void;
}

export function ConnectionActionControls({
  member,
  currentUid,
  size = 'sm',
  onSendRequest,
  onAcceptRequest,
  onRemoveConnection,
}: ConnectionActionControlsProps) {
  const [confirmMode, setConfirmMode] = useState<'disconnect' | 'cancel_request' | null>(null);

  if (member.id === currentUid) {
    return (
      <span className="px-3 py-1.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-md shrink-0 whitespace-nowrap">
        You
      </span>
    );
  }

  const direction =
    member.connectionDirection ??
    (member.connectionStatus === 'connected'
      ? 'connected'
      : member.connectionStatus === 'pending'
        ? 'outgoing_pending'
        : 'none');

  const pad = size === 'lg' ? 'px-gutter-md py-2 text-label-lg' : 'px-3 py-1.5 text-label-md';

  return (
    <>
      {direction === 'none' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSendRequest(member.id);
          }}
          className={`${pad} rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label transition-colors duration-state-change shrink-0 cursor-pointer whitespace-nowrap`}
        >
          Connect
        </button>
      )}

      {direction === 'outgoing_pending' && (
        <button
          type="button"
          title="Connection request sent. Click to withdraw request."
          onClick={(e) => {
            e.stopPropagation();
            setConfirmMode('cancel_request');
          }}
          className={`${pad} rounded bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:border-danger hover:text-danger font-label transition-colors duration-state-change shrink-0 cursor-pointer whitespace-nowrap`}
        >
          Pending
        </button>
      )}

      {direction === 'incoming_pending' && (
        <div
          className="inline-flex items-center gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onAcceptRequest(member.id)}
            className={`${pad} rounded bg-success text-on-success hover:opacity-90 font-label transition-opacity shrink-0 cursor-pointer whitespace-nowrap`}
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => onRemoveConnection(member.id)}
            className={`${pad} rounded bg-light-surface border border-light-outline-variant text-danger hover:bg-danger-container font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap`}
          >
            Decline
          </button>
        </div>
      )}

      {direction === 'connected' && (
        <button
          type="button"
          title="Click to manage or remove connection"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmMode('disconnect');
          }}
          className={`${pad} inline-flex items-center gap-1 rounded bg-success-container text-on-success-container hover:opacity-90 font-label transition-opacity shrink-0 cursor-pointer whitespace-nowrap`}
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            check
          </span>
          <span>Connected</span>
        </button>
      )}

      {confirmMode && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmMode(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`conn-confirm-title-${member.id}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md text-left"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-danger-container text-on-danger-container shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  person_remove
                </span>
              </span>
              <div className="flex flex-col gap-1">
                <h3
                  id={`conn-confirm-title-${member.id}`}
                  className="font-title text-title-md text-navy-900"
                >
                  {confirmMode === 'disconnect'
                    ? `Remove connection with ${member.name}?`
                    : `Cancel connection request?`}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {confirmMode === 'disconnect'
                    ? `If you disconnect from ${member.name}, you will need to reconnect before sending new direct messages.`
                    : `Withdraw your pending connection request sent to ${member.name}.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-gutter-sm pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="px-4 py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                {confirmMode === 'disconnect' ? 'Keep connection' : 'Keep pending'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemoveConnection(member.id);
                  setConfirmMode(null);
                }}
                className="px-4 py-2 rounded bg-danger text-on-danger hover:opacity-90 font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                {confirmMode === 'disconnect' ? 'Disconnect' : 'Cancel request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
