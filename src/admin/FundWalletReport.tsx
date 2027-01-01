import { useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  Download,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Transaction = {
  id: string
  member_id: string
  transaction_type: 'retopup' | 'credit' | 'debit'
  amount: number
  description: string | null
  created_at: string
}

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string
}

export default function FundWalletReport() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [balances, setBalances] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const fetchReport = async () => {
    setLoading(true)

    const { data: transactionData, error } = await supabase
      .from('wallet_transactions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      alert(error.message)
      setLoading(false)
      return
    }

    const rows = (transactionData || []) as Transaction[]
    setTransactions(rows)

    const { data: balanceData } = await supabase
      .from('wallet_balances')
      .select('member_id, balance')

    setBalances(balanceData || [])

    const ids = [...new Set(rows.map(item => item.member_id))]

    if (ids.length > 0) {
      const { data: memberData } = await supabase
        .from('profiles')
        .select('id,user_id,full_name,phone')
        .in('id', ids)

      setMembers(memberData || [])
    } else {
      setMembers([])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchReport()
  }, [])

  const getMember = (id: string) =>
    members.find(member => member.id === id)

  const filtered = useMemo(() => {
    return transactions.filter(item => {
      const member = getMember(item.member_id)

      const searchMatch =
        !search ||
        member?.user_id?.toLowerCase().includes(search.toLowerCase()) ||
        member?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        item.description?.toLowerCase().includes(search.toLowerCase())

      const typeMatch =
        type === 'all' || item.transaction_type === type

      const date = item.created_at.slice(0, 10)

      const fromMatch = !fromDate || date >= fromDate
      const toMatch = !toDate || date <= toDate

      return searchMatch && typeMatch && fromMatch && toMatch
    })
  }, [transactions, members, search, type, fromDate, toDate])

  const totalBalance = balances.reduce(
    (sum, item) => sum + Number(item.balance || 0), 0
  )

  const totalCredit = filtered
    .filter(item => item.transaction_type === 'credit')
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const totalRetopup = filtered
    .filter(item => item.transaction_type === 'retopup')
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const totalDebit = filtered
    .filter(item => item.transaction_type === 'debit')
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const money = (amount: number) =>
    `₹${Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`

  const exportCSV = () => {
    const headers = [
      'Member ID',
      'Member Name',
      'Phone',
      'Transaction Type',
      'Amount',
      'Description',
      'Date'
    ]

    const rows = filtered.map(item => {
      const member = getMember(item.member_id)

      return [
        member?.user_id || '',
        member?.full_name || '',
        member?.phone || '',
        item.transaction_type,
        item.amount,
        item.description || '',
        new Date(item.created_at).toLocaleString()
      ]
    })

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      ).join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'fund-wallet-report.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="fund-wallet-report">

      <div className="fwr-header">
        <div>
          <h1><Wallet /> Fund Wallet Report</h1>
          <p>Member fund wallet transactions and balance report</p>
        </div>

        <button className="fwr-refresh" onClick={fetchReport}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="fwr-stats">

        <div className="fwr-stat">
          <span><Wallet /></span>
          <p>Total Wallet Balance</p>
          <h2>{money(totalBalance)}</h2>
        </div>

        <div className="fwr-stat">
          <span><TrendingUp /></span>
          <p>Total Credit</p>
          <h2>{money(totalCredit)}</h2>
        </div>

        <div className="fwr-stat">
          <span><RefreshCw /></span>
          <p>Total Retopup</p>
          <h2>{money(totalRetopup)}</h2>
        </div>

        <div className="fwr-stat">
          <span><TrendingDown /></span>
          <p>Total Debit</p>
          <h2>{money(totalDebit)}</h2>
        </div>

      </div>

      <div className="fwr-panel">

        <div className="fwr-panel-header">
          <h2>Transaction History</h2>

          <button onClick={exportCSV}>
            <Download size={17} /> Export CSV
          </button>
        </div>

        <div className="fwr-filters">

          <div className="fwr-search">
            <Search size={18} />
            <input
              placeholder="Search UID, name or description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="fwr-select">
            <Filter size={17} />
            <select
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="all">All Transactions</option>
              <option value="credit">Credit</option>
              <option value="debit">Debit</option>
              <option value="retopup">Retopup</option>
            </select>
          </div>

          <div className="fwr-date">
            <CalendarDays size={17} />
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
            />
          </div>

          <div className="fwr-date">
            <CalendarDays size={17} />
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
            />
          </div>

        </div>

        <div className="fwr-table-wrap">
          <table className="fwr-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Transaction ID</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Date & Time</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading report...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>No transactions found.</td>
                </tr>
              ) : (
                filtered.map(item => {
                  const member = getMember(item.member_id)

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{member?.full_name || 'Unknown'}</strong>
                        <small>{member?.user_id || '-'}</small>
                      </td>

                      <td>
                        <small>{item.id.slice(0, 8).toUpperCase()}</small>
                      </td>

                      <td>
                        <span className={`fwr-badge ${item.transaction_type}`}>
                          {item.transaction_type === 'credit' && <ArrowDownLeft size={14} />}
                          {item.transaction_type === 'debit' && <ArrowUpRight size={14} />}
                          {item.transaction_type === 'retopup' && <RefreshCw size={14} />}
                          {item.transaction_type.toUpperCase()}
                        </span>
                      </td>

                      <td className="fwr-amount">
                        {money(Number(item.amount))}
                      </td>

                      <td>{item.description || '-'}</td>

                      <td>
                        {new Date(item.created_at).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="fwr-footer">
          Showing {filtered.length} of {transactions.length} transactions
        </div>

      </div>
    </div>
  )
}