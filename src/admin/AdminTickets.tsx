import { useEffect, useState } from 'react'
import {
  Ticket,
  Search,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  MessageCircle,
  Send,
  ArrowLeft,
  User,
  ShieldCheck,
  AlertCircle
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './AdminTickets.css'
import '../App.css'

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

type Member = {
  id: string
  full_name: string
  user_id: string
  phone: string | null
}

type SupportMessage = {
  id: string
  ticket_id: string
  sender_id: string
  sender_role: 'member' | 'admin'
  message: string
  created_at: string
}

type TicketRecord = SupportTicket & {
  member?: Member
}

function AdminTickets() {
  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [messages, setMessages] = useState<SupportMessage[]>([])

  const [selectedTicket, setSelectedTicket] =
    useState<TicketRecord | null>(null)

  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [reply, setReply] = useState('')

  const [loading, setLoading] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [updating, setUpdating] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    fetchTickets()
  }, [])

  // =====================================
  // FETCH TICKETS AND MEMBER DETAILS
  // =====================================

  const fetchTickets = async () => {
    setLoading(true)
    setError('')

    try {
      const { data: ticketData, error: ticketError } = await supabase
        .from('support_tickets')
        .select('*')
        .order('updated_at', { ascending: false })

      if (ticketError) throw ticketError

      const ticketRows = (ticketData || []) as SupportTicket[]

      const memberIds = [
        ...new Set(ticketRows.map(ticket => ticket.member_id))
      ]

      let members: Member[] = []

      if (memberIds.length > 0) {
        const { data: memberData, error: memberError } = await supabase
          .from('profiles')
          .select('id, full_name, user_id, phone')
          .in('id', memberIds)

        if (memberError) throw memberError

        members = (memberData || []) as Member[]
      }

      const records: TicketRecord[] = ticketRows.map(ticket => ({
        ...ticket,
        member: members.find(member => member.id === ticket.member_id)
      }))

      setTickets(records)

      if (selectedTicket) {
        const updatedSelected = records.find(
          ticket => ticket.id === selectedTicket.id
        )

        if (updatedSelected) {
          setSelectedTicket(updatedSelected)
        }
      }

    } catch (err: any) {
      setError(err.message || 'Unable to load support tickets.')
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // FETCH CONVERSATION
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
      setError(err.message || 'Unable to load messages.')
    } finally {
      setLoadingMessages(false)
    }
  }

  // =====================================
  // OPEN CONVERSATION
  // =====================================

  const openTicket = async (ticket: TicketRecord) => {
    setSelectedTicket(ticket)
    setReply('')
    await fetchMessages(ticket.id)
  }

  // =====================================
  // ADMIN REPLY
  // =====================================

  const sendReply = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!selectedTicket || !reply.trim()) return

    if (
      selectedTicket.status === 'resolved' ||
      selectedTicket.status === 'closed'
    ) {
      setError('This ticket is closed.')
      return
    }

    setSending(true)
    setError('')
    setSuccess('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const adminId = authData.user?.id

      if (!adminId) {
        throw new Error('Admin session not found. Please login again.')
      }

      const { error } = await supabase
        .from('support_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: adminId,
          sender_role: 'admin',
          message: reply.trim()
        })

      if (error) throw error

      setReply('')

      await fetchMessages(selectedTicket.id)
      await fetchTickets()

      setSuccess('Reply sent successfully.')

    } catch (err: any) {
      setError(err.message || 'Unable to send reply.')
    } finally {
      setSending(false)
    }
  }

  // =====================================
  // UPDATE TICKET STATUS
  // =====================================

  const updateStatus = async (status: TicketStatus) => {
    if (!selectedTicket) return

    setUpdating(true)
    setError('')
    setSuccess('')

    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status })
        .eq('id', selectedTicket.id)

      if (error) throw error

      setSelectedTicket({
        ...selectedTicket,
        status
      })

      await fetchTickets()

      setSuccess('Ticket status updated successfully.')

    } catch (err: any) {
      setError(err.message || 'Unable to update ticket status.')
    } finally {
      setUpdating(false)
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

  const statusLabel = (status: TicketStatus) => {
    switch (status) {
      case 'pending':
        return 'Pending'
      case 'in_progress':
        return 'In Progress'
      case 'resolved':
        return 'Resolved'
      case 'closed':
        return 'Closed'
    }
  }

  const statusIcon = (status: TicketStatus) => {
    switch (status) {
      case 'pending':
        return <Clock size={15} />
      case 'in_progress':
        return <RefreshCw size={15} />
      case 'resolved':
        return <CheckCircle size={15} />
      case 'closed':
        return <XCircle size={15} />
    }
  }

  const filteredTickets = tickets.filter(ticket => {
    const matchesFilter =
      filter === 'all' || ticket.status === filter

    const query = search.toLowerCase()

    const matchesSearch =
      ticket.subject.toLowerCase().includes(query) ||
      ticket.id.toLowerCase().includes(query) ||
      (ticket.member?.full_name || '').toLowerCase().includes(query) ||
      (ticket.member?.user_id || '').toLowerCase().includes(query)

    return matchesFilter && matchesSearch
  })

  const isClosed =
    selectedTicket?.status === 'resolved' ||
    selectedTicket?.status === 'closed'

  const counts = {
    all: tickets.length,
    pending: tickets.filter(t => t.status === 'pending').length,
    in_progress: tickets.filter(t => t.status === 'in_progress').length,
    resolved: tickets.filter(t => t.status === 'resolved').length,
    closed: tickets.filter(t => t.status === 'closed').length
  }

  // =====================================
  // UI
  // =====================================

  return (
    <div className="dashboard-body admin-tickets-page">

      <div className="page-heading admin-ticket-heading">
        <div>
          <h2>Ticket Management</h2>
          <p>Manage member support requests and conversations.</p>
        </div>

        <button
          className="admin-ticket-refresh"
          onClick={fetchTickets}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="admin-ticket-alert error">
          <AlertCircle size={18} />
          {error}
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {success && (
        <div className="admin-ticket-alert success">
          <CheckCircle size={18} />
          {success}
          <button onClick={() => setSuccess('')}>×</button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="admin-ticket-stats">

        <div className="admin-ticket-stat">
          <Ticket />
          <div>
            <p>Total Tickets</p>
            <h3>{counts.all}</h3>
          </div>
        </div>

        <div className="admin-ticket-stat">
          <Clock />
          <div>
            <p>Pending</p>
            <h3>{counts.pending}</h3>
          </div>
        </div>

        <div className="admin-ticket-stat">
          <RefreshCw />
          <div>
            <p>In Progress</p>
            <h3>{counts.in_progress}</h3>
          </div>
        </div>

        <div className="admin-ticket-stat">
          <CheckCircle />
          <div>
            <p>Resolved</p>
            <h3>{counts.resolved}</h3>
          </div>
        </div>

      </div>

      {!selectedTicket ? (

        <div className="content-card admin-ticket-list-card">

          <div className="admin-ticket-list-heading">
            <div>
              <h3>All Support Tickets</h3>
              <p>View and manage member support requests.</p>
            </div>
          </div>

          {/* FILTERS */}

          <div className="admin-ticket-toolbar">

            <div className="admin-ticket-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search ticket, member name or ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">All Tickets</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

          </div>

          {loading ? (

            <div className="admin-ticket-loading">
              <RefreshCw className="support-spin" />
              <p>Loading tickets...</p>
            </div>

          ) : filteredTickets.length === 0 ? (

            <div className="admin-ticket-empty">
              <Ticket size={42} />
              <h3>No Tickets Found</h3>
              <p>There are no support tickets matching your search.</p>
            </div>

          ) : (

            <div className="admin-ticket-table-wrap">

              <table className="admin-ticket-table">

                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Member</th>
                    <th>Subject</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredTickets.map(ticket => (

                    <tr key={ticket.id}>

                      <td>
                        <strong>
                          #{ticket.id.slice(0, 8).toUpperCase()}
                        </strong>
                      </td>

                      <td>
                        <div className="admin-ticket-member">
                          <strong>
                            {ticket.member?.full_name || 'Unknown Member'}
                          </strong>
                          <small>
                            {ticket.member?.user_id || ticket.member_id.slice(0, 8)}
                          </small>
                        </div>
                      </td>

                      <td>{ticket.subject}</td>

                      <td>{formatDate(ticket.created_at)}</td>

                      <td>
                        <span className={`admin-ticket-status status-${ticket.status}`}>
                          {statusIcon(ticket.status)}
                          {statusLabel(ticket.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          className="admin-ticket-view-btn"
                          onClick={() => openTicket(ticket)}
                        >
                          <MessageCircle size={15} />
                          View
                        </button>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

      ) : (

        /* CONVERSATION VIEW */

        <div className="content-card admin-ticket-conversation">

          <div className="admin-ticket-conversation-header">

            <button
              className="admin-ticket-back"
              onClick={() => {
                setSelectedTicket(null)
                setMessages([])
                setError('')
                setSuccess('')
                fetchTickets()
              }}
            >
              <ArrowLeft size={18} />
              Back to Tickets
            </button>

            <div className="admin-ticket-detail-title">
              <h3>{selectedTicket.subject}</h3>
              <p>
                Ticket #{selectedTicket.id.slice(0, 8).toUpperCase()}
              </p>
            </div>

            <span className={`admin-ticket-status status-${selectedTicket.status}`}>
              {statusIcon(selectedTicket.status)}
              {statusLabel(selectedTicket.status)}
            </span>

          </div>

          {/* MEMBER INFORMATION */}

          <div className="admin-ticket-member-info">

            <div className="admin-ticket-member-avatar">
              <User size={21} />
            </div>

            <div>
              <strong>
                {selectedTicket.member?.full_name || 'Unknown Member'}
              </strong>

              <p>
                ID: {selectedTicket.member?.user_id || selectedTicket.member_id}
                {' | '}
                Phone: {selectedTicket.member?.phone || 'Not Available'}
              </p>
            </div>

          </div>

          {/* STATUS MANAGEMENT */}

          <div className="admin-ticket-status-control">

            <label>Update Ticket Status</label>

            <select
              value={selectedTicket.status}
              disabled={updating}
              onChange={e =>
                updateStatus(e.target.value as TicketStatus)
              }
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            {updating && <span>Updating...</span>}

          </div>

          {/* CONVERSATION */}

          <div className="admin-ticket-messages">

            {loadingMessages ? (

              <div className="admin-ticket-loading">
                <RefreshCw className="support-spin" />
                <p>Loading conversation...</p>
              </div>

            ) : messages.length === 0 ? (

              <div className="admin-ticket-empty">
                <MessageCircle size={35} />
                <p>No messages found.</p>
              </div>

            ) : (

              messages.map(item => (

                <div
                  key={item.id}
                  className={`admin-ticket-message ${
                    item.sender_role === 'admin'
                      ? 'admin-message'
                      : 'member-message'
                  }`}
                >

                  <div className="admin-ticket-message-avatar">
                    {item.sender_role === 'admin'
                      ? <ShieldCheck size={17} />
                      : <User size={17} />}
                  </div>

                  <div className="admin-ticket-message-content">

                    <div className="admin-ticket-message-meta">
                      <strong>
                        {item.sender_role === 'admin'
                          ? 'Support Team'
                          : 'Member'}
                      </strong>

                      <span>{formatDate(item.created_at)}</span>
                    </div>

                    <p>{item.message}</p>

                  </div>

                </div>

              ))

            )}

          </div>

          {/* ADMIN REPLY */}

          {isClosed ? (

            <div className="admin-ticket-closed">
              <CheckCircle size={19} />
              This ticket is {selectedTicket.status}. Replies are disabled.
            </div>

          ) : (

            <form
              className="admin-ticket-reply"
              onSubmit={sendReply}
            >

              <textarea
                placeholder="Write your reply to the member..."
                rows={3}
                value={reply}
                onChange={e => setReply(e.target.value)}
                maxLength={5000}
                required
              />

              <button
                type="submit"
                disabled={sending || !reply.trim()}
              >
                {sending ? (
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

      <div className="page-footer">
        © 2027 Dadaji Finance Portal. Admin Panel.
      </div>

    </div>
  )
}

export default AdminTickets