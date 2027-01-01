import { useState } from 'react'
import { Search, FileText, Download } from 'lucide-react'
import './App.css'

function WithdrawalReport() {
  const [search, setSearch] = useState('')

  return (
    <div className="dashboard-body">
      <div className="welcome-section">
        <div>
          <h1>Withdrawal Report</h1>
          <p>View and track your withdrawal history.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <p>Total Withdrawals</p>
            <h2>0</h2>
            <span>All transactions</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Total Amount</p>
            <h2>₹0.00</h2>
            <span>Total withdrawn</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Pending Requests</p>
            <h2>0</h2>
            <span>Awaiting approval</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Approved Requests</p>
            <h2>0</h2>
            <span>Successfully processed</span>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Withdrawal History</h2>
          <button className="action-btn">
            <Download size={15} />
            Export Report
          </button>
        </div>

        <div className="report-filters">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search transaction..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select>
            <option value="">All Status</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          <input type="date" />
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan={5} className="empty-table">
                  <FileText size={30} />
                  <p>No withdrawal records found.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="dashboard-footer">
        © 2026 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>
    </div>
  )
}

export default WithdrawalReport