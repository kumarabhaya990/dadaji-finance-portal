import { useEffect, useState } from 'react'
import {
  Star,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { supabase } from '../services/supabase'

type News = {
  id: string
  title: string
  description: string
  is_published: boolean
  is_heading: boolean
  created_at: string
}

function HeadingNews() {
  const [newsList, setNewsList] = useState<News[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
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

  const toggleHeading = async (news: News) => {
    setUpdatingId(news.id)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('news')
      .update({
        is_heading: !news.is_heading
      })
      .eq('id', news.id)

    setUpdatingId(null)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setNewsList((current) =>
      current.map((item) =>
        item.id === news.id
          ? { ...item, is_heading: !news.is_heading }
          : item
      )
    )

    setMessage(
      news.is_heading
        ? 'Heading removed successfully!'
        : 'News highlighted successfully!'
    )
  }

  const headingCount = newsList.filter(
    (news) => news.is_heading && news.is_published
  ).length

  return (
    <div className="dashboard-body update-record-page">

      <div className="page-heading">
        <div>
          <h2>Heading News</h2>
          <p>Highlight important announcements on the portal.</p>
        </div>

        <button className="refresh-button" onClick={fetchNews}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="content-card heading-summary-card">
        <div className="heading-summary-icon">
          <Star size={25} />
        </div>

        <div>
          <h3>{headingCount}</h3>
          <p>Currently Highlighted News</p>
        </div>
      </div>

      {error && (
        <div className="update-message error-message">
          <AlertCircle size={18} />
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
          <Star size={21} />
          Manage Heading News
        </h3>

        {loading ? (
          <p style={{ color: '#aab5c8' }}>Loading news...</p>
        ) : newsList.length === 0 ? (
          <p style={{ color: '#aab5c8' }}>
            No news found. Publish news first from Add News.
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
                      {new Date(news.created_at).toLocaleDateString()}
                    </span>

                    <span className={
                      news.is_published
                        ? 'news-published'
                        : 'news-draft'
                    }>
                      {news.is_published ? 'Published' : 'Draft'}
                    </span>

                    {news.is_heading && (
                      <span className="heading-active-badge">
                        ★ Heading Active
                      </span>
                    )}

                  </div>

                </div>

                <button
                  className={
                    news.is_heading
                      ? 'heading-remove-button'
                      : 'heading-add-button'
                  }
                  onClick={() => toggleHeading(news)}
                  disabled={updatingId === news.id || !news.is_published}
                  title={
                    news.is_heading
                      ? 'Remove Heading'
                      : 'Make Heading'
                  }
                >
                  <Star size={17} />

                  {updatingId === news.id
                    ? 'Updating...'
                    : news.is_heading
                      ? 'Remove'
                      : 'Make Heading'}
                </button>

              </div>
            ))}

          </div>
        )}

      </div>

    </div>
  )
}

export default HeadingNews