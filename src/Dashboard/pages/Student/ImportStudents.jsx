import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Download,
  FileText,
  RefreshCw,
  Shield,
  Upload,
  Users,
} from 'react-feather';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { api } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

function statusBadgeClass(status) {
  if (status === 'IMPORTED' || status === 'VALID') return 'completed';
  if (status === 'DUPLICATE') return 'late';
  return 'dropped';
}

function getApiMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

export default function ImportStudents() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [createLoginAccounts, setCreateLoginAccounts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    try {
      const response = await api.get('/api/admin/student/import-template', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'learnify-students-import-template.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV template downloaded.');
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Could not download CSV template.'));
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const runImport = async (dryRun) => {
    if (!file) {
      setError('Please select a .csv file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('createLoginAccounts', String(createLoginAccounts));
    formData.append('dryRun', String(dryRun));

    setSubmitting(true);
    setError('');
    try {
      const response = await api.post('/api/admin/student/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = response.data?.data || null;
      setReport(data);
      toast.success(response.data?.message || (dryRun ? 'Validation finished.' : 'Import completed.'));
    } catch (requestError) {
      setReport(null);
      const message = getApiMessage(requestError, 'Unable to process the uploaded CSV file.');
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const rows = Array.isArray(report?.rows) ? report.rows : [];

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={3200} />

      <div className="page-heading">
        <div>
          <button
            type="button"
            onClick={() => navigate('/students')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '10px', border: 0, background: 'transparent', color: '#83746b', fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          >
            <ArrowLeft size={15} /> Back to students
          </button>
          <div className="eyebrow"><span className="eyebrow-dot" /> LEARNER ADMINISTRATION</div>
          <h1>Bulk import old student records</h1>
          <p>Upload a CSV list of existing or historical students while preserving their original registration numbers.</p>
        </div>
        <button
          className="button-secondary"
          type="button"
          disabled={downloadingTemplate}
          onClick={handleDownloadTemplate}
        >
          <Download size={16} /> {downloadingTemplate ? 'Downloading…' : 'Download CSV template'}
        </button>
      </div>

      <section className="surface-card course-form-card">
        <div className="section-card-heading">
          <div>
            <span className="card-kicker">STEP 1 · PREPARE &amp; UPLOAD CSV</span>
            <h2>Upload student register</h2>
            <p>
              Required columns: <code>first_name</code> (or <code>full_name</code>), <code>last_name</code>, <code>email</code>, <code>phone</code>.
              Optional: <code>reg_no</code> (auto-generated if blank), <code>middle_name</code>, <code>dob</code> (YYYY-MM-DD or DD/MM/YYYY), <code>gender</code>, <code>street_address</code>, <code>city</code>, <code>state</code>, <code>country</code>, <code>zipcode</code>.
            </p>
          </div>
          <span className="student-stat-icon teal"><FileText size={19} /></span>
        </div>

        <div className="course-form-grid">
          <label className="form-field full-width">
            <span>Select CSV file <small>Maximum 5 MB · up to 1,000 rows</small></span>
            <div className="file-input-wrap">
              <Upload size={17} />
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] || null;
                  setFile(chosen);
                  setReport(null);
                  setError('');
                }}
              />
            </div>
          </label>

          <div className="form-field full-width" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', border: '1px solid #e7ebf2', borderRadius: '9px', background: '#fcf8f4' }}>
            <div>
              <strong style={{ display: 'block', fontSize: '12px', color: '#44342d' }}>Create portal login accounts &amp; email credentials</strong>
              <small style={{ fontWeight: 400, color: '#83746b', fontSize: '12px' }}>
                Recommended OFF for old historical registers. You can provision individual portal logins later from the Student Directory.
              </small>
            </div>
            <input
              type="checkbox"
              aria-label="Create portal login accounts"
              checked={createLoginAccounts}
              onChange={(e) => setCreateLoginAccounts(e.target.checked)}
              style={{ width: '18px', height: '18px', minHeight: '18px', cursor: 'pointer' }}
            />
          </div>

          {error && <div className="form-error full-width"><AlertCircle size={15} style={{ display: 'inline', marginRight: '6px' }} />{error}</div>}

          <div className="form-actions full-width">
            <button
              className="button-secondary"
              type="button"
              disabled={!file || submitting}
              onClick={() => runImport(true)}
            >
              {submitting ? <RefreshCw className="spin" size={15} /> : <Shield size={15} />} Validate file (Preview)
            </button>
            <button
              className="button-primary"
              type="button"
              disabled={!file || submitting}
              onClick={() => runImport(false)}
            >
              {submitting ? <RefreshCw className="spin" size={15} /> : <Upload size={15} />} Import student records
            </button>
          </div>
        </div>
      </section>

      {report && (
        <>
          <div className="student-summary-grid">
            <div className="student-summary-card">
              <span className="student-summary-icon blue"><Users size={18} /></span>
              <div><small>Rows checked</small><strong>{report.totalRows}</strong></div>
            </div>
            <div className="student-summary-card">
              <span className="student-summary-icon green"><CheckCircle size={18} /></span>
              <div>
                <small>{report.dryRun ? 'Ready to import' : 'Imported successfully'}</small>
                <strong>{report.dryRun ? report.validCount : report.importedCount}</strong>
              </div>
            </div>
            <div className="student-summary-card">
              <span className="student-summary-icon amber"><AlertCircle size={18} /></span>
              <div>
                <small>Duplicates / Errors</small>
                <strong>{report.duplicateCount} dup · {report.failedCount} err</strong>
              </div>
            </div>
          </div>

          <section className="surface-card data-table-card">
            <div className="table-toolbar">
              <div>
                <h2>{report.dryRun ? 'Validation preview' : 'Import results'}</h2>
                <p>Row-by-row summary of your uploaded student list.</p>
              </div>
              {!report.dryRun && report.importedCount > 0 && (
                <button className="button-primary" type="button" onClick={() => navigate('/students')}>
                  Open student directory
                </button>
              )}
            </div>
            <div className="table-scroll-wrap">
              <table className="enterprise-table">
                <thead>
                  <tr>
                    <th>ROW</th>
                    <th>REGISTRATION ID</th>
                    <th>NAME</th>
                    <th>EMAIL</th>
                    <th>PHONE</th>
                    <th>STATUS</th>
                    <th>MESSAGE</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`${row.rowNumber}-${row.email}-${row.regNo}`}>
                      <td>#{row.rowNumber}</td>
                      <td><span className="id-chip">{row.regNo || '—'}</span></td>
                      <td><strong>{row.fullName || '—'}</strong></td>
                      <td>{row.email || '—'}</td>
                      <td>{row.phone || '—'}</td>
                      <td>
                        <span className={`status-pill ${statusBadgeClass(row.status)}`}>
                          <i />{row.status}
                        </span>
                      </td>
                      <td>{row.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
