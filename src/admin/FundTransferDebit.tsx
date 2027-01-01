import { useState } from 'react'
import {
  Search,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  User,
  Phone,
  CreditCard,
  History,
  CheckCircle,
  AlertCircle,
  Calendar,
  RefreshCw,
  IndianRupee,
  FileText
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './FundTransferDebit.css'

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

export default function FundTransferDebit() {
  const [searchUID, setSearchUID] = useState('')
  const [member, setMember] = useState<Member | null>(null)

  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])

  const [type, setType] = useState<'credit' | 'debit'>('credit')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const formatAmount = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(value)

  const formatDate = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

  const fetchWalletData = async (memberId: string) => {
    const { data: wallet, error: walletError } = await supabase
      .from('wallet_balances')
      .select('balance')
      .eq('member_id', memberId)
      .maybeSingle()

    if (walletError) throw walletError

    const { data: history, error: historyError } = await supabase
      .from('wallet_transactions')
      .select('id, transaction_type, amount, description, created_at')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })

    if (historyError) throw historyError

    setBalance(Number(wallet?.balance || 0))
    setTransactions(history || [])
  }

  const searchMember = async () => {
    if (!searchUID.trim()) {
      setError('Please enter Member UID.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setMember(null)
    setTransactions([])
    setBalance(0)

    try {
      const { data, error: searchError } = await supabase
        .from('profiles')
        .select('id, user_id, full_name, phone')
        .eq('user_id', searchUID.trim())
        .eq('role', 'member')
        .maybeSingle()

      if (searchError) throw searchError

      if (!data) {
        setError('Member not found. Please check the UID.')
        return
      }

      setMember(data)
      await fetchWalletData(data.id)

    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to search member.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleTransaction = async () => {
    if (processing || loading) return

    if (!member) {
      setError('Please search a member first.')
      return
    }

    const numericAmount = Number(amount)

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setError('Please enter a valid amount.')
      return
    }

    if (!Number.isSafeInteger(Math.round(numericAmount * 100))) {
      setError('Invalid transaction amount.')
      return
    }

    if (type === 'debit' && numericAmount > balance) {
      setError('Insufficient wallet balance.')
      return
    }

    if (!note.trim()) {
      setError('Please enter a transaction reason.')
      return
    }

    if (note.trim().length > 250) {
      setError('Transaction reason cannot exceed 250 characters.')
      return
    }

    const confirmed = window.confirm(
      `Confirm ${type.toUpperCase()} of ${formatAmount(numericAmount)} ${
        type === 'credit' ? 'to' : 'from'
      } ${member.full_name}'s wallet?`
    )

    if (!confirmed) return

    setProcessing(true)
    setError('')
    setMessage('')

    try {
      const { error: rpcError } = await supabase.rpc(
        'admin_adjust_wallet',
        {
          p_member_id: member.id,
          p_type: type,
          p_amount: numericAmount,
          p_note: note.trim()
        }
      )

      if (rpcError) throw rpcError

      setAmount('')
      setNote('')

      await fetchWalletData(member.id)

      setMessage(
        `${formatAmount(numericAmount)} successfully ${
          type === 'credit' ? 'credited to' : 'debited from'
        } ${member.full_name}'s wallet.`
      )

    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Transaction failed.'
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleRefresh = async () => {
    if (!member || loading || processing) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      await fetchWalletData(member.id)
      setMessage('Wallet information refreshed successfully.')
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to refresh wallet.'
      )
    } finally {
      setLoading(false)
    }
  }

  const numericAmount = Number(amount) || 0

  const projectedBalance =
    type === 'credit'
      ? balance + numericAmount
      : balance - numericAmount

  const isCredit = (transactionType: string) =>
    ['credit', 'retopup'].includes(transactionType.toLowerCase())

  return (
    <div className="fund-transfer-page">

      <div className="page-header">
        <div>
          <h2>Fund Transfer / Debit</h2>
          <p>Manage member wallet credit and debit transactions.</p>
        </div>
      </div>

      {message && (
        <div className="fund-transfer-message success">
          <CheckCircle size={19} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="fund-transfer-message error">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* MEMBER SEARCH */}

      <div className="fund-transfer-card">

        <div className="fund-transfer-section-heading">
          <div className="fund-transfer-heading-icon">
            <Search size={21} />
          </div>

          <div>
            <h3>Search Member</h3>
            <p>Enter member UID to access wallet details.</p>
          </div>
        </div>

        <div className="fund-transfer-search">

          <input
            type="text"
            placeholder="Enter Member UID (e.g. DFP100004)"
            value={searchUID}
            disabled={loading || processing}
            onChange={(e) => setSearchUID(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') searchMember()
            }}
          />

          <button
            onClick={searchMember}
            disabled={loading || processing}
          >
            {loading ? (
              <RefreshCw size={17} className="fund-transfer-spin" />
            ) : (
              <Search size={17} />
            )}

            {loading ? 'Searching...' : 'Search Member'}
          </button>

        </div>
      </div>

      {member && (
        <>

          {/* MEMBER DETAILS */}

          <div className="fund-transfer-member-card">

            <div className="fund-transfer-member-icon">
              <User size={27} />
            </div>

            <div className="fund-transfer-member-info">
              <h3>{member.full_name}</h3>
              <p>Member ID: {member.user_id}</p>
              <p>
                <Phone size={13} />
                {member.phone || 'Phone not available'}
              </p>
            </div>

            <span className="fund-transfer-member-badge">
              VERIFIED MEMBER
            </span>

          </div>

          {/* WALLET BALANCE */}

          <div className="fund-transfer-balance-card">

            <div className="fund-transfer-balance-icon">
              <Wallet size={25} />
            </div>

            <div>
              <span>Current Wallet Balance</span>
              <h2>{formatAmount(balance)}</h2>
              <p>Available member wallet balance</p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading || processing}
              title="Refresh wallet"
            >
              <RefreshCw
                size={18}
                className={loading ? 'fund-transfer-spin' : ''}
              />
            </button>

          </div>

          {/* TRANSACTION FORM */}

          <div className="fund-transfer-card">

            <div className="fund-transfer-section-heading">

              <div className="fund-transfer-heading-icon">
                <CreditCard size={21} />
              </div>

              <div>
                <h3>Wallet Transaction</h3>
                <p>Select transaction type and enter amount.</p>
              </div>

            </div>

            <div className="fund-transfer-type-selector">

              <button
                className={type === 'credit' ? 'active credit' : ''}
                disabled={processing}
                onClick={() => {
                  setType('credit')
                  setError('')
                  setMessage('')
                }}
              >
                <ArrowDownToLine size={21} />

                <span>
                  <strong>Credit</strong>
                  <small>Add money to wallet</small>
                </span>
              </button>

              <button
                className={type === 'debit' ? 'active debit' : ''}
                disabled={processing}
                onClick={() => {
                  setType('debit')
                  setError('')
                  setMessage('')
                }}
              >
                <ArrowUpFromLine size={21} />

                <span>
                  <strong>Debit</strong>
                  <small>Deduct money from wallet</small>
                </span>
              </button>

            </div>

            <div className="fund-transfer-form">

              <div className="fund-transfer-field">

                <label>Transaction Amount (₹)</label>

                <div className="fund-transfer-amount-input">
                  <IndianRupee size={19} />

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Enter amount"
                    value={amount}
                    disabled={processing}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

              </div>

              <div className="fund-transfer-field">

                <label>Transaction Reason / Description</label>

                <div className="fund-transfer-note-input">
                  <FileText size={18} />

                  <input
                    type="text"
                    maxLength={250}
                    placeholder="Enter transaction reason"
                    value={note}
                    disabled={processing}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

              </div>

              {/* TRANSACTION PREVIEW */}

              <div className={`fund-transfer-preview ${type}`}>

                <div>
                  <span>Transaction Type</span>
                  <strong>
                    {type === 'credit' ? 'WALLET CREDIT' : 'WALLET DEBIT'}
                  </strong>
                </div>

                <div>
                  <span>Transaction Amount</span>
                  <strong>{formatAmount(numericAmount)}</strong>
                </div>

                <div>
                  <span>Balance After Transaction</span>
                  <strong>
                    {formatAmount(Math.max(0, projectedBalance))}
                  </strong>
                </div>

              </div>

              {type === 'debit' && numericAmount > balance && (
                <div className="fund-transfer-message error">
                  <AlertCircle size={18} />
                  Insufficient wallet balance.
                </div>
              )}

              <button
                className={`fund-transfer-submit ${type}`}
                onClick={handleTransaction}
                disabled={
                  processing ||
                  loading ||
                  !amount ||
                  numericAmount <= 0 ||
                  (type === 'debit' && numericAmount > balance)
                }
              >

                {processing ? (
                  <RefreshCw size={18} className="fund-transfer-spin" />
                ) : type === 'credit' ? (
                  <ArrowDownToLine size={18} />
                ) : (
                  <ArrowUpFromLine size={18} />
                )}

                {processing
                  ? 'Processing...'
                  : type === 'credit'
                    ? 'Confirm Credit'
                    : 'Confirm Debit'}

              </button>

            </div>

          </div>

          {/* TRANSACTION HISTORY */}

          <div className="fund-transfer-history-card">

            <div className="fund-transfer-history-heading">

              <div>
                <History size={21} />
                <h3>Transaction History</h3>
              </div>

              <span>{transactions.length} Transactions</span>

            </div>

            {transactions.length === 0 ? (

              <div className="fund-transfer-empty">
                <History size={35} />
                <h4>No Transactions Found</h4>
                <p>This member has no wallet transaction history.</p>
              </div>

            ) : (

              <div className="fund-transfer-history-list">

                {transactions.map((transaction) => {

                  const credit = isCredit(transaction.transaction_type)

                  return (
                    <div
                      className="fund-transfer-history-item"
                      key={transaction.id}
                    >

                      <div
                        className={`fund-transfer-history-icon ${
                          credit ? 'credit' : 'debit'
                        }`}
                      >
                        {credit ? (
                          <ArrowDownToLine size={21} />
                        ) : (
                          <ArrowUpFromLine size={21} />
                        )}
                      </div>

                      <div className="fund-transfer-history-details">

                        <h4>
                          {transaction.transaction_type.toUpperCase()}
                        </h4>

                        <p>
                          {transaction.description || 'Wallet transaction'}
                        </p>

                        <span>
                          <Calendar size={13} />
                          {formatDate(transaction.created_at)}
                        </span>

                      </div>

                      <div
                        className={`fund-transfer-history-amount ${
                          credit ? 'credit' : 'debit'
                        }`}
                      >

                        <strong>
                          {credit ? '+' : '-'}
                          {formatAmount(Number(transaction.amount))}
                        </strong>

                        <span>
                          {credit ? 'Credited' : 'Debited'}
                        </span>

                      </div>

                    </div>
                  )
                })}

              </div>
            )}

          </div>

        </>
      )}

    </div>
  )
}