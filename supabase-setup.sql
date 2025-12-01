-- Memo Messenger App - Supabase 데이터베이스 설정
-- 이 파일을 Supabase 대시보드의 SQL Editor에 복사하여 실행하세요.

-- ⚠️ 옵션 1: 기존 데이터를 모두 삭제하고 새로 시작 (권장)
-- 아래 주석을 해제하고 실행하세요:


-- ⚠️ 옵션 2: 기존 테이블이 없는 경우 또는 DROP 후 실행
-- 1. memos 테이블 생성 (계층 구조 지원)
CREATE TABLE IF NOT EXISTS memos (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'text',
  parent_id TEXT,
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. 기존 테이블에 컬럼 추가 (테이블이 이미 존재하는 경우)
-- 오류가 발생하면 이미 컬럼이 있다는 의미이므로 무시하세요
DO $$
BEGIN
  -- id를 TEXT로 변경 (UUID에서 TEXT로)
  BEGIN
    ALTER TABLE memos ALTER COLUMN id TYPE TEXT;
  EXCEPTION
    WHEN others THEN NULL;
  END;

  -- parent_id 컬럼 추가
  BEGIN
    ALTER TABLE memos ADD COLUMN parent_id TEXT;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- type 컬럼 추가
  BEGIN
    ALTER TABLE memos ADD COLUMN type TEXT DEFAULT 'text';
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- highlights 컬럼 추가 (텍스트 강조 정보 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN highlights JSONB DEFAULT '[]'::jsonb;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- file_url 컬럼 추가 (이미지/파일 URL 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN file_url TEXT;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- file_name 컬럼 추가 (원본 파일명 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN file_name TEXT;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- is_room 컬럼 추가 (메모룸 여부 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN is_room BOOLEAN DEFAULT false;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- room_title 컬럼 추가 (메모룸 제목 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN room_title TEXT;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- is_pinned 컬럼 추가 (메모 고정 여부 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN is_pinned BOOLEAN DEFAULT false;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;

  -- display_order 컬럼 추가 (메모 순서 저장)
  BEGIN
    ALTER TABLE memos ADD COLUMN display_order INTEGER DEFAULT 0;
  EXCEPTION
    WHEN duplicate_column THEN NULL;
  END;
END $$;

-- 3. created_at 기준으로 인덱스 생성 (쿼리 성능 향상)
CREATE INDEX IF NOT EXISTS memos_created_at_idx ON memos(created_at DESC);

-- 4. parent_id 기준으로 인덱스 생성 (하위 메모 조회 성능 향상)
CREATE INDEX IF NOT EXISTS memos_parent_id_idx ON memos(parent_id);

-- 5. 실시간 기능 활성화
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE memos;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 6. Row Level Security (RLS) 설정
-- 개발 환경에서는 RLS 비활성화 (프로덕션에서는 적절한 정책 설정 필요)
ALTER TABLE memos DISABLE ROW LEVEL SECURITY;

-- 프로덕션 환경에서 사용할 경우 아래 주석을 해제하고 위의 DISABLE 대신 사용하세요:
-- ALTER TABLE memos ENABLE ROW LEVEL SECURITY;
--
-- CREATE POLICY "Allow all operations" ON memos
--   FOR ALL
--   USING (true)
--   WITH CHECK (true);

-- 7. Storage 버킷 생성 (이미지/파일 업로드용)
-- Supabase Dashboard에서 수동으로 생성해야 합니다:
-- 1. Storage 메뉴로 이동
-- 2. "New bucket" 클릭
-- 3. Name: memo-files
-- 4. Public bucket: ON (체크)
-- 5. Create bucket 클릭

-- 테스트 데이터 추가 (선택사항)
-- INSERT INTO memos (id, content, type, parent_id) VALUES
--   ('1', 'Design Inspiration', 'text', null),
--   ('2', 'Project Ideas', 'text', null),
--   ('3', 'Glassmorphism UI Kit', 'text', '1');
