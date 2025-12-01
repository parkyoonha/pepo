import { StrictMode, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { supabase } from './lib/supabase'
import './index.css'
import App from './App.jsx'
import AuthPage from './components/AuthPage.jsx'

function Root() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 세션 확인
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // 인증 상태 변경 리스너
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleBypass = () => {
    // Guest mode - 가짜 세션 생성
    setSession({ user: { id: 'guest', email: 'guest@example.com' } })
  }

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: 'rgb(9, 9, 11)',
        color: 'rgb(161, 161, 170)',
        fontSize: '0.875rem'
      }}>
        Loading...
      </div>
    )
  }

  return session ? <App /> : <AuthPage onLoginSuccess={() => {}} onBypass={handleBypass} />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
