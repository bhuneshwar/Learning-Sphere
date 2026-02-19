import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import paymentService from '../services/paymentService';
import './InstructorRevenuePage.css';

const InstructorRevenuePage = () => {
  const [revenueData, setRevenueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchRevenue = async () => {
      try {
        const { data } = await paymentService.getInstructorRevenue();
        setRevenueData(data);
      } catch (err) {
        setError('Failed to load revenue data');
      } finally {
        setLoading(false);
      }
    };
    fetchRevenue();
  }, []);

  if (loading) {
    return (
      <div className="revenue-page">
        <Header />
        <div className="revenue-loading">
          <div className="revenue-spinner"></div>
          <p>Loading revenue data...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="revenue-page">
        <Header />
        <div className="revenue-error-container">
          <i className="fas fa-exclamation-triangle revenue-error-icon"></i>
          <h3>Error loading revenue data</h3>
          <p>{error}</p>
        </div>
        <Footer />
      </div>
    );
  }

  const monthlyRevenueEntries = revenueData?.revenueByMonth
    ? Object.entries(revenueData.revenueByMonth).slice(-6)
    : [];

  return (
    <div className="revenue-page">
      <Header />

      <div className="revenue-container">
        <div className="revenue-header">
          <h1>Revenue Dashboard</h1>
          <p>Track your earnings and course sales performance</p>
        </div>

        <div className="revenue-stats-grid">
          <div className="revenue-stat-card revenue-stat-primary">
            <div className="revenue-stat-icon">
              <i className="fas fa-dollar-sign"></i>
            </div>
            <div className="revenue-stat-content">
              <span className="revenue-stat-label">Total Revenue</span>
              <span className="revenue-stat-value">
                ${revenueData?.totalRevenue?.toFixed(2) || '0.00'}
              </span>
              <span className="revenue-stat-note">After platform fee</span>
            </div>
          </div>

          <div className="revenue-stat-card">
            <div className="revenue-stat-icon">
              <i className="fas fa-shopping-cart"></i>
            </div>
            <div className="revenue-stat-content">
              <span className="revenue-stat-label">Total Sales</span>
              <span className="revenue-stat-value">{revenueData?.totalSales || 0}</span>
              <span className="revenue-stat-note">Completed transactions</span>
            </div>
          </div>

          <div className="revenue-stat-card">
            <div className="revenue-stat-icon">
              <i className="fas fa-percentage"></i>
            </div>
            <div className="revenue-stat-content">
              <span className="revenue-stat-label">Your Cut</span>
              <span className="revenue-stat-value">
                {100 - (revenueData?.platformFeePercent || 30)}%
              </span>
              <span className="revenue-stat-note">
                Platform keeps {revenueData?.platformFeePercent || 30}%
              </span>
            </div>
          </div>

          <div className="revenue-stat-card">
            <div className="revenue-stat-icon">
              <i className="fas fa-book-open"></i>
            </div>
            <div className="revenue-stat-content">
              <span className="revenue-stat-label">Courses Sold</span>
              <span className="revenue-stat-value">
                {revenueData?.revenueByCourse?.length || 0}
              </span>
              <span className="revenue-stat-note">With at least one sale</span>
            </div>
          </div>
        </div>

        <div className="revenue-tabs">
          <button
            className={`revenue-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <i className="fas fa-chart-line"></i>
            Monthly Overview
          </button>
          <button
            className={`revenue-tab ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            <i className="fas fa-book"></i>
            By Course
          </button>
          <button
            className={`revenue-tab ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            <i className="fas fa-list"></i>
            Recent Transactions
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="revenue-tab-content">
            {monthlyRevenueEntries.length > 0 ? (
              <div className="revenue-monthly-table-wrapper">
                <table className="revenue-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Sales</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRevenueEntries.map(([month, data]) => (
                      <tr key={month} className="revenue-table-row">
                        <td className="revenue-month">{month}</td>
                        <td className="revenue-sales">{data.sales}</td>
                        <td className="revenue-amount">
                          ${data.revenue.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="revenue-empty">
                <i className="fas fa-chart-bar revenue-empty-icon"></i>
                <p>No monthly data available yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="revenue-tab-content">
            {revenueData?.revenueByCourse?.length > 0 ? (
              <div className="revenue-courses-grid">
                {revenueData.revenueByCourse.map((item) => (
                  <div key={item.course._id} className="revenue-course-card">
                    <div className="revenue-course-info">
                      <h4 className="revenue-course-title">{item.course.title}</h4>
                      <span className="revenue-course-price">
                        ${item.course.price} per sale
                      </span>
                    </div>
                    <div className="revenue-course-stats">
                      <div className="revenue-course-stat">
                        <span className="revenue-course-stat-label">Sales</span>
                        <span className="revenue-course-stat-value">{item.sales}</span>
                      </div>
                      <div className="revenue-course-stat">
                        <span className="revenue-course-stat-label">Revenue</span>
                        <span className="revenue-course-stat-value revenue-highlight">
                          ${item.revenue.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="revenue-empty">
                <i className="fas fa-book revenue-empty-icon"></i>
                <p>No course revenue data yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="revenue-tab-content">
            {revenueData?.recentPayments?.length > 0 ? (
              <div className="revenue-transactions-wrapper">
                <table className="revenue-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course</th>
                      <th>Your Revenue</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenueData.recentPayments.map((payment) => (
                      <tr key={payment._id} className="revenue-table-row">
                        <td className="revenue-student">
                          {payment.user
                            ? `${payment.user.firstName} ${payment.user.lastName}`
                            : 'Unknown'}
                        </td>
                        <td className="revenue-course-name">
                          {payment.course?.title || 'Unknown Course'}
                        </td>
                        <td className="revenue-amount">
                          ${payment.instructorRevenue?.toFixed(2)}
                        </td>
                        <td className="revenue-date">
                          {new Date(payment.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="revenue-empty">
                <i className="fas fa-receipt revenue-empty-icon"></i>
                <p>No transactions yet</p>
              </div>
            )}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default InstructorRevenuePage;
