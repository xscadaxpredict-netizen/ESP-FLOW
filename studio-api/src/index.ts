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
const PROJECTS_DIR = path.join(WORKSPACE_DIR, 'projects');

// Ensure projects directory exists
if (!fs.existsSync(PROJECTS_DIR)) {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
}

// In-memory store for jobs
const buildJobs: Record<string, { status: string; zipPath?: string }> = {};

// Schedule cleanup of old .zip files every 24 hours
setInterval(() => {
  console.log('[CLEANUP] Running scheduled cleanup of old zip files...');
  PlatformIOBuilder.cleanupOldZips(WORKSPACE_DIR);
}, 24 * 60 * 60 * 1000);

app.post('/api/projects', (req, res) => {
  const ir: ProjectIR = req.body;
  console.log("Received project state:", ir);
  // In a real DB we'd save this. Here we just echo success.
  res.json({ success: true, message: "Project saved successfully" });
});

app.post('/api/build', async (req, res) => {
  const ir: ProjectIR = req.body;
  const jobId = Date.now().toString();
  
  buildJobs[jobId] = { status: 'generating' };
  res.json({ jobId, status: 'generating' });

  // Async generation + zip pipeline
  try {
    const projectDir = path.join(WORKSPACE_DIR, jobId);
    const srcDir = path.join(projectDir, 'src');
    
    // 1. Generate C++ Code
    await CodeGenerator.generate(ir, srcDir);
    
    // 2. Zip the project folder (no compilation)
    const zipPath = await PlatformIOBuilder.build(projectDir);
    
    buildJobs[jobId] = { status: 'completed', zipPath };
    console.log(`Job ${jobId} completed. Zip: ${zipPath}`);
  } catch (err: any) {
    console.error("Generation failed:", err);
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
  if (!job || job.status !== 'completed' || !job.zipPath) {
    return res.status(404).json({ error: "Project not ready or job not found" });
  }
  
  if (fs.existsSync(job.zipPath)) {
    res.download(job.zipPath, `project-${req.params.jobId}.zip`);
  } else {
    res.status(404).json({ error: "Zip file not found on disk" });
  }
});

// ── Canvas Save/Load Endpoints ──────────────────────────────────────────────

// Save a canvas project to a JSON file
app.post('/api/canvas/save', (req, res) => {
  const { projectName, nodes, edges } = req.body;

  if (!projectName || typeof projectName !== 'string') {
    return res.status(400).json({ error: 'projectName is required' });
  }

  // Sanitize the project name for use as a filename
  const safeName = projectName.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
  if (!safeName) {
    return res.status(400).json({ error: 'Invalid project name' });
  }

  const saveData = {
    version: '1.0',
    projectName: safeName,
    savedAt: new Date().toISOString(),
    canvas: { nodes, edges },
  };

  const filePath = path.join(PROJECTS_DIR, `${safeName}.json`);
  fs.writeFileSync(filePath, JSON.stringify(saveData, null, 2), 'utf8');

  console.log(`Project saved: ${safeName}`);
  res.json({ success: true, message: `Project "${safeName}" saved successfully` });
});

// List all saved canvas projects
app.get('/api/canvas/list', (_req, res) => {
  if (!fs.existsSync(PROJECTS_DIR)) {
    return res.json({ projects: [] });
  }

  const files = fs.readdirSync(PROJECTS_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const filePath = path.join(PROJECTS_DIR, f);
      const stat = fs.statSync(filePath);
      return {
        name: f.replace('.json', ''),
        savedAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());

  res.json({ projects: files });
});

// Load a specific canvas project by name
app.get('/api/canvas/load/:name', (req, res) => {
  const safeName = req.params.name.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
  const filePath = path.join(PROJECTS_DIR, `${safeName}.json`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: `Project "${safeName}" not found` });
  }

  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  res.json(data);
});

app.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
