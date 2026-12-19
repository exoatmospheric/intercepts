---
title: So You Decided to Build an Autonomous Threat Intel Pipeline
date: 2026-12-17
topic: Autonomy
tone: moss
summary: "Field notes on building our first autonomous pipeline, its evolution, and how we've taken things to the next level."
tags: [autonomy, agents, threat intelligence, CTI]
series: "Autonomous Threat Intel"
seriesOrder: 1
featured: false
draft: false
---
## Where the Idea Started
Some may remember that back in 2025, the U.S. got a new (again) president. I know it's hard to remember with modern information velocity, but this had downstream effects here in local government.

For years, CISA had been funding a partnership with the Multi-State Information Sharing and Analysis Center (MS-ISAC) that gave State, Local, Tribal, and Territorial (SLTT) organizations access to threat intelligence feeds and products at no cost to the organization. SLTT orgs are tight on budget, so when "D.O.G.E." (is that still a thing?) and budget cuts hit CISA, many SLTT organizations were faced with having to either pay for that same access, or go without it. We were among those organizations.

MS-ISAC membership subscription costs after the CISA cuts were based on organization size. Being the 39th largest municipality in the United States, ours were on the higher end. 

After careful analysis and reviewing alternative options, we determined it was better to spend that money somewhere else, and hinted that there might be ways for agents to do some of what MS-ISAC did for us. Rather prescient, I might add. No one at the time understood what that MS-ISAC blackout meant, and what it would look like. Today, we do get some limited information from the MS-ISAC, but nothing akin to detailed threat intelligence products or advisories. That lessened the blow and meant we had a more narrow gap than originally anticipated.

Around this same time, I had been working on personal side projects outside of work using agentic coding tools. I'd tried Codex, Claude Code, Cursor, and everything in between. Then late in November of 2025, Opus 4.5 dropped, and it felt like a step change. For the first time a model that could truly take the wheel, had minimal hallucinations, and impressive reasoning was generally available. 

Within a week, I was begging our CISO, Marina Kelly, for access to Claude for the security team. It was both a research and operational matter for us. We could lead the city in using sanctioned platforms outside of Copilot, learning and providing the necessary guidance for AI adoption within the city, as well as explore the dozens of use cases we'd developed that would help our small team.

:::moss Open Weights and Freedom of Speech
I mentioned Anthropic, who appears to be running a coordinated campaign and lobbying for regulations like the SAFE AI Act and TRACE Act to restrict or regulate access to open weights. So, let's make one thing clear:

***Training, finetuning, ablating, publishing, accessing, downloading, or using open weight models is free speech.***

"Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble, and to petition the Government for a redress of grievances."
:::

## Claude Teams
After a few months of asking, in February of 2026 our team finally got access to Claude Teams. At the time, we weren't sure of the need for enterprise or wider adoption, and had settled for subscription tiers within our own team. Realizing quickly that the base Teams license provided very minimal usage, we quickly upgraded to Teams Max (or whatever they called/call it).

This was a start. It allowed us to play with MCP servers, Claude Code, Claude Desktop, and other features that might see adoption elsewhere in the enterprise. For us, it was enough to start testing some autonomous workflows. What we did find, however, was that for a business, Claude Teams lacks some critical features that are only available in the Enterprise version.

- Missing audit logs
- Missing compliance or analytics API access.
- Missing SCIM provisioning.
- Custom roles and capabilities sets.

Now, we've been in Enterprise since June of 2026. I don't know what of those are still outstanding or not. Anthropic has released a number of improvements to Claude that give administrative teams greater control over how their organization uses Claude. For testing, missing those features sucked because those were some of the things we wanted to see as an Enterprise. It felt like we had to buy in and commit to Enterprise Seats + Usage Based Billing just to get some basic visibility and controls that should be there for any team size. Functionality wise, we had access to everything we needed, and started building.

## Building the Skills
In an ideal world, we would have had API access and the ability to create agents using the agent SDK or a custom harness. Unfortunately, at the time, we did not have it in the budget to spend on consumption, and honestly were more fleshing out the idea and learning what controls we need for an enterprise.

Skills are relatively simple to build. They're just re-usable instructions in markdown file with some frontmatter for Claude to process. You can either use the skill builder to describe your skill, or you can build manually. We started building manually, and later iterated using the skill builder: having Claude ask us questions and interview us, bring up gaps, things we might not have considered, and more.

We elected to go with a multi-step process. Rather than having one skill and one sub-agent develop the entire intelligence process, we would have one performing initial first level collection, another selecting the topic, and another writing the actual bulletin, report, or advisory.

:::amber Purposely Out of Date
Since we're covering "how we got to where we are", we're starting with "where we started". This is where we started. Things look much different, and much more polished today. 
:::

### Intel Watchdog
Intel Watchdog's job was to run that first level triage. A relatively simple task. Go scour the internet and approved sources, collate to our technology stack, and provide a list of three topics that might be worthy of a detailed intelligence product.

Structurally, the skill looked like:
```
- references
    - technology-stack.md
    - osint-sources.md
SKILL.md
```

The references contain a list of things within the skill file that may be useful for the run. Information like the approved OSINT sources (and rating/credibility) and detailed information on our technology stack (including internet exposure, critical assets/systems, etc). This helped steer our runs to focus on what mattered to us most, rather than general trends or campaigns that might not have any relevance. 

Example Excerpt of what the tech stack reference might look like:
```markdown

### Productivity & Collaboration

---

#### Microsoft 365 (Exchange Online, Teams, Outlook, OneDrive)

**Deployed as**: Primary email, calendar, collaboration, and file storage platform enterprise-wide
**Relevance**: **CRITICAL**
**Why critical**: M365 is the primary communication platform for all staff. Compromise = access to sensitive email, calendar data, internal communications, and file storage. Business Email Compromise (BEC) and OAuth token theft are the most common attack vectors. M365 is a top target for nation-state actors (see Midnight Blizzard / Cozy Bear targeting of M365 tenants).

**Watch for**:
- Microsoft Exchange Online / OWA vulnerabilities (though cloud-hosted, client-side and OAuth flaws still apply)
- OAuth application abuse and consent phishing targeting M365
- Microsoft Teams vulnerabilities (external federation phishing, GIF-based attacks)
- Microsoft Outlook zero-click or one-click RCE CVEs (very high priority — no user interaction required)
- Credential stuffing and MFA bypass targeting M365 (adversary-in-the-middle phishing frameworks)
- CISA advisories or FBI alerts targeting M365 tenants

**Patch cadence note**: Patch Tuesday second Tuesday of each month. Any Critical Outlook or Exchange CVE should be flagged immediately.

---

#### Microsoft SharePoint Online

**Deployed as**: Enterprise intranet, document management, and collaboration portal
**Relevance**: **HIGH**
**Why high**: SharePoint contains internal policy documents, operational procedures, and potentially sensitive business data. SharePoint CVEs (especially on-premises versions) have historically been critical.

**Watch for**:
- SharePoint RCE or privilege escalation CVEs (on-premises SharePoint Server if deployed)
- SharePoint Online configuration vulnerabilities (overly permissive sharing, external access)
- Malicious macro/document delivery through SharePoint
- OAuth abuse targeting SharePoint document libraries

---


## Quick Reference: Relevance by Product

| Product | Relevance | Primary Threat Vector |
| Microsoft 365 (Exchange/Teams/Outlook) | CRITICAL | OAuth abuse, Outlook zero-click RCE, BEC, AiTM phishing |
| SharePoint Online | HIGH | OAuth abuse, document delivery, overpermissive sharing |

```

Example of what the OSINT sources list might look like:
```markdown

## ICD-203 Source Reliability Tiers

| Tier | Label | When to Apply |
|------|-------|---------------|
| A | Established reliability | Government advisories, confirmed vendor disclosures, peer-reviewed reporting from major threat intel firms |
| B | Usually reliable | Established security news outlets, well-regarded researcher blogs, major vendor blogs with disclosure policies |
| C | Reliability not established | Community forums, Reddit, X/Twitter posts — useful as signals, not confirmation |

---

## Category 1 — Government Advisories & Vulnerability Databases

These are Tier A sources. Treat findings from these as facts when citing; no confidence hedge required for the content itself.

**CISA (Cybersecurity and Infrastructure Security Agency)**
- Known Exploited Vulnerabilities (KEV) catalog — authoritative record of CVEs under confirmed active exploitation
- CISA Alerts and Advisories (AA series) — joint government advisories on active campaigns
- ICS-CERT advisories — OT/SCADA-specific vulnerability disclosures
- Search strategy: Search for CISA advisories published within the reporting period; search specifically for KEV additions

**MS-ISAC (Multi-State Information Sharing and Analysis Center)**
- Publishes weekly advisories and top malware reports specifically for state/local government
- Search strategy: Search for MS-ISAC reports within the reporting period
...(continues, omitted for brevity)
---

## Category 2 — Vendor Security Research Blogs

Tier B sources. Findings are credible but should be corroborated with other reporting when used as a basis for High-confidence analytic judgments.

**Mandiant / Google Threat Intelligence**
- APT campaign attribution, threat actor profiles, post-breach analysis
- Search strategy: Search for new Mandiant/Google Threat Intelligence blog posts in the reporting period

**Palo Alto Networks Unit 42**
- Threat actor tracking, malware analysis, campaign reporting
- Search strategy: Search for Unit 42 blog posts within the reporting period
...
**Fortinet FortiGuard Labs**
- Malware analysis, exploit kit tracking, threat landscape reports
- Search strategy: Search FortiGuard Labs blog within the reporting period
...(continues, omitted for brevity)
---

## Category 3 — Security News Outlets

Tier B sources. Useful for incident discovery and context; corroborate with primary sources where possible.

**BleepingComputer**
- Fast, accurate breach and ransomware reporting; often breaks stories before vendors acknowledge
- Search strategy: Search BleepingComputer for ransomware, data breaches, and vulnerability exploitation stories within the reporting period

**Krebs on Security**
- Investigative cybercrime and fraud reporting; strong municipal government and financial sector coverage
- Search strategy: Search Krebs on Security for articles within the reporting 

**Dark Reading**
- Enterprise security news with focus on policy, compliance, and critical infrastructure
- Search strategy: Search Dark Reading within the reporting period

...(continues, omitted for brevity)
---
```

Using all of that, watchdog will perform some deep research. Usually, this takes about 10-15 minutes alone. 

Finally, intel watchdog produces its output. This output contains:
1. Three topics potentially worthy of an intelligence bulletins.
2. First pass analysis and collation to organizational technology stack.
3. Sources, citations, and information gaps.

### Intel Supervisor
Intel supervisor is its own unique skill. This one focuses on triaging the three topics that watchdog provided, and finalizing one topic for an intelligence product to be produced on. Supervisors goal is to ensure that whatever topic is provided is actionable, relevant, and high fidelity. We've also given supervisor the ability to override watchdogs topics, and provide one of its own. That rarely happens, but is a safeguard to prevent something that was missed on first pass from being overlooked.

Intel Supervisor has much of the same references, but has some more specific instructions on how to use them. In later iterations, such as our actively deployed pipeline today, we've merged those so they dont sit separately and are easier to update.

Here's an overview of supervisor's skill:

```markdown
# Supervisor
This skill is the second stage of the intel pipeline. It accepts the three candidates from intel-watchdog, performs independent targeted deep-collection on each, runs its own analytic scoring, and issues a single committed final selection via a Decision Brief that is ready to hand directly to intel-bulletin.

This skill does not defer to intel-watchdog's ranking. The watchdog output is an input, not a recommendation to endorse. This skill may confirm, overturn, or reorder watchdog's ranking based on what deeper collection reveals. Overturning the watchdog ranking is expected behavior when deep collection reveals material differences in source fidelity, exposure, or exploitation status.

## Step 1: Ingest Watchdog Output
Read the three candidates from the intel-watchdog triage table. Extract for each:
- Name / identifier (CVE ID, campaign name, advisory title, incident name)
- Watchdog's Relevance rating
- Watchdog's Source Fidelity rating
- Watchdog's summary
- Watchdog's primary source URLs and search queries (use as starting collection points,
  not as the complete collection)
...(continues, omitted for brevity)

## Step 2: Independent Deep Collection
Run targeted collection on **all three candidates in parallel** (or sequentially if
parallel execution is unavailable). Do not skip a candidate based on watchdog's ranking.
The purpose is to independently assess each — watchdog may have scored on incomplete data.
...(continues, omitted for brevity)

## Step 3: Independent Analysis
Apply ICD-203 analytic standards throughout. This step produces the analytic judgments
that drive the final selection. Do not restate watchdog's analysis — this is an
independent assessment that may agree, partially agree, or disagree with watchdog's
scoring.
...(continues, omitted for brevity)

## Step 4: Final Selection
Select one candidate. This is a committed decision, not a recommendation. State the
selection and apply ICD-203 confidence language to the analytic basis.
...(continues, omitted for brevity)
```

There are some added instructions we've included for handling edge cases, disagreements, and testing. I cannot overstate how important of a role this plays in our pipeline. Supervisor has saved us from non-actionable and irrelevant reports dozens of times. 


### Product Author
The product author skill is perhaps the most expensive component of this because it does multiple things, handling formatting, query generation, etc. In our current iteration, we've significantly reduced its token consumption and have almost halved the cost for an average run of the intel pipeline.

The objective with the product author was a neatly formatted, tailored, and actionable product with confidence ratings, information gaps, collation to organizational exposure, indicators, SIEM queries, and more. It was intended as a something every analyst reads in the morning, and runs checks to make sure we're not impacted.

In addition to that, we built in mechanisms for humans to steer what it produces, which has allowed us to rapidly produce high-fidelity and actionable advisories on emerging threats throughout the year. Helping us steer our team's priorities during the ramp-up of the Iran war, and rapidly assess and adress geo-political tensions and their impact on our organization's security posture.

The original product author produced a formatted docx file; today, it produces something that gets published to an internal platform via API. 

To accomplish that, we took our organizational branding guidelines and templates and built a script that automates some of that process. Claude would only be responsible for producing output in a schema that the script could inject, and then output the word document for us.

Here's what that skill looked like structurally:
```
- references
    - icd203.md
- template
    - generate-intel-product.js
SKILL.md
```

Alongside the actual report writing and authoring, we played around with some bounded computer use access. This allowed us to have Claude actually send the emails with that document attached to us. That was quickly replaced as we experienced numerous instances of Claude failing to send emails, sending duplicates, or having some weird error that prevented it from completing that step.

That was all experimental, in part to help us understand the constraints of the models, but also to understand how others might try to use these tools in the organization. Today, we've also replaced that with our internal platform, which sends the emails using scripts and SMTP when an intel report is published to the platform. 

To showcase what an end-state product might look like, here is an extract of one of the original ones, published back in April of 2026.

![Key findings extract](/post_images/key-findings.png)
![Threat actor attribution mapping](/post_images/ta-attribution.png)
![Info gaps extract](/post_images/info-gaps.png)

In total, there were 8 primary sections to each report, with 3 appendices. 
1. Executive Summary, containing key findings and immediate required actions
2. Analysis methodology report
3. Critical Vulns and Exploits to be aware of (just a table with mapping to org tech stack, alongside any linked sources)
4. Incident and breach roundup. This contains context into ongoing campaigns that were surfaced, targeted specifically to identify campaigns against orgs in the same vertical.
5. Threat actor attribution and activity.
6. Emerging trends to be aware of.
7. Threat context specific to the organization.
8. Information gaps.
9. Appendix A - IOC and IOA List.
10. Appendix B - Source list.
10. Appendix C - SIEM Query (copy-paste ready). Used only when a product contained actionable behavioral indicators or indicators of compromise.

## Where These Ran
At the start, they all ran within Claude desktop, running in a scheduled task on a dedicated virtual  machine with its own identity. That was where we started. It was not ideal, and was more of an artifact of the constraints at the time, being that we had not had Anthropic Console access to generate API keys and set up dedicated infrastructure for the automated runs.

Today, it sits in a dedicated, isolated and sandboxed environment. The agents run with full visibility and controls, and publish products to our internal platform in a cohesive and cost efficient format. I will cover that in depth later.

Here is what that might look like today. 

![Modern CTI product internal platform screenshot](/post_images/cti-modern-screenshot.png)

:::amber TLP Note
Our platform defaults all indicators to TLP:GREEN or TLP:AMBER where no TLP level was indicated. In this scenario, those indicators I chose not to redact were sourced from public resources on the internet, and should be labeled TLP:CLEAR.
:::
## What We Learned
We learned a lot that has guided work on other projects you'll hear about at some point, as well as our internal governance and AI oversight.

Among the most impactful for security teams:
1. If you want any control over this whatsoever beyond just hopes and prayers, Claude Enterprise is a must. Many of the critical features you need are gated behind this arbitrary paywall. 
2. Agent tool use, actions, and prompt monitoring within Claude VMs/Containers in Claude Desktop is not covered by EDR tools. You will have to deploy an OpenTelemetry broker to get this data. This also expands to plugins like Claude for Word/Office.
3. You will want to enforce version control for skills and plugins in your environment. They grow quick, and will need a centralized repo for security scans, oversight, and versioning.
4. You will have to make tradeoffs for you to extract the most value. There are certain features which from a security standpoint make perfect sense, but nerf the product as a whole.
5. We will need dedicated tools to manage the spend, usage, use cases, and oversight of AI as a whole. Anthropic and others just don't provide robust enough tools. They've improved with time, like their new Analytics chat and smart reports, but aren't something ready for an enterprise AI governance team to consume.
6. From a security standpoint, agents are going to run everywhere. They are going to run on every desktop and phone. We have to get comfortable with this, and deploy controls and tools to aid in securing them. 
7. Embrace leading by example, and the learning process. Security being at the forefront of an org's AI journey is invaluable. 
8. Don't allow third party skills or plugins downloaded from the internet, without security oversight first. There are many malicious skills and plugins. Don't just let users go ham. We did that with browser extensions, and see where we are now as an industry.
9.  Security must become the organization of "Yes, and I'll help you do it safely and securely". The alternative is personnel rolling their own outside of your oversight.

I will publish a full "lessons learned on deploying AI in a local government space" at some point. Some of the things we originally learned are being addressed as we speak by the model providers themselves, or by partners in the industry. That means I have to rewrite the 60 page thesis to fit modern times. Things move a bit fast around here.