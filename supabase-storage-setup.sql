-- Supabase Storage 설정 - 이미지 업로드용 버킷
-- Supabase 대시보드의 SQL Editor에서 실행하세요

-- 1. Storage 버킷 생성
INSERT INTO storage.buckets (id, name, public)
VALUES ('memo-files', 'memo-files', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage 정책 설정 (개발 환경 - 모든 사용자가 업로드/읽기 가능)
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
