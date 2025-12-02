# Memo Messenger App

메신저 스타일의 실시간 메모 애플리케이션입니다. React, Vite, Supabase를 사용하여 구축되었습니다.

## 기능

- 🎨 유튜브 뮤직 스타일의 무채색 다크 테마
- 📝 메신저 형태의 UI로 메모 작성 및 조회
- 📂 **메모 내 메모 기능** - 계층 구조 지원 (최대 1단계)
- ⚡ Supabase를 활용한 실시간 업데이트
- 🎯 깔끔하고 반응형 디자인
- 🔄 자동 스크롤 기능
- 💫 글래스모피즘 효과와 부드러운 애니메이션

## 프로젝트 구조

```
pepo/
├── src/
│   ├── components/
│   │   ├── MemoList.jsx          # 메모 목록 컴포넌트
│   │   └── MemoInputForm.jsx     # 메모 입력 폼 컴포넌트
│   ├── lib/
│   │   └── supabase.js           # Supabase 클라이언트 설정
│   ├── App.jsx                   # 메인 앱 컴포넌트
│   ├── App.css                   # 앱 스타일
│   └── index.css                 # 전역 스타일
├── .env                          # 환경 변수 (Supabase 설정)
└── package.json
```

## Supabase 데이터베이스 설정

### 1. Supabase 프로젝트 생성

1. [Supabase](https://supabase.com)에 가입하고 로그인
2. 새 프로젝트 생성
3. 프로젝트 URL과 anon key 복사 (Settings > API)

### 2. 데이터베이스 테이블 생성

Supabase 대시보드의 **SQL Editor**에서 `supabase-setup.sql` 파일의 내용을 복사하여 실행하세요.

또는 아래 쿼리를 직접 실행:

```sql
-- memos 테이블 생성 (계층 구조 지원)
CREATE TABLE memos (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'text',
  parent_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- created_at 기준으로 인덱스 생성 (성능 향상)
CREATE INDEX memos_created_at_idx ON memos(created_at DESC);

-- parent_id 기준으로 인덱스 생성 (하위 메모 조회 성능 향상)
CREATE INDEX memos_parent_id_idx ON memos(parent_id);
```

### 3. Storage 버킷 및 정책 설정 ⚠️ 중요!

**파일 및 이미지 업로드 기능을 사용하려면 반드시 이 단계를 완료해야 합니다.**

Supabase 대시보드의 **SQL Editor**에서 `supabase-storage-setup.sql` 파일의 내용을 복사하여 실행하세요.

또는 아래 쿼리를 직접 실행:

```sql
-- Storage 버킷 생성
INSERT INTO storage.buckets (id, name, public)
VALUES ('memo-files', 'memo-files', true)
ON CONFLICT (id) DO NOTHING;

-- Storage 정책 설정 (개발 환경 - 모든 사용자가 업로드/읽기 가능)
CREATE POLICY "Allow public uploads"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'memo-files');

CREATE POLICY "Allow public reads"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'memo-files');

CREATE POLICY "Allow users to update their own files"
ON storage.objects FOR UPDATE
TO public
USING (bucket_id = 'memo-files');

CREATE POLICY "Allow users to delete their own files"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'memo-files');
```

**또는 개발 환경에서 간단하게 RLS 비활성화:**

```sql
ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;
```

### 4. 실시간 기능 활성화

Supabase 대시보드에서:
1. Database > Replication 메뉴로 이동
2. `memos` 테이블의 Realtime을 활성화

또는 SQL Editor에서 다음 쿼리를 실행:

```sql
-- Realtime 활성화
ALTER PUBLICATION supabase_realtime ADD TABLE memos;
```

### 5. Row Level Security (RLS) 설정 (선택사항)

데모 목적이라면 RLS를 비활성화하거나, 모든 작업을 허용하는 정책을 추가하세요:

```sql
-- RLS 비활성화 (개발 환경)
ALTER TABLE memos DISABLE ROW LEVEL SECURITY;

-- 또는 모든 작업 허용 정책 추가 (프로덕션 환경에서는 적절한 정책 설정 필요)
ALTER TABLE memos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations" ON memos
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

## 로컬 설정

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env` 파일을 열고 Supabase 프로젝트 정보를 입력하세요:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

프로젝트 URL과 anon key는 Supabase 대시보드의 Settings > API에서 확인할 수 있습니다.

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173`을 열어 앱을 확인하세요.

## 빌드

프로덕션 빌드:

```bash
npm run build
```

빌드된 파일은 `dist` 폴더에 생성됩니다.

## 기술 스택

- **React 18** - UI 라이브러리
- **Vite** - 빌드 도구
- **Supabase** - 백엔드 및 실시간 데이터베이스
- **CSS3** - 스타일링

## 주요 기능 설명

### 메모 내 메모 (계층 구조)

메모를 클릭하면 해당 메모 안으로 들어가 하위 메모를 작성할 수 있습니다.

**사용 방법:**
1. 루트에서 메모 작성 (예: "프로젝트 아이디어")
2. 메모를 클릭하여 들어가기
3. 하위 메모 작성 (예: "UI 디자인", "기능 목록")
4. 헤더의 뒤로가기 버튼으로 상위로 복귀

**제한:**
- 최대 1단계 깊이 (Root → Level 1만 허용)
- 하위 메모가 있는 경우 메모 옆에 개수 표시

### 실시간 업데이트

Supabase의 Realtime Subscriptions를 사용하여 새 메모가 추가되면 자동으로 화면에 반영됩니다.

```javascript
// App.jsx에서 실시간 구독 설정
useEffect(() => {
  const channel = supabase
    .channel('memos_realtime')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'memos'
    }, (payload) => {
      setMemos((current) => [...current, payload.new])
    })
    .subscribe()

  return () => supabase.removeChannel(channel)
}, [])
```

### 메신저 스타일 UI

- 채팅 버블 형태의 메모 디자인
- 하단 고정 입력창
- 자동 스크롤 기능
- 반응형 레이아웃

## 문제 해결

### 메모가 추가되지 않는 경우

1. `.env` 파일의 Supabase 설정이 올바른지 확인
2. Supabase 대시보드에서 `memos` 테이블이 생성되었는지 확인
3. 브라우저 콘솔에서 에러 메시지 확인

### 실시간 업데이트가 작동하지 않는 경우

1. Supabase에서 Realtime이 활성화되었는지 확인
2. `ALTER PUBLICATION supabase_realtime ADD TABLE memos;` 쿼리가 실행되었는지 확인
3. 네트워크 연결 상태 확인

## 라이선스

MIT
