import { useState } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

const KakaoIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M12 3C5.9 3 1 6.6 1 11.1C1 13.9 2.9 16.4 5.8 17.9L4.7 21.9C4.6 22.1 4.9 22.4 5.2 22.2L9.8 19.1C10.5 19.2 11.2 19.2 12 19.2C18.1 19.2 23 15.6 23 11.1C23 6.6 18.1 3 12 3Z"/>
  </svg>
)

export const AuthPage = ({ onLoginSuccess, onBypass }) => {
  const [error, setError] = useState(null)

  const handleGoogleLogin = async () => {
    try {
      setError(null)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })
      if (error) throw error
    } catch (err) {
      console.error("Google Login Error:", err)
      setError(err.message)
    }
  }

  const handleKakaoLogin = async () => {
    try {
      setError(null)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: {
          redirectTo: window.location.origin,
        },
      })
      if (error) throw error
    } catch (err) {
      console.error("Kakao Login Error:", err)
      setError(err.message)
    }
  }

  return (
    <div className="auth-container">
      {/* Background Gradient Mesh */}
      <div className="auth-background">
        <div className="auth-gradient-1" />
        <div className="auth-gradient-2" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="auth-card-wrapper"
      >
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18V5l12-2v13M9 18l-7 2V7l7-2M9 18l12-2M9 9l12-2" />
              </svg>
            </div>
            <h1 className="auth-title">
              Memo Tracks
            </h1>
            <p className="auth-subtitle">
              Your thoughts, organized like a playlist.
            </p>
          </div>

          <div className="auth-buttons">
            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <button
              onClick={handleKakaoLogin}
              className="auth-button auth-button-kakao"
            >
              <KakaoIcon />
              <span>Login with Kakao</span>
            </button>

            <button
              onClick={handleGoogleLogin}
              className="auth-button auth-button-google"
            >
              <GoogleIcon />
              <span>Login with Google</span>
            </button>
          </div>

          {onBypass && (
            <div className="auth-bypass">
              <div className="auth-divider">
                <div className="auth-divider-line"></div>
                <span className="auth-divider-text">Or</span>
              </div>

              <button
                onClick={onBypass}
                className="auth-button auth-button-guest"
              >
                <span>Preview Design (Guest Mode)</span>
              </button>
            </div>
          )}

          <div className="auth-debug">
            <p>Debug Info:</p>
            <p>URL: {supabase.supabaseUrl}</p>
            <p>Origin: {window.location.origin}</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default AuthPage
