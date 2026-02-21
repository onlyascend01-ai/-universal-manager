const fs = require('fs-extra');
const path = require('path');

class FileManager {
  constructor(baseDir) {
    this.baseDir = baseDir || process.cwd();
  }

  resolvePath(filePath) {
    return path.resolve(this.baseDir, filePath);
  }

  async listFiles(dirPath = '.') {
    const fullPath = this.resolvePath(dirPath);
    try {
        const files = await fs.readdir(fullPath, { withFileTypes: true });
        return files.map(file => ({
            name: file.name,
            isDirectory: file.isDirectory(),
            path: path.relative(this.baseDir, path.join(fullPath, file.name))
        }));
    } catch (error) {
        throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  async readFile(filePath) {
    const fullPath = this.resolvePath(filePath);
    try {
        return await fs.readFile(fullPath, 'utf8');
    } catch (error) {
        throw new Error(`Failed to read file: ${error.message}`);
    }
  }

  async writeFile(filePath, content) {
    const fullPath = this.resolvePath(filePath);
    try {
        await fs.outputFile(fullPath, content);
        return true;
    } catch (error) {
        throw new Error(`Failed to write file: ${error.message}`);
    }
  }

  async createDirectory(dirPath) {
      const fullPath = this.resolvePath(dirPath);
      try {
          await fs.ensureDir(fullPath);
          return true;
      } catch (error) {
          throw new Error(`Failed to create directory: ${error.message}`);
      }
  }

  async deletePath(filePath) {
      const fullPath = this.resolvePath(filePath);
      try {
          await fs.remove(fullPath);
          return true;
      } catch (error) {
          throw new Error(`Failed to delete: ${error.message}`);
      }
  }
}

module.exports = FileManager;
