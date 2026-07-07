import { useEffect, useMemo, useState } from 'react';
import api from '../../../services/api';

const DOCUMENT_TYPES = [
  { value: 'All', label: 'All document types' },
  { value: 'PAN Card', label: 'PAN Card' },
  { value: 'Aadhaar', label: 'Aadhaar' },
  { value: 'Voter ID', label: 'Voter ID' },
  { value: 'Passport', label: 'Passport' },
  { value: 'Driving License', label: 'Driving License' },
  { value: 'Resume', label: 'Resume/CV' },
  { value: 'Certificates', label: 'Certificates' },
  { value: 'Other', label: 'Other' }
];

const STATUS_OPTIONS = ['All', 'Pending', 'Verified', 'Rejected'];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      })
    : '-';

const formatFileSize = (size) => {
  if (!size) return '-';
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getStatusClass = (status) => {
  if (status === 'Verified') return 'bg-emerald-100 text-emerald-800';
  if (status === 'Rejected') return 'bg-rose-100 text-rose-800';
  return 'bg-amber-100 text-amber-800';
};

const normalizeDocument = (doc) => ({
  id: doc._id,
  typeName: doc.documentType || 'Other',
  fileName: doc.originalName || doc.fileName,
  fileUrl: doc.fileUrl,
  uploadDate: doc.createdAt,
  size: doc.size,
  status: doc.status || 'Pending',
  notes: doc.verificationNotes || '',
  employee: doc.employeeId || {},
  user: doc.userId || {}
});

export default function AdminDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [viewingDocument, setViewingDocument] = useState(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (typeFilter !== 'All') params.set('documentType', typeFilter);

      const res = await api.get(`/documents/team${params.toString() ? `?${params.toString()}` : ''}`);
      setDocuments(res.data.map(normalizeDocument));
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch employee documents' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [statusFilter, typeFilter]);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return documents;

    return documents.filter((doc) =>
      [
        doc.employee.name,
        doc.employee.employeeCode,
        doc.employee.department,
        doc.employee.designation,
        doc.user.email,
        doc.typeName,
        doc.fileName,
        doc.status
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [documents, search]);

  const handleVerify = async (documentId) => {
    try {
      setLoading(true);
      await api.patch(`/documents/${documentId}/verify`);
      setMessage({ type: 'success', text: 'Document verified successfully' });
      await fetchDocuments();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to verify document' });
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (documentId) => {
    const verificationNotes = window.prompt('Reject reason');
    if (!verificationNotes?.trim()) return;

    try {
      setLoading(true);
      await api.patch(`/documents/${documentId}/reject`, { verificationNotes: verificationNotes.trim() });
      setMessage({ type: 'success', text: 'Document rejected successfully' });
      await fetchDocuments();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to reject document' });
    } finally {
      setLoading(false);
    }
  };

  const closeViewer = () => {
    setViewingDocument(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-950">Employee Documents</h2>
        <p className="mt-1 text-sm text-slate-500">Review all employee documents from one list.</p>
      </div>

      {message.text ? (
        <div className={`rounded-lg px-4 py-3 text-sm ${
          message.type === 'success' ? 'border border-green-200 bg-green-50 text-green-800' : 'border border-red-200 bg-red-50 text-red-800'
        }`}>
          {message.text}
        </div>
      ) : null}

      <div className="rounded-xl bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Document Register</h3>
              <p className="mt-1 text-sm text-slate-500">
                Showing {filteredDocuments.length} of {documents.length} documents
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:w-[44rem]">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee or document"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 sm:col-span-1"
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
              >
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status === 'All' ? 'All statuses' : status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Document Type</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">File</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Upload Date</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocuments.map((doc) => (
                <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-950">{doc.employee.name || doc.user.name || 'Employee'}</p>
                    <p className="text-sm text-slate-500">
                      {[doc.employee.employeeCode, doc.employee.department].filter(Boolean).join(' • ') || doc.user.email || '-'}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{doc.typeName}</td>
                  <td className="px-6 py-4">
                    <p className="max-w-64 truncate text-sm text-slate-800">{doc.fileName}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(doc.size)}</p>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{formatDate(doc.uploadDate)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusClass(doc.status)}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setViewingDocument(doc)}
                        className="rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-700"
                        type="button"
                      >
                        View
                      </button>
                      {doc.status !== 'Verified' ? (
                        <button
                          onClick={() => handleVerify(doc.id)}
                          className="rounded bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-200"
                          disabled={loading}
                          type="button"
                        >
                          Verify
                        </button>
                      ) : null}
                      {doc.status !== 'Rejected' ? (
                        <button
                          onClick={() => handleReject(doc.id)}
                          className="rounded bg-rose-100 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-200"
                          disabled={loading}
                          type="button"
                        >
                          Reject
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}

              {!filteredDocuments.length ? (
                <tr>
                  <td className="px-6 py-8 text-center text-sm text-slate-500" colSpan={6}>
                    {loading ? 'Loading documents...' : documents.length ? 'No documents match your filters.' : 'No employee documents found.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {viewingDocument ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/75 px-4">
          <div className="relative w-full max-w-4xl rounded-lg bg-white p-4 shadow-2xl">
            <button
              onClick={closeViewer}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              type="button"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="mb-4 pr-12">
              <h3 className="text-lg font-semibold text-slate-800">{viewingDocument.typeName}</h3>
              <p className="text-sm text-slate-500">
                {viewingDocument.employee.name || viewingDocument.user.name || 'Employee'} • {formatDate(viewingDocument.uploadDate)}
              </p>
            </div>
            <div className="max-h-[70vh] overflow-auto rounded border border-slate-200">
              {viewingDocument.fileName.toLowerCase().endsWith('.pdf') ? (
                <iframe src={viewingDocument.fileUrl} className="h-[70vh] w-full" title="PDF Viewer" />
              ) : (
                <img
                  src={viewingDocument.fileUrl}
                  alt={viewingDocument.fileName}
                  className="mx-auto max-h-[70vh] w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
