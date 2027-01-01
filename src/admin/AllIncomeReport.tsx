import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  Download,
  IndianRupee,
  FileText,
  TrendingUp,
  Clock,
  CalendarDays
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './AllIncomeReport.css'

interface IncomeRecord {
  id: string
  member_id: string
  income_type: string
  basis_amount: number
  amount: number
  status: string
  description: string | null
  created_at: string
  profiles: {
    full_name: string | null
    user_id: string | null
  } | null
}

function AllIncomeReport() {
  const [records, setRecords] = useState<IncomeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [incomeType, setIncomeType] = useState('all')
  const [status, setStatus] = useState('all')
  const [date, setDate] = useState('')

  const fetchIncome = async () => {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('income_transactions')
      .select(`
        id,
        member_id,
        income_type,
        basis_amount,
        amount,
        status,
        description,
        created_at,
        profiles (
          full_name,
          user_id
        )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
      setRecords([])
    } else {
      setRecords((data || []) as unknown as IncomeRecord[])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchIncome()
  }, [])

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const memberName = record.profiles?.full_name || ''
      const memberId = record.profiles?.user_id || ''

      const searchMatch =
        memberName.toLowerCase().includes(search.toLowerCase()) ||
        memberId.toLowerCase().includes(search.toLowerCase()) ||
        record.id.toLowerCase().includes(search.toLowerCase())

      const typeMatch =
        incomeType === 'all' || record.income_type === incomeType

      const statusMatch =
        status === 'all' || record.status === status

      const dateMatch =
        !date || record.created_at.slice(0, 10) === date

      return searchMatch && typeMatch && statusMatch && dateMatch
    })
  }, [records, search, incomeType, status, date])

  const totalIncome = filteredRecords
    .filter((record) => record.status === 'credited')
    .reduce((sum, record) => sum + Number(record.amount), 0)

  const pendingIncome = filteredRecords
    .filter((record) => record.status === 'pending')
    .reduce((sum, record) => sum + Number(record.amount), 0)

  const downloadCSV = () => {
    const headers = [
      'Member ID',
      'Member Name',
      'Income Type',
      'Investment / Matched Business',
      'Income Amount',
      'Date',
      'Status',
      'Description'
    ]

    const rows = filteredRecords.map((record) => [
      record.profiles?.user_id || '',
      record.profiles?.full_name || '',
      record.income_type,
      record.basis_amount,
      record.amount,
      new Date(record.created_at).toLocaleString('en-IN'),
      record.status,
      record.description || ''
    ])

    const csv = [
      headers,
      ...rows
    ]
      .map((row) =>
        row.map((value) =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      )
      .join('\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'all-income-report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  const formatAmount = (amount: number) =>
    Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const formatIncomeType = (type: string) => {
    if (type === 'direct') return 'Direct Income'
    if (type === 'roi') return 'ROI Income'
    if (type === 'matching') return 'Matching Income'

    return type
  }

  return (
    <div className="dashboard-body income-report-page">

      <div className="income-report-heading">
        <div>
          <h1>All Income Report</h1>
          <p>Manage and monitor all member income transactions.</p>
        </div>

        <button
          className="income-refresh-btn"
          onClick={fetchIncome}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="income-report-stats">

        <div className="income-report-stat">
          <div className="income-stat-icon">
            <FileText size={23} />
          </div>

          <div>
            <p>Total Transactions</p>
            <h2>{filteredRecords.length}</h2>
          </div>
        </div>

        <div className="income-report-stat">
          <div className="income-stat-icon">
            <IndianRupee size={23} />
          </div>

          <div>
            <p>Credited Income</p>
            <h2>₹{formatAmount(totalIncome)}</h2>
          </div>
        </div>

        <div className="income-report-stat">
          <div className="income-stat-icon">
            <Clock size={23} />
          </div>

          <div>
            <p>Pending Income</p>
            <h2>₹{formatAmount(pendingIncome)}</h2>
          </div>
        </div>

        <div className="income-report-stat">
          <div className="income-stat-icon">
            <TrendingUp size={23} />
          </div>

          <div>
            <p>Direct + ROI + Matching</p>
            <h2>3 Types</h2>
          </div>
        </div>

      </div>

      <div className="income-report-card">

        <div className="income-report-card-heading">
          <div>
            <h2>Income Transactions</h2>
            <p>Complete member income history</p>
          </div>

          <button
            className="income-download-btn"
            onClick={downloadCSV}
            disabled={filteredRecords.length === 0}
          >
            <Download size={17} />
            Export CSV
          </button>
        </div>

        <div className="income-report-filters">

          <div className="income-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search member ID, name or transaction..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={incomeType}
            onChange={(e) => setIncomeType(e.target.value)}
          >
            <option value="all">All Income Types</option>
            <option value="direct">Direct Income</option>
            <option value="roi">ROI Income</option>
            <option value="matching">Matching Income</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="credited">Credited</option>
            <option value="rejected">Rejected</option>
            <option value="reversed">Reversed</option>
          </select>

          <div className="income-date-filter">
            <CalendarDays size={17} />

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

        </div>

        {error && (
          <div className="income-error">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className="income-table-wrapper">

          <table className="income-data-table">

            <thead>
              <tr>
                <th>Member ID</th>
                <th>Member Name</th>
                <th>Income Type</th>
                <th>Investment / Business</th>
                <th>Income Amount</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={7} className="income-empty">
                    Loading income records...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="income-empty">
                    Unable to load income records.
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="income-empty">
                    No income transactions found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id}>

                    <td>
                      <strong>
                        {record.profiles?.user_id || 'N/A'}
                      </strong>
                    </td>

                    <td>
                      {record.profiles?.full_name || 'Unknown Member'}
                    </td>

                    <td>
                      <span className={`income-type-badge ${record.income_type}`}>
                        {formatIncomeType(record.income_type)}
                      </span>
                    </td>

                    <td>
                      ₹{formatAmount(Number(record.basis_amount))}
                    </td>

                    <td className="income-amount">
                      ₹{formatAmount(Number(record.amount))}
                    </td>

                    <td>
                      {new Date(record.created_at).toLocaleDateString('en-IN')}
                    </td>

                    <td>
                      <span className={`income-status-badge ${record.status}`}>
                        {record.status}
                      </span>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="income-report-footer">
          Showing {filteredRecords.length} of {records.length} transactions
        </div>

      </div>

      <div className="page-footer">
        © 2026 Dadaji Finance Portal. Admin Panel.
      </div>

    </div>
  )
}

export default AllIncomeReport