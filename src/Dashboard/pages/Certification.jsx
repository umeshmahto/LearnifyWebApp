import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Slash,
  User,
  X,
} from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { useAuth } from '../../auth/AuthContext';
import { studentApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;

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

async function triggerPdfDownload(certificate) {
  const response = await studentApi.get(`/certificate/download/${certificate.id}`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${certificate.certificateNumber || 'certificate'}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// eslint-disable-next-line react/prop-types
function VerificationBox({ initialCode = '' }) {
  const [code, setCode] = useState(initialCode);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
    }
  }, [initialCode]);

  const handleVerify = async (event) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setChecking(true);
    setError('');
    try {
      const response = await studentApi.get(`/certificate/verify/${encodeURIComponent(trimmed)}`);
      setResult(response.data?.data || null);
    } catch (requestError) {
      setResult(null);
      setError(getApiMessage(requestError, 'Could not verify this certificate number.'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="surface-card course-form-card" style={{ marginBottom: '18px' }}>
      <div className="section-card-heading" style={{ marginBottom: '12px' }}>
        <div>
          <span className="card-kicker">CREDENTIAL VERIFICATION</span>
          <h2>Verify a certificate</h2>
          <p>Check authenticity and active status using a Learnify certificate number.</p>
        </div>
      </div>
      <form onSubmit={handleVerify} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <label className="table-search" style={{ flex: '1 1 260px', maxWidth: '420px' }}>
          <Shield size={16} />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter certificate number (e.g. CERT-2026-AB12CD34)"
          />
        </label>
        <button className="button-primary" type="submit" disabled={checking || !code.trim()}>
          {checking ? <RefreshCw className="spin" size={15} /> : <Search size={15} />} {checking ? 'Verifying…' : 'Verify ID'}
        </button>
      </form>
      {error && <div className="form-error" style={{ marginTop: '12px' }}>{error}</div>}
      {result && (
        <div
          className={`connection-alert ${result.valid ? 'success' : 'error'}`}
          style={{ marginTop: '12px' }}
        >
          <span>{result.valid ? <CheckCircle size={18} /> : <AlertCircle size={18} />}</span>
          <div>
            <strong>{result.valid ? `Valid credential · ${result.certificateNumber}` : `Not valid · ${result.certificateNumber}`}</strong>
            <p>
              {result.message}
              {result.studentName ? ` · Recipient: ${result.studentName} (${result.studentRegNo})` : ''}
              {result.courseName ? ` · Course: ${result.courseName} (${result.courseCode})` : ''}
              {result.issuedAt ? ` · Issued: ${formatDate(result.issuedAt)}` : ''}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function StudentCertifications() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState('');
  const [verifyCode, setVerifyCode] = useState('');

  const fetchMyCertificates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/certificate/my-certificates');
      const list = response.data?.data;
      setCertificates(Array.isArray(list) ? list : []);
    } catch (requestError) {
      setCertificates([]);
      setError(getApiMessage(requestError, 'Unable to load your certificates.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyCertificates();
  }, [fetchMyCertificates]);

  const issuedList = useMemo(
    () => certificates.filter((item) => item.status === 'ISSUED'),
    [certificates],
  );

  const handleDownload = async (certificate) => {
    setDownloadingId(certificate.id);
    try {
      await triggerPdfDownload(certificate);
      toast.success('Certificate PDF downloaded.');
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to download certificate PDF.'));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="dashboard-page student-module-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> LEARNING ACHIEVEMENTS</div>
          <h1>My certificates</h1>
          <p>View, verify and download official PDF credentials issued by your institution.</p>
        </div>
        <Link className="button-secondary" to="/my-learning"><BookOpen size={15} /> My learning</Link>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon green"><Award size={18} /></span>
          <div><small>Active credentials</small><strong>{loading ? '—' : issuedList.length}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Shield size={18} /></span>
          <div><small>Total records</small><strong>{loading ? '—' : certificates.length}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><CheckCircle size={18} /></span>
          <div><small>Verification</small><strong>Enabled</strong></div>
        </div>
      </div>

      <VerificationBox initialCode={verifyCode} />

      {error && (
        <div className="inline-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={fetchMyCertificates}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="student-course-grid">{[1, 2].map((item) => <div className="student-course-skeleton" key={item} />)}</div>
      ) : certificates.length === 0 ? (
        <section className="student-empty-state student-module-empty">
          <span className="student-empty-icon"><Award size={23} /></span>
          <strong>No certificates issued yet</strong>
          <p>When you complete an eligible course and your institution issues a certificate, it will appear here with instant PDF download.</p>
          <Link to="/courses" className="student-outline-button">Explore courses</Link>
        </section>
      ) : (
        <div className="learning-card-grid">
          {certificates.map((cert) => {
            const isIssued = cert.status === 'ISSUED';
            return (
              <article className="learning-card" key={cert.id || cert.certificateNumber}>
                <div className="learning-card-top">
                  <div>
                    <span className="id-chip">{cert.certificateNumber}</span>
                    <h3>{cert.courseName}</h3>
                  </div>
                  <span className={`status-pill ${isIssued ? 'completed' : 'dropped'}`}>
                    <i />{isIssued ? 'Issued' : 'Revoked'}
                  </span>
                </div>

                <div className="learning-card-meta">
                  <span><BookOpen size={13} /> {cert.courseCode}{cert.courseDuration ? ` · ${cert.courseDuration}` : ''}</span>
                  {cert.instructorName && <span><User size={13} /> {cert.instructorName}</span>}
                  <span><Calendar size={13} /> Issued {formatDate(cert.issuedAt)}</span>
                  {cert.grade && <span><Award size={13} /> Grade: {cert.grade}</span>}
                </div>

                {cert.remarks && (
                  <p style={{ margin: 0, color: '#83746b', fontSize: '12px', lineHeight: 1.55 }}>{cert.remarks}</p>
                )}

                <div className="learning-card-actions">
                  <button
                    type="button"
                    className="learning-action-btn primary"
                    disabled={!isIssued || downloadingId === cert.id}
                    onClick={() => handleDownload(cert)}
                  >
                    <Download size={12} style={{ display: 'inline', marginRight: '5px' }} />
                    {downloadingId === cert.id ? 'Generating PDF…' : 'Download PDF'}
                  </button>
                  <button
                    type="button"
                    className="learning-action-btn"
                    onClick={() => setVerifyCode(cert.certificateNumber)}
                  >
                    Copy to verify
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AdminCertifications() {
  const [certificates, setCertificates] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [issuedCount, setIssuedCount] = useState(0);
  const [revokedCount, setRevokedCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState('');
  const [grade, setGrade] = useState('');
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState('');
  const [revokingCert, setRevokingCert] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [verifyCode, setVerifyCode] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/certificate/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      const list = response.data?.data;
      setCertificates(Array.isArray(list) ? list : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
      setIssuedCount(Number(response.data?.issuedCount ?? 0));
      setRevokedCount(Number(response.data?.revokedCount ?? 0));
    } catch (requestError) {
      setCertificates([]);
      setTotalItems(0);
      setPageCount(0);
      setError(getApiMessage(requestError, 'Certificate records could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  useEffect(() => {
    let active = true;
    studentApi.get('/enrollment/get-list', { params: { offset: 0, limit: 100 } })
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response.data?.data) ? response.data.data : [];
        setEnrollments(list.filter((item) => item.status !== 'DROPPED'));
      })
      .catch(() => {
        // Keep page functional even if enrollment preload fails.
      });
    return () => { active = false; };
  }, []);

  const handleIssue = async (event) => {
    event.preventDefault();
    const chosen = enrollments.find((item) => String(item.id) === String(selectedEnrollmentId));
    if (!chosen) {
      setFormError('Please select an enrolled student and course.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await studentApi.post('/certificate/issue', {
        studentId: chosen.studentId,
        courseId: chosen.courseDbId,
        grade: grade.trim() || null,
        remarks: remarks.trim() || null,
      });
      setSelectedEnrollmentId('');
      setGrade('');
      setRemarks('');
      setShowIssueForm(false);
      toast.success('Certificate issued successfully.');
      fetchCertificates();
    } catch (requestError) {
      setFormError(getApiMessage(requestError, 'Unable to issue certificate.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (event) => {
    event.preventDefault();
    if (!revokingCert) return;
    setSubmitting(true);
    try {
      await studentApi.patch(`/certificate/revoke/${revokingCert.id}`, {
        reason: revokeReason.trim() || null,
      });
      setRevokingCert(null);
      setRevokeReason('');
      toast.success('Certificate revoked.');
      fetchCertificates();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to revoke certificate.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (certificate) => {
    try {
      await triggerPdfDownload(certificate);
      toast.success('Certificate PDF downloaded.');
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to download certificate PDF.'));
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> LEARNING CREDENTIALS</div>
          <h1>Certifications</h1>
          <p>Issue completion certificates, download PDF credentials and verify certificate IDs.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            setShowIssueForm((value) => !value);
            setFormError('');
          }}
        >
          <Plus size={17} /> Issue certificate
        </button>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Award size={18} /></span>
          <div><small>Matching records</small><strong>{loading ? '—' : totalItems}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><CheckCircle size={18} /></span>
          <div><small>Issued credentials</small><strong>{loading ? '—' : issuedCount}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><Slash size={18} /></span>
          <div><small>Revoked</small><strong>{loading ? '—' : revokedCount}</strong></div>
        </div>
      </div>

      {showIssueForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading">
            <div>
              <span className="card-kicker">CREDENTIAL ISSUANCE</span>
              <h2>Issue a completion certificate</h2>
              <p>Select an enrolled learner and programme. Issuing a certificate automatically marks active enrolments as completed.</p>
            </div>
            <button className="icon-button" type="button" onClick={() => setShowIssueForm(false)} aria-label="Close form">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleIssue} className="course-form-grid">
            <label className="form-field full-width">
              <span>Enrolled learner &amp; course</span>
              <select required value={selectedEnrollmentId} onChange={(e) => setSelectedEnrollmentId(e.target.value)}>
                <option value="">Select an enrolment</option>
                {enrollments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.studentName} ({item.studentRegNo}) — {item.courseName} ({item.status === 'COMPLETED' ? 'Completed' : `${item.progressPercent ?? 0}%`})
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Grade / distinction <small>Optional</small></span>
              <input maxLength={40} value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. A+ or Distinction" />
            </label>
            <label className="form-field full-width">
              <span>Remarks <small>Optional</small></span>
              <textarea rows="2" maxLength={500} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Citation or completion notes printed on the certificate" />
            </label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width">
              <button className="button-secondary" type="button" onClick={() => setShowIssueForm(false)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>
                {submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Issuing…' : 'Issue certificate'}
              </button>
            </div>
          </form>
        </section>
      )}

      <VerificationBox initialCode={verifyCode} />

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Certificate register</h2>
            <p>All issued and revoked credentials across your institution.</p>
          </div>
          <div className="table-toolbar-controls">
            <select
              className="table-filter-select"
              aria-label="Filter by certificate status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="ISSUED">Issued</option>
              <option value="REVOKED">Revoked</option>
            </select>
            <label className="table-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search certificate ID, student or course…" />
            </label>
          </div>
        </div>

        {error && (
          <div className="inline-error">
            <AlertCircle size={16} />
            <span>{error}</span>
            <button type="button" onClick={fetchCertificates}>Retry</button>
          </div>
        )}

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>CERTIFICATE NO</th>
                <th>STUDENT</th>
                <th>COURSE</th>
                <th>GRADE</th>
                <th>ISSUED ON</th>
                <th>STATUS</th>
                <th className="actions-column">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7"><div className="table-state"><span className="loading-spinner" /> Loading certificates…</div></td></tr>
              ) : certificates.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="table-state">
                      <Award size={22} />
                      <strong>No certificates found</strong>
                      <span>{debouncedSearch || statusFilter ? 'Try adjusting your filters.' : 'Issue your first completion certificate to get started.'}</span>
                    </div>
                  </td>
                </tr>
              ) : certificates.map((cert) => {
                const isIssued = cert.status === 'ISSUED';
                return (
                  <tr key={cert.id || cert.certificateNumber}>
                    <td><span className="id-chip">{cert.certificateNumber}</span></td>
                    <td>
                      <div className="table-primary-cell">
                        <span>
                          <strong>{cert.studentName}</strong>
                          <small>{cert.studentRegNo}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="table-primary-cell">
                        <span>
                          <strong>{cert.courseName}</strong>
                          <small>{cert.courseCode}</small>
                        </span>
                      </div>
                    </td>
                    <td>{cert.grade || '—'}</td>
                    <td>{formatDate(cert.issuedAt)}</td>
                    <td>
                      <span className={`status-pill ${isIssued ? 'completed' : 'dropped'}`}>
                        <i />{isIssued ? 'Issued' : 'Revoked'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {isIssued && (
                          <button type="button" title="Download PDF" onClick={() => handleDownload(cert)}>
                            <Download size={16} />
                          </button>
                        )}
                        <button type="button" title="Verify certificate ID" onClick={() => setVerifyCode(cert.certificateNumber)}>
                          <Shield size={16} />
                        </button>
                        {isIssued && (
                          <button type="button" title="Revoke certificate" onClick={() => setRevokingCert(cert)}>
                            <Slash size={16} />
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
          <span>Showing {certificates.length} of {totalItems} certificate record{totalItems === 1 ? '' : 's'}</span>
          <div className="pagination-controls">
            <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
            <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
            <button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      {revokingCert && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setRevokingCert(null); }}>
          <form className="enterprise-modal" onSubmit={handleRevoke}>
            <div className="modal-heading">
              <div>
                <span className="card-kicker">REVOKE CREDENTIAL · {revokingCert.certificateNumber}</span>
                <h2>{revokingCert.studentName}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setRevokingCert(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field full-width">
                <span>Revocation reason <small>Optional</small></span>
                <textarea
                  rows="3"
                  maxLength={300}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Enter reason for revoking this certificate"
                />
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setRevokingCert(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Revoking…' : 'Confirm revoke'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function Certification() {
  const { role } = useAuth();
  return role === 'ROLE_ADMIN' ? <AdminCertifications /> : <StudentCertifications />;
}
