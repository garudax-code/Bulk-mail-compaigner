import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/error.middleware';
import uploadRouter from './routes/upload.routes';
import { apiRouter } from './routes/index';
import { logger } from './utils/logger';
import { cleanupTempFiles } from "./services/cleanup.service";

const app = express();

app.use(cors({ 
  origin: env.corsOrigin, 
  credentials: true 
}));
app.use(express.json());
app.use(express.urlencoded({ 
  extended:true,
  limit:"40mb"
}));

app.get('/api/health', (_req,res)=>{
  res.json({
    ok:true
  });
});
app.use((req,res,next)=>{
 console.log(req.method, req.url);
 next();
});
app.use('/api', uploadRouter);
app.use(
 "/api",
 apiRouter
);
app.listen(env.port,()=>{
 console.log(`Server running on ${env.port}`);
});