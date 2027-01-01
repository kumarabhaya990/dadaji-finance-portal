import { useEffect, useState } from 'react'
import {
  Newspaper,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle
} from 'lucide-react'
import { supabase } from '../services/supabase'

type News = {
  id: string
  title: string
  description: string
  is_published: boolean
  created_at: string
}

function AddNews() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [newsList, setNewsList] = useState<News[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fetchNews = async () => {
    setLoading(true)
    setError('')

    const { data, error: fetchError } = await supabase
      .from('news')
      .select('*')
      .order('created_at', { ascending: false })

    setLoading(false)

    if (fetchError) {
      setError(fetchError.message)
      return
    }

    setNewsList(data || [])
  }

  useEffect(() => {
    fetchNews()
  }, [])

  const addNews = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Please enter news headline and description.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const { data: userData } = await supabase.auth.getUser()

    const { error: insertError } = await supabase
      .from('news')
      .insert({
        title: title.trim(),
        description: description.trim(),
        is_published: true,
        created_by: userData.user?.id
      })

    setSaving(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

    setTitle('')
    setDescription('')
    setMessage('News published successfully!')

    await fetchNews()
  }

  const deleteNews = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this news?'
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    const { error: deleteError } = await supabase
      .from('news')
      .delete()
      .eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setMessage('News deleted successfully!')
    await fetchNews()
  }

  return (
    <div className="dashboard-body update-record-page">

      <div className="page-heading">
        <div>
          <h2>Add News</h2>
          <p>Create and manage portal announcements.</p>
        </div>

        <button className="refresh-button" onClick={fetchNews}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="update-message error-message">
          {error}
        </div>
      )}

      {message && (
        <div className="update-message success-message">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      <div className="content-card update-form-card">

        <h3 className="news-form-heading">
          <Newspaper size={21} />
          Create New Announcement
        </h3>

        <div className="update-field">
          <label>News Headline</label>

          <input
            type="text"
            placeholder="Enter news headline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="update-field" style={{ marginTop: 20 }}>
          <label>News Description</label>

          <textarea
            rows={5}
            placeholder="Write news details here..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{
              width: '100%',
              padding: 14,
              borderRadius: 9,
              border: '1px solid #30415f',
              background: '#0d1930',
              color: '#fff',
              resize: 'vertical'
            }}
          />
        </div>

        <div className="update-form-actions">
          <button
            className="update-save-button"
            onClick={addNews}
            disabled={saving}
          >
            <Plus size={18} />
            {saving ? 'Publishing...' : 'Publish News'}
          </button>
        </div>

      </div>

      <div className="content-card update-form-card">

        <h3 className="news-form-heading">
          <Newspaper size={21} />
          Published News ({newsList.length})
        </h3>

        {loading ? (
          <p style={{ color: '#aab5c8' }}>Loading news...</p>
        ) : newsList.length === 0 ? (
          <p style={{ color: '#aab5c8' }}>
            No news announcements found.
          </p>
        ) : (
          <div className="news-list">

            {newsList.map((news) => (
              <div className="news-item" key={news.id}>

                <div className="news-item-content">

                  <h4>{news.title}</h4>

                  <p>{news.description}</p>

                  <div className="news-item-meta">
                    <span>
                      {new Date(news.created_at).toLocaleString()}
                    </span>

                    <span className={
                      news.is_published
                        ? 'news-published'
                        : 'news-draft'
                    }>
                      {news.is_published ? 'Published' : 'Draft'}
                    </span>
                  </div>

                </div>

                <button
                  className="news-delete-button"
                  onClick={() => deleteNews(news.id)}
                  title="Delete News"
                >
                  <Trash2 size={18} />
                </button>

              </div>
            ))}

          </div>
        )}

      </div>

    </div>
  )
}

export default AddNews