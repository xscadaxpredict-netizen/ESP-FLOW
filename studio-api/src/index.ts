import express from 'express';
import cors from 'cors';
import * as path from 'path';
import * as fs from 'fs';
import { ProjectIR } from './types/ir';
import { CodeGenerator } from './generator/Generator';
import { PlatformIOBuilder } from './builder/PlatformIOBuilder';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;
const WORKSPACE_DIR = path.join(__dirname, '..', 'workspace');

// In-memory store for jobs
const buildJobs: Record<string, { status: string; binPath?: string }> = {};

app.post('/api/projects', (req, res) => {
  const ir: ProjectIR = req.body;
  console.log("Received project state:", ir);
  // In a real DB we'd save this. Here we just echo success.
  res.json({ success: true, message: "Project saved successfully" });
});

app.post('/api/build', async (req, res) => {
  const ir: ProjectIR = req.body;
  const jobId = Date.now().toString();
  
  buildJobs[jobId] = { status: 'building' };
  res.json({ jobId, status: 'building' });

  // Async build pipeline
  try {
    const projectDir = path.join(WORKSPACE_DIR, jobId);
    const srcDir = path.join(projectDir, 'src');
    
    // 1. Generate C++ Code
    await CodeGenerator.generate(ir, srcDir);
    
    // 2. Build with PlatformIO
    const binPath = await PlatformIOBuilder.build(projectDir);
    
    buildJobs[jobId] = { status: 'completed', binPath };
  } catch (err: any) {
    console.error("Build failed:", err);
    buildJobs[jobId] = { status: 'failed' };
  }
});

app.get('/api/status/:jobId', (req, res) => {
  const job = buildJobs[req.params.jobId];
  if (!job) {
    return res.status(404).json({ error: "Job not found" });
  }
  res.json(job);
});

app.get('/api/download/:jobId', (req, res) => {
  const job = buildJobs[req.params.jobId];
  if (!job || job.status !== 'completed' || !job.binPath) {
    return res.status(404).json({ error: "Firmware not ready or job not found" });
  }
  
  if (fs.existsSync(job.binPath)) {
    res.download(job.binPath, 'firmware.bin');
  } else {
    res.status(404).json({ error: "Binary file not found on disk" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
