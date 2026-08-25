import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CitedText, OpenJsonUi } from '../components/OpenJsonUi';
import type { OpenJsonUi as OpenJsonUiPayload, OpenJsonUiComponent } from '../lib/contracts';
import { dictionaries } from '../lib/i18n';

const sources = [{ source_id: 'S1', title: 'Official student page', url: 'https://example.gov.in/students' }];
const payload = (component: OpenJsonUiComponent): OpenJsonUiPayload => ({ type: 'open-json-ui', spec: { version: '1.0', components: [component] } });

describe('safe Open-JSON-UI renderer', () => {
  it('turns only registered citation markers into links', () => {
    const { container } = render(<p><CitedText text="Verified [S1], unknown [S2]." sources={sources} /></p>);
    expect(screen.getByRole('link', { name: 'Source: Official student page' })).toHaveAttribute('href', sources[0].url);
    expect(container).toHaveTextContent('[S2]');
  });

  it('renders bounded emphasis as safe React text', () => {
    const { container } = render(<p><CitedText text="**Keep ready** — verify [S1]." sources={sources} /></p>);
    expect(screen.getByText('Keep ready').tagName).toBe('STRONG');
    expect(container.querySelector('script')).toBeNull();
    expect(container).not.toHaveTextContent('**');
  });

  it('does not render a source button for an unknown source id', () => {
    const { container } = render(<OpenJsonUi payload={payload({ type: 'source-button', properties: { source_id: 'S2', label: 'Unsafe' } })} sources={sources} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    expect(container.querySelector('a')).toBeNull();
  });

  it('renders a registered source button with safe rel attributes', () => {
    render(<OpenJsonUi payload={payload({ type: 'source-button', properties: { source_id: 'S1', label: 'Verify' } })} sources={sources} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    expect(screen.getByRole('link', { name: /Verify/ })).toHaveAttribute('rel', 'noreferrer');
  });

  it('makes a resource card clickable from its single validated citation', () => {
    render(<OpenJsonUi payload={payload({ type: 'card', properties: { title: 'SWAYAM', content: 'Open official courses. [S1]' } })} sources={sources} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    const cardLink = screen.getByRole('link', { name: 'Open official source: SWAYAM' });
    expect(cardLink).toHaveAttribute('href', sources[0].url);
    expect(screen.getByText('Open official source')).toBeVisible();
  });

  it('turns a card source button into a restrained whole-card action', () => {
    const { container } = render(<OpenJsonUi payload={payload({ type: 'card', properties: { title: 'NPTEL', content: 'Government learning platform. [S1]' }, children: [{ type: 'source-button', properties: { source_id: 'S1', label: 'View course' } }] })} sources={sources} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Open official source: NPTEL' })).toHaveAttribute('href', sources[0].url);
    expect(container).toHaveTextContent('Open official source');
    expect(container).not.toHaveTextContent('View course');
    expect(container.querySelector('.source-button')).toBeNull();
  });

  it('makes a sourced step directly clickable', () => {
    render(<OpenJsonUi payload={payload({ type: 'steps', properties: { title: 'Start here', items: [{ title: 'Open SWAYAM', detail: 'Choose a course.', source_id: 'S1' }] } })} sources={sources} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Open official source: Open SWAYAM' })).toHaveAttribute('href', sources[0].url);
  });

  it('gives a novel semantic component a useful generic rendering', () => {
    render(<OpenJsonUi payload={payload({ type: 'government-task-navigator', properties: { title: 'Your route', content: 'Start with the official portal.' } })} sources={[]} dictionary={dictionaries.en} onFormSubmit={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Your route' })).toBeVisible();
    expect(screen.getByText('Start with the official portal.')).toBeVisible();
  });
});
