import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  XCircle,
  IndianRupee,
  Download,
  CalendarDays,
  RotateCcw,
  FileText,
  Ban
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './WithdrawalManagement.css'

type Withdrawal = {
  id: string
  member_id: string
  amount: number
  account_holder: string
  bank_name: string
  account_number: string
  ifsc_code: string
  branch_name: string | null
  status: string
  admin_note: string | null
  created_at: string
  reviewed_at: string | null
  member?: {
    user_id: string
    full_name: string
    phone: string | null
  }
}

const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(amount)

const formatDate = (date: string | null) => {
  if (!date) return 'N/A'

  return new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

const getISTDate = (date: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(date))

export default function RejectWithdrawal() {
  const [requests, setRequests] = useState<Withdrawal[]>([])
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRequests = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('withdrawal_requests')
        .select(`
          id,
          member_id,
          amount,
          account_holder,
          bank_name,
          account_number,
          ifsc_code,
          branch_name,
          status,
          admin_note,
          created_at,
          reviewed_at
        `)
        .eq('status', 'rejected')
        .order('reviewed_at', { ascending: false })

      if (error) throw error

      const memberIds = [
        ...new Set((data || []).map(item => item.member_id))
      ]

      const profileMap: Record<string, Withdrawal['member']> = {}

      if (memberIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('id,user_id,full_name,phone')
          .in('id', memberIds)

        if (profileError) throw profileError

        profiles?.forEach(profile => {
          profileMap[profile.id] = {
            user_id: profile.user_id,
            full_name: profile.full_name,
            phone: profile.phone
          }
        })
      }

      setRequests(
        (data || []).map(item => ({
          ...item,
          amount: Number(item.amount),
          member: profileMap[item.member_id]
        }))
      )
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load rejected withdrawals.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchRequests()
  }, [])

  const filteredRequests = useMemo(() => {
    const query = search.toLowerCase().trim()

    return requests.filter(request => {
      const matchesSearch =
        (request.member?.user_id || '').toLowerCase().includes(query) ||
        (request.member?.full_name || '').toLowerCase().includes(query) ||
        (request.member?.phone || '').toLowerCase().includes(query) ||
        request.bank_name.toLowerCase().includes(query) ||
        request.account_number.toLowerCase().includes(query) ||
        request.account_holder.toLowerCase().includes(query) ||
        request.ifsc_code.toLowerCase().includes(query) ||
        (request.admin_note || '').toLowerCase().includes(query)

      const reviewDate = request.reviewed_at
        ? getISTDate(request.reviewed_at)
        : ''

      return (
        matchesSearch &&
        (!fromDate || reviewDate >= fromDate) &&
        (!toDate || reviewDate <= toDate)
      )
    })
  }, [requests, search, fromDate, toDate])

  const totalAmount = useMemo(
    () => filteredRequests.reduce(
      (total, request) => total + request.amount,
      0
    ),
    [filteredRequests]
  )

  const exportCSV = () => {
    if (!filteredRequests.length) return

    const headers = [
      'Member UID',
      'Member Name',
      'Phone',
      'Amount',
      'Account Holder',
      'Bank Name',
      'Account Number',
      'IFSC',
      'Branch',
      'Request Date',
      'Rejection Date',
      'Rejection Note',
      'Status'
    ]

    const rows = filteredRequests.map(request => [
      request.member?.user_id || '',
      request.member?.full_name || '',
      request.member?.phone || '',
      request.amount,
      request.account_holder,
      request.bank_name,
      request.account_number,
      request.ifsc_code,
      request.branch_name || '',
      formatDate(request.created_at),
      formatDate(request.reviewed_at),
      request.admin_note || '',
      'REJECTED'
    ])

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `rejected-withdrawals-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const resetFilters = () => {
    setSearch('')
    setFromDate('')
    setToDate('')
  }

  return (
    <div className="withdrawal-page rejected-withdrawal-page">

      {/* Header */}
      <div className="withdrawal-header">

        <div className="withdrawal-header-left">
          <div className="withdrawal-header-icon rejected">
            <Ban size={27} />
          </div>

          <div className="withdrawal-header-text">
            <h2>Rejected Withdrawals</h2>
            <p>View all rejected member withdrawal requests.</p>
          </div>
        </div>

        <button
          className="withdrawal-refresh"
          onClick={fetchRequests}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? 'withdrawal-spin' : ''}
          />
          Refresh
        </button>

      </div>

      {/* Error */}
      {error && (
        <div className="withdrawal-error">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="withdrawal-stats">

        <div className="withdrawal-stat">
          <div className="withdrawal-stat-icon rejected">
            <XCircle size={23} />
          </div>

          <div>
            <span>Rejected Requests</span>
            <h3>{filteredRequests.length}</h3>
          </div>
        </div>

        <div className="withdrawal-stat">
          <div className="withdrawal-stat-icon amount">
            <IndianRupee size={23} />
          </div>

          <div>
            <span>Total Rejected Amount</span>
            <h3>{formatINR(totalAmount)}</h3>
          </div>
        </div>

      </div>

      {/* Filters */}
      <div className="withdrawal-filter">

        <div className="withdrawal-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search UID, name, phone, bank or rejection reason..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch('')}>
              Clear
            </button>
          )}
        </div>

        <div className="withdrawal-date">
          <CalendarDays size={16} />

          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={e => setFromDate(e.target.value)}
          />
        </div>

        <div className="withdrawal-date">
          <CalendarDays size={16} />

          <input
            type="date"
            aria-label="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        <button
          className="withdrawal-reset"
          onClick={resetFilters}
        >
          <RotateCcw size={15} />
          Reset
        </button>

      </div>

      {/* Rejected History */}
      <div className="withdrawal-table-card">

        <div className="withdrawal-table-heading">

          <div>
            <h3>Rejected Withdrawal History</h3>
            <p>All rejected withdrawal records and reasons.</p>
          </div>

          <button
            className="withdrawal-export"
            onClick={exportCSV}
            disabled={!filteredRequests.length}
          >
            <Download size={16} />
            Export CSV
          </button>

        </div>

        {loading ? (

          <div className="withdrawal-empty">
            <RefreshCw
              className="withdrawal-spin"
              size={28}
            />
            <p>Loading rejected withdrawals...</p>
          </div>

        ) : filteredRequests.length === 0 ? (

          <div className="withdrawal-empty">
            <FileText size={40} />

            <h3>
              {search || fromDate || toDate
                ? 'No Matching Records'
                : 'No Rejected Withdrawals'}
            </h3>

            <p>
              {search || fromDate || toDate
                ? 'Try changing your search or date filters.'
                : 'Rejected withdrawal records will appear here.'}
            </p>
          </div>

        ) : (

          <div className="withdrawal-table-wrapper">

            <table className="withdrawal-table">

              <thead>
                <tr>
                  <th>Member Details</th>
                  <th>Amount</th>
                  <th>Bank Details</th>
                  <th>Request Date</th>
                  <th>Rejection Date</th>
                  <th>Rejection Note</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {filteredRequests.map(request => (

                  <tr key={request.id}>

                    <td>
                      <div className="withdrawal-member">

                        <strong>
                          {request.member?.full_name || 'Unknown'}
                        </strong>

                        <span>
                          UID: {request.member?.user_id || 'N/A'}
                        </span>

                        <span>
                          {request.member?.phone || 'N/A'}
                        </span>

                      </div>
                    </td>

                    <td>
                      <strong className="withdrawal-money rejected-text">
                        {formatINR(request.amount)}
                      </strong>
                    </td>

                    <td>
                      <div className="withdrawal-bank">
                        <strong>{request.bank_name}</strong>
                        <span>{request.account_holder}</span>
                        <span>A/C: {request.account_number}</span>
                        <span>IFSC: {request.ifsc_code}</span>
                        <span>{request.branch_name || 'N/A'}</span>
                      </div>
                    </td>

                    <td>
                      {formatDate(request.created_at)}
                    </td>

                    <td>
                      {formatDate(request.reviewed_at)}
                    </td>

                    <td>
                      <span className="withdrawal-rejection-note">
                        {request.admin_note || 'No reason provided'}
                      </span>
                    </td>

                    <td>
                      <span className="withdrawal-status rejected">
                        <XCircle size={13} />
                        REJECTED
                      </span>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        <div className="withdrawal-footer">
          Showing {filteredRequests.length} rejected withdrawal records.
        </div>

      </div>

    </div>
  )
}