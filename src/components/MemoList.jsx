import React, { useState } from 'react'
import MemoCard from './MemoCard'

const MemoList = ({ memos, onMemoClick, getChildCount, getLatestChildMemo, isLeaf }) => {
  const [openMemoMenuId, setOpenMemoMenuId] = useState(null) // State to track which memo's menu is open

  const handleMemoMenuToggle = (memoId) => {
    setOpenMemoMenuId(prevId => (prevId === memoId ? null : memoId))
  }

  return (
    <div className="memo-list">
      {memos.map((memo) => {
        const childCount = getChildCount ? getChildCount(memo.id) : 0
        const latestChild = getLatestChildMemo ? getLatestChildMemo(memo.id) : null
        const isClickable = !isLeaf && childCount >= 0

        return (
          <MemoCard
            key={memo.id}
            memo={memo}
            onMemoClick={onMemoClick}
            childCount={childCount}
            latestChildMemo={latestChild}
            isClickable={isClickable}
            showMemoMenu={openMemoMenuId === memo.id} // Pass down whether this memo's menu should be open
            onMemoMenuToggle={handleMemoMenuToggle} // Pass the toggle function
          />
        )
      })}
    </div>
  )
}

export default MemoList