import { useState } from 'react'
import { User, Lock, Bell, Shield, Save } from 'lucide-react'
import '../App.css'

function Settings() {
  const [name, setName] = useState('Abhay Kumar')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notifications, setNotifications] = useState(true)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    alert('Demo settings saved. Backend connection will be added later.')
  }

  return (
    <div className="dashboard-body">
      <div className="page-heading">
        <div>
          <h2>Settings</h2>
          <p>Manage your account preferences and security.</p>
        </div>
      </div>

      <div className="content-card">
        <h3><User size={19} /> Personal Information</h3>

        <form onSubmit={handleSave} className="withdrawal-form">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Mobile Number</label>
            <input
              type="tel"
              placeholder="Enter mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <button type="submit" className="primary-btn">
            <Save size={16} /> Save Changes
          </button>
        </form>
      </div>

      <div className="content-grid">
        <div className="content-card">
          <h3><Lock size={19} /> Change Password</h3>
          <p>Password management will be connected with authentication later.</p>

          <div className="form-group">
            <label>Current Password</label>
            <input type="password" placeholder="Enter current password" disabled />
          </div>

          <div className="form-group">
            <label>New Password</label>
            <input type="password" placeholder="Enter new password" disabled />
          </div>

          <button className="primary-btn" disabled>
            Update Password
          </button>
        </div>

        <div className="content-card">
          <h3><Bell size={19} /> Notifications</h3>
          <p>Manage your notification preferences.</p>

          <label className="setting-toggle">
            <span>
              <strong>Email Notifications</strong>
              <small>Receive updates about your account.</small>
            </span>

            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
          </label>
        </div>
      </div>

      <div className="content-card">
        <h3><Shield size={19} /> Account Security</h3>
        <div className="info-item">
          <Shield size={20} />
          <div>
            <strong>Account Status</strong>
            <p>Active</p>
          </div>
        </div>
        <div className="info-item">
          <Lock size={20} />
          <div>
            <strong>Security Settings</strong>
            <p>Advanced security features will be available later.</p>
          </div>
        </div>
      </div>

      <div className="page-footer">
        © 2026 Dadaji Finance Portal. All Rights Reserved.
      </div>
    </div>
  )
}

export default Settings