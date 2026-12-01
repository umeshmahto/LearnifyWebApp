import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { studentApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;
const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'NET_BANKING', label: 'Net banking' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CASH', label: 'Cash' },
];

const emptyForm = {
  enrollmentId: '',
  amount: '',
  paymentMethod: 'UPI',
  transactionRef: '',
  remarks: '',
};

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

export default function AdminFees() {
  const [payments, setPayments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalCollected, setTotalCollected] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [refundingPayment, setRefundingPayment] = useState(null);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/fee/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      const list = response.data?.data;
      setPayments(Array.isArray(list) ? list : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
      setTotalCollected(Number(response.data?.totalCollected ?? 0));
      setTotalPending(Number(response.data?.totalPendingFees ?? 0));
    } catch (requestError) {
      setPayments([]);
      setTotalItems(0);
      setPageCount(0);
      setError(getApiMessage(requestError, 'Fee payment records could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    let active = true;
    studentApi.get('/enrollment/get-list', { params: { offset: 0, limit: 100 } })
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response.data?.data) ? response.data.data : [];
        setEnrollments(list.filter((item) => item.status !== 'DROPPED'));
      })
      .catch(() => {
        // Keep fee register functional even if enrollment preload fails.
      });
    return () => { active = false; };
  }, []);

  const handleRecordPayment = async (event) => {
    event.preventDefault();
    if (!form.enrollmentId) {
      setFormError('Please select a student enrolment.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await studentApi.post('/fee/record', {
        enrollmentId: Number(form.enrollmentId),
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        transactionRef: form.transactionRef.trim() || null,
        remarks: form.remarks.trim() || null,
      });
      setForm(emptyForm);
      setShowRecordForm(false);
      toast.success('Fee payment recorded successfully.');
      fetchPayments();
    } catch (requestError) {
      setFormError(getApiMessage(requestError, 'Unable to record this payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefund = async (event) => {
    event.preventDefault();
    if (!refundingPayment) return;
    setSubmitting(true);
    try {
      await studentApi.patch(`/fee/refund/${refundingPayment.id}`, {
        reason: refundReason.trim() || null,
      });
      setRefundingPayment(null);
      setRefundReason('');
      toast.success('Payment marked as refunded.');
      fetchPayments();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to refund payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> FINANCE &amp; FEE LEDGER</div>
          <h1>Fees &amp; payments</h1>
          <p>Record student fee payments, generate receipts and monitor pending course balances.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            setShowRecordForm((value) => !value);
            setFormError('');
          }}
        >
          <Plus size={17} /> Record payment
        </button>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon green"><CheckCircle size={18} /></span>
          <div><small>Total collected</small><strong>{loading ? '—' : formatCurrency(totalCollected)}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><Clock size={18} /></span>
          <div><small>Pending course balances</small><strong>{loading ? '—' : formatCurrency(totalPending)}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><CreditCard size={18} /></span>
          <div><small>Matching receipts</small><strong>{loading ? '—' : totalItems}</strong></div>
        </div>
      </div>

      {showRecordForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading">
            <div>
              <span className="card-kicker">FEE COLLECTION</span>
              <h2>Record a fee payment</h2>
              <p>Apply a payment towards an enrolled learner&apos;s course fee.</p>
            </div>
            <button className="icon-button" type="button" onClick={() => setShowRecordForm(false)} aria-label="Close form">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleRecordPayment} className="course-form-grid">
            <label className="form-field full-width">
              <span>Enrolment</span>
              <select
                required
                value={form.enrollmentId}
                onChange={(e) => {
                  const id = e.target.value;
                  const match = enrollments.find((item) => String(item.id) === id);
                  setForm((c) => ({
                    ...c,
                    enrollmentId: id,
                    amount: c.amount || (match?.courseFee != null ? String(match.courseFee) : ''),
                  }));
                }}
              >
                <option value="">Select student enrolment</option>
                {enrollments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.studentName} ({item.studentRegNo}) — {item.courseName} (Fee: {formatCurrency(item.courseFee)})
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Amount (₹)</span>
              <input
                required
                type="number"
                min="1"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((c) => ({ ...c, amount: e.target.value }))}
                placeholder="Enter amount"
              />
            </label>
            <label className="form-field">
              <span>Payment method</span>
              <select value={form.paymentMethod} onChange={(e) => setForm((c) => ({ ...c, paymentMethod: e.target.value }))}>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>{method.label}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Transaction reference <small>Optional</small></span>
              <input maxLength={100} value={form.transactionRef} onChange={(e) => setForm((c) => ({ ...c, transactionRef: e.target.value }))} placeholder="UTR / receipt / ref number" />
            </label>
            <label className="form-field full-width">
              <span>Remarks <small>Optional</small></span>
              <textarea rows="2" maxLength={400} value={form.remarks} onChange={(e) => setForm((c) => ({ ...c, remarks: e.target.value }))} placeholder="Instalment note or payment details" />
            </label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width">
              <button className="button-secondary" type="button" onClick={() => { setForm(emptyForm); setShowRecordForm(false); }}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>
                {submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Saving…' : 'Record payment'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Payment register</h2>
            <p>Issued fee receipts and refund statuses across all enrolments.</p>
          </div>
          <div className="table-toolbar-controls">
            <select
              className="table-filter-select"
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="REFUNDED">Refunded</option>
            </select>
            <label className="table-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search receipt, student or course…" />
            </label>
          </div>
        </div>

        {error && (
          <div className="inline-error">
            <AlertCircle size={16} />
            <span>{error}</span>
            <button type="button" onClick={fetchPayments}>Retry</button>
          </div>
        )}

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>RECEIPT NO</th>
                <th>STUDENT</th>
                <th>COURSE</th>
                <th>AMOUNT</th>
                <th>METHOD</th>
                <th>PAID ON</th>
                <th>STATUS</th>
                <th className="actions-column">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8"><div className="table-state"><span className="loading-spinner" /> Loading payment records…</div></td></tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="table-state">
                      <CreditCard size={22} />
                      <strong>No fee payments recorded yet</strong>
                      <span>{debouncedSearch || statusFilter ? 'Try adjusting your filters.' : 'Record a payment to issue the first fee receipt.'}</span>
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
                          <strong>{payment.studentName}</strong>
                          <small>{payment.studentRegNo}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="table-primary-cell">
                        <span>
                          <strong>{payment.courseName}</strong>
                          <small>{payment.courseCode}{payment.transactionRef ? ` · Ref: ${payment.transactionRef}` : ''}</small>
                        </span>
                      </div>
                    </td>
                    <td><strong>{formatCurrency(payment.amount)}</strong></td>
                    <td>{String(payment.paymentMethod || '').replace('_', ' ')}</td>
                    <td>{formatDate(payment.paidAt)}</td>
                    <td>
                      <span className={`status-pill ${isPaid ? 'completed' : 'dropped'}`}>
                        <i />{isPaid ? 'Paid' : 'Refunded'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {isPaid && (
                          <button type="button" title="Refund payment" onClick={() => setRefundingPayment(payment)}>
                            <RotateCcw size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {payments.length} of {totalItems} receipt{totalItems === 1 ? '' : 's'}</span>
          <div className="pagination-controls">
            <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
            <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
            <button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      {refundingPayment && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setRefundingPayment(null); }}>
          <form className="enterprise-modal" onSubmit={handleRefund}>
            <div className="modal-heading">
              <div>
                <span className="card-kicker">REFUND PAYMENT · {refundingPayment.receiptNumber}</span>
                <h2>{refundingPayment.studentName} · {formatCurrency(refundingPayment.amount)}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setRefundingPayment(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field full-width">
                <span>Refund reason <small>Optional</small></span>
                <textarea rows="3" maxLength={300} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Reason for refunding this payment" />
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setRefundingPayment(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Refunding…' : 'Confirm refund'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
