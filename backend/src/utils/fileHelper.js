const fs = require('fs');
const path = require('path');

const ensureDirExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const safeDeleteFile = (filePath) => {
  if (!filePath) return;
  const resolved = path.resolve(filePath);
  if (fs.existsSync(resolved)) {
    fs.unlink(resolved, (err) => {
      if (err && process.env.NODE_ENV !== 'test') {
        console.error(`[FileHelper] Failed to delete ${resolved}:`, err.message);
      }
    });
  }
};

module.exports = { ensureDirExists, safeDeleteFile };
