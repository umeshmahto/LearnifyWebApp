import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle,
  Clock,
  CreditCard,
  X,
} from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { studentApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Debit / Credit Card' },
  { value: 'NET_BANKING', label: 'Net banking' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
];

function formatCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
    : '₹0';
}

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

export default function StudentFees() {
  const [ledger, setLedger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingItem, setPayingItem] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/fee/my-ledger');
      setLedger(response.data?.data || null);
    } catch (requestError) {
      setLedger(null);
      setError(getApiMessage(requestError, 'Unable to load your fee ledger.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  const openPayModal = (item) => {
    setPayingItem(item);
    setAmount(String(item.balanceDue || ''));
    setPaymentMethod('UPI');
    setTransactionRef('');
  };

  const handlePaySubmit = async (event) => {
    event.preventDefault();
    if (!payingItem) return;
    setSubmitting(true);
    try {
      await studentApi.post('/fee/pay', {
        enrollmentId: payingItem.enrollmentId,
        amount: Number(amount),
        paymentMethod,
        transactionRef: transactionRef.trim() || null,
      });
      setPayingItem(null);
      toast.success('Fee payment recorded and receipt issued.');
      fetchLedger();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to process this payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const enrollments = Array.isArray(ledger?.enrollments) ? ledger.enrollments : [];
  const payments = Array.isArray(ledger?.payments) ? ledger.payments : [];

  return (
    <div className="dashboard-page student-module-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> STUDENT FINANCE</div>
          <h1>Fees &amp; payments</h1>
          <p>Review your enrolled course fees, remaining balances and payment receipts.</p>
        </div>
        <Link className="button-secondary" to="/my-learning"><BookOpen size={15} /> My learning</Link>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><BookOpen size={18} /></span>
          <div><small>Total course fees</small><strong>{loading ? '—' : formatCurrency(ledger?.totalCourseFees ?? 0)}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><CheckCircle size={18} /></span>
          <div><small>Paid so far</small><strong>{loading ? '—' : formatCurrency(ledger?.totalPaid ?? 0)}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><Clock size={18} /></span>
          <div><small>Balance due</small><strong>{loading ? '—' : formatCurrency(ledger?.totalPending ?? 0)}</strong></div>
        </div>
      </div>

      {error && (
        <div className="inline-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={fetchLedger}>Retry</button>
        </div>
      )}

      {!loading && enrollments.length > 0 && (
        <section className="learning-card-grid" style={{ marginBottom: '20px' }}>
          {enrollments.map((item) => {
            const pillClass = item.feeStatus === 'PAID' ? 'completed' : item.feeStatus === 'PARTIAL' ? 'late' : 'dropped';
            const pillText = item.feeStatus === 'PAID' ? 'Paid in full' : item.feeStatus === 'PARTIAL' ? 'Partially paid' : 'Unpaid';
            return (
              <article className="learning-card" key={item.enrollmentId}>
                <div className="learning-card-top">
                  <div>
                    <span className="id-chip">{item.courseCode} · {item.enrollmentCode}</span>
                    <h3>{item.courseName}</h3>
                  </div>
                  <span className={`status-pill ${pillClass}`}><i />{pillText}</span>
                </div>
                <div className="learning-card-meta">
                  <span>Fee: {formatCurrency(item.courseFee)}</span>
                  <span>Paid: {formatCurrency(item.amountPaid)}</span>
                  <span>Balance: {formatCurrency(item.balanceDue)}</span>
                </div>
                {item.balanceDue > 0.01 && (
                  <div className="learning-card-actions">
                    <button type="button" className="learning-action-btn primary" onClick={() => openPayModal(item)}>
                      <CreditCard size={12} style={{ display: 'inline', marginRight: '5px' }} /> Pay balance ({formatCurrency(item.balanceDue)})
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Payment receipts</h2>
            <p>History of all fee payments and refunds recorded on your account.</p>
          </div>
        </div>
        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>RECEIPT NO</th>
                <th>COURSE</th>
                <th>AMOUNT</th>
                <th>METHOD</th>
                <th>REFERENCE</th>
                <th>PAID ON</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7"><div className="table-state"><span className="loading-spinner" /> Loading receipts…</div></td></tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="table-state">
                      <CreditCard size={22} />
                      <strong>No fee payments yet</strong>
                      <span>Payments recorded for your enrolled courses will appear here with receipt numbers.</span>
                    </div>
                  </td>
                </tr>
              ) : payments.map((payment) => {
                const isPaid = payment.status === 'PAID';
                return (
                  <tr key={payment.id || payment.receiptNumber}>
                    <td><span className="id-chip">{payment.receiptNumber}</span></td>
                    <td>
                      <div className="table-primary-cell">
                        <span>
                          <strong>{payment.courseName}</strong>
                          <small>{payment.courseCode}</small>
                        </span>
                      </div>
                    </td>
                    <td><strong>{formatCurrency(payment.amount)}</strong></td>
                    <td>{String(payment.paymentMethod || '').replace('_', ' ')}</td>
                    <td>{payment.transactionRef || '—'}</td>
                    <td>{formatDate(payment.paidAt)}</td>
                    <td>
                      <span className={`status-pill ${isPaid ? 'completed' : 'dropped'}`}>
                        <i />{isPaid ? 'Paid' : 'Refunded'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {payingItem && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPayingItem(null); }}>
          <form className="enterprise-modal" onSubmit={handlePaySubmit}>
            <div className="modal-heading">
              <div>
                <span className="card-kicker">FEE PAYMENT · {payingItem.courseCode}</span>
                <h2>{payingItem.courseName}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setPayingItem(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field">
                <span>Amount (₹) <small>Max {formatCurrency(payingItem.balanceDue)}</small></span>
                <input
                  required
                  type="number"
                  min="1"
                  max={payingItem.balanceDue}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <label className="form-field">
                <span>Payment method</span>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.value} value={method.value}>{method.label}</option>
                  ))}
                </select>
              </label>
              <label className="form-field full-width">
                <span>Transaction reference <small>Optional</small></span>
                <input maxLength={100} value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} placeholder="UPI / bank reference number" />
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setPayingItem(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Processing…' : 'Submit payment'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
