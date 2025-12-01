import React from 'react';

const CreateRoomButton = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="create-room-fab"
      title="새 메모룸 만들기"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
    </button>
  );
};

export default CreateRoomButton;
