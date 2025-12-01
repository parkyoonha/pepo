import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { supabase } from './lib/supabase'
import MemoList from './components/MemoList'
import MemoCard from './components/MemoCard'
import MemoInputForm from './components/MemoInputForm'
import './App.css'

function App() {
  const [memos, setMemos] = useState([])
  const [loading, setLoading] = useState(true)
  const [navigationStack, setNavigationStack] = useState([])
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editedTitle, setEditedTitle] = useState('')
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)
  const [showRoomOptions, setShowRoomOptions] = useState(false) // 메모룸 옵션 메뉴 표시 상태
  const [activeTab, setActiveTab] = useState(1) // 0: 메모, 1: 메모룸, 2: 아카이브
  const [openMemoMenuId, setOpenMemoMenuId] = useState(null) // State to track which memo's menu is open in App.jsx
  const [showPinnedView, setShowPinnedView] = useState(false) // 핀한 메모 뷰 상태
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false)
  const [newRoomName, setNewRoomName] = useState('')
  const [moveMode, setMoveMode] = useState({ active: false, memoId: null, selectedRoomId: null }) // 메모 이동 모드
  const memoListRef = useRef(null)
  const normalMemoListRef = useRef(null)
  const titleInputRef = useRef(null)
  const roomNameInputRef = useRef(null)
  const tabContentRef = useRef(null)
  const touchStartX = useRef(0)
  const touchEndX = useRef(0)
  const touchStartY = useRef(0)
  const touchEndY = useRef(0)

  // Handle memo menu toggle at the App level
  const handleMemoMenuToggle = (memoId) => {
    setOpenMemoMenuId(prevId => (prevId === memoId ? null : memoId))
  }

  // Handle move click - activate move mode and navigate to room tab
  const handleMoveClick = (memoId) => {
    setMoveMode({ active: true, memoId, selectedRoomId: null })
    setActiveTab(1) // Navigate to memo room tab
    setOpenMemoMenuId(null) // Close memo menu
  }

  // Handle room selection in move mode
  const handleRoomSelect = (roomId) => {
    if (moveMode.active) {
      setMoveMode(prev => ({ ...prev, selectedRoomId: roomId }))
    }
  }

  // Confirm memo move to selected room
  const confirmMemoMove = async () => {
    if (!moveMode.active || !moveMode.memoId || !moveMode.selectedRoomId) return

    try {
      const { error } = await supabase
        .from('memos')
        .update({
          parent_id: moveMode.selectedRoomId,
          created_at: new Date().toISOString() // 이동 날짜로 업데이트
        })
        .eq('id', moveMode.memoId)

      if (error) throw error

      // Reset move mode
      setMoveMode({ active: false, memoId: null, selectedRoomId: null })
      setActiveTab(0) // Navigate back to memo tab
    } catch (err) {
      console.error('메모 이동 실패:', err)
      alert('메모 이동에 실패했습니다: ' + err.message)
    }
  }

  // Cancel move mode
  const cancelMemoMove = () => {
    setMoveMode({ active: false, memoId: null, selectedRoomId: null })
  }

  // 초기 메모 로드
  useEffect(() => {
    fetchMemos()
  }, [])

  // 실시간 구독 설정
  useEffect(() => {
    const channel = supabase
      .channel('memos_realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'memos'
        },
        (payload) => {
          setMemos((current) => [...current, payload.new])
          scrollToBottom()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'memos'
        },
        (payload) => {
          setMemos((current) =>
            current.map((memo) =>
              memo.id === payload.new.id ? payload.new : memo
            )
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'memos'
        },
        (payload) => {
          setMemos((current) =>
            current.filter((memo) => memo.id !== payload.old.id)
          )
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('실시간 구독 연결됨')
        }
        if (status === 'CHANNEL_ERROR') {
          console.error('실시간 구독 오류:', err)
        }
        if (status === 'TIMED_OUT') {
          console.warn('실시간 구독 타임아웃')
        }
      })

    return () => {
      channel.unsubscribe()
    }
  }, [])

  // 메모 목록 가져오기
  const fetchMemos = async () => {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setMemos(data || [])
    } catch (error) {
      console.error('메모 로드 오류:', error.message)
    } finally {
      setLoading(false)
    }
  }

  // 현재 보여줄 메모들 (계층 구조)
  const currentParentId = navigationStack.length > 0 ? navigationStack[navigationStack.length - 1] : null
  const currentMemo = currentParentId ? memos.find(m => m.id === currentParentId) : null
  const displayedMemos = memos.filter(m => m.parent_id === currentParentId)

  // 메모룸과 일반 메모 분리 (홈 화면에서만)
  const roomMemos = !currentParentId ? displayedMemos.filter(m => m.is_room) : []
  const normalMemos = !currentParentId ? displayedMemos.filter(m => !m.is_room) : displayedMemos

  // 핀한 메모 필터링
  const pinnedMemos = memos.filter(m => m.is_pinned && !m.parent_id)

  // 하위 메모 개수
  const getChildCount = (id) => memos.filter(m => m.parent_id === id).length

  // 최신 하위 메모 가져오기
  const getLatestChildMemo = (parentId) => {
    const children = memos.filter(m => m.parent_id === parentId)
    if (children.length === 0) return null

    // created_at 기준으로 정렬하여 가장 최신 것 반환
    return children.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
  }

  // 메모 클릭 - 들어가기
  const enterMemo = (memo) => {
    // 최대 1단계만 허용 (Root -> Level 1)
    if (navigationStack.length < 1) {
      setNavigationStack(prev => [...prev, memo.id])
    }
  }

  // 뒤로가기
  const goBack = () => {
    setNavigationStack(prev => prev.slice(0, -1))
  }

  // 새 메모 추가
  const handleAddMemo = async (content, files = []) => {
    try {
      let fileUrl = null
      let fileName = null
      let type = 'text'

      // 파일 업로드 처리
      if (files.length > 0) {
        const file = files[0] // 첫 번째 파일만 처리 (다중 파일은 나중에 확장 가능)

        // 파일 타입 확인
        type = file.type.startsWith('image/') ? 'image' : 'file'
        fileName = file.name

        // Supabase Storage에 업로드
        const fileExt = file.name.split('.').pop()
        const filePath = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`

        const { data, error: uploadError } = await supabase.storage
          .from('memo-files')
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false
          })

        if (uploadError) throw uploadError

        // Public URL 생성
        const { data: urlData } = supabase.storage
          .from('memo-files')
          .getPublicUrl(filePath)

        fileUrl = urlData.publicUrl
      }

      const newMemo = {
        id: Date.now().toString(),
        content: content || fileName || '',
        type,
        parent_id: currentParentId,
        file_url: fileUrl,
        file_name: fileName,
        created_at: new Date().toISOString()
      }

      const { error } = await supabase
        .from('memos')
        .insert([newMemo])

      if (error) throw error
    } catch (error) {
      console.error('메모 추가 오류:', error.message)
      alert('메모 추가에 실패했습니다: ' + error.message)
    }
  }

  // 새 메모룸 추가
  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) return

    try {
      const newMemo = {
        id: Date.now().toString(),
        content: newRoomName,
        is_room: true,
        parent_id: null,
        created_at: new Date().toISOString()
      }

      const { error } = await supabase
        .from('memos')
        .insert([newMemo])

      if (error) throw error

      setNewRoomName('')
      setShowCreateRoomModal(false)
    } catch (error) {
      console.error('메모룸 추가 오류:', error.message)
      alert('메모룸 추가에 실패했습니다: ' + error.message)
    }
  }

  // 스크롤을 맨 아래로 (일반메모 섹션)
  const scrollToBottom = () => {
    if (normalMemoListRef.current) {
      normalMemoListRef.current.scrollTop = normalMemoListRef.current.scrollHeight
    }
  }

  // 메모룸 제목 수정
  const handleEditTitle = () => {
    if (currentMemo) {
      setEditedTitle(currentMemo.room_title || currentMemo.content)
      setIsEditingTitle(true)
      setTimeout(() => {
        titleInputRef.current?.focus()
        titleInputRef.current?.select()
      }, 0)
    }
  }

  const handleSaveTitle = async () => {
    if (!editedTitle.trim() || !currentMemo) return

    try {
      const { error } = await supabase
        .from('memos')
        .update({
          room_title: editedTitle  // room_title만 업데이트
        })
        .eq('id', currentMemo.id)

      if (error) throw error
      setIsEditingTitle(false)
    } catch (error) {
      console.error('제목 수정 오류:', error.message)
    }
  }

  const handleCancelEdit = () => {
    setIsEditingTitle(false)
    setEditedTitle('')
  }

  // 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (isEditingTitle &&
          !e.target.closest('.header-title-input-wrapper')) {
        handleCancelEdit()
      }
    }

    if (isEditingTitle) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isEditingTitle])

  // 메모룸 생성 모달 열릴 때 자동 포커스
  useEffect(() => {
    if (showCreateRoomModal && roomNameInputRef.current) {
      setTimeout(() => {
        roomNameInputRef.current?.focus()
      }, 0)
    }
  }, [showCreateRoomModal])

  // 메모 추가 시 스크롤
  useLayoutEffect(() => {
    scrollToBottom()
  }, [memos])

  // 탭 변경 시 스크롤 (메모 탭으로 이동할 때)
  useLayoutEffect(() => {
    if (activeTab === 0) {
      scrollToBottom()
    }
  }, [activeTab])

  // 탭 스와이프 핸들러
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
    // 탭(클릭) 시 Move 이벤트가 발생하지 않는 경우를 대비해 끝점도 시작점으로 초기화
    touchEndX.current = e.touches[0].clientX
    touchEndY.current = e.touches[0].clientY
  }

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX
    touchEndY.current = e.touches[0].clientY
  }

  const handleTouchEnd = () => {
    // 스와이프 시작점이 기록되지 않았다면 아무것도 하지 않음 (안전 장치)
    if (touchStartX.current === 0) return

    const swipeDistanceX = touchStartX.current - touchEndX.current
    const swipeDistanceY = touchStartY.current - touchEndY.current
    const minSwipeDistance = 50

    // 수평 스와이프 거리가 최소 기준을 넘고, 수직 스크롤보다 클 때만 탭 변경
    if (Math.abs(swipeDistanceX) > minSwipeDistance && Math.abs(swipeDistanceX) > Math.abs(swipeDistanceY)) {
      if (swipeDistanceX > 0 && activeTab < 2) {
        // 왼쪽으로 스와이프 (다음 탭)
        setActiveTab(activeTab + 1)
      } else if (swipeDistanceX < 0 && activeTab > 0) {
        // 오른쪽으로 스와이프 (이전 탭)
        setActiveTab(activeTab - 1)
      }
    }

    // 좌표 초기화
    touchStartX.current = 0
    touchEndX.current = 0
    touchStartY.current = 0
    touchEndY.current = 0
  }

  // 모바일 키보드 감지
  useEffect(() => {
    const handleResize = () => {
      // 모바일에서 viewport 높이 변화로 키보드 감지
      if (window.visualViewport) {
        const viewportHeight = window.visualViewport.height
        const windowHeight = window.innerHeight
        setIsKeyboardVisible(windowHeight - viewportHeight > 100)
      }
    }

    const handleFocus = () => {
      // 입력 필드 포커스 시 키보드 표시로 간주
      setTimeout(() => {
        if (window.visualViewport) {
          const viewportHeight = window.visualViewport.height
          const windowHeight = window.innerHeight
          setIsKeyboardVisible(windowHeight - viewportHeight > 100)
        }
      }, 300)
    }

    const handleBlur = () => {
      // 입력 필드 포커스 해제 시 키보드 숨김으로 간주
      setTimeout(() => {
        setIsKeyboardVisible(false)
      }, 100)
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize)
    }

    // 입력 필드 이벤트 리스너
    const inputs = document.querySelectorAll('input, textarea')
    inputs.forEach(input => {
      input.addEventListener('focus', handleFocus)
      input.addEventListener('blur', handleBlur)
    })

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize)
      }
      inputs.forEach(input => {
        input.removeEventListener('focus', handleFocus)
        input.removeEventListener('blur', handleBlur)
      })
    }
  }, [])

  // 메모를 날짜별로 그룹화하는 헬퍼 함수
  const groupMemosByDate = (memosToGroup) => {
    const grouped = [];
    let lastDate = '';

    memosToGroup.forEach(memo => {
      const memoDate = new Date(memo.created_at);
      // 'YYYY년 M월 D일' 형식으로 날짜 포맷
      const currentDate = `${memoDate.getFullYear()}년 ${memoDate.getMonth() + 1}월 ${memoDate.getDate()}일`;

      if (currentDate !== lastDate) {
        grouped.push({
          date: currentDate,
          memos: []
        });
        lastDate = currentDate;
      }
      grouped[grouped.length - 1].memos.push(memo);
    });
    return grouped;
  };

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading">메모를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className={`app-container ${isKeyboardVisible ? 'keyboard-visible' : ''}`}>
      <header className="app-header">
        <div className="header-content">
          {currentMemo && (
            <button onClick={goBack} className="header-back-button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
          )}
          <div className="header-title-container">
            {currentMemo && isEditingTitle ? (
              <div className="header-title-input-wrapper">
                <input
                  ref={titleInputRef}
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveTitle()
                    if (e.key === 'Escape') handleCancelEdit()
                  }}
                  className="header-title-input"
                />
                <button onClick={handleSaveTitle} className="header-title-save-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </button>
              </div>
            ) : (
              <div className="header-title-display">
                <h1 className="header-title-text">
                  {currentMemo ? (currentMemo.room_title || currentMemo.content) : 'My Library'}
                </h1>
                {currentMemo && (
                  <button onClick={handleEditTitle} className="header-edit-icon-button">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
          {!currentMemo && (
            showPinnedView ? (
              <button
                onClick={() => setShowPinnedView(false)}
                className="header-pin-button active"
                title="전체 메모"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            ) : (
              <button
                onClick={() => setShowPinnedView(true)}
                className="header-pin-button"
                title="핀한 메모"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M2 12l10-10 10 10-10 10z"/>
                </svg>
              </button>
            )
          )}
        </div>
      </header>

      {/* 탭 바 - 홈 화면에서만 표시 (핀 뷰에서는 숨김) */}
      {!currentMemo && !showPinnedView && (
        <div className="tab-bar">
          <div className="tab-list">
            <button
              className={`tab-item ${activeTab === 0 ? 'active' : ''}`}
              onClick={() => setActiveTab(0)}
            >
              메모
            </button>
            <button
              className={`tab-item ${activeTab === 1 ? 'active' : ''}`}
              onClick={() => setActiveTab(1)}
            >
              메모룸
            </button>
            <button
              className={`tab-item ${activeTab === 2 ? 'active' : ''}`}
              onClick={() => setActiveTab(2)}
            >
              아카이브
            </button>
          </div>
          <div className="tab-indicator" style={{ transform: `translateX(${activeTab * 100}%)` }}></div>
        </div>
      )}

      <div
        className="memo-list-container"
        ref={memoListRef}
        onTouchStart={!currentMemo ? handleTouchStart : undefined}
        onTouchMove={!currentMemo ? handleTouchMove : undefined}
        onTouchEnd={!currentMemo ? handleTouchEnd : undefined}
      >
        {/* 핀한 메모 뷰 */}
        {showPinnedView ? (
          <div className="memo-normal-section" ref={normalMemoListRef}>
            <div className="memo-normal-container">
              {pinnedMemos.length > 0 ? (
                pinnedMemos.map((memo) => (
                  <div key={memo.id}>
                    <MemoCard
                      memo={memo}
                      onMemoClick={enterMemo}
                      childCount={getChildCount(memo.id)}
                      latestChildMemo={getLatestChildMemo(memo.id)}
                      isClickable={false}
                      showMemoMenu={openMemoMenuId === memo.id}
                      onMemoMenuToggle={handleMemoMenuToggle}
                      onMoveClick={handleMoveClick}
                    />
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  핀한 메모가 없습니다
                </div>
              )}
            </div>
          </div>
        ) : !currentMemo ? (
          <>
            {/* 메모 탭 */}
            {activeTab === 0 && (
              <div className="memo-normal-section" ref={normalMemoListRef}>
                <div className="memo-normal-container">
                  {groupMemosByDate(normalMemos).map((dateGroup, dateIndex) => (
                    <div key={`date-group-${dateIndex}`}>
                      <div className="date-separator">
                        <span>{dateGroup.date}</span>
                      </div>
                      {dateGroup.memos.map((memo) => (
                        <div
                          key={memo.id}
                        >
                          <MemoCard
                            memo={memo}
                            onMemoClick={enterMemo}
                            childCount={getChildCount(memo.id)}
                            latestChildMemo={getLatestChildMemo(memo.id)}
                            isClickable={true}
                            showMemoMenu={openMemoMenuId === memo.id}
                            onMemoMenuToggle={handleMemoMenuToggle}
                            onMoveClick={handleMoveClick}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 메모룸 탭 */}
            {activeTab === 1 && (
              <div className="memo-normal-section">
                <div className="memo-normal-container">
                  {moveMode.active && (
                    <div style={{
                      padding: '1rem',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      borderRadius: '0.5rem',
                      marginBottom: '1rem',
                      textAlign: 'center',
                      color: 'rgb(147, 197, 253)'
                    }}>
                      이동할 메모룸을 선택하세요
                    </div>
                  )}
                  {roomMemos.length > 0 ? (
                    roomMemos.map((memo) => (
                      <div
                        key={memo.id}
                        onClick={moveMode.active ? (e) => {
                          handleRoomSelect(memo.id);
                        } : undefined}
                        style={{
                          cursor: moveMode.active ? 'pointer' : 'default',
                          position: 'relative',
                          borderRadius: '1rem',
                          border: moveMode.active && moveMode.selectedRoomId === memo.id
                            ? '2px solid rgb(59, 130, 246)'
                            : '2px solid transparent',
                          padding: moveMode.active ? '0.25rem' : '0',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div style={{ pointerEvents: moveMode.active ? 'none' : 'auto' }}>
                          <MemoCard
                            memo={memo}
                            onMemoClick={moveMode.active ? null : enterMemo}
                            childCount={getChildCount(memo.id)}
                            latestChildMemo={getLatestChildMemo(memo.id)}
                            isClickable={!moveMode.active}
                            showMemoMenu={!moveMode.active && openMemoMenuId === memo.id}
                            onMemoMenuToggle={moveMode.active ? () => {} : handleMemoMenuToggle}
                            onMoveClick={handleMoveClick}
                          />
                        </div>
                        {moveMode.active && moveMode.selectedRoomId === memo.id && (
                          <div style={{
                            position: 'absolute',
                            top: '0.75rem',
                            right: '0.75rem',
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: 'rgb(59, 130, 246)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '1rem',
                            fontWeight: 'bold',
                            boxShadow: '0 2px 8px rgba(59, 130, 246, 0.4)'
                          }}>
                            ✓
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">
                      메모룸이 없습니다
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 아카이브 탭 */}
            {activeTab === 2 && (
              <div className="memo-normal-section">
                <div className="empty-state">
                  아카이브 기능은 준비 중입니다
                </div>
              </div>
            )}
          </>
        ) : (
          /* 메모룸 내부: 하위 메모 목록 */
          <>
            {/* 하위 메모 목록 */}
            <div className="memo-normal-section" ref={normalMemoListRef}>
              <div className="memo-normal-container">
                {groupMemosByDate(normalMemos).map((dateGroup, dateIndex) => (
                  <div key={`date-group-room-${dateIndex}`}>
                    <div className="date-separator">
                      <span>{dateGroup.date}</span>
                    </div>
                    {dateGroup.memos.map((memo) => (
                      <div key={memo.id} style={{ width: '100%' }}>
                        <MemoCard
                          memo={memo}
                          onMemoClick={enterMemo}
                          childCount={getChildCount(memo.id)}
                          latestChildMemo={getLatestChildMemo(memo.id)}
                          isClickable={navigationStack.length < 1}
                          showMemoMenu={openMemoMenuId === memo.id}
                          onMemoMenuToggle={handleMemoMenuToggle}
                          onMoveClick={handleMoveClick}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 새 메모룸 생성 모달 */}
      {showCreateRoomModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>새 메모룸 생성</h2>
            <input
              ref={roomNameInputRef}
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateRoom()
                if (e.key === 'Escape') setShowCreateRoomModal(false)
              }}
              placeholder="메모룸 이름"
              className="modal-input"
            />
            <div className="modal-buttons">
              <button onClick={handleCreateRoom} className="modal-button primary">생성</button>
              <button onClick={() => setShowCreateRoomModal(false)} className="modal-button">취소</button>
            </div>
          </div>
        </div>
      )}

      {/* FAB (메모룸 탭에서만) */}
      {!currentMemo && activeTab === 1 && !moveMode.active && (
        <button className="fab" onClick={() => setShowCreateRoomModal(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      )}

      {/* 메모 이동 확인 버튼 */}
      {moveMode.active && moveMode.selectedRoomId && (
        <div style={{
          position: 'fixed',
          bottom: '2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '0.5rem',
          zIndex: 1000
        }}>
          <button
            onClick={cancelMemoMove}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              color: 'white',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '500'
            }}
          >
            취소
          </button>
          <button
            onClick={confirmMemoMove}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'rgb(59, 130, 246)',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '500'
            }}
          >
            이동 완료
          </button>
        </div>
      )}

      {(activeTab !== 1 || currentMemo) && <MemoInputForm onSubmit={handleAddMemo} />}
    </div>
  )
}

export default App

