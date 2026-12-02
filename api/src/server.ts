import { createApp } from './app';
import { openDb } from './db/connection';

const port = Number(process.env.PORT ?? 3001);
const db = openDb();

createApp(db).listen(port, () => {
  console.log(`API em http://localhost:${port}`);
});
