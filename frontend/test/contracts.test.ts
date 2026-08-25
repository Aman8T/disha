import { describe, expect, it } from 'vitest';
import { safeTurn } from '../lib/contracts';

const ui = (...components: object[]) => ({ type: 'open-json-ui', spec: { version: '1.0', components } });

describe('AssistantTurn contract', () => {
  it('accepts a safe Open-JSON-UI turn', () => {
    expect(safeTurn({ status: 'answered', answer: 'Verified. [S1]', ui: ui({ type: 'steps', properties: { title: 'Next step', items: [{ title: 'Verify. [S1]' }] } }), notices: [], sources: [{ source_id: 'S1', title: 'Official', url: 'https://example.gov.in/page' }] })).not.toBeNull();
  });

  it('accepts a novel semantic component with safe properties', () => {
    expect(safeTurn({ status: 'answered', answer: 'Ready.', ui: ui({ type: 'government-task-navigator', properties: { title: 'Your route', content: 'Start here.' } }), notices: [], sources: [] })).not.toBeNull();
  });

  it('rejects a turn without the Open-JSON-UI envelope', () => {
    expect(safeTurn({ status: 'answered', answer: 'Verified.', ui: { type: 'card' }, notices: [], sources: [] })).toBeNull();
  });

  it('rejects model-authored event handlers and raw style properties', () => {
    expect(safeTurn({ status: 'answered', answer: 'Bad.', ui: ui({ type: 'card', properties: { content: 'Bad', onClick: 'run()' }, style: { css: 'position:fixed' } }), notices: [], sources: [] })).toBeNull();
  });

  it('rejects non-HTTPS sources', () => {
    expect(safeTurn({ status: 'answered', answer: 'Bad', ui: ui({ type: 'text', properties: { content: 'Bad' } }), notices: [], sources: [{ source_id: 'S1', title: 'Bad', url: 'http://example.gov.in' }] })).toBeNull();
  });

  it('rejects clarification without a question-form', () => {
    expect(safeTurn({ status: 'clarify', answer: 'Tell me more.', notices: [], sources: [], ui: ui({ type: 'callout', properties: { content: 'Choose.' } }) })).toBeNull();
  });

  it('rejects question cards with more than five fields', () => {
    const fields = Array.from({ length: 6 }, (_, index) => ({ id: `field_${index}`, label: 'Field', type: 'text', required: false, placeholder: null, options: null }));
    expect(safeTurn({ status: 'clarify', answer: 'Tell me more.', notices: [], sources: [], ui: ui({ type: 'question-form', properties: { fields } }) })).toBeNull();
  });
});
