import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { documentController } from '../controllers/documentController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '..', 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '');
    const safeBase = path.basename(file.originalname || 'document', extension).replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    cb(null, `${Date.now()}-${safeBase}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['application/pdf'];
    if (file.mimetype?.startsWith('image/') || allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Only image or PDF documents are allowed'));
  }
});

const uploadDocument = (req, res, next) => {
  upload.single('document')(req, res, (error) => {
    if (error) {
      return res.status(400).json({ message: error.message || 'Document upload failed' });
    }
    next();
  });
};

const router = express.Router();

router.use(authMiddleware);

router.post('/upload', uploadDocument, documentController.uploadDocument);
router.get('/my', documentController.getMyDocuments);
router.get('/team', requireAdmin, documentController.getTeamDocuments);
router.delete('/:id', documentController.deleteDocument);
router.put('/verify', requireAdmin, documentController.verifyDocument);
router.put('/reject', requireAdmin, documentController.rejectDocument);
router.patch('/:id/verify', requireAdmin, documentController.verifyDocument);
router.patch('/:id/reject', requireAdmin, documentController.rejectDocument);

export default router;
