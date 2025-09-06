import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class ResourceManager {
  private logger: Logger;
  private documentationCache: string | null = null;
  
  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * Load the Remix documentation from file
   */
  private loadDocumentation(): string {
    if (this.documentationCache) {
      this.logger.debug('Using cached documentation');
      return this.documentationCache;
    }

    try {
      const docPath = join(dirname(__dirname), 'docs', 'remix-reference.md');
      this.documentationCache = readFileSync(docPath, 'utf-8');
      this.logger.info('Documentation loaded successfully');
      return this.documentationCache;
    } catch (error) {
      this.logger.error('Failed to load documentation', error);
      return '# Remix.js Documentation\n\nError: Could not load documentation file.';
    }
  }

  /**
   * Get the list of available resources
   */
  listResources(shouldProvide: boolean = true) {
    if (!shouldProvide) {
      this.logger.debug('Not providing resources (context check failed)');
      return { resources: [] };
    }

    const resources = [
      {
        uri: 'remix://docs/main',
        name: 'Remix.js Framework Reference',
        description: 'Comprehensive documentation for Remix.js including routing, loaders, actions, and best practices',
        mimeType: 'text/markdown'
      }
    ];

    this.logger.info('Listing resources', { count: resources.length });
    return { resources };
  }

  /**
   * Read a specific resource by URI
   */
  readResource(uri: string) {
    this.logger.debug('Reading resource', { uri });

    if (uri !== 'remix://docs/main') {
      this.logger.warn('Unknown resource requested', { uri });
      throw new Error(`Unknown resource: ${uri}`);
    }

    const documentation = this.loadDocumentation();

    return {
      contents: [
        {
          uri: 'remix://docs/main',
          mimeType: 'text/markdown',
          text: documentation
        }
      ]
    };
  }

  /**
   * Clear the documentation cache
   */
  clearCache(): void {
    this.documentationCache = null;
    this.logger.debug('Documentation cache cleared');
  }
}