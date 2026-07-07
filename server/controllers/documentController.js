import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Document from '../models/Document.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { createNotification } from '../services/notificationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '..', 'uploads');

const allowedDocumentTypes = ['Aadhaar', 'Passport', 'PAN Card', 'Driving License', 'Other', 'Resume', 'Certificates', 'Voter ID'];

const normalizeDocumentType = (value) => {
  if (!value) return null;
  const map = {
    'pan': 'PAN Card',
    'pan card': 'PAN Card',
    'PAN': 'PAN Card',
    'PAN Card': 'PAN Card',
    'aadhar': 'Aadhaar',
    'aadhar card': 'Aadhaar',
    'Aadhaar': 'Aadhaar',
    'Aadhar Card': 'Aadhaar',
    'voter': 'Voter ID',
    'voter id': 'Voter ID',
    'Voter ID': 'Voter ID',
    'passport': 'Passport',
    'Passport': 'Passport',
    'driving_license': 'Driving License',
    'driving license': 'Driving License',
    'Driving License': 'Driving License',
    'resume': 'Resume',
    'Resume': 'Resume',
    'Resume/CV': 'Resume',
    'certificate': 'Certificates',
    'certificates': 'Certificates',
    'Certificates': 'Certificates',
    'Certificate': 'Certificates',
    'other': 'Other',
    'Other': 'Other'
  };
  return map[value] || map[value.toLowerCase()] || null;
};

const safeDeleteFile = async (filePath) => {
  if (!filePath) return;
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(uploadsDir)) return;
  try {
    await fs.unlink(resolved);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
};

export const documentController = {
  uploadDocument: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const documentType = normalizeDocumentType(req.body.documentType);

      if (!documentType) {
        return res.status(400).json({ message: 'Valid document type is required' });
      }

      const file = req.file;
      const fileName = file?.filename || req.body.fileName;
      const fileUrl = file ? `/uploads/${file.filename}` : req.body.fileUrl;

      if (!fileName || !fileUrl) {
        return res.status(400).json({ message: 'Document file is required' });
      }

      const document = await Document.create({
        userId: req.user._id,
        employeeId: employee._id,
        documentType,
        fileName,
        originalName: file?.originalname || req.body.originalName || fileName,
        fileUrl,
        filePath: file?.path || '',
        mimeType: file?.mimetype || req.body.mimeType || '',
        size: file?.size || Number(req.body.size || 0),
        status: 'Pending'
      });

      res.status(201).json({ message: 'Document uploaded', document });
    } catch (error) {
      res.status(500).json({ message: 'Failed to upload document', error: error.message });
    }
  },

  getMyDocuments: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const documents = await Document.find({ employeeId: employee._id }).sort({ createdAt: -1 });
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch documents', error: error.message });
    }
  },

  getTeamDocuments: async (req, res) => {
    try {
      const filters = {};
      if (req.query.status && req.query.status !== 'All') filters.status = req.query.status;
      if (req.query.documentType && req.query.documentType !== 'All') filters.documentType = req.query.documentType;
      if (req.query.employeeId) filters.employeeId = req.query.employeeId;

      const documents = await Document.find(filters)
        .populate('userId', 'name email')
        .populate('employeeId', 'name employeeCode department designation')
        .populate('verifiedBy', 'name email')
        .sort({ createdAt: -1 });
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch team documents', error: error.message });
    }
  },

  deleteDocument: async (req, res) => {
    try {
      const document = await Document.findById(req.params.id);
      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      const isOwner = String(document.userId) === String(req.user._id);
      if (req.user.role !== 'admin' && !isOwner) {
        return res.status(403).json({ message: 'You can delete only your own documents' });
      }

      await safeDeleteFile(document.filePath);
      await document.deleteOne();
      res.json({ message: 'Document deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete document', error: error.message });
    }
  },

  verifyDocument: async (req, res) => {
    try {
      const documentId = req.body.documentId || req.params.id;
      const document = await Document.findByIdAndUpdate(
        documentId,
        {
          status: 'Verified',
          verificationNotes: req.body.verificationNotes || '',
          verifiedBy: req.user._id,
          verifiedAt: new Date()
        },
        { new: true }
      );

      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      await createNotification({
        userId: document.userId,
        employeeId: document.employeeId,
        type: 'Document Verified',
        title: 'Document verified',
        message: `${document.documentType} document was verified.`
      });

      res.json({ message: 'Document verified', document });
    } catch (error) {
      res.status(500).json({ message: 'Failed to verify document', error: error.message });
    }
  },

  rejectDocument: async (req, res) => {
    try {
      const documentId = req.body.documentId || req.params.id;
      const verificationNotes = req.body.verificationNotes?.trim();
      if (!verificationNotes) {
        return res.status(400).json({ message: 'Verification notes are required when rejecting a document' });
      }

      const document = await Document.findByIdAndUpdate(
        documentId,
        {
          status: 'Rejected',
          verificationNotes,
          verifiedBy: req.user._id,
          verifiedAt: new Date()
        },
        { new: true }
      );

      if (!document) {
        return res.status(404).json({ message: 'Document not found' });
      }

      await createNotification({
        userId: document.userId,
        employeeId: document.employeeId,
        type: 'Document Rejected',
        title: 'Document rejected',
        message: `${document.documentType} document was rejected: ${verificationNotes}`
      });

      res.json({ message: 'Document rejected', document });
    } catch (error) {
      res.status(500).json({ message: 'Failed to reject document', error: error.message });
    }
  }
};
