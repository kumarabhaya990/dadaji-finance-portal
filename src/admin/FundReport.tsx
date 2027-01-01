import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  Wallet,
  FileText,
  Calendar,
  Download,
  Filter,
  TrendingUp,
  TrendingDown
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './FundReport.css'

type Transaction = {
  id: string
  member_id: string
  transaction_type: string
  amount: number
  description: string | null
  created_at: string
  member_uid: string
  member_name: string
}

type Profile = {
  id: string
  user_id: string
  full_name: string
}

const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount)

const formatDate = (date: string) =>
  new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

const getISTDate = (date: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(date))

function FundReport() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [error, setError] = useState('')

  const fetchTransactions = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error: transactionError } = await supabase
        .from('wallet_transactions')
        .select(
          'id, member_id, transaction_type, amount, description, created_at'
        )
        .order('created_at', { ascending: false })

      if (transactionError) throw transactionError

      const records = data || []

      if (records.length === 0) {
        setTransactions([])
        return
      }

      const memberIds = [
        ...new Set(records.map((item) => item.member_id))
      ]

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, user_id, full_name')
        .in('id', memberIds)
        .eq('role', 'member')

      if (profileError) throw profileError

      const profileMap = new Map<string, Profile>(
        (profiles || []).map((profile) => [profile.id, profile])
      )

      const mappedTransactions: Transaction[] = records
        .filter((item) => profileMap.has(item.member_id))
        .map((item) => {
          const profile = profileMap.get(item.member_id)!

          return {
            id: item.id,
            member_id: item.member_id,
            transaction_type: item.transaction_type || '',
            amount: Number(item.amount) || 0,
            description: item.description,
            created_at: item.created_at,
            member_uid: profile.user_id,
            member_name: profile.full_name
          }
        })

      setTransactions(mappedTransactions)
    } catch (err: any) {
      console.error('Fund report error:', err)
      setError(err.message || 'Unable to load fund transactions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTransactions()
  }, [])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const query = search.toLowerCase().trim()
      const type = transaction.transaction_type.toLowerCase()

      const matchesSearch =
        !query ||
        transaction.member_uid.toLowerCase().includes(query) ||
        transaction.member_name.toLowerCase().includes(query) ||
        (transaction.description || '').toLowerCase().includes(query)

      const matchesType =
        typeFilter === 'all' || type === typeFilter

      const transactionDate = getISTDate(transaction.created_at)

      const matchesFromDate =
        !fromDate || transactionDate >= fromDate

      const matchesToDate =
        !toDate || transactionDate <= toDate

      return (
        matchesSearch &&
        matchesType &&
        matchesFromDate &&
        matchesToDate
      )
    })
  }, [transactions, search, typeFilter, fromDate, toDate])

  const totals = useMemo(() => {
    let credit = 0
    let debit = 0
    let retopup = 0

    filteredTransactions.forEach((transaction) => {
      const type = transaction.transaction_type.toLowerCase()

      if (type === 'credit') {
        credit += transaction.amount
      } else if (type === 'debit') {
        debit += transaction.amount
      } else if (type === 'retopup') {
        retopup += transaction.amount
      }
    })

    return {
      credit,
      debit,
      retopup,
      total: filteredTransactions.reduce(
        (sum, transaction) => sum + transaction.amount,
        0
      )
    }
  }, [filteredTransactions])

  const exportCSV = () => {
    if (filteredTransactions.length === 0) {
      alert('No transactions available to export.')
      return
    }

    const headers = [
      'Member ID',
      'Member Name',
      'Transaction Type',
      'Amount',
      'Description',
      'Date'
    ]

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const rows = filteredTransactions.map((transaction) => [
      transaction.member_uid,
      transaction.member_name,
      transaction.transaction_type,
      transaction.amount,
      transaction.description || '',
      formatDate(transaction.created_at)
    ])

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(','))
    ].join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `Fund_Report_${getISTDate(new Date().toISOString())}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const resetFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setFromDate('')
    setToDate('')
  }

  return (
    <div className="fund-report-page">
      <div className="page-header">
        <div>
          <h2>Fund Report</h2>
          <p>Monitor and export all member wallet transactions.</p>
        </div>

        <button
          className="fund-report-export"
          onClick={exportCSV}
          disabled={filteredTransactions.length === 0}
        >
          <Download size={17} />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="fund-report-error">
          {error}
        </div>
      )}

      <div className="fund-report-stats">
        <div className="fund-report-stat">
          <div className="fund-report-stat-icon total">
            <Wallet size={23} />
          </div>
          <div>
            <span>Total Transactions</span>
            <h3>{filteredTransactions.length}</h3>
          </div>
        </div>

        <div className="fund-report-stat">
          <div className="fund-report-stat-icon credit">
            <TrendingUp size={23} />
          </div>
          <div>
            <span>Total Credit</span>
            <h3>{formatINR(totals.credit)}</h3>
          </div>
        </div>

        <div className="fund-report-stat">
          <div className="fund-report-stat-icon debit">
            <TrendingDown size={23} />
          </div>
          <div>
            <span>Total Debit</span>
            <h3>{formatINR(totals.debit)}</h3>
          </div>
        </div>

        <div className="fund-report-stat">
          <div className="fund-report-stat-icon retopup">
            <FileText size={23} />
          </div>
          <div>
            <span>Total Retopup</span>
            <h3>{formatINR(totals.retopup)}</h3>
          </div>
        </div>
      </div>

      <div className="fund-report-filter-card">
        <div className="fund-report-filter-heading">
          <div>
            <Filter size={18} />
            <h3>Filter Transactions</h3>
          </div>

          <button onClick={resetFilters}>
            Clear Filters
          </button>
        </div>

        <div className="fund-report-filters">
          <div className="fund-report-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search UID, member name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
            <option value="retopup">Retopup</option>
          </select>

          <div className="fund-report-date">
            <Calendar size={16} />
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
            />
          </div>

          <div className="fund-report-date">
            <Calendar size={16} />
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
            />
          </div>
        </div>
      </div>

      <div className="fund-report-table-card">
        <div className="fund-report-table-heading">
          <div>
            <h3>Wallet Transactions</h3>
            <p>Complete transaction history of members</p>
          </div>

          <button
            onClick={fetchTransactions}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? 'fund-report-spin' : ''}
            />
            Refresh
          </button>
        </div>

        <div className="fund-report-table-wrapper">
          <table className="fund-report-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Type</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Date & Time</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="fund-report-empty">
                    Loading transactions...
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="fund-report-empty">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction) => {
                  const type = transaction.transaction_type.toLowerCase()

                  return (
                    <tr key={transaction.id}>
                      <td>
                        <div className="fund-report-member">
                          <strong>{transaction.member_name}</strong>
                          <span>{transaction.member_uid}</span>
                        </div>
                      </td>

                      <td>
                        <span className={`fund-report-type ${type}`}>
                          {transaction.transaction_type.toUpperCase()}
                        </span>
                      </td>

                      <td className="fund-report-description">
                        {transaction.description || '—'}
                      </td>

                      <td>
                        <strong className={`fund-report-amount ${type}`}>
                          {type === 'debit' ? '−' : '+'}
                          {formatINR(transaction.amount)}
                        </strong>
                      </td>

                      <td className="fund-report-date-text">
                        {formatDate(transaction.created_at)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="fund-report-footer">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </div>
      </div>
    </div>
  )
}

export default FundReport