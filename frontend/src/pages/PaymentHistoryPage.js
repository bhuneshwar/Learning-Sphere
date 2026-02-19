import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import paymentService from '../services/paymentService';
import './PaymentHistoryPage.css';

const PaymentHistoryPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        const { data } = await paymentService.getPaymentHistory(page, 10);
        setPayments(data.payments);
        setTotalPages(data.pages);
      } catch (err) {
        setError('Failed to load payment history');
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, [page]);

  const getStatusBadgeClass = (status) => {
    const classes = {
      succeeded: 'status-success',
      pending: 'status-pending',
      failed: 'status-failed',
      refunded: 'status-refunded'
    };
    return classes[status] || 'status-pending';
  };

  const getStatusIcon = (status) => {
    const icons = {
      succeeded: 'fa-check-circle',
      pending: 'fa-clock',
      failed: 'fa-times-circle',
      refunded: 'fa-undo'
    };
    return icons[status] || 'fa-clock';
  };

  if (loading) {
    return (
      <div className="payment-history-page">
        <Header />
        <div className="payment-history-loading">
          <div className="payment-history-spinner"></div>
          <p>Loading payment history...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="payment-history-page">
      <Header />

      <div className="payment-history-container">
        <div className="payment-history-header">
          <h1>Payment History</h1>
          <p>All your course purchases and transactions</p>
        </div>

        {error && (
          <div className="payment-history-error">
            <i className="fas fa-exclamation-circle"></i>
            {error}
          </div>
        )}

        {!error && payments.length === 0 ? (
          <div className="payment-history-empty">
            <i className="fas fa-receipt payment-history-empty-icon"></i>
            <h3>No payments yet</h3>
            <p>Your payment history will appear here once you purchase a course.</p>
            <Link to="/courses" className="payment-history-browse-btn">
              Browse Courses
            </Link>
          </div>
        ) : (
          <>
            <div className="payment-history-table-wrapper">
              <table className="payment-history-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Instructor</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment._id} className="payment-history-row">
                      <td className="payment-history-course">
                        <div className="payment-history-course-info">
                          {payment.course?.coverImage ? (
                            <img
                              src={payment.course.coverImage}
                              alt={payment.course?.title}
                              className="payment-history-course-img"
                            />
                          ) : (
                            <div className="payment-history-course-img-placeholder">
                              <i className="fas fa-book"></i>
                            </div>
                          )}
                          <span className="payment-history-course-title">
                            {payment.course?.title || 'Unknown Course'}
                          </span>
                        </div>
                      </td>
                      <td className="payment-history-instructor">
                        {payment.instructor
                          ? `${payment.instructor.firstName} ${payment.instructor.lastName}`
                          : '-'}
                      </td>
                      <td className="payment-history-amount">
                        ${payment.amount?.toFixed(2)}
                      </td>
                      <td>
                        <span className={`payment-history-status ${getStatusBadgeClass(payment.status)}`}>
                          <i className={`fas ${getStatusIcon(payment.status)}`}></i>
                          {payment.status}
                        </span>
                      </td>
                      <td className="payment-history-date">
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

            {totalPages > 1 && (
              <div className="payment-history-pagination">
                <button
                  className="payment-history-page-btn"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <i className="fas fa-chevron-left"></i>
                  Previous
                </button>
                <span className="payment-history-page-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="payment-history-page-btn"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default PaymentHistoryPage;
