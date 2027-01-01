import {
  TrendingUp,
  Users,
  Network,
  CircleDollarSign,
  CalendarDays,
  IndianRupee,
  History
} from 'lucide-react'

import '../App.css'

function IncomeDashboard() {
  return (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>Income Dashboard 📈</h1>
          <p>Track your income and earnings overview.</p>
        </div>

        <div className="date-badge">
          <CalendarDays size={17} />
          <span>Income Overview</span>
        </div>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div>
            <p>Total Income</p>
            <h2>₹0.00</h2>
          </div>
          <IndianRupee size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Direct Income</p>
            <h2>₹0.00</h2>
          </div>
          <Users size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>ROI Income</p>
            <h2>₹0.00</h2>
          </div>
          <CircleDollarSign size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Matching Income</p>
            <h2>₹0.00</h2>
          </div>
          <Network size={28} />
        </div>

      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Income Overview</h2>
          <TrendingUp size={22} />
        </div>

        <div className="empty-state">
          <TrendingUp size={42} />
          <h3>Income Chart</h3>
          <p>Your monthly income chart will appear here.</p>
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Recent Income History</h2>
          <History size={22} />
        </div>

        <div className="empty-state">
          <History size={42} />
          <h3>No Income Records Yet</h3>
          <p>Your income history will appear here.</p>
        </div>
      </div>

      <div className="dashboard-footer">
        © 2026 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default IncomeDashboard