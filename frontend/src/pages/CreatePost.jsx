import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { MdOutlineFileUpload } from 'react-icons/md';
import { FaTimes } from 'react-icons/fa';
import { api, getUser, PIN_CATEGORIES } from '../helper';

const CreatePost = () => {
  const navigate = useNavigate();
  const [preview, setPreview] = useState('');
  const [file, setFile] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [mode, setMode] = useState('upload');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Explore');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!getUser()) {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const chooseFile = (nextFile) => {
    if (!nextFile) return;
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
    setFile(nextFile);
    setPreview(URL.createObjectURL(nextFile));
    setError('');
  };

  const clearImage = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
    setFile(null);
    setPreview('');
    setImageUrl('');
  };

  const publish = async (event) => {
    event.preventDefault();
    if (!getUser()) {
      navigate('/login');
      return;
    }

    if (mode === 'upload' && !file) {
      setError('Choose an image file to publish');
      return;
    }
    if (mode === 'url' && !/^https?:\/\//i.test(imageUrl.trim())) {
      setError('Enter a valid image URL starting with http:// or https://');
      return;
    }

    setSubmitting(true);
    setError('');

    let requestBody;
    if (mode === 'upload') {
      requestBody = new FormData();
      requestBody.append('title', title);
      requestBody.append('description', description);
      requestBody.append('category', category);
      requestBody.append('image', file);
    } else {
      requestBody = {
        title,
        description,
        category,
        imageUrl: imageUrl.trim(),
      };
    }

    try {
      const data = await api('/api/posts', { method: 'POST', body: requestBody });
      navigate(`/singlePost/${data.post.id}`);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      setError(err.message || 'Could not publish this pin');
    } finally {
      setSubmitting(false);
    }
  };

  const activePreview = mode === 'upload' ? preview : (/^https?:\/\//i.test(imageUrl.trim()) ? imageUrl.trim() : '');

  return (
    <>
      <Navbar />
      <main className="create-page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#111111]">Create Pin</h1>
            <p className="mt-1 text-sm text-[#5f5f5f]">Share an image or inspiration link with the community.</p>
          </div>
          <Link to="/" className="btnNormal">Back to feed</Link>
        </div>

        <div className="create-layout">
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('upload')}
                className={mode === 'upload' ? 'btnDark' : 'btnNormal'}
              >
                Upload file
              </button>
              <button
                type="button"
                onClick={() => setMode('url')}
                className={mode === 'url' ? 'btnDark' : 'btnNormal'}
              >
                Image URL
              </button>
            </div>

            {mode === 'upload' ? (
              <label
                className="upload-area relative"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  chooseFile(event.dataTransfer.files?.[0]);
                }}
              >
                {activePreview ? (
                  <>
                    <img src={activePreview} alt="Upload preview" />
                    <button
                      type="button"
                      onClick={clearImage}
                      aria-label="Remove selected image"
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow hover:bg-white"
                    >
                      <FaTimes />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e9e9e9]">
                      <MdOutlineFileUpload className="upload-icon text-[#111111]" />
                    </div>
                    <strong className="text-base text-[#111111]">Choose a file or drag and drop it here</strong>
                    <span className="text-xs text-[#767676]">
                      Supports JPG, PNG, GIF, WebP, or AVIF up to 8 MB
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => chooseFile(event.target.files?.[0])}
                />
              </label>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="inputBox2">
                  <input
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                  />
                </div>
                <div className="upload-area">
                  {activePreview ? (
                    <img src={activePreview} alt="URL preview" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="text-sm text-[#767676]">Paste an image URL above to preview it here</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <form className="create-form" onSubmit={publish}>
            <label htmlFor="post-title" className="text-sm font-semibold text-[#111111]">
              Title
            </label>
            <div className="inputBox2">
              <input
                id="post-title"
                required
                maxLength={140}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                type="text"
                placeholder="Add a title"
              />
            </div>

            <label htmlFor="post-category" className="mt-2 text-sm font-semibold text-[#111111]">
              Topic / Category
            </label>
            <div className="inputBox2">
              <select
                id="post-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {PIN_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <label htmlFor="post-description" className="mt-2 text-sm font-semibold text-[#111111]">
              Description
            </label>
            <div className="inputBox2">
              <textarea
                id="post-description"
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tell everyone what your Pin is about"
              />
            </div>

            {error && <p className="mt-1 text-sm font-medium text-[#e60023]">{error}</p>}

            <div className="mt-4 flex items-center gap-3">
              <button className="btnPrimary !px-6 !py-3" type="submit" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish'}
              </button>
              <Link to="/" className="btnNormal">Cancel</Link>
            </div>
          </form>
        </div>
      </main>
    </>
  );
};

export default CreatePost;
