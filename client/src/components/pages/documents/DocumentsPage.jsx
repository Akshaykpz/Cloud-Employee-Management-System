import { useState, useEffect } from 'react';
import api from '../../../services/api';

const DOCUMENT_TYPES = [
  { value: 'pan', label: 'PAN Card' },
  { value: 'aadhar', label: 'Aadhar Card' },
  { value: 'voter', label: 'Voter ID' },
  { value: 'passport', label: 'Passport' },
  { value: 'driving_license', label: 'Driving License' },
  { value: 'resume', label: 'Resume/CV' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'other', label: 'Other' }
];

export default function DocumentsPage() {
  const [documentType, setDocumentType] = useState('');
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [viewingDocument, setViewingDocument] = useState(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/documents/my');
      const mappedDocs = res.data.map(doc => ({
        id: doc._id,
        type: doc.documentType,
        typeName: DOCUMENT_TYPES.find(d => d.value === doc.documentType || d.label === doc.documentType || d.value === doc.documentType?.toLowerCase())?.label || doc.documentType,
        fileName: doc.fileName,
        fileUrl: doc.fileUrl,
        uploadDate: new Date(doc.createdAt).toLocaleDateString()
      }));
      setDocuments(mappedDocs);
    } catch (error) {
      setErrorMessage('Failed to fetch uploaded documents');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!allowedTypes.includes(selectedFile.type)) {
        setErrorMessage('Only images (JPEG, PNG) and PDF files are allowed');
        setFile(null);
        return;
      }
      setErrorMessage('');
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!documentType) {
      setErrorMessage('Please select a document type');
      return;
    }
    
    if (!file) {
      setErrorMessage('Please select a file');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('document', file);

    try {
      await api.post('/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setSuccessMessage('Document uploaded successfully!');
      setDocumentType('');
      setFile(null);

      // Reset file input element
      const fileInput = e.target.querySelector('input[type="file"]');
      if (fileInput) fileInput.value = '';

      fetchDocuments();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Failed to upload document. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      await api.delete(`/documents/${id}`);
      setSuccessMessage('Document deleted successfully!');
      fetchDocuments();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Failed to delete document. Please try again.');
    }
  };

  const handleView = (document) => {
    setViewingDocument(document);
  };

  const closeViewer = () => {
    setViewingDocument(null);
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="text-2xl font-semibold">Documents</h2>
      <p className="mt-2 text-sm text-slate-600">Upload and manage your documents (PAN, Aadhaar, Voter ID, etc.)</p>

      {successMessage && (
        <div className="mt-4 rounded-lg bg-green-50 border border-green-200 p-4">
          <p className="text-sm text-green-800">{successMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-800">{errorMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Document Type
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select Document Type</option>
              {DOCUMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Upload File (Image or PDF only)
            </label>
            <input
              type="file"
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/jpg,application/pdf"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              required
            />
            <p className="mt-1 text-xs text-slate-500">Supported formats: JPEG, PNG, PDF</p>
          </div>
        </div>

        {file && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="text-sm text-slate-700">
              Selected: <span className="font-medium">{file.name}</span> ({(file.size / 1024).toFixed(2)} KB)
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Uploading...' : 'Submit Document'}
        </button>
      </form>

      {documents.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Uploaded Documents</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Document Type</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">File Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Upload Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-800">{doc.typeName}</td>
                    <td className="px-4 py-3 text-sm text-slate-800">{doc.fileName}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{doc.uploadDate}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleView(doc)}
                          className="rounded bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700 transition hover:bg-blue-200"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="rounded bg-red-100 px-3 py-1 text-sm font-medium text-red-700 transition hover:bg-red-200"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewingDocument && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/75 px-4">
          <div className="relative w-full max-w-4xl rounded-lg bg-white p-4 shadow-2xl">
            <button
              onClick={closeViewer}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h3 className="mb-4 text-lg font-semibold text-slate-800">{viewingDocument.typeName}</h3>
            <div className="max-h-[70vh] overflow-auto rounded border border-slate-200">
              {viewingDocument.fileName.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={viewingDocument.fileUrl}
                  className="h-[70vh] w-full"
                  title="PDF Viewer"
                />
              ) : (
                <img
                  src={viewingDocument.fileUrl}
                  alt={viewingDocument.fileName}
                  className="max-h-[70vh] w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
