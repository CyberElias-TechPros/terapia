# What the sources agree on: `observability-incident-response`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (611 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 3 | Incident severity classification and response procedures | 2, 5, 9 |
| 3 | RED Method: Rate, Errors, and Duration for request-driven services | 3, 6, 7 |
| 2 | Trace Sampling: Cost-effective trace collection strategies | 3, 9 |
| 2 | Error Budget: SLO-based error rate targets and consumption | 3, 4 |
| 2 | Pipeline Monitoring: Build, test, and deployment observability | 3, 9 |
| 2 | Cross-Cloud Metrics: Unified metrics across AWS, GCP, Azure | 3, 9 |
| 2 | Compliance Monitoring: Security and compliance posture tracking | 3, 9 |
| 2 | Balances monitoring coverage with system performance impact | 3, 9 |
| 2 | No secrets, tokens, or unredacted PII in any log line (spot-check actual output) | 1, 7 |
| 2 | Set up SLO burn-rate alerts (multi-window, multi-burn-rate) for faster detection. | 3, 12 |
| 2 | Golden Signals: Latency, traffic, errors, and saturation monitoring | 3, 4 |
| 2 | USE Method: Utilization, Saturation, and Errors for resource monitoring | 3, 6 |
| 2 | Structured Logging: JSON-based log formats with consistent fields | 3, 12 |
| 2 | Configure log sampling for high-volume services (1:10 or 1:100). | 3, 12 |
| 2 | Propagate trace and correlation context across asynchronous and synchronous boundaries. | 3, 8 |
| 2 | Trace Storage: Retention policies and storage optimization | 3, 9 |
| 2 | Features: Multi-window burn rate calculations, error budget policies, alert rule generation | 3, 9 |
| 2 | Jaeger/Zipkin: Distributed tracing configuration and analysis | 3, 9 |
| 2 | Slack/Teams: Notification and collaboration integration | 3, 9 |
| 2 | Service Mesh Integration: Istio/Linkerd observability configuration | 3, 9 |
| 2 | Container Orchestration: Kubernetes cluster and workload monitoring | 3, 9 |
| 2 | Infrastructure as Code: Observability configuration version control | 3, 9 |
| 2 | Security Considerations: Access control and data privacy in observability | 3, 8 |
| 2 | Implement production-ready monitoring with proper alerting and dashboards | 4, 9 |
| 2 | Post-incident analysis and blameless postmortem processes | 4, 9 |
| 2 | Chaos engineering integration for proactive reliability testing | 4, 9 |
| 2 | Alerts must be actionable — every alert should have a runbook. | 4, 7 |
| 2 | Service Level Indicator (SLI) definition and measurement | 4, 9 |
| 2 | Use OpenTelemetry as the standard instrumentation library. | 7, 9 |
| 2 | Identify critical services, user journeys, and reliability targets. | 8, 9 |
| 2 | Prometheus ecosystem with advanced PromQL queries and recording rules | 9, 12 |
