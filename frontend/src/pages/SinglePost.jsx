import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Card from '../components/Card'
import { HiOutlineDotsHorizontal } from 'react-icons/hi'
import { MdOutlineFileUpload } from 'react-icons/md'
import { FaArrowLeft, FaCheck, FaHeart, FaRegHeart, FaTrash, FaEdit, FaDownload } from 'react-icons/fa'
import { api, getUser, mediaUrl, PIN_CATEGORIES } from '../helper'

const SinglePost = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState(null)
  const [related, setRelated] = useState([])
  const [status, setStatus] = useState('loading')
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editCategory, setEditCategory] = useState('Explore')
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const menuRef = useRef(null)
  const user = getUser()

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setEditing(false)
    setMenuOpen(false)
    setError('')
    api(`/api/posts/${id}`)
      .then((data) => {
        if (!cancelled) {
          setPost(data.post)
          setRelated(data.related || [])
          setEditTitle(data.post.title || '')
          setEditDescription(data.post.description || '')
          setEditCategory(data.post.category || 'Explore')
          setStatus('ready')
        }
      })
      .catch((err) => {
        if (!cancelled) setStatus(err.status === 404 ? 'missing' : 'error')
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    const onOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  const runAction = async (path, body, method = 'POST') => {
    if (!user) {
      navigate('/login')
      return false
    }
    setError('')
    try {
      const data = await api(path, { method, body })
      setPost(data.post)
      return true
    } catch (err) {
      if (err.status === 401) {
        navigate('/login')
        return false
      }
      setError(err.message)
      return false
    }
  }

  const sharePin = async () => {
    const shareUrl = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: post?.title || 'Pintreast Pin', url: shareUrl })
      } else {
        await navigator.clipboard.writeText(shareUrl)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      } catch {
        // Ignore clipboard errors
      }
    }
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }
    setSavingEdit(true)
    setError('')
    try {
      const data = await api(`/api/posts/${post.id}`, {
        method: 'PATCH',
        body: {
          title: editTitle,
          description: editDescription,
          category: editCategory,
        },
      })
      setPost(data.post)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingEdit(false)
    }
  }

  const deletePost = async () => {
    if (!user || deleting) return
    setDeleting(true)
    setError('')
    try {
      await api(`/api/posts/${post.id}`, { method: 'DELETE' })
      navigate('/')
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  const deleteComment = async (commentId) => {
    await runAction(`/api/posts/${post.id}/comments/${commentId}`, undefined, 'DELETE')
  }

  const isOwner = Boolean(user && post && user.id === post.author.id)

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#efefef] transition-colors"
        >
          <FaArrowLeft />
          <span>Back to home</span>
        </Link>

        {status === 'loading' && (
          <div className="mx-auto mt-6 grid max-w-5xl overflow-hidden rounded-[32px] border border-gray-100 bg-white shadow-lg md:grid-cols-2">
            <div className="min-h-[420px] animate-pulse bg-[#efefef]" />
            <div className="space-y-4 p-8">
              <div className="h-8 w-2/3 animate-pulse rounded bg-[#efefef]" />
              <div className="h-4 w-full animate-pulse rounded bg-[#efefef]" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-[#efefef]" />
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto mt-10 max-w-md rounded-3xl bg-[#f8f8f8] p-8 text-center">
            <h1 className="text-xl font-bold">This pin could not be loaded</h1>
            <Link to="/" className="btnPrimary mt-4">Go to feed</Link>
          </div>
        )}

        {status === 'missing' && (
          <section className="mx-auto mt-10 max-w-md rounded-3xl bg-[#f8f8f8] p-8 text-center">
            <h1 className="text-2xl font-bold">Post not found</h1>
            <p className="mt-2 text-sm text-[#5f5f5f]">There is no pin with ID {id}.</p>
            <Link to="/" className="btnPrimary mt-5">Explore pins</Link>
          </section>
        )}

        {status === 'ready' && post && (
          <>
            <div className="mx-auto mt-4 grid max-w-5xl overflow-hidden rounded-[32px] border border-gray-100 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.08)] md:grid-cols-2">
              <div className="flex items-center justify-center bg-[#f8f8f8] p-4 sm:p-6">
                <img
                  src={mediaUrl(post.image)}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[75vh] w-full rounded-2xl object-contain"
                />
              </div>

              <section className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="relative flex items-center gap-2" ref={menuRef}>
                      <button
                        type="button"
                        className="flex h-10 items-center gap-2 rounded-full px-3 text-[18px] hover:bg-[#efefef] transition-colors"
                        aria-label="Like post"
                        onClick={() => runAction(`/api/posts/${post.id}/like`)}
                      >
                        {post.liked ? <FaHeart className="text-[#e60023]" /> : <FaRegHeart />}
                        <span className="text-[15px] font-semibold">{post.likeCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={sharePin}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[20px] hover:bg-[#efefef] transition-colors"
                        aria-label="Share or copy pin link"
                        title="Copy link"
                      >
                        {copied ? <FaCheck className="text-sm text-green-600" /> : <MdOutlineFileUpload />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[24px] hover:bg-[#efefef] transition-colors"
                        aria-label="More options"
                        aria-expanded={menuOpen}
                      >
                        <HiOutlineDotsHorizontal />
                      </button>

                      {menuOpen && (
                        <div className="absolute left-0 top-12 z-30 w-52 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl">
                          <a
                            href={mediaUrl(post.image)}
                            target="_blank"
                            rel="noreferrer"
                            download
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-[#efefef]"
                          >
                            <FaDownload className="text-xs text-[#5f5f5f]" />
                            <span>Open / Download image</span>
                          </a>
                          {isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpen(false)
                                  setEditing(true)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#111111] hover:bg-[#efefef]"
                              >
                                <FaEdit className="text-xs text-[#5f5f5f]" />
                                <span>Edit pin</span>
                              </button>
                              <button
                                type="button"
                                disabled={deleting}
                                onClick={deletePost}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#e60023] hover:bg-[#fff0f2]"
                              >
                                <FaTrash className="text-xs" />
                                <span>{deleting ? 'Deleting...' : 'Delete pin'}</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className={post.saved ? 'btnDark' : 'btnPrimary'}
                      onClick={() => runAction(`/api/posts/${post.id}/save`)}
                    >
                      {post.saved ? 'Saved' : 'Save'}
                    </button>
                  </div>

                  {copied && (
                    <p className="mt-2 text-xs font-medium text-green-600">Link copied to clipboard</p>
                  )}

                  {editing ? (
                    <form onSubmit={saveEdit} className="mt-5 space-y-3 rounded-2xl bg-[#f9f9f9] p-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5f5f5f]">Title</label>
                        <div className="inputBox2">
                          <input
                            required
                            maxLength={140}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5f5f5f]">Category</label>
                        <div className="inputBox2">
                          <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                            {PIN_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5f5f5f]">Description</label>
                        <div className="inputBox2">
                          <textarea
                            maxLength={2000}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={savingEdit} className="btnPrimary">
                          {savingEdit ? 'Saving...' : 'Save changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="btnNormal"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="mt-5">
                        <Link
                          to={`/?category=${encodeURIComponent(post.category || 'Explore')}`}
                          className="inline-block rounded-full bg-[#efefef] px-3 py-1 text-xs font-semibold text-[#111111] hover:bg-[#e2e2e2]"
                        >
                          {post.category || 'Explore'}
                        </Link>
                      </div>
                      <h1 className="mt-3 text-2xl font-bold leading-tight text-[#111111] sm:text-3xl">
                        {post.title}
                      </h1>
                      {post.description && (
                        <p className="mt-3 text-[15px] leading-relaxed text-[#5f5f5f]">{post.description}</p>
                      )}
                    </>
                  )}

                  <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-gray-100 p-3">
                    <Link to={`/user/${post.author.id}`} className="flex items-center gap-3 min-w-0">
                      {post.author.avatar ? (
                        <img
                          className="h-12 w-12 shrink-0 rounded-full object-cover"
                          src={mediaUrl(post.author.avatar)}
                          alt={post.author.name}
                        />
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e60023] text-lg font-bold text-white">
                          {post.author.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#111111] hover:underline">
                          {post.author.name}
                        </p>
                        <p className="text-xs text-[#5f5f5f]">
                          {post.author.followerCount} {post.author.followerCount === 1 ? 'follower' : 'followers'}
                        </p>
                      </div>
                    </Link>

                    {(!user || user.id !== post.author.id) && (
                      <button
                        type="button"
                        className={post.author.followed ? 'btnDark' : 'btnNormal'}
                        onClick={async () => {
                          if (!user) {
                            navigate('/login')
                            return
                          }
                          try {
                            const data = await api(`/api/users/${post.author.id}/follow`, { method: 'POST' })
                            setPost((current) => ({
                              ...current,
                              author: { ...current.author, ...data.user },
                            }))
                          } catch (err) {
                            if (err.status === 401) navigate('/login')
                            else setError(err.message)
                          }
                        }}
                      >
                        {post.author.followed ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>

                  <div className="mt-6">
                    <h2 className="text-base font-bold text-[#111111]">
                      {post.comments.length} {post.comments.length === 1 ? 'Comment' : 'Comments'}
                    </h2>
                    <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
                      {post.comments.length === 0 && (
                        <p className="text-sm text-[#767676]">No comments yet. Add one to start the conversation!</p>
                      )}
                      {post.comments.map((item) => {
                        const canDelete = user && (user.id === item.author.id || user.id === post.author.id)
                        return (
                          <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl p-1.5 hover:bg-[#f9f9f9]">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <Link to={`/user/${item.author.id}`} className="shrink-0">
                                {item.author.avatar ? (
                                  <img
                                    src={mediaUrl(item.author.avatar)}
                                    alt={item.author.name}
                                    className="h-8 w-8 rounded-full object-cover"
                                  />
                                ) : (
                                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#efefef] text-xs font-bold text-[#111111]">
                                    {item.author.name.slice(0, 1).toUpperCase()}
                                  </span>
                                )}
                              </Link>
                              <p className="text-sm leading-snug text-[#111111]">
                                <Link to={`/user/${item.author.id}`} className="mr-1.5 font-semibold hover:underline">
                                  {item.author.name}
                                </Link>
                                <span className="text-[#333333]">{item.body}</span>
                              </p>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteComment(item.id)}
                                aria-label="Delete comment"
                                title="Delete comment"
                                className="shrink-0 rounded-full p-1.5 text-xs text-[#767676] hover:bg-[#efefef] hover:text-[#e60023]"
                              >
                                <FaTrash />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-gray-100 pt-4">
                  {user ? (
                    <form
                      className="flex items-center gap-2"
                      onSubmit={async (event) => {
                        event.preventDefault()
                        const body = comment.trim()
                        if (!body) return
                        const saved = await runAction(`/api/posts/${post.id}/comments`, { body })
                        if (saved) setComment('')
                      }}
                    >
                      {user.avatar ? (
                        <img
                          src={mediaUrl(user.avatar)}
                          alt={user.name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e60023] text-xs font-bold text-white">
                          {user.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="inputBox flex-1 px-3">
                        <input
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                          placeholder="Add a comment..."
                        />
                      </div>
                      <button className="btnPrimary shrink-0" type="submit" disabled={!comment.trim()}>
                        Send
                      </button>
                    </form>
                  ) : (
                    <p className="text-sm text-[#5f5f5f]">
                      <Link to="/login" className="font-semibold text-[#e60023] hover:underline">Log in</Link>{' '}
                      to comment, like, or save this pin.
                    </p>
                  )}
                  {error && <p className="mt-2 text-xs font-medium text-[#e60023]">{error}</p>}
                </div>
              </section>
            </div>

            {related.length > 0 && (
              <section className="mt-14">
                <h2 className="mb-5 text-center text-xl font-bold text-[#111111]">More to explore</h2>
                <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
                  {related.map((item) => (
                    <Card
                      key={item.id}
                      post={item}
                      onPostUpdated={(updated) =>
                        setRelated((curr) => curr.map((p) => (p.id === updated.id ? updated : p)))
                      }
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  )
}

export default SinglePost
