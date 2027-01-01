import {
  Wallet as WalletIcon,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  ArrowDownToLine,
  ArrowUpFromLine,
  History
} from 'lucide-react'

import '../App.css'

function Wallet() {
  return (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>My Wallet 💰</h1>
          <p>Manage your wallet balance and transactions.</p>
        </div>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div>
            <p>Total Wallet Balance</p>
            <h2>₹46,337.32</h2>
          </div>
          <WalletIcon size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Available Balance</p>
            <h2>₹36,337.32</h2>
          </div>
          <IndianRupee size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Total Credit</p>
            <h2>₹1,42,337.32</h2>
          </div>
          <TrendingUp size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Total Debit</p>
            <h2>₹96,000.00</h2>
          </div>
          <TrendingDown size={28} />
        </div>

      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Wallet Transactions</h2>
          <History size={22} />
        </div>

        <div className="empty-state">
          <WalletIcon size={42} />
          <h3>No Transactions Yet</h3>
          <p>Your wallet transaction history will appear here.</p>
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Quick Actions</h2>
        </div>

        <div className="quick-actions">

          <button className="action-btn">
            <ArrowDownToLine size={20} />
            Add Funds
          </button>

          <button className="action-btn">
            <ArrowUpFromLine size={20} />
            Withdraw Funds
          </button>

        </div>
      </div>

      <div className="dashboard-footer">
        © 2026 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default Wallet