import { useEffect, useState, type FormEvent } from 'react'
import {
  Headphones,
  Mail,
  Phone,
  MessageCircle,
  Send,
  Plus,
  ArrowLeft,
  RefreshCw,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Ticket,
  User,
  ShieldCheck
} from 'lucide-react'

import { supabase } from '../services/supabase'
import '../App.css'
import './HelpSupport.css'

type TicketStatus =
  | 'pending'
  | 'in_progress'
  | 'resolved'
  | 'closed'

type SupportTicket = {
  id: string
  member_id: string
  subject: string
  status: TicketStatus
  created_at: string
  updated_at: string
}

type SupportMessage = {
  id: string
  ticket_id: string
  sender_id: string
  sender_role: 'member' | 'admin'
  message: string
  created_at: string
}

function HelpSupport() {
  const [activeTab, setActiveTab] = useState<'open' | 'tickets'>('open')

  const [userId, setUserId] = useState('')
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [selectedTicket, setSelectedTicket] =
    useState<SupportTicket | null>(null)

  const [messages, setMessages] = useState<SupportMessage[]>([])

  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [reply, setReply] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [sendingReply, setSendingReply] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // =====================================
  // INITIALIZE USER
  // =====================================

  useEffect(() => {
    initialize()
  }, [])

  const initialize = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase.auth.getUser()

      if (error) throw error

      if (!data.user) {
        throw new Error('Please login again.')
      }

      setUserId(data.user.id)

      await fetchTickets(data.user.id)
    } catch (err: any) {
      setError(err.message || 'Unable to load support center.')
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // FETCH MEMBER TICKETS
  // =====================================

  const fetchTickets = async (memberId = userId) => {
    if (!memberId) return

    const { data, error } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('member_id', memberId)
      .order('updated_at', { ascending: false })

    if (error) throw error

    setTickets((data || []) as SupportTicket[])
  }

  // =====================================
  // CREATE NEW TICKET
  // =====================================

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!userId) {
      setError('Please login again.')
      return
    }

    if (!subject.trim() || !message.trim()) {
      setError('Please enter subject and message.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      // Create ticket
      const { data: ticket, error: ticketError } = await supabase
        .from('support_tickets')
        .insert({
          member_id: userId,
          subject: subject.trim(),
          status: 'pending'
        })
        .select()
        .single()

      if (ticketError) throw ticketError

      // Insert first message
      const { error: messageError } = await supabase
        .from('support_messages')
        .insert({
          ticket_id: ticket.id,
          sender_id: userId,
          sender_role: 'member',
          message: message.trim()
        })

      if (messageError) {
        setError(
          'Ticket created, but message could not be saved. Please contact support with your ticket ID: ' +
          ticket.id
        )

        await fetchTickets()
        setActiveTab('tickets')
        return
      }

      setSubject('')
      setMessage('')

      await fetchTickets()

      setSelectedTicket(ticket as SupportTicket)
      await fetchMessages(ticket.id)

      setActiveTab('tickets')
      setSuccess('Support ticket submitted successfully!')

    } catch (err: any) {
      setError(err.message || 'Unable to create support ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  // =====================================
  // FETCH TICKET MESSAGES
  // =====================================

  const fetchMessages = async (ticketId: string) => {
    setLoadingMessages(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('support_messages')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true })

      if (error) throw error

      setMessages((data || []) as SupportMessage[])
    } catch (err: any) {
      setError(err.message || 'Unable to load conversation.')
    } finally {
      setLoadingMessages(false)
    }
  }

  // =====================================
  // OPEN TICKET CONVERSATION
  // =====================================

  const openConversation = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    setReply('')
    await fetchMessages(ticket.id)
  }

  // =====================================
  // SEND MEMBER REPLY
  // =====================================

  const handleReply = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!selectedTicket || !userId || !reply.trim()) return

    if (
      selectedTicket.status === 'resolved' ||
      selectedTicket.status === 'closed'
    ) {
      setError('This ticket is closed. Replies are disabled.')
      return
    }

    setSendingReply(true)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase
        .from('support_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: userId,
          sender_role: 'member',
          message: reply.trim()
        })

      if (error) throw error

      setReply('')

      await fetchMessages(selectedTicket.id)
      await fetchTickets()

      setSuccess('Your reply has been sent successfully.')
    } catch (err: any) {
      setError(err.message || 'Unable to send reply.')
    } finally {
      setSendingReply(false)
    }
  }

  // =====================================
  // HELPERS
  // =====================================

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusIcon = (status: TicketStatus) => {
    switch (status) {
      case 'pending':
        return <Clock size={15} />

      case 'in_progress':
        return <RefreshCw size={15} />

      case 'resolved':
        return <CheckCircle size={15} />

      case 'closed':
        return <XCircle size={15} />

      default:
        return <AlertCircle size={15} />
    }
  }

  const getStatusLabel = (status: TicketStatus) => {
    switch (status) {
      case 'pending':
        return 'Pending'

      case 'in_progress':
        return 'In Progress'

      case 'resolved':
        return 'Resolved'

      case 'closed':
        return 'Closed'

      default:
        return status
    }
  }

  const isTicketClosed =
    selectedTicket?.status === 'resolved' ||
    selectedTicket?.status === 'closed'

  const pendingCount = tickets.filter(
    ticket =>
      ticket.status === 'pending' ||
      ticket.status === 'in_progress'
  ).length

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <div className="dashboard-body support-page">
        <div className="support-loading">
          <RefreshCw className="support-spin" size={28} />
          <p>Loading Support Center...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-body support-page">

      {/* HEADER */}

      <div className="page-heading support-heading">
        <div>
          <h2>Help & Support</h2>
          <p>Need assistance? We are here to help you.</p>
        </div>

        <button
          className="support-refresh-btn"
          onClick={() => {
            fetchTickets()
            if (selectedTicket) {
              fetchMessages(selectedTicket.id)
            }
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="support-alert support-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {success && (
        <div className="support-alert support-success">
          <CheckCircle size={18} />
          <span>{success}</span>
          <button onClick={() => setSuccess('')}>×</button>
        </div>
      )}

      {/* STATS */}

      <div className="stats-grid support-stats">

        <div className="stat-card">
          <div className="stat-icon">
            <Headphones />
          </div>

          <div>
            <p>Support Center</p>
            <h3>24/7</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Ticket />
          </div>

          <div>
            <p>Total Tickets</p>
            <h3>{tickets.length}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock />
          </div>

          <div>
            <p>Active Tickets</p>
            <h3>{pendingCount}</h3>
          </div>
        </div>

      </div>

      {/* TABS */}

      <div className="support-tabs">

        <button
          className={activeTab === 'open' ? 'active' : ''}
          onClick={() => {
            setActiveTab('open')
            setSelectedTicket(null)
            setError('')
            setSuccess('')
          }}
        >
          <Plus size={17} />
          Open Ticket
        </button>

        <button
          className={activeTab === 'tickets' ? 'active' : ''}
          onClick={() => {
            setActiveTab('tickets')
            setSelectedTicket(null)
            setError('')
            setSuccess('')
            fetchTickets()
          }}
        >
          <Ticket size={17} />
          My Support Tickets
          {tickets.length > 0 && (
            <span className="support-tab-count">
              {tickets.length}
            </span>
          )}
        </button>

      </div>

      {/* OPEN TICKET */}

      {activeTab === 'open' && (

        <div className="support-content-grid">

          <div className="content-card support-form-card">

            <div className="support-card-heading">
              <div className="support-heading-icon">
                <MessageCircle size={21} />
              </div>

              <div>
                <h3>Open New Ticket</h3>
                <p>Describe your issue and our team will assist you.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="support-form">

              <div className="form-group">
                <label>Subject</label>

                <input
                  type="text"
                  placeholder="Enter your issue subject"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  maxLength={150}
                  required
                />
              </div>

              <div className="form-group">
                <label>Message</label>

                <textarea
                  placeholder="Describe your issue in detail..."
                  rows={7}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  maxLength={5000}
                  required
                />

                <small>{message.length}/5000 characters</small>
              </div>

              <button
                type="submit"
                className="primary-btn support-submit-btn"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <RefreshCw size={17} className="support-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Submit Ticket
                  </>
                )}
              </button>

            </form>
          </div>

          <div className="content-card support-info-card">

            <h3>Contact Information</h3>

            <div className="support-info-item">
              <Mail size={20} />

              <div>
                <strong>Email Support</strong>
                <p>Contact administrator for assistance.</p>
              </div>
            </div>

            <div className="support-info-item">
              <Phone size={20} />

              <div>
                <strong>Phone Support</strong>
                <p>Contact details not configured.</p>
              </div>
            </div>

            <div className="support-info-item">
              <Headphones size={20} />

              <div>
                <strong>Support Availability</strong>
                <p>Submit a ticket anytime.</p>
              </div>
            </div>

            <div className="support-tip">
              <ShieldCheck size={20} />
              <p>
                Your support conversations are private and
                visible only to you and the support team.
              </p>
            </div>

          </div>

        </div>
      )}

      {/* MY SUPPORT TICKETS */}

      {activeTab === 'tickets' && (

        <div className="support-ticket-layout">

          {!selectedTicket ? (

            <div className="content-card support-ticket-list-card">

              <div className="support-list-header">
                <div>
                  <h3>My Support Tickets</h3>
                  <p>View and track your support requests.</p>
                </div>

                <button
                  className="support-new-ticket-btn"
                  onClick={() => setActiveTab('open')}
                >
                  <Plus size={16} />
                  New Ticket
                </button>
              </div>

              {tickets.length === 0 ? (

                <div className="support-empty">
                  <Ticket size={45} />
                  <h3>No Tickets Found</h3>
                  <p>You haven't submitted any support tickets yet.</p>

                  <button
                    className="primary-btn"
                    onClick={() => setActiveTab('open')}
                  >
                    <Plus size={17} />
                    Open Your First Ticket
                  </button>
                </div>

              ) : (

                <div className="support-ticket-list">

                  {tickets.map(ticket => (

                    <button
                      key={ticket.id}
                      className="support-ticket-item"
                      onClick={() => openConversation(ticket)}
                    >

                      <div className="support-ticket-icon">
                        <MessageCircle size={21} />
                      </div>

                      <div className="support-ticket-details">
                        <strong>{ticket.subject}</strong>

                        <span>
                          Ticket #{ticket.id.slice(0, 8).toUpperCase()}
                        </span>

                        <small>
                          Last Updated: {formatDate(ticket.updated_at)}
                        </small>
                      </div>

                      <div className="support-ticket-right">

                        <span className={`support-status status-${ticket.status}`}>
                          {getStatusIcon(ticket.status)}
                          {getStatusLabel(ticket.status)}
                        </span>

                        <span className="support-ticket-date">
                          {formatDate(ticket.created_at)}
                        </span>

                      </div>

                    </button>

                  ))}

                </div>

              )}

            </div>

          ) : (

            <div className="content-card support-conversation-card">

              <div className="support-conversation-header">

                <button
                  className="support-back-btn"
                  onClick={() => {
                    setSelectedTicket(null)
                    fetchTickets()
                  }}
                >
                  <ArrowLeft size={18} />
                </button>

                <div className="support-conversation-title">
                  <h3>{selectedTicket.subject}</h3>

                  <p>
                    Ticket #{selectedTicket.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                <span className={`support-status status-${selectedTicket.status}`}>
                  {getStatusIcon(selectedTicket.status)}
                  {getStatusLabel(selectedTicket.status)}
                </span>

              </div>

              <div className="support-conversation-body">

                {loadingMessages ? (

                  <div className="support-loading">
                    <RefreshCw className="support-spin" size={25} />
                    <p>Loading conversation...</p>
                  </div>

                ) : messages.length === 0 ? (

                  <div className="support-empty">
                    <MessageCircle size={35} />
                    <p>No messages found.</p>
                  </div>

                ) : (

                  messages.map(item => (

                    <div
                      key={item.id}
                      className={`support-message ${
                        item.sender_role === 'member'
                          ? 'support-message-member'
                          : 'support-message-admin'
                      }`}
                    >

                      <div className="support-message-avatar">
                        {item.sender_role === 'member'
                          ? <User size={17} />
                          : <ShieldCheck size={17} />}
                      </div>

                      <div className="support-message-content">

                        <div className="support-message-meta">
                          <strong>
                            {item.sender_role === 'member'
                              ? 'You'
                              : 'Support Team'}
                          </strong>

                          <span>{formatDate(item.created_at)}</span>
                        </div>

                        <p>{item.message}</p>

                      </div>

                    </div>

                  ))

                )}

              </div>

              {isTicketClosed ? (

                <div className="support-closed-message">
                  <CheckCircle size={18} />
                  This ticket is {selectedTicket.status}.
                  Replies are disabled.
                </div>

              ) : (

                <form
                  onSubmit={handleReply}
                  className="support-reply-form"
                >

                  <textarea
                    placeholder="Write your reply..."
                    rows={3}
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    maxLength={5000}
                    required
                  />

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={sendingReply || !reply.trim()}
                  >
                    {sendingReply ? (
                      <>
                        <RefreshCw size={16} className="support-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        Send Reply
                      </>
                    )}
                  </button>

                </form>

              )}

            </div>

          )}

        </div>
      )}

      {/* FOOTER */}

      <div className="page-footer">
        © 2027 Dadaji Finance Portal. All Rights Reserved.
      </div>

    </div>
  )
}

export default HelpSupport