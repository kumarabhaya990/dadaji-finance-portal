import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  Wallet,
  Users,
  Headphones,
  ArrowDownToLine,
  X,
  RefreshCw
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './AdminNotifications.css'

type Notification = {
  id: string
  title: string
  message: string
  notification_type: string
  reference_table: string | null
  reference_id: string | null
  is_read: boolean
  created_at: string
}

type Props = {
  onNavigate: (page: string) => void
}

function AdminNotifications({ onNavigate }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)

  const dropdownRef = useRef<HTMLDivElement>(null)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('admin_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      const rows = (data || []) as Notification[]

      setNotifications(rows)
      setUnreadCount(rows.filter(item => !item.is_read).length)
    } catch (error) {
      console.error('Notification loading error:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()

    const interval = window.setInterval(() => {
      fetchNotifications()
    }, 30000)

    return () => window.clearInterval(interval)
  }, [fetchNotifications])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  const getTargetPage = (notification: Notification) => {
    switch (notification.notification_type) {
      case 'registration':
        return 'All Members'

      case 'fund_request':
        return 'New Request'

      case 'withdrawal':
        return 'Pending'

      case 'support_ticket':
        return 'Ticket Manage'

      default:
        return null
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'registration':
        return <Users size={18} />

      case 'fund_request':
        return <Wallet size={18} />

      case 'withdrawal':
        return <ArrowDownToLine size={18} />

      case 'support_ticket':
        return <Headphones size={18} />

      default:
        return <Bell size={18} />
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const markAsRead = async (id: string) => {
    setUpdating(id)

    try {
      const { error } = await supabase
        .from('admin_notifications')
        .update({ is_read: true })
        .eq('id', id)

      if (error) throw error

      setNotifications(current =>
        current.map(item =>
          item.id === id ? { ...item, is_read: true } : item
        )
      )

      setUnreadCount(current => Math.max(0, current - 1))
    } catch (error) {
      console.error('Mark as read error:', error)
      window.alert('Unable to update notification.')
    } finally {
      setUpdating(null)
    }
  }

  const markAllAsRead = async () => {
    if (unreadCount === 0) return

    setUpdating('all')

    try {
      const { error } = await supabase
        .from('admin_notifications')
        .update({ is_read: true })
        .eq('is_read', false)

      if (error) throw error

      setNotifications(current =>
        current.map(item => ({ ...item, is_read: true }))
      )

      setUnreadCount(0)
    } catch (error) {
      console.error('Mark all as read error:', error)
      window.alert('Unable to update notifications.')
    } finally {
      setUpdating(null)
    }
  }

  const handleNotificationClick = async (item: Notification) => {
    if (!item.is_read) {
      await markAsRead(item.id)
    }

    const targetPage = getTargetPage(item)

    if (targetPage) {
      onNavigate(targetPage)
      setIsOpen(false)
    }
  }

  return (
    <div className="admin-notifications" ref={dropdownRef}>

      <button
        className="notification-button"
        type="button"
        title="Notifications"
        onClick={() => setIsOpen(current => !current)}
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">

          <div className="notification-header">
            <div>
              <h3>Notifications</h3>
              <p>
                {unreadCount} unread notification
                {unreadCount !== 1 ? 's' : ''}
              </p>
            </div>

            <button
              className="notification-close"
              onClick={() => setIsOpen(false)}
              title="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="notification-actions">

            <button
              onClick={fetchNotifications}
              disabled={loading}
            >
              <RefreshCw size={14} />
              Refresh
            </button>

            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || updating === 'all'}
            >
              <CheckCheck size={14} />
              Mark all as read
            </button>

          </div>

          <div className="notification-list">

            {loading && notifications.length === 0 ? (
              <div className="notification-empty">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <Bell size={30} />
                <h4>No notifications</h4>
                <p>You're all caught up!</p>
              </div>
            ) : (
              notifications.map(item => (
                <div
                  key={item.id}
                  className={`notification-item ${
                    !item.is_read ? 'unread' : ''
                  }`}
                  onClick={() => handleNotificationClick(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      handleNotificationClick(item)
                    }
                  }}
                >

                  <div className="notification-icon">
                    {getIcon(item.notification_type)}
                  </div>

                  <div className="notification-content">
                    <h4>{item.title}</h4>

                    <p>{item.message}</p>

                    <span>{formatDate(item.created_at)}</span>
                  </div>

                  {!item.is_read && (
                    <button
                      className="notification-read-button"
                      title="Mark as read"
                      disabled={updating === item.id}
                      onClick={event => {
                        event.stopPropagation()
                        markAsRead(item.id)
                      }}
                    >
                      <Check size={16} />
                    </button>
                  )}

                </div>
              ))
            )}

          </div>

          <div className="notification-footer">
            Showing latest 50 notifications
          </div>

        </div>
      )}

    </div>
  )
}

export default AdminNotifications