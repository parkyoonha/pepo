import React, { useState, useRef, useEffect } from 'react'

const MemoInputForm = ({ onSubmit }) => {
  const [content, setContent] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isMobileDevice, setIsMobileDevice] = useState(false)
  const [showFileMenu, setShowFileMenu] = useState(false)
  const [showPasteButton, setShowPasteButton] = useState(false)
  const [clipboardText, setClipboardText] = useState('')
  const [pastedClipboardText, setPastedClipboardText] = useState('') // 이미 붙여넣기한 텍스트
  const fileInputRef = useRef(null)
  const imageInputRef = useRef(null)
  const inputRef = useRef(null)

  // 모바일 디바이스 감지
  useEffect(() => {
    const checkMobileDevice = () => {
      // URL에 ?mobile=true가 있으면 강제로 모바일 모드
      const urlParams = new URLSearchParams(window.location.search)
      const forceMobile = urlParams.get('mobile') === 'true'

      if (forceMobile) {
        console.log('🔧 강제 모바일 모드 활성화')
        setIsMobileDevice(true)
        return
      }

      // User Agent로만 판단 (창 크기 무관)
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

      console.log('📱 디바이스 감지:', {
        isMobileUA,
        userAgent: navigator.userAgent
      })

      setIsMobileDevice(isMobileUA)
    }

    checkMobileDevice()
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (content.trim() || selectedFiles.length > 0) {
      onSubmit(content, selectedFiles)
      setContent('')
      setSelectedFiles([])
    }
  }

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    setSelectedFiles(files)
  }

  const handleRemoveFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  // 드래그 앤 드롭 핸들러
  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget === e.target) {
      setIsDragging(false)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      setSelectedFiles(files)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  // 입력창 포커스 시 클립보드 확인
  const handleInputFocus = async () => {
    try {
      const text = await navigator.clipboard.readText()
      // 클립보드에 텍스트가 있고, 아직 붙여넣기하지 않은 텍스트인 경우에만 버튼 표시
      if (text && text.trim() && text !== pastedClipboardText) {
        setClipboardText(text)
        setShowPasteButton(true)
      } else {
        setShowPasteButton(false)
      }
    } catch (err) {
      // 클립보드 권한이 없거나 실패한 경우
      console.log('클립보드 접근 불가:', err)
      setShowPasteButton(false)
    }
  }

  // 붙여넣기 버튼 클릭
  const handlePaste = () => {
    if (clipboardText) {
      setContent(clipboardText)
      setPastedClipboardText(clipboardText) // 붙여넣기한 텍스트 저장
      setShowPasteButton(false)
      inputRef.current?.focus()
    }
  }

  // 입력창 블러 시 붙여넣기 버튼 숨김
  const handleInputBlur = () => {
    // 약간의 딜레이를 주어 버튼 클릭이 가능하도록
    setTimeout(() => {
      setShowPasteButton(false)
    }, 200)
  }

  // Ctrl+V 등으로 직접 붙여넣기 했을 때
  const handleInputPaste = async (e) => {
    try {
      const text = e.clipboardData.getData('text')
      if (text) {
        setPastedClipboardText(text) // 붙여넣기한 텍스트 저장
        setShowPasteButton(false)
      }
    } catch (err) {
      console.log('붙여넣기 감지 실패:', err)
    }
  }

  const handlePlusButtonClick = () => {
    if (isMobileDevice) {
      setShowFileMenu(true)
    } else {
      fileInputRef.current?.click()
    }
  }

  const handleMenuOptionClick = (type) => {
    setShowFileMenu(false)
    if (type === 'image') {
      imageInputRef.current?.click()
    } else if (type === 'file') {
      fileInputRef.current?.click()
    }
  }

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showFileMenu && !e.target.closest('.file-menu') && !e.target.closest('.attach-button')) {
        setShowFileMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showFileMenu])

  return (
    <div
      className="memo-input-form"
      onDragEnter={!isMobileDevice ? handleDragEnter : undefined}
      onDragLeave={!isMobileDevice ? handleDragLeave : undefined}
      onDragOver={!isMobileDevice ? handleDragOver : undefined}
      onDrop={!isMobileDevice ? handleDrop : undefined}
    >
      {/* 드래그 오버레이 (웹/데스크톱 전용) */}
      {!isMobileDevice && isDragging && (
        <div className="drag-overlay">
          <div className="drag-overlay-content">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            <p>파일을 여기에 놓으세요</p>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto relative group">
        {/* 디버그 정보 (개발용) - 숨김 처리 */}
        <div style={{
          position: 'fixed',
          top: '10px',
          right: '10px',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          padding: '8px 12px',
          borderRadius: '8px',
          fontSize: '11px',
          zIndex: 9999,
          fontFamily: 'monospace',
          display: 'none'
        }}>
          {isMobileDevice ? '📱 모바일 모드' : '💻 데스크톱 모드'}
        </div>

        {/* File Preview */}
        {selectedFiles.length > 0 && (
          <div className="mb-2 flex gap-2 flex-wrap">
            {selectedFiles.map((file, index) => (
              <div key={index} className="file-preview">
                {file.type.startsWith('image/') ? (
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="file-preview-img"
                  />
                ) : (
                  <div className="file-preview-placeholder">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                      <polyline points="13 2 13 9 20 9"></polyline>
                    </svg>
                    <span>{file.name}</span>
                  </div>
                )}
                <button
                  onClick={() => handleRemoveFile(index)}
                  className="file-preview-remove"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="absolute -inset-0.5 bg-gradient-to-r from-zinc-700 to-zinc-600 rounded-full opacity-30 blur group-hover:opacity-50 transition duration-500"></div>

        <div className="relative flex items-center bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-full px-4 py-3 shadow-2xl ring-1 ring-white/5">
          <input
            type="file"
            ref={imageInputRef}
            onChange={handleFileSelect}
            multiple
            accept="image/*"
            style={{ display: 'none' }}
          />
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            multiple
            style={{ display: 'none' }}
          />
          {/* + 버튼 (모바일 디바이스 전용) */}
          {isMobileDevice && (
            <>
              <button
                onClick={handlePlusButtonClick}
                className="attach-button"
                type="button"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </button>

              {/* 파일 선택 메뉴 */}
              {showFileMenu && (
                <div className="file-menu">
                  <button
                    onClick={() => handleMenuOptionClick('image')}
                    className="file-menu-item"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                    <span>갤러리</span>
                  </button>
                  <button
                    onClick={() => handleMenuOptionClick('file')}
                    className="file-menu-item"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                      <polyline points="13 2 13 9 20 9"></polyline>
                    </svg>
                    <span>파일</span>
                  </button>
                </div>
              )}
            </>
          )}
          <input
            ref={inputRef}
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onPaste={handleInputPaste}
            placeholder="메모를 입력하세요..."
            className="memo-input"
            autoFocus
          />
          {showPasteButton && (
            <button
              onClick={handlePaste}
              className="paste-button"
              type="button"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
              </svg>
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={!content.trim() && selectedFiles.length === 0}
            className="send-button"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="19" x2="12" y2="5"></line>
              <polyline points="5 12 12 5 19 12"></polyline>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

export default MemoInputForm
