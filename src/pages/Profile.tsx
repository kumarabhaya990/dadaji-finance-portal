import {
  User,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
  Edit
} from 'lucide-react'

import '../App.css'

function Profile() {
  return (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>My Profile</h1>
          <p>View and manage your personal information.</p>
        </div>
      </div>

      <div className="member-banner">
        <div className="member-info">
          <div className="member-icon">
            <User size={30} />
          </div>

          <div>
            <span>MEMBER PROFILE</span>
            <h2>Abhay Kumar</h2>
            <p>Member ID: DFP001</p>
          </div>
        </div>

        <div className="member-status">
          <strong>
            <i></i>
            Active Member
          </strong>
        </div>
      </div>

      <div className="section-title">
        <div>
          <h2>Personal Information</h2>
          <p>Your registered account details</p>
        </div>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-icon blue">
            <User size={22} />
          </div>
          <div className="stat-details">
            <p>Full Name</p>
            <h2>Abhay Kumar</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <Mail size={22} />
          </div>
          <div className="stat-details">
            <p>Email Address</p>
            <h2>Not Added</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <Phone size={22} />
          </div>
          <div className="stat-details">
            <p>Mobile Number</p>
            <h2>Not Added</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <MapPin size={22} />
          </div>
          <div className="stat-details">
            <p>Address</p>
            <h2>Not Added</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <CalendarDays size={22} />
          </div>
          <div className="stat-details">
            <p>Joining Date</p>
            <h2>Not Added</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <ShieldCheck size={22} />
          </div>
          <div className="stat-details">
            <p>Account Status</p>
            <h2>Active</h2>
          </div>
        </div>

      </div>

      <div className="referral-card">
        <div>
          <h2>Profile Settings</h2>
          <p>Update your personal and account information.</p>
        </div>

        <button
          className="profile-edit-button"
          onClick={() => alert('Profile editing will be added later.')}
        >
          <Edit size={16} />
          Edit Profile
        </button>
      </div>

      <div className="footer">
        © 2026 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default Profile