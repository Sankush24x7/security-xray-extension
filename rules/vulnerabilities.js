// DO NOT use export
// This file is loaded via importScripts()

self.rules = {

  headers: [
    {
      id: 'NO_CSP',
      header: 'content-security-policy',
      severity: 'HIGH',
      title: 'Missing Content-Security-Policy',
      fix: 'Add Content-Security-Policy header to mitigate XSS'
    },
    {
      id: 'NO_HSTS',
      header: 'strict-transport-security',
      severity: 'HIGH',
      title: 'Missing HSTS',
      fix: 'Enable Strict-Transport-Security'
    },
    {
      id: 'NO_XFO',
      header: 'x-frame-options',
      severity: 'MEDIUM',
      title: 'Missing X-Frame-Options',
      fix: 'Add X-Frame-Options header'
    }
  ],

  cookies: [
    {
      id: 'COOKIE_NO_SECURE',
      flag: 'secure',
      severity: 'HIGH',
      title: 'Cookie missing Secure flag',
      fix: 'Add Secure flag to cookies'
    },
    {
      id: 'COOKIE_NO_HTTPONLY',
      flag: 'httponly',
      severity: 'HIGH',
      title: 'Cookie missing HttpOnly flag',
      fix: 'Add HttpOnly flag to cookies'
    },
    {
      id: 'COOKIE_NO_SAMESITE',
      flag: 'samesite',
      severity: 'MEDIUM',
      title: 'Cookie missing SameSite attribute',
      fix: 'Add SameSite=Lax or Strict'
    }
  ],

  libraries: [
    {
      lib: 'jquery',
      vulnerableBelow: '3.5.0',
      severity: 'HIGH',
      cve: 'CVE-2020-11022',
      title: 'Outdated jQuery',
      fix: 'Upgrade jQuery to >= 3.5.0'
    },
    {
      lib: 'lodash',
      vulnerableBelow: '4.17.21',
      severity: 'HIGH',
      cve: 'CVE-2021-23337',
      title: 'Outdated Lodash',
      fix: 'Upgrade Lodash to >= 4.17.21'
    },
    {
      lib: 'moment',
      vulnerableBelow: '2.29.4',
      severity: 'MEDIUM',
      title: 'Outdated Moment.js',
      fix: 'Upgrade Moment.js to latest'
    }
  ]

};

self.rules.dom = [
  {
    id: 'PASSWORD_AUTOCOMPLETE',
    severity: 'MEDIUM',
    title: 'Password field allows autocomplete',
    fix: 'Disable autocomplete on password fields'
  },
  {
    id: 'INLINE_SCRIPT',
    severity: 'MEDIUM',
    title: 'Inline JavaScript detected',
    fix: 'Avoid inline scripts; use CSP-safe external scripts'
  }
];

self.rules.headers.push(
  {
    id: 'NO_REFERRER_POLICY',
    header: 'referrer-policy',
    severity: 'LOW',
    title: 'Missing Referrer-Policy',
    fix: 'Add Referrer-Policy header'
  },
  {
    id: 'NO_XCTO',
    header: 'x-content-type-options',
    severity: 'MEDIUM',
    title: 'Missing X-Content-Type-Options',
    fix: 'Add X-Content-Type-Options: nosniff'
  }
);

self.rules.network = [
  {
    id: 'MIXED_CONTENT',
    severity: 'HIGH',
    title: 'Mixed content detected',
    fix: 'Load all resources over HTTPS'
  }
];
self.rules.headers.push(
  {
    id: 'NO_PERMISSIONS_POLICY',
    header: 'permissions-policy',
    severity: 'LOW',
    title: 'Missing Permissions-Policy',
    fix: 'Add Permissions-Policy header'
  },
  {
    id: 'NO_CACHE_CONTROL',
    header: 'cache-control',
    severity: 'MEDIUM',
    title: 'Missing Cache-Control',
    fix: 'Disable caching for sensitive pages'
  }
);

self.rules.dom.push(
  {
    id: 'PASSWORD_VISIBLE',
    severity: 'HIGH',
    title: 'Password field is visible',
    fix: 'Ensure password inputs use type="password"'
  }
);

self.rules.network.push(
  {
    id: 'THIRD_PARTY_SCRIPT',
    severity: 'MEDIUM',
    title: 'Third-party script detected',
    fix: 'Review third-party scripts for trust'
  }
);
