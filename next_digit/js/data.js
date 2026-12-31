/* Next Digit Structured Data Store — Single Source of Truth */

export const BRAND = {
  name: 'Next Digit',
  tagline: 'Next Tech, Next Innovation, Next Solution',
  email: 'info@nextdigit.dev',
  privacyEmail: 'privacy@nextdigit.dev',
  phone: '+8801830996044',
  phoneDisplay: '+880 1830-996044',
  whatsapp: 'https://wa.me/8801830996044',
  address: 'Dhanmondi-15, Dhaka, Bangladesh',
  hours: 'Sun–Thu: 9:00 AM – 6:00 PM BST (Fri–Sat: Closed)',
  demoUrl: 'https://demo.nextdigit.dev/',
  toolsUrl: 'https://tools.nextdigit.dev/',
  socials: [
    { name: 'Facebook', url: 'https://facebook.com/NextDigitOfficial', icon: 'facebook' },
    { name: 'Instagram', url: 'https://instagram.com/nextdigitofficial', icon: 'instagram' },
    { name: 'GitHub', url: 'https://github.com/NextdigitOfficial', icon: 'github' },
    { name: 'LinkedIn', url: 'https://linkedin.com/company/nextdigitofficial', icon: 'linkedin' },
    { name: 'X', url: 'https://x.com/Next_Digit', icon: 'at-sign' },
    { name: 'YouTube', url: 'https://youtube.com/@nextdigitofficial', icon: 'youtube' },
    { name: 'Email', url: 'mailto:info@nextdigit.dev', icon: 'mail' }
  ],
  badges: ['DBID Verified', 'e-CAB Member'],
  payments: ['Visa', 'Mastercard', 'Amex', 'bKash', 'Nagad', 'Rocket', 'DBBL']
};

export const HERO_MODES = [
  {
    id: 'edge-ai',
    label: 'Edge AI',
    subtitle: 'Real-time intelligence',
    topology: 'NEURAL_SPHERE_V4',
    icon: 'cpu',
    description: 'Low-latency inference pipelines running on distributed edge nodes for vision, forecasting, and autonomous triage.',
    metrics: [
      { key: 'Latency', value: '14ms' },
      { key: 'Accuracy', value: '98.4%' },
      { key: 'Throughput', value: '12k/s' }
    ]
  },
  {
    id: 'cloud-native',
    label: 'Cloud Native',
    subtitle: 'Elastic microservices',
    topology: 'CLUSTER_MESH_08',
    icon: 'cloud',
    description: 'Containerized multi-region architectures engineered for horizontal autoscaling, observability, and zero-downtime deploys.',
    metrics: [
      { key: 'Uptime', value: '99.99%' },
      { key: 'Regions', value: '6 Global' },
      { key: 'Scale', value: '50k rps' }
    ]
  },
  {
    id: 'zero-trust',
    label: 'Zero-Trust',
    subtitle: 'Security-first core',
    topology: 'GEODESIC_SHIELD',
    icon: 'shield-check',
    description: 'Mutual TLS, hardware-backed secrets, granular RBAC, and continuous audit logging woven into every service boundary.',
    metrics: [
      { key: 'Encryption', value: 'TLS 1.3' },
      { key: 'Compliance', value: 'OWASP L3' },
      { key: 'MTTR', value: '< 4 min' }
    ]
  },
  {
    id: 'automation',
    label: 'Automation',
    subtitle: 'Orchestrated workflows',
    topology: 'ORBITAL_PIPELINE',
    icon: 'workflow',
    description: 'Event-driven CI/CD pipelines, intelligent document processing, and automated ops that remove repetitive engineering drag.',
    metrics: [
      { key: 'Speedup', value: '87%' },
      { key: 'Deploy', value: '4.2 min' },
      { key: 'Coverage', value: '94% Auto' }
    ]
  }
];

export const HERO_STATS = [
  { value: '50+', labelKey: 'stats.projects', fallback: 'Projects delivered' },
  { value: '40+', labelKey: 'stats.clients', fallback: 'Happy clients' },
  { value: '6+', labelKey: 'stats.years', fallback: 'Years experience' },
  { value: '87%', labelKey: 'stats.speed', fallback: 'Faster time-to-market' },
  { value: '24/7', labelKey: 'stats.support', fallback: 'Engineering support' }
];

export const CLIENTS = [
  { name: 'Active Physiotherapy Center', logo: 'assets/img/clients/active-physiotherapy-center.webp' },
  { name: 'AZ Medicare Pharmacy', logo: 'assets/img/clients/az-medicare-pharmacy.webp' },
  { name: 'Desh Probaho', logo: 'assets/img/clients/deshprobaho.webp' },
  { name: 'Electromax', logo: 'assets/img/clients/electromax.webp' },
  { name: 'Exam Marker', logo: 'assets/img/clients/exam-marker.webp' },
  { name: 'GiftBox', logo: 'assets/img/clients/giftbox.webp' },
  { name: 'MaxMy', logo: 'assets/img/clients/maxmy.webp' },
  { name: 'Next Idea Solution', logo: 'assets/img/clients/nextideasolution.webp' },
  { name: 'PanchoHub', logo: 'assets/img/clients/panchohub.webp' },
  { name: 'President Properties Ltd.', logo: 'assets/img/clients/presidentpropertiesltd.webp' },
  { name: 'Thakurgaon City', logo: 'assets/img/clients/thakurgaon-city.webp' },
  { name: 'The Daily Moon', logo: 'assets/img/clients/thedailymoon.webp' }
];

export const SERVICES = [
  {
    id: 'software',
    category: 'engineering',
    icon: 'code-2',
    title: 'Custom Software Development',
    description: 'End-to-end tailored business platforms, internal engines, and workflow automation built around your exact operations.',
    deliverables: ['Domain-driven architecture', 'API & third-party integrations', 'Automated test suites']
  },
  {
    id: 'web',
    category: 'product',
    icon: 'globe',
    title: 'Web Platform Engineering',
    description: 'Fast, responsive SaaS apps, customer portals, and corporate web systems tuned for accessibility and Core Web Vitals.',
    deliverables: ['SSR / SPA frontends', 'Design system tokens', 'SEO & performance audits']
  },
  {
    id: 'mobile',
    category: 'product',
    icon: 'smartphone',
    title: 'Mobile App Development',
    description: 'Fluid cross-platform iOS and Android apps built with Flutter and Ionic with offline sync and push telemetry.',
    deliverables: ['iOS & Android builds', 'Offline-first local cache', 'App Store & Play launch']
  },
  {
    id: 'ecommerce',
    category: 'product',
    icon: 'shopping-bag',
    title: 'E-Commerce Systems',
    description: 'Multi-vendor storefronts and omnichannel commerce engines integrated with bKash, Nagad, SSLCommerz, and courier APIs.',
    deliverables: ['Cart & checkout flows', 'Local & global gateways', 'Inventory & order sync']
  },
  {
    id: 'ai',
    category: 'ai-cloud',
    icon: 'sparkles',
    title: 'AI & Data Analytics',
    description: 'Applied ML forecasting, RAG knowledge assistants, computer vision, and real-time executive decision dashboards.',
    deliverables: ['Predictive ML pipelines', 'LLM & RAG copilots', 'Streaming BI dashboards']
  },
  {
    id: 'cloud',
    category: 'ai-cloud',
    icon: 'server',
    title: 'Cloud & DevOps Strategy',
    description: 'Infrastructure-as-code on AWS, containerized deployments, zero-trust networking, and automated rollback pipelines.',
    deliverables: ['AWS & Docker orchestration', 'CI/CD release pipelines', '24/7 uptime monitoring']
  },
  {
    id: 'desktop',
    category: 'engineering',
    icon: 'monitor',
    title: 'Desktop Applications',
    description: 'Resilient native and cross-platform POS, clinical, and industrial desktop tools built with JavaFX, .NET, C#, and Electron.',
    deliverables: ['Hardware & printer hooks', 'Encrypted local SQLite', 'Auto-updater channels']
  },
  {
    id: 'media',
    category: 'engineering',
    icon: 'newspaper',
    title: 'Content & News Portals',
    description: 'High-traffic publishing platforms, multi-author editorial workflows, and cached newsroom portals engineered for spikes.',
    deliverables: ['Editorial CMS workflows', 'Edge caching & CDN', 'Ad & subscription engines']
  }
];

export const INDUSTRIES = [
  { name: 'FinTech & Banking', category: 'finance', icon: 'landmark' },
  { name: 'Payments & Wallets', category: 'finance', icon: 'credit-card' },
  { name: 'Healthcare & Telemed', category: 'health', icon: 'heart-pulse' },
  { name: 'Pharmacy Systems', category: 'health', icon: 'pill' },
  { name: 'Health & Fitness', category: 'health', icon: 'activity' },
  { name: 'E-Commerce & Retail', category: 'commerce', icon: 'shopping-cart' },
  { name: 'Fashion & Apparel', category: 'commerce', icon: 'shirt' },
  { name: 'E-Ticketing', category: 'commerce', icon: 'ticket' },
  { name: 'Hospitality & Travel', category: 'commerce', icon: 'building-2' },
  { name: 'Real Estate & PropTech', category: 'enterprise', icon: 'home' },
  { name: 'Logistics & Supply Chain', category: 'enterprise', icon: 'truck' },
  { name: 'Automotive', category: 'enterprise', icon: 'car' },
  { name: 'RMG & Manufacturing', category: 'enterprise', icon: 'factory' },
  { name: 'Energy & Utilities', category: 'enterprise', icon: 'zap' },
  { name: 'Agriculture & AgriTech', category: 'enterprise', icon: 'sprout' },
  { name: 'Aviation', category: 'enterprise', icon: 'plane' },
  { name: 'Legal Services', category: 'enterprise', icon: 'scale' },
  { name: 'Govt. & Public Sector', category: 'enterprise', icon: 'shield' },
  { name: 'Non-Profit & NGOs', category: 'enterprise', icon: 'heart-handshake' },
  { name: 'Education & EdTech', category: 'media-ai', icon: 'graduation-cap' },
  { name: 'Telecom', category: 'media-ai', icon: 'radio' },
  { name: 'Media, Photo & Video', category: 'media-ai', icon: 'film' },
  { name: 'AI Chatbots & SaaS', category: 'media-ai', icon: 'bot' },
  { name: 'AR/VR & Gaming', category: 'media-ai', icon: 'gamepad-2' }
];

export const CASE_STUDIES = [
  {
    id: 'ai-supply-chain',
    category: 'ai',
    categoryLabel: 'AI / ML',
    metric: '23% cost drop',
    image: 'assets/img/case_supply.webp',
    alt: 'Floating dark frosted-glass holographic supply-chain display showing glowing crimson and cyan logistics route arcs',
    title: 'AI Supply Chain Optimizer',
    summary: 'Predictive demand forecasting and route-optimization engine that lowered regional logistics cost by 23% for a multi-hub retailer.',
    client: 'Regional Distribution Network',
    timeline: '14 Weeks',
    stack: ['Python', 'React', 'PostgreSQL', 'AWS', 'Docker'],
    challenge: 'Stockouts across 18 regional warehouses and manual route sheets drove excessive fuel spend and delayed next-day fulfillment.',
    solution: 'Built a streaming inventory ingestor feeding a gradient-boosted demand model and automated dispatch optimizer with live exception alerts.',
    outcomes: [
      { value: '23%', label: 'Logistics cost reduction' },
      { value: '99.1%', label: 'Forecast accuracy window' },
      { value: '3.4×', label: 'Faster dispatch planning' }
    ],
    diagramNodes: [
      { label: 'ERP / POS Feeds', sub: 'REST + Webhooks' },
      { label: 'Forecast Engine', sub: 'Python ML Worker' },
      { label: 'Route Optimizer', sub: 'Graph Solver' },
      { label: 'Ops Dashboard', sub: 'React Live UI' }
    ]
  },
  {
    id: 'banking-core',
    category: 'cloud',
    categoryLabel: 'Cloud / FinTech',
    metric: '50k+ tx/sec',
    image: 'assets/img/case_banking.webp',
    alt: 'Obsidian-and-glass monolithic banking vault core surrounded by translucent ledger cards and cyan fiber streams',
    title: 'Cloud-Native Banking Core',
    summary: 'Microservices ledger and settlement core sustaining 50,000+ transactions per second with active-active failover and 99.99% uptime.',
    client: 'Enterprise Financial Partner',
    timeline: '24 Weeks',
    stack: ['Golang', 'Rust', 'AWS', 'MySQL', 'Kubernetes'],
    challenge: 'A monolithic legacy core created peak-hour settlement bottlenecks and slowed down new payment-partner integrations.',
    solution: 'Decomposed account, ledger, and fraud checks into isolated Go and Rust services backed by idempotent event queues and mutual TLS.',
    outcomes: [
      { value: '50k+', label: 'Peak transactions/sec' },
      { value: '99.99%', label: 'Measured annual uptime' },
      { value: '18ms', label: 'Median ledger latency' }
    ],
    diagramNodes: [
      { label: 'API Gateway', sub: 'mTLS + Rate Limit' },
      { label: 'Ledger Service', sub: 'Rust Double-Entry' },
      { label: 'Fraud Shield', sub: 'Go Rules Engine' },
      { label: 'Audit Vault', sub: 'Immutable Log' }
    ]
  },
  {
    id: 'healthtech-monitor',
    category: 'health',
    categoryLabel: 'Healthcare / IoT',
    metric: '14ms edge alert',
    image: 'assets/img/case_health.webp',
    alt: 'Matte-black titanium biometric wearable ring hovering beside a glowing crimson pulse waveform glass panel',
    title: 'HealthTech Remote Monitor',
    summary: 'Real-time patient telemetry platform with edge anomaly detection, encrypted vitals history, and instant clinician escalation.',
    client: 'Connected Care Group',
    timeline: '16 Weeks',
    stack: ['Flutter', 'Node.js', 'Firebase', 'Python', 'WebRTC'],
    challenge: 'Clinicians reviewing remote wards lacked unified alert triage, resulting in noisy notifications and delayed response to critical vitals.',
    solution: 'Delivered an edge-buffered BLE vitals gateway paired with a Flutter clinician app that prioritizes anomalies and opens instant video triage.',
    outcomes: [
      { value: '14ms', label: 'Edge anomaly flagging' },
      { value: '62%', label: 'Drop in false alarms' },
      { value: '24/7', label: 'Encrypted telemetry' }
    ],
    diagramNodes: [
      { label: 'Wearable Sensors', sub: 'BLE Stream' },
      { label: 'Edge Filter', sub: 'Noise Suppression' },
      { label: 'Triage Broker', sub: 'Node.js WSS' },
      { label: 'Clinician App', sub: 'Flutter + Alerts' }
    ]
  },
  {
    id: 'omni-commerce',
    category: 'cloud',
    categoryLabel: 'Commerce / SaaS',
    metric: '10× peak traffic',
    image: 'assets/img/case_commerce.webp',
    alt: 'Frameless dark-glass retail display slabs orbiting a glowing crimson modular prism with cyan checkout wave rings',
    title: 'Omni-Commerce Retail Engine',
    summary: 'Multi-vendor marketplace and inventory platform architected for flash-sale surges with integrated bKash, Nagad, and card settlements.',
    client: 'Direct-to-Consumer Collective',
    timeline: '12 Weeks',
    stack: ['Laravel', 'Vue.js', 'Tailwind CSS', 'MySQL', 'Redis'],
    challenge: 'Seasonal campaign drops previously crashed checkout flows and oversold limited-stock variants across online and physical outlets.',
    solution: 'Re-architected checkout with atomic Redis stock locks, asynchronous payment reconciliation, and unified warehouse picking views.',
    outcomes: [
      { value: '10×', label: 'Surge traffic capacity' },
      { value: '0%', label: 'Oversold SKU incidents' },
      { value: '+41%', label: 'Mobile checkout lift' }
    ],
    diagramNodes: [
      { label: 'Storefront Edge', sub: 'Vue.js + CDN' },
      { label: 'Checkout API', sub: 'Laravel + Locks' },
      { label: 'Pay Adapter', sub: 'bKash / Nagad / Card' },
      { label: 'Fulfillment', sub: 'Courier Webhooks' }
    ]
  }
];

export const PROCESS_STEPS = [
  {
    num: '01',
    id: 'discover',
    title: 'Discover',
    shortDesc: 'Map business goals, constraints, and technical scope.',
    duration: 'Weeks 1–2',
    isoLayer: 0,
    detailTitle: 'Alignment & Technical Blueprint',
    detailBody: 'We audit existing workflows, interview stakeholders, and produce a concrete architecture specification, milestone plan, and risk register before writing production code.',
    deliverables: ['Requirements & domain map', 'System architecture spec', 'Milestone & budget plan', 'Security threat baseline']
  },
  {
    num: '02',
    id: 'design',
    title: 'Design',
    shortDesc: 'Interactive prototypes, design tokens, and data schemas.',
    duration: 'Weeks 2–4',
    isoLayer: 3,
    detailTitle: 'Human-Centered UI & System Modeling',
    detailBody: 'Clickable prototypes validate every user journey early while backend engineers finalize relational schemas, API contracts, and performance budgets in parallel.',
    deliverables: ['Interactive Figma flows', 'Accessible design tokens', 'OpenAPI contracts', 'Database schema diagram']
  },
  {
    num: '03',
    id: 'build',
    title: 'Build',
    shortDesc: 'Iterative sprints with automated tests and live staging.',
    duration: 'Weeks 4–10',
    isoLayer: 2,
    detailTitle: 'Disciplined Full-Stack Engineering',
    detailBody: 'Weekly sprint demos run on a live staging URL. Every pull request passes automated type checks, integration tests, and OWASP-guided security scans.',
    deliverables: ['Weekly live staging builds', 'Unit & E2E test suites', 'API & AI service code', 'Performance profiling']
  },
  {
    num: '04',
    id: 'deploy',
    title: 'Deploy',
    shortDesc: 'Zero-downtime rollout, observability, and long-term care.',
    duration: 'Launch + SLA',
    isoLayer: 1,
    detailTitle: 'Hardened Launch & Continuous Reliability',
    detailBody: 'Infrastructure-as-code provisions production clusters with auto-scaling, real-time error tracking, backups, and clear runbooks — backed by 24/7 engineering support.',
    deliverables: ['Zero-downtime CI/CD', 'Telemetry & alerting', 'Team handoff docs', '24/7 SLA maintenance']
  }
];

export const ISO_LAYERS = [
  {
    id: 'infra',
    code: 'L01',
    badge: 'INFRA',
    title: 'Cloud & Zero-Trust Infra',
    subtitle: 'AWS · Docker · mTLS · Backups',
    description: 'Isolated VPCs, automated TLS rotation, immutable infrastructure templates, and multi-zone failover keeping mission-critical platforms resilient.',
    tags: ['AWS', 'Docker', 'Zero-Trust', 'CI/CD']
  },
  {
    id: 'data',
    code: 'L02',
    badge: 'DATA & AI',
    title: 'AI & Data Core',
    subtitle: 'Python · MySQL · Firebase · Pipelines',
    description: 'High-throughput relational storage, event streams, vector indexes, and applied ML models transforming raw operational data into decisions.',
    tags: ['Python', 'MySQL', 'Firebase', 'ML Pipelines']
  },
  {
    id: 'api',
    code: 'L03',
    badge: 'SERVICES',
    title: 'API & Microservices',
    subtitle: 'Go · Rust · Laravel · Node.js',
    description: 'Clean domain boundaries, idempotent queues, rate limiting, and versioned REST/GraphQL endpoints engineered for predictable low latency.',
    tags: ['Golang', 'Rust', 'Laravel', 'Node.js']
  },
  {
    id: 'ui',
    code: 'L04',
    badge: 'EDGE UI',
    title: 'Interface & Edge Layer',
    subtitle: 'React · Vue · Flutter · Electron',
    description: 'Responsive web, mobile, and desktop interfaces tuned for 60fps interaction, bilingual EN/BN clarity, and effortless accessibility.',
    tags: ['React', 'Vue.js', 'Flutter', 'Tailwind CSS']
  }
];

/* Crisp accurate SVG glyphs for each technology (fixes all legacy icon mismatches) */
export const TECH_STACK = [
  { name: 'React', role: 'Frontend', category: 'frontend', color: '#61DAFB', glyph: '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" fill="none" stroke="currentColor" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
  { name: 'Vue.js', role: 'Frontend', category: 'frontend', color: '#41B883', glyph: '<path d="M2 4h4l6 10.5L18 4h4L12 21 2 4Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M6.8 4 12 13l5.2-9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' },
  { name: 'Angular', role: 'Frontend', category: 'frontend', color: '#DD0031', glyph: '<path d="M12 2.5 3.5 5.5l1.3 11L12 21.5l7.2-5 1.3-11L12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 15.5 12 7.5l3.5 8M9.8 13h4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
  { name: 'JavaScript', role: 'Core Web', category: 'frontend', color: '#F7DF1E', glyph: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="12" y="16" text-anchor="middle" font-size="8.5" font-weight="800" font-family="monospace" fill="currentColor">JS</text>' },
  { name: 'Tailwind CSS', role: 'Styling', category: 'frontend', color: '#38BDF8', glyph: '<path d="M12 6c-2.6 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.75.18 1.3.75 1.9 1.37C13.4 10.86 14.5 12 17 12c2.6 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.75-.18-1.3-.75-1.9-1.37C15.6 7.14 14.5 6 12 6Zm-5 6c-2.6 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.75.18 1.3.75 1.9 1.37C8.4 16.86 9.5 18 12 18c2.6 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.75-.18-1.3-.75-1.9-1.37C10.6 13.14 9.5 12 7 12Z" fill="currentColor"/>' },
  { name: 'Bootstrap 5', role: 'UI Kit', category: 'frontend', color: '#7952B3', glyph: '<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="12" y="16" text-anchor="middle" font-size="10" font-weight="800" font-family="sans-serif" fill="currentColor">B</text>' },
  { name: 'Laravel', role: 'PHP Framework', category: 'backend', color: '#FF2D20', glyph: '<path d="m4 7 4-2.3L12 7v5.2l4 2.3V9.2l4-2.2v5l-8 4.6-4-2.3V9.2L4 7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 12.2v4.6l-4 2.3V14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' },
  { name: 'Livewire', role: 'Fullstack', category: 'backend', color: '#FB70A9', glyph: '<path d="M13 2 5 13h6l-1 9 9-12h-6l0-8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' },
  { name: 'Node.js', role: 'Runtime', category: 'backend', color: '#5FA04E', glyph: '<path d="M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><text x="12" y="15" text-anchor="middle" font-size="7" font-weight="700" font-family="monospace" fill="currentColor">JS</text>' },
  { name: 'Golang', role: 'Backend', category: 'backend', color: '#00ADD8', glyph: '<text x="12" y="15.5" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="currentColor">Go</text>' },
  { name: 'Rust', role: 'Systems', category: 'backend', color: '#DEA584', glyph: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="800" font-family="monospace" fill="currentColor">Rs</text>' },
  { name: 'PHP 8+', role: 'Backend', category: 'backend', color: '#777BB4', glyph: '<ellipse cx="12" cy="12" rx="9.5" ry="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="12" y="14.6" text-anchor="middle" font-size="6.8" font-weight="800" font-family="monospace" fill="currentColor">PHP</text>' },
  { name: '.NET / C#', role: 'Enterprise', category: 'backend', color: '#512BD4', glyph: '<text x="12" y="15.2" text-anchor="middle" font-size="9.5" font-weight="800" font-family="monospace" fill="currentColor">C#</text>' },
  { name: 'Java', role: 'Backend', category: 'backend', color: '#ED8B00', glyph: '<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1.5 1.5 2 1.5 3.5M12.5 3.5c0 1.5 1.5 2 1.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
  { name: 'Flutter', role: 'Mobile', category: 'mobile-desktop', color: '#02569B', glyph: '<path d="m14 3-9 9 3 3L20 3h-6Zm0 9-5 5 5 4h6l-5-4 5-5h-6Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' },
  { name: 'Ionic', role: 'Mobile', category: 'mobile-desktop', color: '#3880FF', glyph: '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="18.2" cy="6" r="1.6" fill="currentColor"/>' },
  { name: 'JavaFX', role: 'Desktop', category: 'mobile-desktop', color: '#F58219', glyph: '<rect x="3" y="4" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 20h8M12 17v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
  { name: 'WordPress', role: 'CMS', category: 'mobile-desktop', color: '#21759B', glyph: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m6.5 8.5 3 8.5 2.5-6.5 2.5 6.5 3-8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
  { name: 'Python', role: 'AI / ML', category: 'ai-cloud', color: '#3776AB', glyph: '<path d="M12 3c-3 0-3 1.4-3 3v2h6v1H7c-2 0-3 1.2-3 3.5S5 16 7 16h2v-2c0-1.6 1.2-2.5 3-2.5h4c1.6 0 2.5-.9 2.5-2.5V6c0-1.6-1.2-3-3.5-3H12Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 21c3 0 3-1.4 3-3v-2H9v-1h8c2 0 3-1.2 3-3.5S19 8 17 8h-2v2c0 1.6-1.2 2.5-3 2.5H8c-1.6 0-2.5.9-2.5 2.5V18c0 1.6 1.2 3 3.5 3H12Z" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
  { name: 'AWS', role: 'Cloud', category: 'ai-cloud', color: '#FF9900', glyph: '<path d="M6.5 16.5a4 4 0 0 1 .6-7.95A5.5 5.5 0 0 1 17.6 9.5a3.5 3.5 0 0 1-.6 7H6.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 19.5c3.5 1.8 7.5 1.8 11 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
  { name: 'MySQL', role: 'Database', category: 'ai-cloud', color: '#4479A1', glyph: '<ellipse cx="12" cy="6.5" rx="7.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4.5 6.5v11c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-11M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
  { name: 'Firebase', role: 'Realtime DB', category: 'ai-cloud', color: '#FFCA28', glyph: '<path d="m5 17 2.5-12L11 11l3-6 5 12-7 4-7-4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' }
];

export const NEXT_TOOLS = [
  { name: 'Temp Mail', slug: 'temp-mail', category: 'utility', icon: 'mail-warning', desc: 'Disposable inbox for safe testing.' },
  { name: 'Age Calculator', slug: 'age-calculator', category: 'utility', icon: 'calendar-clock', desc: 'Exact age and date breakdowns.' },
  { name: 'Link Shortener', slug: 'link-shortener', category: 'utility', icon: 'link-2', desc: 'Clean, shareable short URLs.' },
  { name: 'Fonts Collection', slug: 'fonts-collection', category: 'design', icon: 'type', desc: 'Curated typography previews.' },
  { name: 'Photo Card', slug: 'photo-card', category: 'design', icon: 'image', desc: 'Instant social & quote cards.' },
  { name: 'Code Snippet', slug: 'code-snippet', category: 'dev', icon: 'code', desc: 'Organize and share code blocks.' },
  { name: 'Health Tracker', slug: 'health-tracker', category: 'utility', icon: 'heart-pulse', desc: 'Track daily wellness metrics.' },
  { name: 'Startup Launchpad', slug: 'startup-launchpad', category: 'business', icon: 'rocket', desc: 'Launch checklists and templates.' },
  { name: 'Photo Editor', slug: 'photo-editor', category: 'design', icon: 'sliders-horizontal', desc: 'Fast in-browser image tweaks.' },
  { name: 'Business Card Generator', slug: 'business-card-generator', category: 'business', icon: 'contact-2', desc: 'Export print-ready digital cards.' },
  { name: 'AI Chatbot', slug: 'ai-chatbot', category: 'dev', icon: 'bot', desc: 'Interactive prompt assistant.' },
  { name: 'VR Experience', slug: 'vr-experience', category: 'dev', icon: 'glasses', desc: 'Web spatial preview sandbox.' },
  { name: 'Legal Doc Generator', slug: 'legal-document-generator', category: 'business', icon: 'file-text', desc: 'Draft NDAs and service policies.' },
  { name: 'Charity Donation Hub', slug: 'charity-donation-platform', category: 'business', icon: 'hand-heart', desc: 'Run transparent giving drives.' },
  { name: 'Landmark Finder', slug: 'landmark-finder', category: 'utility', icon: 'map-pin', desc: 'Discover nearby points of interest.' },
  { name: 'Fitness Tracker', slug: 'fitness-tracker', category: 'utility', icon: 'dumbbell', desc: 'Log workouts and weekly streaks.' },
  { name: 'Game Dev Toolkit', slug: 'game-development-toolkit', category: 'dev', icon: 'gamepad-2', desc: 'Helpers for indie game creators.' },
  { name: 'T-Shirt Designer', slug: 't-shirt-designer', category: 'design', icon: 'shirt', desc: 'Mock up custom apparel prints.' },
  { name: 'EV Charger Finder', slug: 'electric-vehicle-charger-finder', category: 'utility', icon: 'battery-charging', desc: 'Locate EV charging stations.' },
  { name: 'Plant Care Guide', slug: 'plant-care-guide', category: 'utility', icon: 'leaf', desc: 'Watering schedules and care tips.' },
  { name: 'Logistics Manager', slug: 'logistics-management-system', category: 'business', icon: 'truck', desc: 'Streamline dispatch and freight.' }
];

/* Distinct client reviewers — zero overlap with internal team members */
export const TESTIMONIALS = [
  {
    initials: 'SJ',
    name: 'Sarah Johnson',
    role: 'CEO, TechVentures',
    quote: 'Next Digit rebuilt our entire analytics pipeline and customer portal ahead of schedule. Page latency dropped by over half and conversion climbed immediately.'
  },
  {
    initials: 'MC',
    name: 'Michael Chen',
    role: 'CTO, HealthBridge Solutions',
    quote: 'Their engineering team understood clinical security from day one. The remote monitoring app handles live telemetry smoothly across both iOS and Android.'
  },
  {
    initials: 'ER',
    name: 'Emily Rodriguez',
    role: 'Product Director, FinCore Inc.',
    quote: 'Working with Next Digit felt like adding a senior platform squad overnight. Architecture reviews were crisp, transparent, and built for real growth.'
  },
  {
    initials: 'FS',
    name: 'Farhan Siddiqui',
    role: 'Head of Digital, Electromax',
    quote: 'Our flash-sale traffic used to take checkout offline. After migrating to the new multi-vendor commerce stack, peak campaigns ran without a single hiccup.'
  },
  {
    initials: 'NR',
    name: 'Nadia Rahman',
    role: 'Founder, Exam Marker',
    quote: 'From interactive UI prototypes to automated cloud deployment, every sprint delivered working software we could test with teachers right away.'
  },
  {
    initials: 'TK',
    name: 'Tanvir Kabir',
    role: 'Operations Lead, PanchoHub',
    quote: 'Responsive communication, honest technical trade-offs, and rock-solid post-launch support. They remain our first call for every new digital initiative.'
  }
];

export const FAQS = [
  {
    q: 'What types of software development services do you offer?',
    a: 'We engineer custom software platforms, web applications, cross-platform mobile apps (Flutter & Ionic), multi-vendor e-commerce systems, desktop tools (JavaFX, .NET, C#, Electron), AI/ML analytics pipelines, and cloud infrastructure on AWS.'
  },
  {
    q: 'How long does it take to build a custom software solution?',
    a: 'A focused MVP or web platform typically ships in 8–12 weeks. Larger multi-service enterprise or FinTech ecosystems generally range from 4–9 months, delivered in transparent weekly sprints with live staging previews.'
  },
  {
    q: 'Which technologies does Next Digit specialize in?',
    a: 'Our core stack spans React, Vue.js, Angular, Tailwind CSS, Laravel, Node.js, Golang, Rust, .NET/C#, Java, Flutter, Python (AI/ML), MySQL, Firebase, and AWS containerized deployments.'
  },
  {
    q: 'Do you provide maintenance and support after launch?',
    a: 'Yes. Every launch includes handoff documentation, automated monitoring, and optional 24/7 SLA retainers covering security patches, cloud cost tuning, and continuous feature evolution.'
  },
  {
    q: 'How do you keep client software secure?',
    a: 'We apply zero-trust principles from sprint one: TLS 1.3 transport encryption, strict RBAC permissions, OWASP-guided input validation, parameterized database queries, secrets isolation, and continuous dependency auditing.'
  }
];

/* Sub-page Content (info.html?page=...) */
export const ABOUT_DATA = {
  mission: 'To bridge cutting-edge engineering with pragmatic product thinking—turning complex business problems into reliable, scalable digital platforms.',
  vision: 'To become the most trusted global software studio emerging from Bangladesh, recognized for architectural rigor, human-centered craft, and long-term impact.',
  values: [
    { icon: 'cpu', title: 'Engineering Rigor', desc: 'Clean domain boundaries, automated testing, and measurable performance budgets over quick hacks.' },
    { icon: 'users', title: 'Human-Centered Craft', desc: 'Interfaces designed for clarity, accessibility, and real operator speed across every viewport.' },
    { icon: 'shield-check', title: 'Security by Default', desc: 'Zero-trust architecture, encrypted data flows, and continuous threat reviews baked in early.' },
    { icon: 'rocket', title: 'Velocity with Clarity', desc: 'Weekly staging demos so stakeholders see real working software instead of slide decks.' },
    { icon: 'globe', title: 'Built for Global Scale', desc: 'Cloud-native architectures ready for regional launches and international traffic spikes.' },
    { icon: 'heart-handshake', title: 'Long-Term Partnership', desc: 'Transparent ownership, clean documentation, and responsive support well beyond launch day.' }
  ],
  team: [
    { initials: 'RZ', name: 'Reza', role: 'Founder & CEO', bio: 'Leads product strategy, client partnerships, and long-term innovation across the Next Digit ecosystem.' },
    { initials: 'SA', name: 'Sazid Ahmed', role: 'Co-Founder & CTO', bio: 'Architects distributed cloud systems, FinTech cores, and high-throughput engineering standards.' },
    { initials: 'AK', name: 'Aliza Khan', role: 'Lead Product Designer', bio: 'Shapes spatial design systems, bilingual UX flows, and accessible component libraries.' },
    { initials: 'OR', name: 'Omar Raza', role: 'Senior Software Engineer', bio: 'Specializes in full-stack web platforms, Go/Laravel microservices, and real-time integrations.' }
  ]
};

export const BLOG_POSTS = [
  {
    id: 'edge-ai-production',
    date: 'July 14, 2026',
    readTime: '5 min read',
    category: 'AI / Edge',
    title: 'Deploying Edge AI Without Killing Battery or Latency',
    excerpt: 'Practical quantization, batching, and fallback patterns our team uses when shipping real-time anomaly models.',
    body: [
      'Moving inference from centralized cloud GPUs onto edge gateways dramatically cuts round-trip latency and reduces bandwidth bills—especially in healthcare, manufacturing, and retail telemetry.',
      'In production, we start with a baseline teacher model in Python, then quantize weights to INT8 and validate accuracy drop across the exact noisy conditions devices encounter on-site.',
      'Equally important is observability: every edge node emits lightweight confidence histograms and syncs only anomalous clips back to the cloud, giving teams continuous retraining data without flooding LTE uplinks.'
    ]
  },
  {
    id: 'zero-trust-web-apis',
    date: 'July 02, 2026',
    readTime: '6 min read',
    category: 'Security',
    title: 'Zero-Trust Checklists for Modern Microservice APIs',
    excerpt: 'Why perimeter firewalls fail modern SaaS apps—and how short-lived tokens and mTLS harden internal traffic.',
    body: [
      'When teams split a monolith into services, implicit trust inside a private subnet often becomes the largest blind spot. Zero-trust assumes any network hop could be inspected or compromised.',
      'Start by issuing short-lived workload identities with mutual TLS between services, enforce scoped RBAC claims at the API gateway, and isolate payment or PII vaults behind strict audit logs.',
      'Automated secret rotation and dependency scanning inside CI prevent stale keys from lingering in staging or developer laptops.'
    ]
  },
  {
    id: 'flash-sale-checkout',
    date: 'June 21, 2026',
    readTime: '4 min read',
    category: 'Architecture',
    title: 'Keeping Multi-Vendor Checkout Online at 10× Traffic',
    excerpt: 'How atomic Redis stock locks and idempotent webhook handlers eliminated overselling during peak campaigns.',
    body: [
      'E-commerce campaigns rarely fail on the homepage—they fail when thousands of shoppers race to decrement the same SKU row while payment gateways respond unevenly.',
      'By moving hot inventory counters into atomic Redis Lua scripts and returning immediate reservation tokens with short TTLs, database write contention drops by over 90%.',
      'Always treat local payment callbacks (bKash, Nagad, card redirects) as asynchronous events processed idempotently so retries never double-charge or double-fulfill an order.'
    ]
  },
  {
    id: 'bilingual-typography',
    date: 'June 10, 2026',
    readTime: '4 min read',
    category: 'Design',
    title: 'Pairing English & Bengali Type Without Visual Clutter',
    excerpt: 'Scoped font variables keep crisp Latin display weight while letting Hind Siliguri shine in Bengali mode.',
    body: [
      'A common mistake on bilingual Bangladeshi websites is letting a single Bengali-companion font override Latin display headlines globally. The result often feels thin or loosely tracked in English.',
      'The fix is clean CSS token scoping: assign expressive Latin families by default, then swap font tokens strictly inside html[lang="bn"] so both scripts enjoy native balance, rhythm, and contrast.',
      'Always test header navigation lengths in both languages so sticky bars never wrap onto two rows and clip hero content.'
    ]
  },
  {
    id: 'flutter-offline-sync',
    date: 'May 29, 2026',
    readTime: '5 min read',
    category: 'Mobile',
    title: 'Offline-First Sync Patterns for Field Service Apps',
    excerpt: 'Designing resilient local queues and conflict resolution in Flutter when cellular coverage drops.',
    body: [
      'Field agents, clinicians, and delivery riders cannot wait on flaky 3G towers to record critical actions. Treating local storage as the immediate source of truth keeps every tap instantaneous.',
      'Persist outbound mutations inside an append-only SQLite queue tagged with client-generated UUIDs and timestamps, retrying with exponential backoff once connectivity returns.',
      'Explicitly model merge states in the UI so operators always see what is synced, pending, or needs a quick confirmation.'
    ]
  },
  {
    id: 'css-3d-performance',
    date: 'May 18, 2026',
    readTime: '4 min read',
    category: 'Frontend',
    title: 'Shipping 60fps 3D & Parallax Without Heavy Bundles',
    excerpt: 'Combining GPU-composited transforms, IntersectionObserver pausing, and prefers-reduced-motion gracefully.',
    body: [
      'Futuristic spatial interfaces do not require sluggish 10 MB WebGL bundles. By pairing lean Three.js geometry with pure CSS transform-style: preserve-3d cards, you get crisp depth at minimal cost.',
      'Keep scroll handlers strictly bound to transform and opacity inside requestAnimationFrame, pause WebGL loops whenever the hero leaves the viewport, and honor prefers-reduced-motion with clean static fallbacks.',
      'Disable pointer tilt on touch devices so mobile scrolling remains buttery and effortless.'
    ]
  }
];

export const CAREERS = [
  {
    id: 'senior-fullstack',
    title: 'Senior Full-Stack Developer',
    type: 'Full-time · Hybrid (Dhaka)',
    dept: 'Engineering',
    summary: 'Own core web platforms and scalable APIs across React/Vue, Laravel, Node.js, or Golang.',
    requirements: ['4+ years shipping production web apps', 'Strong SQL schema & API design skills', 'Comfort with Docker, CI/CD & automated testing']
  },
  {
    id: 'ui-ux-designer',
    title: 'UI/UX & Design Systems Designer',
    type: 'Full-time · Hybrid (Dhaka)',
    dept: 'Design',
    summary: 'Craft responsive interfaces, spatial prototypes, and bilingual EN/BN component libraries.',
    requirements: ['Strong portfolio of web/mobile product UI', 'Fluency in Figma variables & accessibility', 'Understanding of motion & frontend constraints']
  },
  {
    id: 'devops-engineer',
    title: 'Cloud & DevOps Engineer',
    type: 'Full-time · Remote / Hybrid',
    dept: 'Infrastructure',
    summary: 'Build zero-downtime AWS deployments, observability dashboards, and security automation.',
    requirements: ['Hands-on AWS, Docker & Linux operations', 'Experience with CI/CD & IaC workflows', 'Solid networking & TLS security fundamentals']
  },
  {
    id: 'ai-ml-engineer',
    title: 'AI / ML Engineer',
    type: 'Full-time · Hybrid (Dhaka)',
    dept: 'Data & AI',
    summary: 'Train, optimize, and deploy applied forecasting, computer vision, and RAG systems.',
    requirements: ['Strong Python, PyTorch/scikit-learn skills', 'Experience serving models via REST/gRPC', 'Data pipeline & evaluation rigor']
  },
  {
    id: 'biz-dev',
    title: 'Business Development Manager',
    type: 'Full-time · Dhaka',
    dept: 'Growth',
    summary: 'Lead enterprise discovery calls, scope tailored software proposals, and grow global partnerships.',
    requirements: ['3+ years in B2B software or agency sales', 'Clear English & Bengali communication', 'Ability to translate business goals into briefs']
  },
  {
    id: 'content-marketing',
    title: 'Technical Content & Marketing Specialist',
    type: 'Part-time / Full-time · Remote',
    dept: 'Marketing',
    summary: 'Author crisp case studies, engineering blog posts, and product launch campaigns.',
    requirements: ['Sharp technical writing in English', 'SEO & analytics literacy', 'Curiosity about AI, web, and software craft']
  }
];

export const PRIVACY_SECTIONS = [
  {
    title: 'Information We Collect',
    body: 'When you submit a project inquiry, apply for a role, or reach out via email or WhatsApp, we collect the contact details and project context you voluntarily share (such as your name, email address, phone number, and message). We do not sell personal information to third parties.'
  },
  {
    title: 'How We Use Your Data',
    body: 'We use submitted information exclusively to respond to inquiries, prepare project estimates, evaluate career applications, and maintain reliable service delivery. Local preferences such as theme mode (dark/light) and language (EN/বাংলা) are stored only in your browser via localStorage.'
  },
  {
    title: 'Security & Retention',
    body: 'All communications and hosted systems follow strict TLS encryption, access controls, and periodic security reviews. Inquiry records are retained only as long as necessary for active engagements or legal compliance.'
  },
  {
    title: 'Your Rights & Contact',
    body: 'You may request access, correction, or deletion of your personal data at any time by writing to privacy@nextdigit.dev or info@nextdigit.dev. Our office operates Sun–Thu, 9:00 AM – 6:00 PM BST at Dhanmondi-15, Dhaka, Bangladesh.'
  }
];
