export interface RemixContext {
  isRemixProject: boolean;
  projectPath: string;
  hasRemixKeywords: boolean;
  detectedKeywords: string[];
}

export interface ServerConfig {
  projectPath: string;
  debug: boolean;
}

export const REMIX_KEYWORDS = [
  'remix',
  'loader',
  'action',
  'useFetcher',
  'useLoaderData',
  'useActionData',
  'useNavigation',
  'useSubmit',
  'Form',
  'meta function',
  'ErrorBoundary',
  'routes',
  '@remix-run',
  'LoaderFunctionArgs',
  'ActionFunctionArgs',
  'MetaFunction',
  'HeadersFunction',
  'defer',
  'Outlet'
] as const;