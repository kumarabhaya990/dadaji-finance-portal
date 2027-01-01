import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  TrendingDown,

  History,
  Search,
  RefreshCw,
  Download,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle
} from 'lucide-react'


import { supabase } from '../services/supabase'
import '../App.css'
import './EWalletReport.css'

type Transaction = {
  id: string
  member_id: string
  transaction_type: string
  amount: number
  description: string | null
  created_by: string | null
  created_at: string
}

function EWalletReport() {
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const formatAmount = (amount: number) =>
    `₹${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`

  const fetchReport = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const user = authData.user

      if (!user) {
        throw new Error('Please login to view your E-Wallet report.')
      }

      const { data: balanceData, error: balanceError } = await supabase
        .from('e_wallet_balances')
        .select('balance')
        .eq('member_id', user.id)
        .maybeSingle()

      if (balanceError) throw balanceError

      setBalance(Number(balanceData?.balance || 0))

      const { data: transactionData, error: transactionError } =
        await supabase
          .from('e_wallet_transactions')
          .select(
            'id, member_id, transaction_type, amount, description, created_by, created_at'
          )
          .eq('member_id', user.id)
          .order('created_at', { ascending: false })

      if (transactionError) throw transactionError

      setTransactions(transactionData || [])
    } catch (err: unknown) {
      console.error('E-Wallet report error:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load E-Wallet report.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  // CREDIT AND DEBIT SUMMARY

  const totalCredit = useMemo(() => {
    return transactions.reduce((total, item) => {
      return item.transaction_type.toLowerCase() === 'credit'
        ? total + Number(item.amount)
        : total
    }, 0)
  }, [transactions])

  const totalDebit = useMemo(() => {
    return transactions.reduce((total, item) => {
      return item.transaction_type.toLowerCase() === 'debit'
        ? total + Number(item.amount)
        : total
    }, 0)
  }, [transactions])

  // FILTER TRANSACTIONS

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const type = item.transaction_type.toLowerCase()

      const matchesType =
        typeFilter === 'all' || type === typeFilter

      const matchesSearch =
        (item.description || '')
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        item.transaction_type
          .toLowerCase()
          .includes(search.toLowerCase())

      const transactionDate = new Date(item.created_at)

      const matchesFromDate =
        !fromDate ||
        transactionDate >= new Date(`${fromDate}T00:00:00`)

      const matchesToDate =
        !toDate ||
        transactionDate < new Date(
          new Date(`${toDate}T00:00:00`).getTime() + 86400000
        )

      return (
        matchesType &&
        matchesSearch &&
        matchesFromDate &&
        matchesToDate
      )
    })
  }, [transactions, typeFilter, search, fromDate, toDate])

  // EXPORT CSV

  const exportCSV = () => {
    if (filteredTransactions.length === 0) {
      setError('No transactions available to export.')
      return
    }

    const headers = [
      'Transaction ID',
      'Transaction Type',
      'Amount',
      'Description',
      'Date'
    ]

    const rows = filteredTransactions.map((item) => [
      item.id,
      item.transaction_type,
      Number(item.amount).toFixed(2),
      item.description || '',
      new Date(item.created_at).toLocaleString('en-IN')
    ])

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`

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
    link.download = 'E-Wallet-Report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  const clearFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setFromDate('')
    setToDate('')
  }

  return (
    <div className="dashboard-body ewallet-report-page">

      {/* HEADER */}

      <div className="welcome-section">
        <div>
          <h1>E-Wallet Report</h1>
          <p>View your wallet balance and complete transaction history.</p>
        </div>

        <button
          className="ewallet-refresh"
          onClick={fetchReport}
          disabled={loading}
        >
          <RefreshCw size={17} className={loading ? 'ewallet-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="ewallet-message">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="ewallet-stats-grid">

        <div className="ewallet-stat-card">
          <div className="ewallet-stat-icon wallet">
            <Wallet size={24} />
          </div>

          <div>
            <p>Available Balance</p>
            <h2>{formatAmount(balance)}</h2>
          </div>
        </div>

        <div className="ewallet-stat-card">
          <div className="ewallet-stat-icon credit">
            <TrendingUp size={24} />
          </div>

          <div>
            <p>Total Credit</p>
            <h2>{formatAmount(totalCredit)}</h2>
          </div>
        </div>

        <div className="ewallet-stat-card">
          <div className="ewallet-stat-icon debit">
            <TrendingDown size={24} />
          </div>

          <div>
            <p>Total Debit</p>
            <h2>{formatAmount(totalDebit)}</h2>
          </div>
        </div>

        <div className="ewallet-stat-card">
          <div className="ewallet-stat-icon transactions">
            <History size={24} />
          </div>

          <div>
            <p>Total Transactions</p>
            <h2>{transactions.length}</h2>
          </div>
        </div>

      </div>

      {/* FILTERS */}

      <div className="content-card ewallet-filter-card">

        <div className="ewallet-filter-heading">
          <h2>
            <History size={21} />
            Transaction History
          </h2>

          <button
            className="ewallet-export"
            onClick={exportCSV}
          >
            <Download size={17} />
            Export CSV
          </button>
        </div>

        <div className="ewallet-filter-grid">

          <div className="ewallet-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search description or type..."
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
          </select>

          <div className="ewallet-date-input">
            <CalendarDays size={17} />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
            />
          </div>

          <div className="ewallet-date-input">
            <CalendarDays size={17} />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
            />
          </div>

          <button
            className="ewallet-clear"
            onClick={clearFilters}
          >
            Clear
          </button>

        </div>

        {/* TRANSACTION COUNT */}

        <div className="ewallet-result-count">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </div>

        {/* TRANSACTION TABLE */}

        {loading ? (

          <div className="ewallet-empty">
            <RefreshCw size={30} className="ewallet-spin" />
            <p>Loading transactions...</p>
          </div>

        ) : filteredTransactions.length === 0 ? (

          <div className="ewallet-empty">
            <Wallet size={40} />
            <h3>No Transactions Found</h3>
            <p>Your wallet transactions will appear here.</p>
          </div>

        ) : (

          <div className="ewallet-table-wrapper">

            <table className="ewallet-table">

              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Description</th>
                  <th>Date & Time</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((item) => {
                  const isCredit =
                    item.transaction_type.toLowerCase() === 'credit'

                  return (
                    <tr key={item.id}>

                      <td>
                        <div className="ewallet-type-cell">

                          <span className={isCredit ? 'credit-icon' : 'debit-icon'}>
                            {isCredit
                              ? <ArrowDownLeft size={18} />
                              : <ArrowUpRight size={18} />}
                          </span>

                          <div>
                            <strong>
                              {item.transaction_type.toUpperCase()}
                            </strong>
                            <small>{item.id.slice(0, 8)}</small>
                          </div>

                        </div>
                      </td>

                      <td>
                        {item.description || 'Wallet transaction'}
                      </td>

                      <td>
                        {new Date(item.created_at).toLocaleString('en-IN')}
                      </td>

                      <td>
                        <strong className={isCredit ? 'credit-amount' : 'debit-amount'}>
                          {isCredit ? '+' : '-'}
                          {formatAmount(Number(item.amount))}
                        </strong>
                      </td>

                      <td>
                        <span className={`ewallet-status ${isCredit ? 'credit' : 'debit'}`}>
                          {isCredit ? 'Credit' : 'Debit'}
                        </span>
                      </td>

                    </tr>
                  )
                })}
              </tbody>

            </table>

          </div>

        )}

      </div>

      {/* FOOTER */}

      <div className="dashboard-footer">
        © 2027 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default EWalletReport