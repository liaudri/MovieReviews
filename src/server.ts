import 'dotenv/config';
import { app } from './app.js';
import { connectToDatabase } from './config/database.js';

const port = Number(process.env.PORT ?? 3000);

async function startServer(): Promise<void> {
  await connectToDatabase();
  app.listen(port, () => {
    console.log(`Movie Reviews API listening on port ${port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Could not start the Movie Reviews API:', error);
  process.exitCode = 1;
});
