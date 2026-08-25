import { describe, expect, it } from 'vitest';
import { parseSseBlock } from '../lib/sse';

describe('SSE parser', () => {
  it('parses named JSON events', () => {
    expect(parseSseBlock('event: phase\ndata: {"label":"Checking official sources."}')).toEqual({ event: 'phase', data: { label: 'Checking official sources.' } });
  });

  it('fails closed for invalid JSON', () => {
    expect(parseSseBlock('event: turn\ndata: not-json')).toBeNull();
  });
});
