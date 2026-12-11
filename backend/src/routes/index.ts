import { Router } from 'express';
import multer from 'multer';
import {
  cancelCampaign,
  getReport,
  pauseCampaign,
  resumeCampaign,
  startCampaign,
  streamProgress,
  uploadCsv,
} from '../controllers/campaign.controller';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB CSVs
});

export const apiRouter = Router();

apiRouter.post('/csv/upload', upload.single('file'), uploadCsv);
apiRouter.post('/campaigns', startCampaign);
apiRouter.post('/campaigns/:id/pause', pauseCampaign);
apiRouter.post('/campaigns/:id/resume', resumeCampaign);
apiRouter.post('/campaigns/:id/cancel', cancelCampaign);
apiRouter.get('/campaigns/:id/report', getReport);
apiRouter.get('/campaigns/:id/stream', streamProgress);
