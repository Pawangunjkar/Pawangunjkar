// Everything on the profile that is written by hand. Edit here, then run: node build.mjs
export default {
  user: 'Pawangunjkar',
  name: 'Pawan Gunjkar',
  role: 'Java architect and AI tech lead',
  place: 'Pune, India',
  careerStart: '2016-05',
  linkedin: 'https://www.linkedin.com/in/pawan-gunjkar-25b44879/',
  portfolio: { url: 'https://career-portfolio.vercel.app', title: 'See my full portfolio', text: 'My work, career, skills and resume on one page' },

  // color: amber = Java, teal = AI, blue = data, rose = DevOps
  career: [
    { when: '2016-05', tag: 'payments', color: 'amber', text: 'Java payment gateway and point of sale for US retailers' },
    { when: '2019-02', tag: 'commerce', color: 'amber', text: 'Order management and sales engine, monolith to microservices' },
    { when: '2023-07', tag: 'agents', color: 'teal', text: 'AI agents for developers and DevOps teams' },
    { when: '2025-11', tag: 'platform', color: 'teal', text: 'Tech lead for an agent framework, orchestrators and MCP servers' },
  ],

  stack: [
    { name: 'Java', color: 'amber', skills: ['Spring Boot', 'Microservices', 'Hibernate / JPA', 'Spring Batch', 'REST APIs'] },
    { name: 'AI agents', color: 'teal', skills: ['LangGraph', 'MCP', 'RAG', 'Spring AI', 'Python'] },
    { name: 'DevOps and cloud', color: 'rose', skills: ['Kubernetes', 'Docker', 'Jenkins', 'GCP', 'AWS'] },
    { name: 'Data and search', color: 'blue', skills: ['PostgreSQL', 'Oracle', 'Kafka', 'Solr'] },
  ],

  // Only public repositories may be listed; the build stops if one is not.
  projects: [
    { repo: 'enterprise-commerce-suite', text: 'Demo e-commerce platform for India: 48 Spring Boot services and six React portals.' },
    { repo: 'java-upgrade-planner-mcp', text: 'Plans and checks moves from Java 8 or 11 to 17 or 21, and from Spring Boot 2 to 3.' },
    { repo: 'java-incident-triage-mcp', text: 'Helps find the cause of Java crashes from stack traces, logs, thread dumps and GC logs.' },
    { repo: 'pulse-jdwp-java-debugging-agent', text: 'LangGraph agent that debugs a running Java application on a remote machine.' },
    { repo: 'ontology-rag-mcp', text: 'Reads Spring Boot code from GitHub and maps how each REST request flows through it.' },
    { repo: 'jira-mcp', text: 'Lets an AI assistant work in Jira Cloud, with 64 tools for work items, sprints and boards.' },
  ],
};
