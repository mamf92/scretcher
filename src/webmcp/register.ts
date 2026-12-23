import { z } from 'zod';
import { ApiClientError } from '@/lib/noroff/api-client';

type Execution = { signal?: AbortSignal };

export function tool<S extends z.ZodObject>(
  name: string,
  description: string,
  schema: S,
  readOnly: boolean,
  run: (input: z.output<S>, execution: Execution) => unknown,
) {
  const inputSchema = z.toJSONSchema(schema, { target: 'draft-7', io: 'input' });
  delete inputSchema.$schema;
  return {
    name,
    description,
    inputSchema,
    annotations: { readOnlyHint: readOnly, untrustedContentHint: true, consequentialHint: false },
    async execute(input: unknown, execution: Execution = {}) {
      const parsed = schema.safeParse(input);
      if (!parsed.success)
        return JSON.stringify({
          error: 'Invalid tool arguments.',
          fields: parsed.error.issues.map((issue) => issue.path.join('.') || 'input'),
        });
      try {
        execution.signal?.throwIfAborted();
        return JSON.stringify(await run(parsed.data, execution));
      } catch (error) {
        if (execution.signal?.aborted) return JSON.stringify({ error: 'Request cancelled.' });
        const missing = error instanceof ApiClientError && error.statusCode === 404;
        return JSON.stringify({
          error: missing ? 'Product not found.' : 'Catalogue unavailable. Please retry.',
        });
      }
    },
  };
}

type Tool = ReturnType<typeof tool>;
type ModelContext = {
  registerTool: (tool: Tool, options: { signal: AbortSignal }) => void | Promise<void>;
};

// Chrome's imperative API associates each registration with a lifetime signal.
// Only unregister our own tools. Ordinary shopping stays available without WebMCP.
export function registerTools(
  tools: Tool[],
  status: (state: 'ready' | 'failed' | 'unavailable') => void,
  onCall?: (name: string) => void | (() => void),
) {
  const context = (document as Document & { modelContext?: ModelContext }).modelContext;
  if (!context?.registerTool) {
    status('unavailable');
    return;
  }
  const controller = new AbortController();
  const { signal } = controller;

  const register = async () => {
    try {
      await Promise.all(
        tools.map((definition) =>
          context.registerTool(
            {
              ...definition,
              execute(input: unknown, execution?: Execution) {
                if (signal.aborted)
                  return Promise.resolve(JSON.stringify({ error: 'Tool no longer available.' }));
                const onSuccess = onCall?.(definition.name);
                return definition
                  .execute(input, {
                    signal: execution?.signal
                      ? AbortSignal.any([signal, execution.signal])
                      : signal,
                  })
                  .then((result) => {
                    if (onSuccess && !signal.aborted && !JSON.parse(result).error) onSuccess();
                    return result;
                  });
              },
            },
            { signal },
          ),
        ),
      );
      if (!signal.aborted) status('ready');
    } catch {
      if (!signal.aborted) {
        controller.abort();
        status('failed');
        console.warn('WebMCP tools are unavailable in this browser.');
      }
    }
  };

  void register();
  return () => controller.abort();
}
