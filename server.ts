import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

import authRoutes from './server/routes/auth';
import orgRoutes from './server/routes/organizations';
import projectRoutes from './server/routes/projects';
import pledgeRoutes from './server/routes/pledges';
import milestoneRoutes from './server/routes/milestones';
import impactReportRoutes from './server/routes/impactReports';
import adminRoutes from './server/routes/admin';
import paymentRoutes from './server/routes/payments';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON Body Parser
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'CSR Connect API', timestamp: new Date().toISOString() });
  });

  // Serve raw SQL schema for developer inspection or audit
  app.get('/api/schema.sql', (req, res) => {
    const schemaPath = path.join(process.cwd(), 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      res.setHeader('Content-Type', 'text/plain');
      return res.sendFile(schemaPath);
    }
    res.status(404).send('-- Schema file not found');
  });

  // REST API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/organizations', orgRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/pledges', pledgeRoutes);
  app.use('/api/milestones', milestoneRoutes);
  app.use('/api/impact-reports', impactReportRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/payments', paymentRoutes);

  // Vite middleware for development or static serving for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CSR Connect] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
