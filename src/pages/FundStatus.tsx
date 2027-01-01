import { useState } from 'react'
import {
  Clock,
  CheckCircle,
  XCircle,
  Search,
  FileText
} from 'lucide-react'
import '../App.css'

function FundStatus() {
  const [search, setSearch] = useState('')

  return (
    <div className="dashboard-body">
      <div className="welcome-section">
        <div>
          <h1>Fund Status</h1>
          <p>Track the status of your submitted fund requests.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <p>Total Requests</p>
            <h2>0</h2>
            <span>All submitted requests</span>
          </div>
          <FileText size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Pending Requests</p>
            <h2>0</h2>
            <span>Awaiting verification</span>
          </div>
          <Clock size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Approved Requests</p>
            <h2>0</h2>
            <span>Successfully approved</span>
          </div>
          <CheckCircle size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Rejected Requests</p>
            <h2>0</h2>
            <span>Rejected requests</span>
          </div>
          <XCircle size={25} />
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>My Fund Requests</h2>
        </div>

        <div className="report-filters">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search Request ID or Transaction ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <input type="date" />
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Transaction ID</th>
                <th>Request Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Approval Date</th>
                <th>Admin Remarks</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan={7} className="empty-table">
                  <FileText size={30} />
                  <p>No fund requests found.</p>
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

export default FundStatus