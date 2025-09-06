import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { RemixContext, REMIX_KEYWORDS } from './types.js';
import { Logger } from './logger.js';

export class RemixDetector {
  private logger: Logger;
  private projectPath: string;
  private isRemixCached: boolean | null = null;

  constructor(projectPath: string, logger: Logger) {
    this.projectPath = projectPath;
    this.logger = logger;
  }

  /**
   * Check if the current project is a Remix project
   */
  isRemixProject(): boolean {
    // Use cache if available
    if (this.isRemixCached !== null) {
      return this.isRemixCached;
    }

    try {
      // Check package.json for Remix dependencies
      const packageJsonPath = join(this.projectPath, 'package.json');
      
      if (!existsSync(packageJsonPath)) {
        this.logger.debug('package.json not found');
        this.isRemixCached = false;
        return false;
      }

      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      const deps = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies
      };

      // Check for Remix-specific packages
      const hasRemixDeps = Object.keys(deps).some(dep => 
        dep.includes('@remix-run') || dep === 'remix'
      );

      if (hasRemixDeps) {
        this.logger.info('Remix project detected via package.json');
        this.isRemixCached = true;
        return true;
      }

      // Check for Remix app structure
      const hasRoutesFolder = existsSync(join(this.projectPath, 'app', 'routes'));
      const hasRemixConfig = existsSync(join(this.projectPath, 'remix.config.js')) ||
                             existsSync(join(this.projectPath, 'remix.config.ts'));

      this.isRemixCached = hasRoutesFolder || hasRemixConfig;
      
      if (this.isRemixCached) {
        this.logger.info('Remix project detected via project structure');
      }

      return this.isRemixCached;
    } catch (error) {
      this.logger.error('Error detecting Remix project', error);
      this.isRemixCached = false;
      return false;
    }
  }

  /**
   * Check if a message contains Remix-related keywords
   */
  detectKeywordsInMessage(message: string): string[] {
    if (!message) return [];

    const lowerMessage = message.toLowerCase();
    const detectedKeywords = REMIX_KEYWORDS.filter(keyword => 
      lowerMessage.includes(keyword.toLowerCase())
    );

    if (detectedKeywords.length > 0) {
      this.logger.debug('Detected Remix keywords in message', detectedKeywords);
    }

    return detectedKeywords;
  }

  /**
   * Check if a file path is a Remix route file
   */
  isRemixRouteFile(filepath: string): boolean {
    if (!filepath) return false;

    const normalizedPath = filepath.replace(/\\/g, '/');
    const isRoute = normalizedPath.includes('app/routes/') || 
                   normalizedPath.includes('app/root.tsx') ||
                   normalizedPath.includes('remix.config');

    if (isRoute) {
      this.logger.debug('Detected Remix route file', { filepath });
    }

    return isRoute;
  }

  /**
   * Get full context analysis
   */
  analyzeContext(message?: string, activeFile?: string): RemixContext {
    const isRemixProject = this.isRemixProject();
    const detectedKeywords = message ? this.detectKeywordsInMessage(message) : [];
    const hasRemixKeywords = detectedKeywords.length > 0;
    const isEditingRemixFile = activeFile ? this.isRemixRouteFile(activeFile) : false;

    const context: RemixContext = {
      isRemixProject,
      projectPath: this.projectPath,
      hasRemixKeywords: hasRemixKeywords || isEditingRemixFile,
      detectedKeywords
    };

    this.logger.debug('Context analysis complete', context);
    return context;
  }

  /**
   * Determine if documentation should be provided
   */
  shouldProvideDocumentation(message?: string, activeFile?: string): boolean {
    const context = this.analyzeContext(message, activeFile);
    
    // Provide docs if:
    // 1. It's a Remix project AND
    // 2. Either keywords are detected OR user is editing Remix files
    const shouldProvide = context.isRemixProject && context.hasRemixKeywords;
    
    this.logger.info('Documentation decision', { shouldProvide, context });
    return shouldProvide;
  }

  /**
   * Clear the cache (useful if project structure changes)
   */
  clearCache(): void {
    this.isRemixCached = null;
    this.logger.debug('Cache cleared');
  }
}