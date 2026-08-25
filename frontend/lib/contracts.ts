import { z } from 'zod';

export const LocaleSchema = z.enum(['en', 'hi', 'hi-Latn', 'bn', 'ta', 'te']);
export type Locale = z.infer<typeof LocaleSchema>;

export const SourceSchema = z.object({
  source_id: z.string().min(1).max(40),
  title: z.string().min(1).max(240),
  url: z.string().url().refine((value) => value.startsWith('https://'), 'Sources must use HTTPS'),
}).strict();
export type Source = z.infer<typeof SourceSchema>;

const ToneSchema = z.enum(['neutral', 'info', 'success', 'warning', 'danger']);
const StatusSchema = z.enum(['possible', 'check', 'ready', 'pending', 'complete', 'blocked']);
const FieldOptionSchema = z.object({ label: z.string().min(1).max(100), value: z.string().min(1).max(100) }).strict();
const FormFieldSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
  label: z.string().min(1).max(160),
  type: z.enum(['text', 'number', 'select']),
  required: z.boolean(),
  placeholder: z.string().max(160).nullable().optional(),
  options: z.array(FieldOptionSchema).max(20).nullable().optional(),
}).strict();

export const UiItemSchema = z.object({
  title: z.string().max(180).nullable().optional(),
  label: z.string().max(180).nullable().optional(),
  content: z.string().max(360).nullable().optional(),
  detail: z.string().max(360).nullable().optional(),
  description: z.string().max(360).nullable().optional(),
  date: z.string().max(80).nullable().optional(),
  value: z.string().max(160).nullable().optional(),
  status: StatusSchema.nullable().optional(),
  source_id: z.string().max(40).nullable().optional(),
}).strict().refine(
  (item) => Boolean(item.title || item.label || item.content || item.detail || item.description || item.date || item.value),
  'UI items need visible content',
);
export type UiItem = z.infer<typeof UiItemSchema>;

export const UiPropertiesSchema = z.object({
  title: z.string().max(220).nullable().optional(),
  content: z.string().max(700).nullable().optional(),
  description: z.string().max(500).nullable().optional(),
  label: z.string().max(160).nullable().optional(),
  tone: ToneSchema.nullable().optional(),
  variant: z.enum(['plain', 'outlined', 'soft', 'emphasis']).nullable().optional(),
  items: z.array(UiItemSchema).max(10).nullable().optional(),
  fields: z.array(FormFieldSchema).min(1).max(5).nullable().optional(),
  submit_label: z.string().max(100).nullable().optional(),
  source_ids: z.array(z.string().min(1).max(40)).max(8).nullable().optional(),
  source_id: z.string().min(1).max(40).nullable().optional(),
  value: z.number().min(0).max(100).nullable().optional(),
  max_value: z.number().gt(0).max(100).nullable().optional(),
  columns: z.array(z.string().max(220)).max(6).nullable().optional(),
  rows: z.array(z.array(z.string().max(220)).max(6)).max(8).nullable().optional(),
}).strict();
export type UiProperties = z.infer<typeof UiPropertiesSchema>;

const UiStyleSchema = z.object({
  layout: z.enum(['stack', 'row', 'grid']).nullable().optional(),
  columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).nullable().optional(),
  gap: z.enum(['xs', 'sm', 'md', 'lg']).nullable().optional(),
  align: z.enum(['start', 'center', 'end', 'stretch']).nullable().optional(),
  emphasis: z.enum(['muted', 'normal', 'strong']).nullable().optional(),
}).strict();

export type OpenJsonUiComponent = {
  id?: string | null;
  type: string;
  properties?: UiProperties | null;
  children?: OpenJsonUiComponent[] | null;
  style?: z.infer<typeof UiStyleSchema> | null;
};

export const OpenJsonUiComponentSchema: z.ZodType<OpenJsonUiComponent> = z.lazy(() => z.object({
  id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,79}$/).nullable().optional(),
  type: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,59}$/),
  properties: UiPropertiesSchema.nullable().optional(),
  children: z.array(OpenJsonUiComponentSchema).max(16).nullable().optional(),
  style: UiStyleSchema.nullable().optional(),
}).strict().superRefine((component, ctx) => {
  const type = component.type.toLowerCase();
  const hasProperties = component.properties && Object.values(component.properties).some((value) => value != null && value !== '' && (!Array.isArray(value) || value.length > 0));
  if (type !== 'divider' && !component.children?.length && !hasProperties) ctx.addIssue({ code: 'custom', message: 'Components need visible properties or children' });
  if (type === 'question-form' && !component.properties?.fields) ctx.addIssue({ code: 'custom', message: 'question-form requires fields' });
  if (type === 'source-list' && !component.properties?.source_ids) ctx.addIssue({ code: 'custom', message: 'source-list requires source_ids' });
  if (['source-button', 'source-link', 'link'].includes(type) && !component.properties?.source_id) ctx.addIssue({ code: 'custom', message: `${type} requires source_id` });
  if (['progress', 'progress-bar'].includes(type) && component.properties?.value == null) ctx.addIssue({ code: 'custom', message: 'progress requires value' });
}));

export const OpenJsonUiSchema = z.object({
  type: z.literal('open-json-ui'),
  spec: z.object({
    version: z.literal('1.0'),
    components: z.array(OpenJsonUiComponentSchema).min(1).max(8),
  }).strict(),
}).strict();
export type OpenJsonUi = z.infer<typeof OpenJsonUiSchema>;

function containsType(components: OpenJsonUiComponent[], type: string): boolean {
  return components.some((component) => component.type.toLowerCase() === type || containsType(component.children ?? [], type));
}

export const AssistantTurnSchema = z.object({
  status: z.enum(['clarify', 'answered', 'no_source', 'refused', 'crisis']),
  answer: z.string().min(1).max(8000),
  ui: OpenJsonUiSchema,
  sources: z.array(SourceSchema).max(8),
  notices: z.array(z.string().min(1).max(500)).max(12),
}).strict().superRefine((turn, ctx) => {
  if (turn.status === 'clarify' && !containsType(turn.ui.spec.components, 'question-form')) {
    ctx.addIssue({ code: 'custom', message: 'Clarification turns require a question-form', path: ['ui'] });
  }
});
export type AssistantTurn = z.infer<typeof AssistantTurnSchema>;

export const ChatMessageSchema = z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(4000) }).strict();
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatRequestSchema = z.object({
  session_id: z.string().min(8).max(80),
  locale: LocaleSchema,
  messages: z.array(ChatMessageSchema).min(1).max(8),
  form_values: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.form_values && Object.keys(value.form_values).length > 5) {
    ctx.addIssue({ code: 'custom', message: 'At most five form values are allowed', path: ['form_values'] });
  }
});

export function safeTurn(value: unknown): AssistantTurn | null {
  const result = AssistantTurnSchema.safeParse(value);
  return result.success ? result.data : null;
}
