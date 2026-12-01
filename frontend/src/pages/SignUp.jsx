import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaEye, FaEyeSlash, FaPinterest } from 'react-icons/fa'
import { api, saveSession } from '../helper'

const SignUp = () => {
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const createUser = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const data = await api('/api/auth/signup', {
        method: 'POST',
        auth: false,
        body: { username, name, email, password },
      })
      saveSession(data)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Failed to create user')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={createUser}>
        <Link to="/" className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0f2] text-[#e60023]">
          <FaPinterest className="text-3xl" />
        </Link>
        <h1 className="mb-1 text-center text-2xl font-bold text-[#111111]">Sign up to see more</h1>
        <p className="mb-5 text-center text-sm text-[#5f5f5f]">Find new ideas to try and save your favorites</p>

        <label className="mb-1 text-xs font-semibold text-[#5f5f5f]">Username</label>
        <div className="inputBox2">
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            type="text"
            placeholder="e.g. alex_studio"
          />
        </div>

        <label className="mb-1 mt-3 text-xs font-semibold text-[#5f5f5f]">Display Name</label>
        <div className="inputBox2">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            placeholder="Your name"
          />
        </div>

        <label className="mb-1 mt-3 text-xs font-semibold text-[#5f5f5f]">Email</label>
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
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={showPassword ? 'text' : 'password'}
            placeholder="At least 6 characters"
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
          {submitting ? 'Creating account...' : 'Continue'}
        </button>

        <p className="mt-5 text-center text-sm text-[#5f5f5f]">
          Already a member?{' '}
          <Link to="/login" className="font-semibold text-[#111111] hover:underline">
            Log in
          </Link>
        </p>
        <Link to="/" className="mt-2 text-center text-xs font-medium text-[#767676] hover:text-[#111111]">
          Back to explore feed
        </Link>
      </form>
    </div>
  )
}

export default SignUp
