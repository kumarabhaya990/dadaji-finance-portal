import {
  FileText,
  Search,
  CalendarDays,
  Download,
  TrendingUp
} from 'lucide-react'

import '../App.css'

function IncomeReport() {
  return (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>Income Report 📊</h1>
          <p>View and track your complete income history.</p>
        </div>

        <div className="date-badge">
          <CalendarDays size={17} />
          <span>Income Records</span>
        </div>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div>
            <p>Total Transactions</p>
            <h2>0</h2>
          </div>
          <FileText size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Total Income</p>
            <h2>₹0.00</h2>
          </div>
          <TrendingUp size={28} />
        </div>

      </div>

      <div className="content-card">

        <div className="section-heading">
          <h2>Income History</h2>
          <Download size={22} />
        </div>

        <div className="report-filters">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search transaction..."
            />
          </div>

          <select defaultValue="all">
            <option value="all">All Income Types</option>
            <option value="direct">Direct Income</option>
            <option value="roi">ROI Income</option>
            <option value="matching">Matching Income</option>
          </select>

          <input type="date" />
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Income Type</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan={5} className="empty-table">
                  No income records found.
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

export default IncomeReport