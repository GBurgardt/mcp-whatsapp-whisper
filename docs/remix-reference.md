# Remix.js Framework Reference

## Core Concepts

### File-based Routing

Remix uses a file-based routing system where files in `app/routes/` automatically become routes:

- `app/routes/_index.tsx` → `/`
- `app/routes/about.tsx` → `/about`
- `app/routes/blog.$slug.tsx` → `/blog/:slug` (dynamic)
- `app/routes/users.$userId.projects.$projectId.tsx` → `/users/:userId/projects/:projectId`

**Special Characters in Routes:**
- `$` - Dynamic segment parameter
- `.` - URL separator (creates nested URLs)
- `_` - Layout route (doesn't add to URL)
- `()` - Optional segment
- `[]` - Escape special characters

### Data Loading with Loaders

Loaders run on the server and provide data to components:

```typescript
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import type { LoaderFunctionArgs } from "@remix-run/node";

export async function loader({ params, request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const searchTerm = url.searchParams.get("q");
  
  // This runs ONLY on the server
  const data = await db.posts.findMany({
    where: { userId: params.userId }
  });
  
  return json({ posts: data, searchTerm });
}

export default function Component() {
  const { posts, searchTerm } = useLoaderData<typeof loader>();
  return <div>{/* Use data here */}</div>;
}
```

### Actions for Mutations

Actions handle non-GET requests (POST, PUT, DELETE, PATCH):

```typescript
import { redirect, json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";

export async function action({ request, params }: ActionFunctionArgs) {
  const formData = await request.formData();
  const title = formData.get("title");
  
  // Validate
  if (!title) {
    return json(
      { errors: { title: "Title is required" } },
      { status: 400 }
    );
  }
  
  // Mutate
  const post = await db.post.create({
    data: { title, userId: params.userId }
  });
  
  // Redirect
  return redirect(`/posts/${post.id}`);
}

export default function NewPost() {
  const actionData = useActionData<typeof action>();
  
  return (
    <Form method="post">
      <input name="title" />
      {actionData?.errors?.title && (
        <span>{actionData.errors.title}</span>
      )}
      <button type="submit">Create</button>
    </Form>
  );
}
```

### Forms and Fetchers

**Using Form Component:**
```typescript
import { Form } from "@remix-run/react";

// Navigates and reloads the page
<Form method="post" action="/posts">
  <input name="title" />
  <button>Submit</button>
</Form>
```

**Using useFetcher (no navigation):**
```typescript
import { useFetcher } from "@remix-run/react";

function LikeButton({ postId }) {
  const fetcher = useFetcher();
  const isLiking = fetcher.state !== "idle";
  
  return (
    <fetcher.Form method="post" action={`/posts/${postId}/like`}>
      <button disabled={isLiking}>
        {isLiking ? "Liking..." : "Like"}
      </button>
    </fetcher.Form>
  );
}
```

### Nested Routes and Outlets

Parent routes can render child routes using `<Outlet />`:

```typescript
// app/routes/dashboard.tsx (parent)
import { Outlet } from "@remix-run/react";

export default function Dashboard() {
  return (
    <div>
      <nav>{/* Dashboard nav */}</nav>
      <Outlet /> {/* Child routes render here */}
    </div>
  );
}

// app/routes/dashboard.settings.tsx (child)
export default function Settings() {
  return <div>Settings content</div>;
}
```

### Meta Tags and SEO

```typescript
import type { MetaFunction } from "@remix-run/node";

export const meta: MetaFunction<typeof loader> = ({ data, params }) => {
  return [
    { title: data ? `${data.post.title} | My Site` : "My Site" },
    { name: "description", content: data?.post.excerpt },
    { property: "og:title", content: data?.post.title },
  ];
};
```

### Error Boundaries

Handle errors gracefully at route level:

```typescript
import { useRouteError, isRouteErrorResponse } from "@remix-run/react";

export function ErrorBoundary() {
  const error = useRouteError();
  
  if (isRouteErrorResponse(error)) {
    return (
      <div>
        <h1>{error.status} {error.statusText}</h1>
        <p>{error.data}</p>
      </div>
    );
  } else if (error instanceof Error) {
    return (
      <div>
        <h1>Error</h1>
        <p>{error.message}</p>
      </div>
    );
  } else {
    return <h1>Unknown Error</h1>;
  }
}
```

### Headers and Caching

```typescript
import type { HeadersFunction } from "@remix-run/node";

export const headers: HeadersFunction = ({ loaderHeaders }) => {
  return {
    "Cache-Control": "max-age=300, s-maxage=3600",
  };
};
```

### Resource Routes

Routes without UI components (API endpoints, file downloads):

```typescript
// app/routes/api.posts.$postId.ts
import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";

export async function loader({ params }: LoaderFunctionArgs) {
  const post = await db.post.findUnique({
    where: { id: params.postId }
  });
  
  if (!post) {
    throw new Response("Not Found", { status: 404 });
  }
  
  return json(post);
}
```

### Progressive Enhancement

Forms work without JavaScript by default:

```typescript
// This works with or without JavaScript
<Form method="post">
  <input name="email" type="email" required />
  <button>Subscribe</button>
</Form>

// Enhance with JavaScript when available
const navigation = useNavigation();
const isSubmitting = navigation.state === "submitting";
```

### Loading States

```typescript
import { useNavigation } from "@remix-run/react";

function GlobalLoadingIndicator() {
  const navigation = useNavigation();
  
  return navigation.state === "loading" ? (
    <div className="loading-bar" />
  ) : null;
}
```

### Prefetching

```typescript
import { Link, PrefetchPageLinks } from "@remix-run/react";

// Prefetch on hover/focus
<Link to="/about" prefetch="intent">About</Link>

// Prefetch immediately
<Link to="/contact" prefetch="render">Contact</Link>

// Prefetch specific page
<PrefetchPageLinks page="/products" />
```

## Common Patterns

### Authentication Check in Loader

```typescript
export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  // Throws redirect if not authenticated
  
  return json({ user });
}
```

### Form Validation

```typescript
export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const email = formData.get("email");
  
  const errors: Record<string, string> = {};
  
  if (!email || !email.includes("@")) {
    errors.email = "Invalid email";
  }
  
  if (Object.keys(errors).length > 0) {
    return json({ errors }, { status: 400 });
  }
  
  // Process valid form...
}
```

### Optimistic UI

```typescript
function TodoItem({ todo }) {
  const fetcher = useFetcher();
  
  const isDeleting = fetcher.formData?.get("intent") === "delete";
  
  return (
    <li style={{ opacity: isDeleting ? 0.5 : 1 }}>
      {todo.text}
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="delete" />
        <button>Delete</button>
      </fetcher.Form>
    </li>
  );
}
```

### Deferred Data Loading

```typescript
import { defer } from "@remix-run/node";
import { Await, useLoaderData } from "@remix-run/react";
import { Suspense } from "react";

export async function loader() {
  const criticalData = await getCriticalData();
  const slowDataPromise = getSlowData(); // Don't await
  
  return defer({
    critical: criticalData,
    slow: slowDataPromise,
  });
}

export default function Component() {
  const { critical, slow } = useLoaderData<typeof loader>();
  
  return (
    <div>
      <h1>{critical.title}</h1>
      <Suspense fallback={<div>Loading...</div>}>
        <Await resolve={slow}>
          {(data) => <div>{data.content}</div>}
        </Await>
      </Suspense>
    </div>
  );
}
```

## File Structure Conventions

```
app/
├── routes/                 # All routes
│   ├── _index.tsx         # Homepage
│   ├── about.tsx          # /about
│   ├── blog._index.tsx    # /blog (index)
│   ├── blog.$slug.tsx     # /blog/:slug
│   └── api/               # API routes folder
├── components/            # Shared components
├── utils/                 # Utilities
├── styles/               # CSS files
└── root.tsx              # Root layout
```

## Environment Variables

Access environment variables safely:

```typescript
// Server-side only
export async function loader() {
  const apiKey = process.env.SECRET_API_KEY;
  // Use apiKey...
}

// Client-safe variables (prefixed with PUBLIC_)
export async function loader() {
  return json({
    ENV: {
      PUBLIC_API_URL: process.env.PUBLIC_API_URL,
    }
  });
}
```

## Deployment Considerations

- Loaders run on every request in production
- Use appropriate caching headers
- Consider CDN for static assets
- Database connections should use connection pooling
- Environment variables must be set on the server

## Common Gotchas

1. **Loaders always run on the server** - Never include sensitive data in component code
2. **Actions trigger before loaders** - On POST requests, action runs first
3. **Forms default to current route** - Specify `action` prop if submitting elsewhere
4. **Relative imports in routes** - Use `~` alias or configure paths
5. **Fetcher vs Form** - Use Fetcher for non-navigating mutations
6. **Error boundaries catch errors in loaders/actions too**
7. **URL state is shareable** - Prefer URL params over local state when possible

## Migration from React Router

Most React Router knowledge transfers directly:
- `<Link>`, `<NavLink>`, `useNavigate()` work the same
- Main additions: loaders, actions, forms
- Routes defined by file system instead of JSX