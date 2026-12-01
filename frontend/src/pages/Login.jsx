import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaEye, FaEyeSlash, FaPinterest } from 'react-icons/fa'
import { api, saveSession } from '../helper'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const submitCredentials = async (loginEmail, loginPassword) => {
    setSubmitting(true)
    setError('')
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: loginEmail, password: loginPassword },
      })
      saveSession(data)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Failed to log in')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogin = (e) => {
    e.preventDefault()
    submitCredentials(email, password)
  }

  const loginDemo = () => {
    setEmail('mickey@pintreast.dev')
    setPassword('password123')
    submitCredentials('mickey@pintreast.dev', 'password123')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleLogin}>
        <Link to="/" className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0f2] text-[#e60023]">
          <FaPinterest className="text-3xl" />
        </Link>
        <h1 className="mb-1 text-center text-2xl font-bold text-[#111111]">Welcome to Pintreast</h1>
        <p className="mb-5 text-center text-sm text-[#5f5f5f]">Log in to save pins, like, and create boards</p>

        <label className="mb-1 text-xs font-semibold text-[#5f5f5f]">Email</label>
        <div className="inputBox2">
          <input
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Email"
          />
        </div>

        <label className="mb-1 mt-3 text-xs font-semibold text-[#5f5f5f]">Password</label>
        <div className="inputBox2 pr-3">
          <input
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="text-[#767676] hover:text-[#111111]"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>

        {error && <p className="mt-3 text-[13px] font-medium text-[#e60023]">{error}</p>}

        <button disabled={submitting} type="submit" className="btnPrimary mt-4 w-full !py-3">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={loginDemo}
          className="btnNormal mt-2.5 w-full !py-2.5"
        >
          Try demo account (Mickey)
        </button>

        <p className="mt-5 text-center text-sm text-[#5f5f5f]">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-[#111111] hover:underline">
            Sign up
          </Link>
        </p>
        <Link to="/" className="mt-2 text-center text-xs font-medium text-[#767676] hover:text-[#111111]">
          Back to explore feed
        </Link>
      </form>
    </div>
  )
}

export default Login
