import { useState } from 'react'
import {
  Search,
  Wallet,
  RefreshCw,
  IndianRupee,
  CheckCircle,
  AlertCircle,
  History,
  ArrowDownLeft,
  CalendarDays,
  User
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string | null
}

type Transaction = {
  id: string
  transaction_type: string
  amount: number
  description: string | null
  created_at: string
}

function IDRetopup() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [history, setHistory] = useState<Transaction[]>([])

  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('Admin ID Retopup')

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fetchHistory = async (memberId: string) => {
    const { data, error: historyError } = await supabase
      .from('wallet_transactions')
      .select('id, transaction_type, amount, description, created_at')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })

    if (historyError) {
      setError(historyError.message)
      return
    }

    setHistory(data || [])
  }

  const searchMember = async () => {
    if (!searchId.trim()) {
      setError('Please enter Member ID.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setMember(null)
    setHistory([])

    const { data, error: searchError } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, phone')
      .eq('user_id', searchId.trim().toUpperCase())
      .eq('role', 'member')
      .maybeSingle()

    if (searchError || !data) {
      setLoading(false)
      setError(searchError?.message || 'Member not found.')
      return
    }

    setMember(data)

    await fetchHistory(data.id)

    setLoading(false)
  }

  const handleRetopup = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!member) return

    const retopupAmount = Number(amount)

    if (!Number.isFinite(retopupAmount) || retopupAmount <= 0) {
      setError('Please enter a valid amount greater than zero.')
      return
    }

    if (retopupAmount > 10000000) {
      setError('Maximum retopup amount is ₹1,00,00,000.')
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to credit ₹${retopupAmount.toLocaleString('en-IN')} to ${member.full_name}'s wallet?`
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setMessage('')

    const { error: retopupError } = await supabase.rpc(
      'admin_retopup_member',
      {
        p_member_id: member.id,
        p_amount: retopupAmount,
        p_note: note.trim() || 'Admin ID Retopup'
      }
    )

    if (retopupError) {
      setSaving(false)
      setError(retopupError.message)
      return
    }

    setAmount('')

    setMessage(
      `₹${retopupAmount.toLocaleString('en-IN')} successfully credited to member wallet!`
    )

    await fetchHistory(member.id)

    setSaving(false)
  }

  return (
    <div className="dashboard-body update-record-page">

      <div className="page-heading">
        <div>
          <h2>ID Retopup</h2>
          <p>Credit funds directly to member wallet.</p>
        </div>

        <button
          className="refresh-button"
          onClick={searchMember}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* SEARCH MEMBER */}

      <div className="content-card update-search-card">

        <h3 className="news-form-heading">
          <Search size={20} />
          Search Member
        </h3>

        <div className="update-search-row">

          <input
            type="text"
            placeholder="Enter Member ID (e.g. DFP100004)"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />

          <button
            className="update-search-button"
            onClick={searchMember}
            disabled={loading}
          >
            <Search size={17} />
            {loading ? 'Searching...' : 'Search'}
          </button>

        </div>
      </div>

      {/* MESSAGES */}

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

      {member && (
        <>

          {/* ADD WALLET BALANCE */}

          <div className="content-card update-form-card">

            <h3 className="news-form-heading">
              <IndianRupee size={21} />
              Add Wallet Balance
            </h3>

            <form onSubmit={handleRetopup}>

              <div className="update-form-grid">

                <div className="update-field">
                  <label>Retopup Amount (₹) *</label>

                  <input
                    type="number"
                    min="0.01"
                    max="10000000"
                    step="0.01"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <div className="update-field">
                  <label>Transaction Note</label>

                  <input
                    type="text"
                    placeholder="Enter transaction note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

              </div>

              <div className="retopup-info-box">
                <Wallet size={20} />

                <p>
                  The exact amount entered by admin will be credited
                  to the member's wallet.
                </p>
              </div>

              <button
                type="submit"
                className="retopup-submit-button"
                disabled={saving || !amount}
              >
                <IndianRupee size={18} />

                {saving
                  ? 'Processing...'
                  : 'Confirm ID Retopup'}
              </button>

            </form>

          </div>

          {/* TRANSACTION HISTORY */}

          <div className="content-card retopup-history-card">

            <div className="retopup-history-heading">
              <div>
                <History size={22} />
                <h3>Transaction History</h3>
              </div>

              <span>{history.length} Transactions</span>
            </div>

            {history.length === 0 ? (

              <div className="retopup-empty-history">
                <History size={35} />
                <h4>No Transaction History</h4>
                <p>
                  No wallet transactions found for this member.
                </p>
              </div>

            ) : (

              <div className="retopup-history-list">

                {history.map((transaction) => (

                  <div
                    className="retopup-history-item"
                    key={transaction.id}
                  >

                    <div className="retopup-history-icon">
                      <ArrowDownLeft size={21} />
                    </div>

                    <div className="retopup-history-details">

                      <h4>
                        {transaction.transaction_type.toUpperCase()}
                      </h4>

                      <p>
                        {transaction.description || 'Wallet Transaction'}
                      </p>

                      <span>
                        <User size={13} />
                        Member UID: {member.user_id}
                      </span>

                      <span>
                        <CalendarDays size={13} />

                        {new Date(
                          transaction.created_at
                        ).toLocaleString('en-IN')}
                      </span>

                    </div>

                    <div className="retopup-history-amount">
                      <strong>
                        +₹{Number(transaction.amount).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </strong>

                      <span>Credited</span>
                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        </>
      )}

    </div>
  )
}

export default IDRetopup