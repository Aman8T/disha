'use client';

import { FormEvent, Fragment, ReactNode, useState } from 'react';
import type { OpenJsonUi as OpenJsonUiPayload, OpenJsonUiComponent, Source, UiItem } from '../lib/contracts';
import type { Dictionary } from '../lib/i18n';

type Props = {
  payload: OpenJsonUiPayload;
  sources: Source[];
  dictionary: Dictionary;
  disabled?: boolean;
  onFormSubmit: (values: Record<string, string | number | boolean | null>) => void;
};

type NodeProps = Omit<Props, 'payload'> & { component: OpenJsonUiComponent };

function sourceMap(sources: Source[]) {
  return new Map(sources.map((source) => [source.source_id, source]));
}

function linkedSource(explicitId: string | null | undefined, textValues: Array<string | null | undefined>, sources: Source[]) {
  const registry = sourceMap(sources);
  if (explicitId) return registry.get(explicitId);
  const citedIds = new Set<string>();
  for (const value of textValues) {
    if (!value) continue;
    for (const match of value.matchAll(/\[([A-Za-z0-9_-]{1,40})\]/g)) {
      if (registry.has(match[1])) citedIds.add(match[1]);
    }
  }
  if (citedIds.size !== 1) return undefined;
  return registry.get([...citedIds][0]);
}

function SurfaceLink({ source, label, dictionary, compact = false }: { source: Source; label?: string | null; dictionary: Dictionary; compact?: boolean }) {
  const cleanLabel = (label || source.title).replace(/\[[A-Za-z0-9_-]{1,40}\]/g, '').replace(/\s{2,}/g, ' ').trim();
  const accessibleLabel = `${dictionary.openSource}: ${cleanLabel}`;
  return <>
    <a className={compact ? 'item-hit-area' : 'card-hit-area'} href={source.url} target="_blank" rel="noreferrer" aria-label={accessibleLabel} />
    <span className={compact ? 'item-link-label' : 'card-link-label'} aria-hidden="true">{dictionary.openSource}<span>↗</span></span>
  </>;
}

export function CitedText({ text, sources }: { text: string; sources: Source[] }) {
  const registry = sourceMap(sources);
  const parts = text.split(/(\[[A-Za-z0-9_-]{1,40}\]|\*\*[^*\n]{1,160}\*\*)/g);
  return <>{parts.map((part, index) => {
    const match = /^\[([A-Za-z0-9_-]{1,40})\]$/.exec(part);
    const source = match ? registry.get(match[1]) : undefined;
    if (source) return <sup key={`${source.source_id}-${index}`}><a className="inline-citation" href={source.url} target="_blank" rel="noreferrer" aria-label={`Source: ${source.title}`}>{source.source_id}</a></sup>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={`${part}-${index}`}><CitedText text={part.slice(2, -2)} sources={sources} /></strong>;
    return <Fragment key={`${part}-${index}`}>{part}</Fragment>;
  })}</>;
}

function SourceLinks({ ids, sources, label }: { ids: string[]; sources: Source[]; label: string }) {
  const registry = sourceMap(sources);
  const safeSources = ids.map((id) => registry.get(id)).filter((source): source is Source => Boolean(source));
  if (!safeSources.length) return null;
  return <div className="source-list"><h3>{label}</h3><ul>{safeSources.map((source) => <li key={source.source_id}><a href={source.url} target="_blank" rel="noreferrer"><span>{source.source_id}</span><strong>{source.title}</strong><span aria-hidden="true">↗</span></a></li>)}</ul></div>;
}

function visibleTitle(item: UiItem) {
  return item.title ?? item.label ?? item.content ?? item.value ?? '';
}

function visibleDetail(item: UiItem) {
  return item.detail ?? item.description ?? (item.title || item.label ? item.content : null);
}

function layoutClasses(component: OpenJsonUiComponent) {
  const style = component.style;
  const properties = component.properties;
  return [
    'oj-component',
    `oj-type-${component.type.toLowerCase()}`,
    `tone-${properties?.tone ?? 'neutral'}`,
    `variant-${properties?.variant ?? 'plain'}`,
    style?.layout ? `layout-${style.layout}` : '',
    style?.columns ? `columns-${style.columns}` : '',
    style?.gap ? `gap-${style.gap}` : '',
    style?.align ? `align-${style.align}` : '',
    style?.emphasis ? `emphasis-${style.emphasis}` : '',
  ].filter(Boolean).join(' ');
}

function Children({ component, ...props }: NodeProps) {
  return <>{(component.children ?? []).map((child, index) => <OpenJsonUiNode key={child.id ?? `${child.type}-${index}`} component={child} {...props} />)}</>;
}

function QuestionCard({ component, sources, disabled, onFormSubmit }: NodeProps) {
  const [values, setValues] = useState<Record<string, string | number | boolean | null>>({});
  const properties = component.properties;
  const fields = properties?.fields ?? [];
  if (!fields.length || fields.length > 5) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    onFormSubmit(values);
  }

  return <form className="question-card" onSubmit={submit}>
    {properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}
    {properties?.description && <p><CitedText text={properties.description} sources={sources} /></p>}
    <div className="question-fields">{fields.map((field) => <label key={field.id}><span>{field.label}{field.required && <em aria-hidden="true"> *</em>}</span>{field.type === 'select' ? <select required={field.required} value={String(values[field.id] ?? '')} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}><option value="">—</option>{(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input required={field.required} type={field.type} inputMode={field.type === 'number' ? 'numeric' : undefined} placeholder={field.placeholder ?? undefined} value={String(values[field.id] ?? '')} onChange={(event) => setValues((current) => ({ ...current, [field.id]: field.type === 'number' && event.target.value ? Number(event.target.value) : event.target.value }))} />}</label>)}</div>
    <button type="submit" disabled={disabled}>{properties?.submit_label ?? 'Continue'}<span aria-hidden="true">→</span></button>
  </form>;
}

function Checklist({ component, sources, dictionary }: NodeProps) {
  const items = component.properties?.items ?? [];
  const [checked, setChecked] = useState<boolean[]>(() => items.map((item) => item.status === 'complete'));
  if (!items.length) return null;
  return <section className="ui-section ui-checklist">
    {component.properties?.title && <h3><CitedText text={component.properties.title} sources={sources} /></h3>}
    <ul>{items.map((item, index) => {
      const source = linkedSource(item.source_id, [item.title, item.label, item.content, item.detail, item.description, item.value], sources);
      return <li key={`${visibleTitle(item)}-${index}`}><label><input type="checkbox" checked={checked[index] ?? false} onChange={() => setChecked((current) => current.map((value, itemIndex) => itemIndex === index ? !value : value))} /><span><strong><CitedText text={visibleTitle(item)} sources={sources} /></strong>{visibleDetail(item) && <small><CitedText text={visibleDetail(item) ?? ''} sources={sources} /></small>}</span></label>{source && <a className="checklist-source-link" href={source.url} target="_blank" rel="noreferrer">{dictionary.openSource}<span aria-hidden="true">↗</span></a>}</li>;
    })}</ul>
  </section>;
}

function TabSet({ component, sources, ...props }: NodeProps) {
  const children = component.children ?? [];
  const labels = component.properties?.items ?? [];
  const [active, setActive] = useState(0);
  if (!children.length) return null;
  return <section className="ui-tabs">
    {component.properties?.title && <h3><CitedText text={component.properties.title} sources={sources} /></h3>}
    <div className="tab-list" role="tablist">{children.map((child, index) => <button key={child.id ?? index} type="button" role="tab" aria-selected={active === index} onClick={() => setActive(index)}>{visibleTitle(labels[index] ?? {}) || child.properties?.title || `Tab ${index + 1}`}</button>)}</div>
    <div role="tabpanel"><OpenJsonUiNode component={children[active]} sources={sources} {...props} /></div>
  </section>;
}

function GenericItems({ items, sources, dictionary }: { items: UiItem[]; sources: Source[]; dictionary: Dictionary }) {
  if (!items.length) return null;
  return <ul className="generic-list">{items.map((item, index) => {
    const source = linkedSource(item.source_id, [item.title, item.label, item.content, item.detail, item.description, item.value], sources);
    return <li className={source ? 'linked-list-item' : undefined} key={`${visibleTitle(item)}-${index}`}><div><strong><CitedText text={visibleTitle(item)} sources={sources} /></strong>{item.status && <span className={`option-status status-${item.status}`}>{item.status}</span>}</div>{visibleDetail(item) && <p><CitedText text={visibleDetail(item) ?? ''} sources={sources} /></p>}{source && <SurfaceLink source={source} label={visibleTitle(item)} dictionary={dictionary} compact />}</li>;
  })}</ul>;
}

function OpenJsonUiNode(props: NodeProps): ReactNode {
  const { component, sources, dictionary } = props;
  const type = component.type.toLowerCase();
  const properties = component.properties;
  const items = properties?.items ?? [];
  const className = layoutClasses(component);

  if (['container', 'stack', 'row', 'grid', 'section'].includes(type)) {
    return <section className={`${className} ui-container`}>
      {properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}
      {properties?.description && <p className="ui-description"><CitedText text={properties.description} sources={sources} /></p>}
      <div className="ui-children"><Children {...props} /></div>
    </section>;
  }
  if (type === 'card') {
    const sourceActionTypes = new Set(['source-button', 'source-link', 'link']);
    const sourceActions = (component.children ?? []).filter((child) => sourceActionTypes.has(child.type.toLowerCase()));
    const contentChildren = (component.children ?? []).filter((child) => !sourceActionTypes.has(child.type.toLowerCase()));
    const action = sourceActions.length === 1 ? sourceActions[0] : undefined;
    const actionSource = action ? linkedSource(action.properties?.source_id, [], sources) : undefined;
    const inferredSource = linkedSource(properties?.source_id, [properties?.title, properties?.content, properties?.description], sources);
    const source = actionSource ?? inferredSource;
    const cardIsLink = Boolean(source && !items.length && !contentChildren.length && sourceActions.length <= 1);
    return <article className={`${className} ui-card${cardIsLink ? ' ui-linked-card' : ''}`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}{properties?.content && <p><CitedText text={properties.content} sources={sources} /></p>}{properties?.description && <p className="ui-description"><CitedText text={properties.description} sources={sources} /></p>}<GenericItems items={items} sources={sources} dictionary={dictionary} />{contentChildren.map((child, index) => <OpenJsonUiNode key={child.id ?? `${child.type}-${index}`} component={child} sources={sources} dictionary={dictionary} disabled={props.disabled} onFormSubmit={props.onFormSubmit} />)}{!cardIsLink && sourceActions.map((child, index) => <OpenJsonUiNode key={child.id ?? `${child.type}-${index}`} component={child} sources={sources} dictionary={dictionary} disabled={props.disabled} onFormSubmit={props.onFormSubmit} />)}{cardIsLink && source && <SurfaceLink source={source} label={properties?.title} dictionary={dictionary} />}</article>;
  }
  if (['heading', 'title'].includes(type)) return <h3 className={className}><CitedText text={properties?.content ?? properties?.title ?? ''} sources={sources} /></h3>;
  if (['text', 'paragraph'].includes(type)) return <p className={`${className} ui-text`}><CitedText text={properties?.content ?? properties?.description ?? ''} sources={sources} /></p>;
  if (type === 'badge') return <span className={`${className} ui-badge`}>{properties?.label ?? properties?.content}</span>;
  if (type === 'callout') return <aside className={`${className} ui-callout`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<p><CitedText text={properties?.content ?? properties?.description ?? ''} sources={sources} /></p><Children {...props} /></aside>;
  if (type === 'divider') return <hr className={className} />;
  if (['list', 'options', 'option-list', 'comparison'].includes(type)) return <section className={`${className} ui-section`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<GenericItems items={items} sources={sources} dictionary={dictionary} /><Children {...props} /></section>;
  if (['steps', 'step-list'].includes(type)) return <section className={`${className} ui-section`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<ol className="step-list">{items.map((item, index) => {
    const source = linkedSource(item.source_id, [item.title, item.label, item.content, item.detail, item.description, item.value], sources);
    return <li className={source ? 'linked-step' : undefined} key={`${visibleTitle(item)}-${index}`}><span>{index + 1}</span><div><strong><CitedText text={visibleTitle(item)} sources={sources} /></strong>{visibleDetail(item) && <p><CitedText text={visibleDetail(item) ?? ''} sources={sources} /></p>}</div>{source && <SurfaceLink source={source} label={visibleTitle(item)} dictionary={dictionary} compact />}</li>;
  })}</ol><Children {...props} /></section>;
  if (type === 'timeline') return <section className={`${className} ui-section`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<ol className="timeline">{items.map((item, index) => {
    const source = linkedSource(item.source_id, [item.title, item.label, item.content, item.detail, item.description, item.date, item.value], sources);
    return <li className={source ? 'linked-timeline-item' : undefined} key={`${item.date}-${index}`}><time>{item.date ?? '—'}</time><div><strong><CitedText text={visibleTitle(item)} sources={sources} /></strong>{visibleDetail(item) && <p><CitedText text={visibleDetail(item) ?? ''} sources={sources} /></p>}</div>{source && <SurfaceLink source={source} label={visibleTitle(item)} dictionary={dictionary} compact />}</li>;
  })}</ol></section>;
  if (type === 'table') return <section className={`${className} ui-table-wrap`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<div className="table-scroll"><table>{properties?.columns && <thead><tr>{properties.columns.map((column) => <th key={column} scope="col"><CitedText text={column} sources={sources} /></th>)}</tr></thead>}<tbody>{(properties?.rows ?? []).map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><CitedText text={cell} sources={sources} /></td>)}</tr>)}</tbody></table></div></section>;
  if (['key-value', 'details'].includes(type)) return <section className={`${className} ui-key-values`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}<dl>{items.map((item, index) => <div key={`${visibleTitle(item)}-${index}`}><dt><CitedText text={item.label ?? item.title ?? ''} sources={sources} /></dt><dd><CitedText text={item.value ?? item.content ?? item.detail ?? ''} sources={sources} /></dd></div>)}</dl></section>;
  if (['progress', 'progress-bar'].includes(type)) {
    const maximum = properties?.max_value ?? 100;
    const value = Math.min(properties?.value ?? 0, maximum);
    return <section className={`${className} ui-progress`}>{properties?.title && <div><strong><CitedText text={properties.title} sources={sources} /></strong><span>{Math.round((value / maximum) * 100)}%</span></div>}<progress value={value} max={maximum}>{value}/{maximum}</progress>{properties?.description && <p><CitedText text={properties.description} sources={sources} /></p>}</section>;
  }
  if (type === 'checklist') return <Checklist {...props} />;
  if (type === 'accordion') return <section className={`${className} ui-accordion`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}{items.map((item, index) => <details key={`${visibleTitle(item)}-${index}`}><summary><CitedText text={visibleTitle(item)} sources={sources} /></summary>{visibleDetail(item) && <p><CitedText text={visibleDetail(item) ?? ''} sources={sources} /></p>}</details>)}<Children {...props} /></section>;
  if (type === 'tabs') return <TabSet {...props} />;
  if (type === 'question-form') return <QuestionCard {...props} />;
  if (type === 'source-list') return <SourceLinks ids={properties?.source_ids ?? []} sources={sources} label={properties?.title ?? dictionary.sources} />;
  if (['source-button', 'source-link', 'link'].includes(type)) {
    const source = sourceMap(sources).get(properties?.source_id ?? '');
    if (!source) return null;
    return <a className={`${className} ${type === 'source-button' ? 'source-button' : 'source-link'}`} href={source.url} target="_blank" rel="noreferrer">{properties?.label ?? dictionary.openSource}<span aria-hidden="true">↗</span></a>;
  }

  const hasVisibleContent = properties?.title || properties?.content || properties?.description || items.length || component.children?.length;
  if (!hasVisibleContent) return null;
  const source = !items.length && !component.children?.length ? linkedSource(properties?.source_id, [properties?.title, properties?.content, properties?.description], sources) : undefined;
  return <section className={`${className} ui-card ui-generic${source ? ' ui-linked-card' : ''}`}>{properties?.title && <h3><CitedText text={properties.title} sources={sources} /></h3>}{properties?.content && <p><CitedText text={properties.content} sources={sources} /></p>}{properties?.description && <p className="ui-description"><CitedText text={properties.description} sources={sources} /></p>}<GenericItems items={items} sources={sources} dictionary={dictionary} /><Children {...props} />{source && <SurfaceLink source={source} label={properties?.title} dictionary={dictionary} />}</section>;
}

export function OpenJsonUi({ payload, ...props }: Props): ReactNode {
  return <div className="open-json-ui" data-open-json-ui-version={payload.spec.version}>{payload.spec.components.map((component, index) => <OpenJsonUiNode key={component.id ?? `${component.type}-${index}`} component={component} {...props} />)}</div>;
}
