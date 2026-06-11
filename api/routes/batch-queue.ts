import { Router, type Request, type Response } from 'express';
import fileService from '../services/fileService.js';
import type { BatchReport } from '../../shared/types.js';

const router = Router();
const REPORTS_DIR = fileService.getPath('batch-reports');

router.get('/', async (req: Request, res: Response) => {
  try {
    const reports = await fileService.listJsonFiles<BatchReport>(REPORTS_DIR, {
      sortBy: 'createdAt',
      order: 'desc'
    });
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load batch reports' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const filePath = fileService.getPath('batch-reports', `${req.params.id}.json`);
    const report = await fileService.readJsonFile<BatchReport>(filePath);
    if (!report) {
      return res.status(404).json({ success: false, error: 'Batch report not found' });
    }
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load batch report' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const report: BatchReport = req.body;
    const filePath = fileService.getPath('batch-reports', `${report.id}.json`);
    await fileService.writeJsonFile(filePath, report);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to save batch report' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const filePath = fileService.getPath('batch-reports', `${req.params.id}.json`);
    const deleted = await fileService.deleteFile(filePath);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Batch report not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete batch report' });
  }
});

export default router;
