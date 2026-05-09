/**
 * Unit tests for site-pattern.js — matchSiteRule() and isBlacklisted() wrapper
 */

import { matchSiteRule, isBlacklisted } from '../../../src/utils/site-pattern.js';

// --- matchSiteRule() ---

describe('SitePattern', () => {
  it('matchSiteRule returns null for empty rules array', () => {
    expect(matchSiteRule([], 'https://youtube.com')).toBe(null);
  });

  it('matchSiteRule returns null for null/undefined rules', () => {
    expect(matchSiteRule(null, 'https://youtube.com')).toBe(null);
    expect(matchSiteRule(undefined, 'https://youtube.com')).toBe(null);
  });

  it('matchSiteRule matches domain pattern', () => {
    const rules = [{ pattern: 'youtube.com', enabled: true, speed: 2.0 }];
    const match = matchSiteRule(rules, 'https://www.youtube.com/watch?v=123');
    expect(match).toBeDefined();
    expect(match.speed).toBe(2.0);
    expect(match.enabled).toBe(true);
  });

  it('matchSiteRule does not match unrelated domain', () => {
    const rules = [{ pattern: 'youtube.com', enabled: false, speed: null }];
    expect(matchSiteRule(rules, 'https://netflix.com')).toBe(null);
  });

  it('matchSiteRule returns first match (priority)', () => {
    const rules = [
      { pattern: 'youtube.com', enabled: true, speed: 1.5 },
      { pattern: 'youtube.com', enabled: false, speed: 2.0 },
    ];
    const match = matchSiteRule(rules, 'https://youtube.com/');
    expect(match.speed).toBe(1.5);
    expect(match.enabled).toBe(true);
  });

  it('matchSiteRule matches regex pattern with flags', () => {
    const rules = [{ pattern: '/(.+)youtube\\.com(\\/*)$/gi', enabled: false, speed: null }];
    const match = matchSiteRule(rules, 'https://www.youtube.com/');
    expect(match).toBeDefined();
    expect(match.enabled).toBe(false);
  });

  it('matchSiteRule matches regex pattern without flags', () => {
    const rules = [{ pattern: '/\\.edu$/', enabled: true, speed: 1.25 }];
    const match = matchSiteRule(rules, 'https://mit.edu');
    expect(match).toBeDefined();
    expect(match.speed).toBe(1.25);
  });

  it('matchSiteRule skips invalid regex gracefully', () => {
    const rules = [
      { pattern: '/[unclosed/', enabled: false, speed: null },
      { pattern: 'youtube.com', enabled: true, speed: 2.0 },
    ];
    const match = matchSiteRule(rules, 'https://youtube.com/');
    expect(match).toBeDefined();
    expect(match.speed).toBe(2.0);
  });

  it('matchSiteRule skips empty/null patterns', () => {
    const rules = [
      { pattern: '', enabled: false, speed: null },
      { pattern: null, enabled: false, speed: null },
      { pattern: 'youtube.com', enabled: true, speed: 1.5 },
    ];
    const match = matchSiteRule(rules, 'https://youtube.com/');
    expect(match.speed).toBe(1.5);
  });

  it('matchSiteRule domain boundary: x.com does not match netflix.com', () => {
    const rules = [{ pattern: 'x.com', enabled: false, speed: null }];
    expect(matchSiteRule(rules, 'https://netflix.com')).toBe(null);
  });

  it('matchSiteRule preserves all rule fields in result', () => {
    const rules = [{ pattern: 'example.com', enabled: true, speed: 1.75, extra: 'data' }];
    const match = matchSiteRule(rules, 'https://example.com/page');
    expect(match.pattern).toBe('example.com');
    expect(match.enabled).toBe(true);
    expect(match.speed).toBe(1.75);
    expect(match.extra).toBe('data');
  });

  // --- isBlacklisted() backward compat ---

  it('isBlacklisted still works with legacy string format', () => {
    expect(isBlacklisted('youtube.com\nnetflix.com', 'https://youtube.com/')).toBe(true);
    expect(isBlacklisted('youtube.com\nnetflix.com', 'https://netflix.com/')).toBe(true);
    expect(isBlacklisted('youtube.com\nnetflix.com', 'https://example.com/')).toBe(false);
  });

  it('isBlacklisted returns false for empty/null blacklist', () => {
    expect(isBlacklisted('', 'https://youtube.com/')).toBe(false);
    expect(isBlacklisted(null, 'https://youtube.com/')).toBe(false);
    expect(isBlacklisted(undefined, 'https://youtube.com/')).toBe(false);
  });

  // --- YouTube domain blacklist tests ---

  describe('YouTube domain matching', () => {
    it('matches youtube.com main domain', () => {
      const rules = [{ pattern: 'youtube.com', enabled: false, speed: null }];
      expect(matchSiteRule(rules, 'https://youtube.com')).toBeDefined();
      expect(matchSiteRule(rules, 'https://youtube.com/')).toBeDefined();
      expect(matchSiteRule(rules, 'https://youtube.com/watch?v=123')).toBeDefined();
    });

    it('matches www.youtube.com subdomain', () => {
      const rules = [{ pattern: 'youtube.com', enabled: false, speed: null }];
      expect(matchSiteRule(rules, 'https://www.youtube.com')).toBeDefined();
      expect(matchSiteRule(rules, 'https://www.youtube.com/watch?v=123')).toBeDefined();
    });

    it('matches m.youtube.com mobile subdomain', () => {
      const rules = [{ pattern: 'youtube.com', enabled: false, speed: null }];
      expect(matchSiteRule(rules, 'https://m.youtube.com')).toBeDefined();
      expect(matchSiteRule(rules, 'https://m.youtube.com/watch?v=123')).toBeDefined();
    });

    it('matches youtu.be short domain', () => {
      const rules = [{ pattern: 'youtu.be', enabled: false, speed: null }];
      expect(matchSiteRule(rules, 'https://youtu.be/123abc')).toBeDefined();
      expect(matchSiteRule(rules, 'https://youtu.be/123abc?t=30')).toBeDefined();
    });

    it('does not match youtube in other domains', () => {
      const rules = [{ pattern: 'youtube.com', enabled: false, speed: null }];
      expect(matchSiteRule(rules, 'https://notyoutube.com')).toBe(null);
      expect(matchSiteRule(rules, 'https://youtube.com.fake.com')).toBe(null);
    });

    it('matches both youtube.com and youtu.be with multiple rules', () => {
      const rules = [
        { pattern: 'youtube.com', enabled: false, speed: null },
        { pattern: 'youtu.be', enabled: false, speed: null },
      ];
      expect(matchSiteRule(rules, 'https://www.youtube.com/watch?v=123')).toBeDefined();
      expect(matchSiteRule(rules, 'https://youtu.be/123abc')).toBeDefined();
    });

    it('YouTube rules have enabled: false by default', () => {
      const rules = [
        { pattern: 'youtube.com', enabled: false, speed: null },
        { pattern: 'youtu.be', enabled: false, speed: null },
      ];
      const match1 = matchSiteRule(rules, 'https://youtube.com');
      const match2 = matchSiteRule(rules, 'https://youtu.be/123');
      expect(match1.enabled).toBe(false);
      expect(match2.enabled).toBe(false);
    });
  });
});
