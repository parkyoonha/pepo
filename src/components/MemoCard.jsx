import { useState, useRef, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const highlightColors = [
  { name: 'Yellow', bgColor: '#fef08a', textColor: '#000000' },
  { name: 'Green', bgColor: '#86efad', textColor: '#000000' },
  { name: 'Blue', bgColor: '#93c5fd', textColor: '#000000' },
  { name: 'Red', bgColor: '#fca5a5', textColor: '#000000' },
  { name: 'Gray', bgColor: '#d1d5db', textColor: '#000000' },
  { name: 'None', bgColor: 'transparent', textColor: '#ffffff' } // To remove highlight
];

const MemoCard = ({ memo, onMemoClick, childCount, latestChildMemo, isClickable, showMemoMenu, onMemoMenuToggle, onMoveClick }) => {
  const [selectionRange, setSelectionRange] = useState(null)
  const [showMenu, setShowMenu] = useState(false)
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0, isBelow: false })
  const [showOptionsMenu, setShowOptionsMenu] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showWidgetModal, setShowWidgetModal] = useState(false)
  const [showHighlightOptions, setShowHighlightOptions] = useState(false) // New state for highlight options
  const [selectedHighlightColor, setSelectedHighlightColor] = useState(highlightColors[0]); // New state for chosen highlight color
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState('')
  const contentRef = useRef(null)
  const optionsButtonRef = useRef(null)
  const memoMenuRef = useRef(null)
  const memoBubbleRef = useRef(null) // New ref for the memo bubble
  const renameInputRef = useRef(null)

  useEffect(() => {
    if (isEditing) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [isEditing])

  const handleRename = () => {
    setEditedContent(memo.room_title || memo.content)
    setIsEditing(true)
    setShowOptionsMenu(false)
  }

  const handleSaveRename = async () => {
    if (!editedContent.trim()) return

    try {
      const { error } = await supabase
        .from('memos')
        .update({ room_title: editedContent })
        .eq('id', memo.id)

      if (error) throw error
      setIsEditing(false)
    } catch (err) {
      console.error('메모룸 이름 변경 실패:', err)
    }
  }

  const handleCancelRename = () => {
    setIsEditing(false)
  }

  const handleMemoClick = (e) => {
    e.stopPropagation();
    // This function is now for non-clickable memos, to open the menu.
    onMemoMenuToggle(memo.id);

    if (e.type === 'contextmenu') {
      e.preventDefault();
    }
  };

  const handleBubbleClick = (e) => {
    e.stopPropagation();
    // Only navigate into memo if it's a room or has child memos
    if (isClickable && onMemoClick && (memo.is_room || childCount > 0)) {
      onMemoClick(memo);
    } else {
      // Otherwise, toggle the memo menu
      onMemoMenuToggle(memo.id);
    }
  };

  // Close memo menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      // If memo menu is open AND the click is outside the memo menu element
      // AND the click is outside the memo bubble element (to prevent closing when opening)
      if (showMemoMenu && memoMenuRef.current && !memoMenuRef.current.contains(e.target) &&
          memoBubbleRef.current && !memoBubbleRef.current.contains(e.target)) {
        onMemoMenuToggle(null) // Tell parent to close any open menu
      }
    }

    if (showMemoMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showMemoMenu, onMemoMenuToggle]) // Add onMemoMenuToggle to dependency array

  // 텍스트 선택 감지
  const handleTextSelection = () => {
    const selection = window.getSelection()
    const text = selection.toString()

    if (text && contentRef.current && contentRef.current.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0)
      const rect = range.getBoundingClientRect()

      // 선택된 텍스트의 오프셋 계산
      const fullText = memo.content
      const beforeRange = document.createRange()
      beforeRange.setStart(contentRef.current.firstChild || contentRef.current, 0)
      beforeRange.setEnd(range.startContainer, range.startOffset)
      const start = beforeRange.toString().length
      const end = start + text.length

      setSelectionRange({ start, end, text })

      // 화면 경계를 고려한 메뉴 위치 계산
      const menuWidth = 200 // 예상 메뉴 너비
      const menuHeight = 100 // 예상 메뉴 높이
      let x = rect.left + rect.width / 2
      let y = rect.top - 10
      let isBelow = false

      // 좌우 경계 체크
      if (x - menuWidth / 2 < 10) {
        x = menuWidth / 2 + 10
      } else if (x + menuWidth / 2 > window.innerWidth - 10) {
        x = window.innerWidth - menuWidth / 2 - 10
      }

      // 상단 경계 체크 (메뉴가 화면 밖으로 나가면 아래로 표시)
      if (y - menuHeight < 10) {
        y = rect.bottom + 10
        isBelow = true
      }

      setMenuPosition({ x, y, isBelow })
      setShowMenu(true)
    } else {
      setShowMenu(false)
      setSelectionRange(null)
      setShowHighlightOptions(false) // Close highlight options if selection is lost
    }
  }


  // 외부 클릭 시 메뉴 닫기
  useEffect(() => {
    const handleClickOutside = (e) => {
      // contentRef 안을 클릭해도 메뉴가 닫히지 않도록 수정
      if (contentRef.current && contentRef.current.contains(e.target)) {
        return
      }

      setShowMenu(false)
      setSelectionRange(null)
      setShowHighlightOptions(false) // Close highlight options when main menu closes
    }

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showMenu])

  // 하이라이트 버튼 클릭 핸들러
  const handleHighlightButtonClick = () => {
    setShowHighlightOptions(true)
  }

  // 복사 기능
  const handleCopy = async () => {
    if (selectionRange && selectionRange.text) {
      try {
        await navigator.clipboard.writeText(selectionRange.text)
        setShowMenu(false)
        setSelectionRange(null)
        window.getSelection().removeAllRanges()
      } catch (err) {
        console.error('복사 실패:', err)
      }
    }
  }

  // 선택 범위 변경 핸들러
  const handleSelectionChange = useCallback((start, end) => {
    if (!memo.content) return

    // 범위 유효성 검사
    const validStart = Math.max(0, Math.min(start, memo.content.length))
    const validEnd = Math.max(validStart, Math.min(end, memo.content.length))

    const text = memo.content.slice(validStart, validEnd)

    setSelectionRange({
      start: validStart,
      end: validEnd,
      text
    })

    // 실제 텍스트 선택 업데이트
    if (contentRef.current) {
      try {
        const selection = window.getSelection()
        const range = document.createRange()

        // 텍스트 노드를 찾는 함수
        const findTextNodeAndOffset = (node, targetOffset) => {
          let currentOffset = 0

          const walk = (n) => {
            if (n.nodeType === 3) { // Text node
              const nodeLength = n.textContent.length
              if (currentOffset + nodeLength >= targetOffset) {
                return { node: n, offset: targetOffset - currentOffset }
              }
              currentOffset += nodeLength
            } else {
              for (const child of n.childNodes) {
                const result = walk(child)
                if (result) return result
              }
            }
            return null
          }

          return walk(node)
        }

        const startPos = findTextNodeAndOffset(contentRef.current, validStart)
        const endPos = findTextNodeAndOffset(contentRef.current, validEnd)

        if (startPos && endPos) {
          range.setStart(startPos.node, startPos.offset)
          range.setEnd(endPos.node, endPos.offset)
          selection.removeAllRanges()
          selection.addRange(range)
        }
      } catch (err) {
        console.error('선택 범위 업데이트 실패:', err)
      }
    }
  }, [memo.content])

  // Dragging logic for selection handles has been removed.

  // 하이라이트 기능 (실제 적용)
  const applyHighlight = async (bgColor = '#fef08a', textColor = '#000000') => {
    if (!selectionRange) return

    try {
      const highlights = memo.highlights || []
      const newHighlight = {
        start: selectionRange.start,
        end: selectionRange.end,
        bgColor,
        textColor
      }

      // 겹치는 하이라이트 병합
      const mergedHighlights = mergeHighlights([...highlights, newHighlight])

      const { error } = await supabase
        .from('memos')
        .update({ highlights: mergedHighlights })
        .eq('id', memo.id)

      if (error) throw error

      setShowMenu(false)
      setSelectionRange(null)
      setShowHighlightOptions(false) // Close highlight options after applying
      window.getSelection().removeAllRanges()
    } catch (err) {
      console.error('하이라이트 저장 실패:', err)
    }
  }

  // 겹치는 하이라이트 병합
  const mergeHighlights = (highlights) => {
    if (highlights.length === 0) return []

    const sorted = [...highlights].sort((a, b) => a.start - b.start)
    const merged = [sorted[0]]

    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i]
      const last = merged[merged.length - 1]

      if (current.start <= last.end) {
        last.end = Math.max(last.end, current.end)
        last.bgColor = current.bgColor // 최신 색상 사용
        last.textColor = current.textColor
      } else {
        merged.push(current)
      }
    }

    return merged
  }

  // 메모 삭제
  const handleDelete = () => {
    setShowDeleteModal(true)
    setShowOptionsMenu(false)
    // onMemoMenuToggle(null) // Keep menu open
  }

  // 텍스트 선택 활성화
  const handleActivateTextSelection = () => {
    onMemoMenuToggle(null); // Close memo menu

    if (contentRef.current && memo.content) {
      // Programmatically select the text
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(contentRef.current);
      selection.removeAllRanges();
      selection.addRange(range);

      // Use a timeout to allow the browser to register the selection change
      // before we process it with handleTextSelection.
      setTimeout(() => {
        handleTextSelection();
      }, 0);
    }
  };

  const confirmDelete = async () => {
    try {
      const { error } = await supabase
        .from('memos')
        .delete()
        .eq('id', memo.id)

      if (error) throw error
      setShowDeleteModal(false)
    } catch (err) {
      console.error('메모 삭제 실패:', err)
    }
  }

  // 위젯 만들기
  const handleCreateWidget = () => {
    setShowWidgetModal(true)
    setShowOptionsMenu(false)
    // onMemoMenuToggle(null) // Keep menu open
  }

  // 메모 고정 토글
  const handleTogglePin = async () => {
    try {
      const { error } = await supabase
        .from('memos')
        .update({ is_pinned: !memo.is_pinned }) // 'is_pinned' 컬럼이 존재한다고 가정
        .eq('id', memo.id)

      if (error) throw error
    } catch (err) {
      console.error('메모 고정/해제 실패:', err)
    }
  }

  // 하이라이트가 적용된 콘텐츠 렌더링
  const renderContent = () => {
    const highlights = memo.highlights || []
    if (highlights.length === 0) {
      return <span>{memo.content}</span>
    }

    const parts = []
    let lastIndex = 0

    highlights.forEach((highlight, i) => {
      // 하이라이트 이전 텍스트
      if (highlight.start > lastIndex) {
        parts.push(
          <span key={`text-${i}`}>
            {memo.content.slice(lastIndex, highlight.start)}
          </span>
        )
      }

      // 하이라이트된 텍스트
      parts.push(
        <span
          key={`highlight-${i}`}
          style={{
            backgroundColor: highlight.bgColor,
            color: highlight.textColor,
            borderRadius: '0.125rem',
            padding: '0.125rem 0'
          }}
        >
          {memo.content.slice(highlight.start, highlight.end)}
        </span>
      )

      lastIndex = highlight.end
    })

    // 마지막 하이라이트 이후 텍스트
    if (lastIndex < memo.content.length) {
      parts.push(
        <span key="text-end">
          {memo.content.slice(lastIndex)}
        </span>
      )
    }

    return parts
  }

  // 메모룸인 경우 (홈 화면의 메모룸 섹션)
  const isRoomCard = memo.is_room && isClickable

  return (
    <div className="memo-item">
      <div
        className="memo-bubble"
        ref={memoBubbleRef} // Attach the new ref here
        onClick={handleBubbleClick}
        onContextMenu={(e) => e.preventDefault()} // Prevent default right-click menu
        style={{ cursor: ((memo.is_room || childCount > 0) && isClickable) ? 'pointer' : 'default' }}
      >
        {/* 점 세개 버튼 (메모룸에만 표시) */}
        {isRoomCard && !isEditing && (
          <button
            ref={optionsButtonRef}
            className="memo-options-button"
            onClick={(e) => {
              e.stopPropagation()
              setShowOptionsMenu(!showOptionsMenu)
              // onMemoMenuToggle(null) // Keep memo menu open
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="1"></circle>
              <circle cx="12" cy="5" r="1"></circle>
              <circle cx="12" cy="19" r="1"></circle>
            </svg>
          </button>
        )}

        {isRoomCard ? (
          /* 수정된 메모룸 레이아웃 */
          <>
            {isEditing ? (
              <div className="memo-edit-container">
                <input
                  ref={renameInputRef}
                  type="text"
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRename()
                    if (e.key === 'Escape') handleCancelRename()
                  }}
                  className="memo-edit-input"
                />
                <div className="memo-edit-buttons">
                  <button onClick={handleSaveRename} className="memo-edit-save">저장</button>
                  <button onClick={handleCancelRename} className="memo-edit-cancel">취소</button>
                </div>
              </div>
            ) : (
              <>
                {/* 텍스트 콘텐츠 (항상 room_title 우선) */}
                <div style={{ position: 'relative' }}>
                  <p
                    className="memo-content"
                    ref={contentRef}
                    onMouseUp={handleTextSelection}
                    style={{ userSelect: 'text' }}
                  >
                    {memo.room_title || renderContent()}
                  </p>
                  {/* Selection handles removed per user request */}
                </div>

                {/* 최신 하위 메모 미리보기 */}
                {latestChildMemo && childCount > 0 && (
                  <div className="latest-child-preview">
                    {latestChildMemo.content}
                  </div>
                )}

                {/* 하단 정보 (시간, 자식 개수) */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginTop: '0.375rem' }}>
                  <span className="memo-time">
                    {new Date(memo.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>

                  {childCount > 0 && (
                    <span style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.625rem',
                      color: 'rgb(161, 161, 170)',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      padding: '0.125rem 0.375rem',
                      borderRadius: '0.375rem'
                    }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                      {childCount} memos
                    </span>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          /* 일반 메모 레이아웃: 기존 방식 유지 */
          <>
            {/* 이미지 표시 */}
            {memo.type === 'image' && memo.file_url && (
              <div className="memo-image-container">
                <img
                  src={memo.file_url}
                  alt={memo.file_name || 'Uploaded image'}
                  className="memo-image"
                />
              </div>
            )}

            {/* 파일 표시 */}
            {memo.type === 'file' && memo.file_url && (
              <div className="memo-file-info">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                  <polyline points="13 2 13 9 20 9"></polyline>
                </svg>
                <span>{memo.file_name}</span>
                <a href={memo.file_url} target="_blank" rel="noopener noreferrer" className="memo-file-download">
                  Download
                </a>
              </div>
            )}

            {/* 텍스트 콘텐츠 (있는 경우) */}
            {memo.content && (
              <div style={{ position: 'relative' }}>
                <p
                  className="memo-content"
                  ref={contentRef}
                  onMouseUp={handleTextSelection}
                  style={{ userSelect: 'text', marginTop: (memo.type === 'image' || memo.type === 'file') ? '0.75rem' : '0' }}
                >
                  {/* 홈에서는 room_title이 있으면 표시, 메모룸 내에서는 원본 content */}
                  {memo.room_title && isClickable ? memo.room_title : renderContent()}
                </p>
{/* Selection handles removed per user request */}
              </div>
            )}

            {/* 최신 하위 메모 미리보기 (홈 화면에서만) */}
            {latestChildMemo && childCount > 0 && (
              <div className="latest-child-preview">
                {latestChildMemo.content}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginTop: '0.375rem' }}>
              <span className="memo-time">
                {new Date(memo.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>

              {childCount > 0 && (
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.625rem',
                  color: 'rgb(161, 161, 170)',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  padding: '0.125rem 0.375rem',
                  borderRadius: '0.375rem'
                }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                  {childCount} memos
                </span>
              )}
            </div>
          </>
        )}

        {/* 옵션 메뉴 (하단 가로 배치) */}
        {showOptionsMenu && (
          <div className="memo-options-menu-horizontal" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleRename()
              }}
              className="memo-options-item-horizontal"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
              <span>이름변경</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleCreateWidget()
              }}
              className="memo-options-item-horizontal"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              <span>위젯</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDelete()
              }}
              className="memo-options-item-horizontal memo-options-delete"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              <span>삭제</span>
            </button>
          </div>
        )}
      </div>

      {showMemoMenu && !isRoomCard && ( // Use showMemoMenu
        <div
          className="long-press-menu"
          ref={memoMenuRef} // Attach the ref here
          style={{
            marginTop: '1rem', // Added margin-top to push content below
            display: 'flex',
            gap: '1rem',
            backgroundColor: 'rgba(24, 24, 27, 0.9)',
            padding: '0.5rem 1rem',
            borderRadius: '0.75rem',
            backdropFilter: 'blur(10px)',
            // border: '1px solid rgba(255, 255, 255, 0.1)', // Removed border
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={(e) => { e.stopPropagation(); handleTogglePin(); }}
            style={{
              padding: '0',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: memo.is_pinned ? 'var(--color-primary)' : 'currentColor',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title={memo.is_pinned ? '메모 고정 해제' : '메모 고정'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill={memo.is_pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M2 12l10-10 10 10-10 10z"/>
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleActivateTextSelection(); }}
            style={{
              padding: '0',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: 'currentColor',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="텍스트 선택"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="6" width="6" height="12" fill="currentColor" opacity="0.8"></rect>
              <path d="M19 3.5v17" strokeWidth="3"></path>
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleCreateWidget(); }} // setShowMemoMenu already called in handleCreateWidget
            style={{
              padding: '0',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: 'currentColor',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="위젯 만들기"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(); }} // setShowMemoMenu already called in handleDelete
            style={{
              padding: '0',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: 'currentColor',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="메모 삭제"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onMoveClick?.(memo.id); }}
            style={{
              padding: '0',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: 'currentColor',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="메모 이동"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h18"></path>
              <path d="M3 6h18"></path>
              <path d="M3 18h18"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="21" y1="3" x2="14" y2="10"></line>
            </svg>
          </button>
        </div>
      )}

      {/* 선택 메뉴 */}
      {showMenu && selectionRange && (
        <div
          className="selection-menu"
          style={{
            position: 'fixed',
            left: `${menuPosition.x}px`,
            top: `${menuPosition.y}px`,
            transform: menuPosition.isBelow ? 'translate(-50%, 0%)' : 'translate(-50%, -100%)',
            zIndex: 1000,
            flexDirection: 'column', // Make it a column to stack sliders and buttons
            gap: '0.5rem', // Add gap for spacing
            padding: '0.5rem', // Adjust padding
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {showHighlightOptions ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
              <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                {highlightColors.map((color, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedHighlightColor(color)}
                    style={{
                      backgroundColor: color.bgColor === 'transparent' ? 'rgba(255,255,255,0.1)' : color.bgColor,
                      border: `2px solid ${selectedHighlightColor.name === color.name ? 'white' : 'transparent'}`, // Visual indicator
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title={color.name}
                  >
                    {color.name === 'None' && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'white' }}>
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    )}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                <button
                  onClick={() => applyHighlight('transparent', selectedHighlightColor.bgColor)} // Apply selected color as text color
                  className="menu-button"
                  style={{ flex: 1 }}
                >
                  Text Color
                </button>
                <button
                  onClick={() => applyHighlight(selectedHighlightColor.bgColor, selectedHighlightColor.textColor)} // Apply selected color as background highlight
                  className="menu-button"
                  style={{ flex: 1 }}
                >
                  Highlighter
                </button>
              </div>
              <button onClick={() => setShowHighlightOptions(false)} className="menu-button">
                Back
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                <button
                  onClick={handleCopy}
                  className="menu-button"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                  Copy
                </button>
                <button
                  onClick={handleHighlightButtonClick}
                  className="menu-button"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 11l3 3L22 4"></path>
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                  </svg>
                  Highlight
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <h3>메모 삭제</h3>
            </div>
            <p className="modal-message">이 메모를 삭제하시겠습니까?</p>
            <div className="modal-buttons">
              <button onClick={() => setShowDeleteModal(false)} className="modal-button modal-button-cancel">
                취소
              </button>
              <button onClick={confirmDelete} className="modal-button modal-button-delete">
                삭제
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 위젯 알림 모달 */}
      {showWidgetModal && (
        <div className="modal-overlay" onClick={() => setShowWidgetModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              <h3>위젯 만들기</h3>
            </div>
            <p className="modal-message">위젯 만들기 기능은 준비 중입니다.</p>
            <div className="modal-buttons">
              <button onClick={() => setShowWidgetModal(false)} className="modal-button modal-button-primary">
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MemoCard
