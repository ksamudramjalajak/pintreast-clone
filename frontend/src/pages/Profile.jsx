import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Card from '../components/Card'
import { FaCamera, FaPlus, FaTimes } from 'react-icons/fa'
import { api, getUser, mediaUrl, saveSession } from '../helper'

const Profile = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = getUser()
  const targetId = id || (currentUser ? String(currentUser.id) : '')
  const activeTab = searchParams.get('tab') === 'saved' ? 'saved' : 'created'

  const [profile, setProfile] = useState(null)
  const [createdPosts, setCreatedPosts] = useState([])
  const [savedPosts, setSavedPosts] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editBio, setEditBio] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!targetId) {
      navigate('/login')
      return
    }
    let cancelled = false
    setStatus('loading')
    setError('')
    api(`/api/users/${targetId}`)
      .then((data) => {
        if (!cancelled) {
          setProfile(data.user)
          setCreatedPosts(data.posts || [])
          setSavedPosts(data.savedPosts || [])
          setEditName(data.user.name || '')
          setEditBio(data.user.bio || '')
          setStatus('ready')
        }
      })
      .catch((err) => {
        if (!cancelled) setStatus(err.status === 404 ? 'missing' : 'error')
      })
    return () => {
      cancelled = true
    }
  }, [targetId, navigate])

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  const isOwnProfile = Boolean(currentUser && profile && currentUser.id === profile.id)

  const toggleFollow = async () => {
    if (!currentUser) {
      navigate('/login')
      return
    }
    try {
      const data = await api(`/api/users/${profile.id}/follow`, { method: 'POST' })
      setProfile((curr) => ({ ...curr, ...data.user }))
    } catch (err) {
      if (err.status === 401) navigate('/login')
      else setError(err.message)
    }
  }

  const handleAvatarChange = (file) => {
    if (!file) return
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const submitProfileEdit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const body = new FormData()
      body.append('name', editName)
      body.append('bio', editBio)
      if (avatarFile) body.append('avatar', avatarFile)
      const data = await api('/api/users/me', { method: 'PATCH', body })
      setProfile(data.user)
      saveSession({ user: data.user })
      setEditing(false)
      setAvatarFile(null)
      setAvatarPreview('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handlePostUpdated = (updated) => {
    setCreatedPosts((list) => list.map((p) => (p.id === updated.id ? updated : p)))
    setSavedPosts((list) => {
      const exists = list.some((p) => p.id === updated.id)
      if (isOwnProfile && !updated.saved) {
        return list.filter((p) => p.id !== updated.id)
      }
      if (isOwnProfile && updated.saved && !exists) {
        return [updated, ...list]
      }
      return list.map((p) => (p.id === updated.id ? updated : p))
    })
  }

  const visiblePosts = activeTab === 'saved' ? savedPosts : createdPosts

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-[1600px] px-4 pb-16 pt-8 sm:px-6 lg:px-10">
        {status === 'loading' && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12">
            <div className="h-28 w-28 animate-pulse rounded-full bg-[#efefef]" />
            <div className="h-6 w-40 animate-pulse rounded bg-[#efefef]" />
            <div className="h-4 w-56 animate-pulse rounded bg-[#efefef]" />
          </div>
        )}

        {status === 'missing' && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl bg-[#f8f8f8] p-8 text-center">
            <h1 className="text-2xl font-bold">User not found</h1>
            <Link to="/" className="btnPrimary mt-4">Back to home</Link>
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl bg-[#f8f8f8] p-8 text-center">
            <h1 className="text-xl font-bold">Could not load profile</h1>
            <Link to="/" className="btnPrimary mt-4">Back to home</Link>
          </div>
        )}

        {status === 'ready' && profile && (
          <>
            <section className="mx-auto flex max-w-xl flex-col items-center text-center">
              {profile.avatar ? (
                <img
                  src={mediaUrl(profile.avatar)}
                  alt={profile.name}
                  className="h-28 w-28 rounded-full object-cover shadow-sm"
                />
              ) : (
                <span className="flex h-28 w-28 items-center justify-center rounded-full bg-[#e60023] text-4xl font-bold text-white shadow-sm">
                  {profile.name.slice(0, 1).toUpperCase()}
                </span>
              )}

              <h1 className="mt-4 text-3xl font-bold text-[#111111]">{profile.name}</h1>
              <p className="mt-1 text-sm text-[#767676]">@{profile.username}</p>
              {profile.bio && (
                <p className="mt-3 max-w-md text-[15px] text-[#333333]">{profile.bio}</p>
              )}

              <div className="mt-3 flex items-center gap-4 text-sm font-semibold text-[#111111]">
                <span>{profile.followerCount} followers</span>
                <span className="text-[#cdcdcd]">•</span>
                <span>{profile.followingCount} following</span>
              </div>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {isOwnProfile ? (
                  <>
                    <button type="button" className="btnNormal" onClick={() => setEditing(true)}>
                      Edit profile
                    </button>
                    <Link to="/createPost" className="btnPrimary">
                      <FaPlus className="text-xs" />
                      <span>Create pin</span>
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={toggleFollow}
                    className={profile.followed ? 'btnDark' : 'btnPrimary'}
                  >
                    {profile.followed ? 'Following' : 'Follow'}
                  </button>
                )}
              </div>

              {error && <p className="mt-3 text-sm text-[#e60023]">{error}</p>}
            </section>

            <div className="mt-10 flex justify-center gap-6 border-b border-gray-100">
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'created' })}
                className={`border-b-[3px] pb-3 text-base font-semibold transition-colors ${
                  activeTab === 'created'
                    ? 'border-[#111111] text-[#111111]'
                    : 'border-transparent text-[#5f5f5f] hover:text-[#111111]'
                }`}
              >
                Created ({createdPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'saved' })}
                className={`border-b-[3px] pb-3 text-base font-semibold transition-colors ${
                  activeTab === 'saved'
                    ? 'border-[#111111] text-[#111111]'
                    : 'border-transparent text-[#5f5f5f] hover:text-[#111111]'
                }`}
              >
                Saved ({savedPosts.length})
              </button>
            </div>

            {visiblePosts.length === 0 ? (
              <div className="mx-auto mt-12 max-w-md rounded-3xl bg-[#f9f9f9] p-8 text-center">
                <p className="text-lg font-semibold text-[#111111]">
                  {activeTab === 'saved' ? 'No saved pins yet' : 'No created pins yet'}
                </p>
                <p className="mt-2 text-sm text-[#5f5f5f]">
                  {activeTab === 'saved'
                    ? 'Save pins from the feed to collect ideas here.'
                    : 'Publish your first pin to share it with the community.'}
                </p>
                <Link to={activeTab === 'saved' ? '/' : '/createPost'} className="btnPrimary mt-5">
                  {activeTab === 'saved' ? 'Explore feed' : 'Create pin'}
                </Link>
              </div>
            ) : (
              <div className="mt-6 columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
                {visiblePosts.map((post) => (
                  <Card key={post.id} post={post} onPostUpdated={handlePostUpdated} />
                ))}
              </div>
            )}
          </>
        )}

        {editing && profile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#111111]">Edit profile</h2>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#efefef]"
                  aria-label="Close"
                >
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={submitProfileEdit} className="mt-5 space-y-4">
                <div className="flex items-center gap-4">
                  {avatarPreview || profile.avatar ? (
                    <img
                      src={avatarPreview || mediaUrl(profile.avatar)}
                      alt={profile.name}
                      className="h-16 w-16 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e60023] text-xl font-bold text-white">
                      {profile.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <label className="btnNormal cursor-pointer">
                    <FaCamera className="text-xs" />
                    <span>Change photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAvatarChange(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5f5f5f]">Display name</label>
                  <div className="inputBox2">
                    <input
                      required
                      maxLength={60}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5f5f5f]">Bio</label>
                  <div className="inputBox2">
                    <textarea
                      maxLength={240}
                      placeholder="Tell people a bit about your inspiration..."
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" className="btnNormal" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btnPrimary">
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </>
  )
}

export default Profile
