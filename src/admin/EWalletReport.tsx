import { useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  Download,
  CalendarDays
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Transaction = {
  id: string
  member_id: string
  transaction_type: string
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

type Balance = {
  member_id: string
  balance: number
}

export default function EWalletReport() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [balances, setBalances] = useState<Balance[]>([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const fetchReport = async () => {
    setLoading(true)

    const [transactionResult, balanceResult, memberResult] =
      await Promise.all([
        supabase
          .from('e_wallet_transactions')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('e_wallet_balances')
          .select('member_id,balance'),

        supabase
          .from('profiles')
          .select('id,user_id,full_name,phone')
          .eq('role', 'member')
      ])

    if (transactionResult.error || balanceResult.error || memberResult.error) {
      alert(
        transactionResult.error?.message ||
        balanceResult.error?.message ||
        memberResult.error?.message
      )
      setLoading(false)
      return
    }

    setTransactions(transactionResult.data || [])
    setBalances(balanceResult.data || [])
    setMembers(memberResult.data || [])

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

      const keyword = search.toLowerCase()

      const searchMatch =
        !keyword ||
        member?.user_id?.toLowerCase().includes(keyword) ||
        member?.full_name?.toLowerCase().includes(keyword) ||
        item.description?.toLowerCase().includes(keyword)

      const typeMatch =
        type === 'all' || item.transaction_type === type

      const date = item.created_at.slice(0, 10)

      return (
        searchMatch &&
        typeMatch &&
        (!fromDate || date >= fromDate) &&
        (!toDate || date <= toDate)
      )
    })
  }, [transactions, members, search, type, fromDate, toDate])

  const totalBalance = balances.reduce(
    (sum, item) => sum + Number(item.balance || 0), 0
  )

  const totalIncome = filtered
    .filter(item =>
      ['income', 'credit'].includes(item.transaction_type)
    )
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const totalWithdrawal = filtered
    .filter(item =>
      ['withdrawal', 'debit'].includes(item.transaction_type)
    )
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const money = (amount: number) =>
    `₹${amount.toLocaleString('en-IN', {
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
        new Date(item.created_at).toLocaleString('en-IN')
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
    link.download = 'e-wallet-report.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const memberBalances = members
    .map(member => ({
      ...member,
      balance: Number(
        balances.find(item => item.member_id === member.id)?.balance || 0
      )
    }))
    .filter(member =>
      !search ||
      member.user_id?.toLowerCase().includes(search.toLowerCase()) ||
      member.full_name?.toLowerCase().includes(search.toLowerCase())
    )

  return (
    <div className="ewr-page">

      <div className="ewr-header">
        <div>
          <h1><Wallet /> E Wallet Report</h1>
          <p>Member-wise E-Wallet balance and transaction report</p>
        </div>

        <button onClick={fetchReport} className="ewr-refresh">
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="ewr-stats">

        <div className="ewr-stat">
          <span><Wallet /></span>
          <p>Total E-Wallet Balance</p>
          <h2>{money(totalBalance)}</h2>
        </div>

        <div className="ewr-stat">
          <span><TrendingUp /></span>
          <p>Total Income / Credit</p>
          <h2>{money(totalIncome)}</h2>
        </div>

        <div className="ewr-stat">
          <span><TrendingDown /></span>
          <p>Total Withdrawal / Debit</p>
          <h2>{money(totalWithdrawal)}</h2>
        </div>

      </div>

      <div className="ewr-panel">
        <h2 className="ewr-section-title">Member E-Wallet Balances</h2>

        <div className="ewr-table-wrap">
          <table className="ewr-table">
            <thead>
              <tr>
                <th>Member ID</th>
                <th>Member Name</th>
                <th>Phone</th>
                <th>E-Wallet Balance</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr><td colSpan={4}>Loading...</td></tr>
              ) : memberBalances.length === 0 ? (
                <tr><td colSpan={4}>No members found.</td></tr>
              ) : (
                memberBalances.map(member => (
                  <tr key={member.id}>
                    <td>{member.user_id || '-'}</td>
                    <td>{member.full_name || '-'}</td>
                    <td>{member.phone || '-'}</td>
                    <td className="ewr-amount">
                      {money(member.balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="ewr-panel">

        <div className="ewr-panel-header">
          <h2>Transaction History</h2>

          <button onClick={exportCSV}>
            <Download size={17} /> Export CSV
          </button>
        </div>

        <div className="ewr-filters">

          <div className="ewr-search">
            <Search size={18} />
            <input
              placeholder="Search UID, name or description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            value={type}
            onChange={e => setType(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="income">Income</option>
            <option value="credit">Credit</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="debit">Debit</option>
          </select>

          <div className="ewr-date">
            <CalendarDays size={17} />
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
            />
          </div>

          <div className="ewr-date">
            <CalendarDays size={17} />
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
            />
          </div>

        </div>

        <div className="ewr-table-wrap">
          <table className="ewr-table">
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
                <tr><td colSpan={6}>Loading transactions...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6}>No transactions found.</td></tr>
              ) : (
                filtered.map(item => {
                  const member = getMember(item.member_id)

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{member?.full_name || 'Unknown'}</strong>
                        <small>{member?.user_id || '-'}</small>
                      </td>

                      <td>{item.id.slice(0, 8).toUpperCase()}</td>

                      <td>
                        <span className={`ewr-badge ${item.transaction_type}`}>
                          {item.transaction_type.toUpperCase()}
                        </span>
                      </td>

                      <td className="ewr-amount">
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

        <div className="ewr-footer">
          Showing {filtered.length} of {transactions.length} transactions
        </div>

      </div>
    </div>
  )
}