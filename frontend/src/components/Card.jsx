import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FaHeart, FaRegHeart, FaCheck } from 'react-icons/fa'
import { MdOutlineFileUpload } from 'react-icons/md'
import { api, getUser, mediaUrl } from '../helper'

const Card = ({ post, onPostUpdated }) => {
  const navigate = useNavigate()
  const [localPost, setLocalPost] = useState(post)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const current = onPostUpdated ? post : localPost

  const toggleAction = async (event, action) => {
    event.preventDefault()
    event.stopPropagation()
    if (!getUser()) {
      navigate('/login')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const data = await api(`/api/posts/${current.id}/${action}`, { method: 'POST' })
      if (onPostUpdated) {
        onPostUpdated(data.post)
      } else {
        setLocalPost(data.post)
      }
    } catch (err) {
      if (err.status === 401) navigate('/login')
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    const url = `${window.location.origin}/singlePost/${current.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  }

  return (
    <article className="mb-5 break-inside-avoid">
      <Link to={`/singlePost/${current.id}`} className="group relative block overflow-hidden rounded-2xl bg-[#f3f3f3]">
        <img
          className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          src={mediaUrl(current.image)}
          alt={current.title}
          referrerPolicy="no-referrer"
          loading="lazy"
        />

        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-black/30 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex items-start justify-between gap-2">
            <span className="pointer-events-auto rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#111111]">
              {current.category || 'Explore'}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={(event) => toggleAction(event, 'save')}
              className={`pointer-events-auto ${current.saved ? 'btnDark' : 'btnPrimary'} !px-4 !py-2 !text-[13px]`}
            >
              {current.saved ? 'Saved' : 'Save'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={(event) => toggleAction(event, 'like')}
              aria-label="Like pin"
              className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-white transition-colors"
            >
              {current.liked ? <FaHeart className="text-[#e60023]" /> : <FaRegHeart />}
              <span>{current.likeCount}</span>
            </button>

            <button
              type="button"
              onClick={copyLink}
              aria-label="Copy pin link"
              title="Copy link"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111111] hover:bg-white transition-colors"
            >
              {copied ? <FaCheck className="text-xs text-green-600" /> : <MdOutlineFileUpload className="text-base" />}
            </button>
          </div>
        </div>
      </Link>

      <div className="px-1 pt-2">
        <Link to={`/singlePost/${current.id}`} className="block">
          <h4 className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#111111] hover:underline">
            {current.title}
          </h4>
        </Link>
        {current.description && (
          <p className="mt-0.5 line-clamp-1 text-[12px] text-[#5f5f5f]">{current.description}</p>
        )}
        <Link
          to={`/user/${current.author.id}`}
          className="mt-1.5 inline-flex items-center gap-2 rounded-full py-0.5 pr-2 hover:bg-[#efefef] transition-colors"
        >
          {current.author.avatar ? (
            <img
              className="h-6 w-6 rounded-full object-cover"
              src={mediaUrl(current.author.avatar)}
              alt={current.author.name}
            />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e60023] text-[11px] font-bold text-white">
              {current.author.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="truncate text-[13px] font-medium text-[#5f5f5f] hover:text-[#111111]">
            {current.author.name}
          </span>
        </Link>
      </div>
    </article>
  )
}

export default Card
