---
title: "Cryptography and Threat Models in the Hysteria of AI"
date: 2026-12-03
topic: Threat Modeling
tone: plum
summary: "Threat models might prevent us from the scare tactics, and running everytime someone says fire even when that fire might be 1000's of miles away."
tags: [risk,opinion,threat-models,cryptography]
featured: false
---

Artificial Intelligence. Super Intelligence. Whatever term you're required to call it by your local ministry of truth has advanced threat actor capability and speed, and is discovering novel attack methods and vulnerabilities at scale.

Some of the attacks they've discovered are quite alarming, while some are gigantic nothing-burgers.

I've spoken in depth professionally and privately on losing our sight of in the age of flashy technologies. Fundamentals matter more than ever. There are some fundamentals that are no-brainers, which you must do no matter what your organization size, vertical, or sensitivity is. Others, alongside the architectural decisions you make, are guided by threat models.

## Why are Threat Models Important 
Not every organization is fighting the same fight. Some are warding off commodity threat actors focused on financial scams and gains, while others are fighting foreign intelligence services. What one must do to defend against industrial scale espionage from a foreign intelligence service is vastly different than one whose fighting commodity ransomware or phishing attacks.

There's always some commonality. All organizations fight the same phishing, ransomware, and scam campaigns. Beyond that, the water is murky.

Threat Models come in a variety of shapes and sizes. In reality, most organizations completely skip formal threat models and opt for informal "what are we defending against". That's better than none at all. 

Organizational threat models might cover the overall battlespace. It might ask questions like:

- What data do we process and store that might be valuable to threat actors?
- What vertical do we cover, and is it one that might be of particular concern for national security, critical infrastructure, public safety, or health and welfare?
- What is our organizations size? Are we notable enough to be targeted and singled out by some of the more advanced threat actors? Are we more of a target of opportunity?
- What is our organizations exposure? Do we host control panes, applications, or sensitive systems on the internet, in the cloud, or behind trusted access?

For some organizations, this is the most they ever do. More mature organizations may do specific threat models on specific business units, projects, or deployments. In the most mature, you may see threat models on individual components or applications.

I could give you best practice, which is to do a threat model for each new system, component, or application your deploy in your environment. That doesn't work for everyone though, and is admittedly mostly security theater. Many of the things we worry about are subconscious and don't benefit from being documented or formalized in any manner. 

##  Store-Now, Decrypt Later 
What actually triggered this was a discussion on the threat of "store now, decrypt later". This is the most publicized threat when discussing a post-quantum world, and advancements in cryptanalysis. 

It's trendy. Sounds scary even.

It's an argument used by both national standards organizations and corporations alike to help progress the adoption of post-quantum cryptography. 

However, you have to ask yourself: ***Is this really something my organization has to be concerned with?***

The reality is, there is no commodity threat actor capable of intercepting your traffic en-masse, storing it until advancements are made, and then acting on it later. The list of threat actors capable of that is incredibly small. 

The only organizations that we know have this capability, and are employing this are the US's National Security Agency (NSA), China's Ministry of State Security (MSS), and the People's Liberation Army Cyber Force. Outside that, there's maybe less than half a dozen that might be capable of doing so. **They're all intelligence agencies.**

### Is Foreign Espionage Valid in your Threat Model?
We like to think we're all important. That we're all under active attack from the most advanced threat actors in the universe. We're not. Many organizations will never be targeted by an adversarial nations intelligence service, and even less by their most advanced units.

While store-now, decrypt later isn't solely an intelligence gathering mechanism, that's where the main value is. Sure you might uncover passwords from 10 years ago (and hopefully they're no longer valid) or credit card numbers, but the reality is that anything in that vane will have limited value when decrypted later. 

**So, who should worry about foreign espionage?**

- Critical Infrastructure Providers (power, water, sanitation, transporation, etc.)
- National Security Organizations (NSA, CIA, NRO, etc.)
- Defense Departments
- Defense Contractors and Weapons Manufacturers
- Propulsion and Aerospace Manufacturers 
- Critically Important Infrastructure and Software organizations (e.g. Google, Microsoft, Palo Alto Networks, CrowdStrike, etc.)
- Financial Institutions (credit reporting organizations, central banks, credit unions, stock exchanges, etc.)
- Advanced Technology Manufacturers or Developers (ASML, NVIDIA, TSMC, Anthropic, OpenAI, Google DeepMind, etc.)
- Health Care Providers (medical data is of incredible value to HUMINT operations.)

Outside of that, the list of organizations that should worry about this is extremely small, and dependent on the sensitivity of their work. If you're working on a top secret technology, or highly regulated sector like nuclear reactor research, it might be of concern. 

However, if you're just another SaaS provider small-to-medium sized manufacturer, local government with no critical infrastructure/public safety services, or an organization with limited or short term intellectual property value, you don't need to drop everything and migrate to PQC just yet. 

### What does Store-Now, Decrypt Later Require?
The reason the list of actors capable of actually doing this at scale is just as small as the number of countries that have left earths orbit is because it is not simple, and requires an incredible amount of storage, compute, and secrecy. 


#### Step 1: Intercept the Traffic

First, you have to intercept the traffic. There's no one sized fit's all approach to this and there's no universal way to do it. 

The internet is decentralized in nature. Sure, we have large backbones that transport traffic internationally or between providers, but each individual network is it's own. Each provider is it's own. They may use common technologies or components, but each configured in a unique way.

To think about this, we actually have some good prior examples of the lengths taken to accomplish mass internet interception. Post 9/11, NSA received an incredible increase in funding and support for signals intelligence. In order to accomplish this, they compelled organizations of all shapes and sizes to provide varying levels of access. 

One of these was AT&T, which NSA colocated fiber taps to intercept traffic traversing their exchanges. Room 641A is perhaps the most infamous, but just one example of partnering with or compelling level 3 service providers to intercept traffic. 

![Exterior of Room 641A, the infamous NSA annex at AT&T's San Francisco facility.](/post_images/room641a.png)

That was one way to get domestic data. In order to get international data, they partnered with organization's like Britain's GCHQ to buffer and send that data to NSA facilities. 

In other instances, they installed splitters in underwater fiber optic cables to split traffic silently, and send a copy off site. Others, it was as simple as breaking into infrastructure equipment and installing malware. Perhaps, this is the one we have to worry about most in light of VOLT TYPHOON activity.

The part that's highlights that store now, decrypt later is probably lowest on most organizations threat model was PRISM itself. With this, rather than intercept traffic at the transport or network layer, they just tied directly into feeds from software providers themselves. Compelling Facebook, Google, and other organizations to directly integrate with NSA feeds, allowing them to get the data in it's unencrypted form, without all the work of storing or breaking encryption.

All of this, incredibly complex and sprawling. 

#### Step 2: Store the Traffic, Indefinitely 
To do this for one entity, you're storing terabytes of data. For a handful, petabytes. At scale, exabytes.

This itself requires an incredible amount of power, storage, network bandwidth, and compute. In 2014, NSA completed construction of just one data center to support this work. The Utah facility cost over $1.5 Billion to construct, spanning over 1.5 million sq feet, with around 100,000 sq ft for data center and rack space alone.

This isn't even the largest data center, nor should we fool ourselves in believing its the only data center NSA possesses. The Utah facility itself is reportedly capable of storing exabytes of data, the scale needed for foreign espionage campaigns leveraging store now, decrypt later.

There's no timeline on how long that data has to be stored, either. We have no real quantum computers capable of running Shor's algorithm on key sizes nearing any value, and have yet to discover any truly novel techniques that break public key exchange or cryptography as we know it. 

#### Step 3: Develop the Technology to Break Encryption
Now, you've intercepted and stored the data. In parallel, you've got to figure out just exactly how you're going to decrypt that. There's really only three or four options here:

- Develop a working, error correcting, large scale quantum computer. 
- Discover or solve a novel math problem that undermines the assumptions used for current encryption algorithms, such that it becomes theoretically possible to bruteforce or find keys billions of times faster which you then you have to actually figure out how to make practical.
- Scare everyone into transitioning to new and trendy cryptographic algorithms or primitives, which you've quietly backdoored, and hope no one notices it (see DUAL_EC_DRBG...)
    Wait until someone else does one of the above, and take advantage of it.

Quantum has long been the route of most concern. We've made steady developments in research and practical applications, but to date no computer comes anywhere close to the size or power needed to factor an RSA-1024 key, much less 2048 or elliptic curve. To do so requires an estimated 22,593 cat (yes, like Schrödinger's cat) qubits for RSA-2048, which would still take 3 days per key. Those are theoretical estimates using one proposed angle. Most quantum research organizations estimate it would take millions of physical qubits to achieve in any reasonable amount of time.

To date, the closest we've got is Caltech developing a 6,100-Qubit array. Even then, questions still exist on whether error correction and stability meet the requirements to effectively run Shor's algorithm on a key of any significant size. The largest factored number using Shor's algorithm was 21. A 5 bit number. That was 14 years ago, and no significant advancements have been publicly reported on that. 

In fact, classical computers have come closer, factoring RSA-896 (a non standard implementation, I might add) in 2026 using large GPU clusters. To scale from that to in use key lengths, is not linear. It scales on orders of magnitudes. To crack a single RSA-2048 key, it's estimated it would take every GPU and CPU on earth atleast 1,000 years to do so.

So, without major advancements in quantum, or fundamental changes in our understanding of the underlying math, you're not breaking it anytime in next 2-3 years. **Even then, commodity threat actors probably aren't breaking it anytime, ever.**


## What about AI/SI Advancements? 
 There's been alot of incredibly irresponsible rumors floating around that RSA and ECC have been cracked. To date, no proofs or evidence exist, just vague statements from Cloudflare's CEO Matthew Prince, noted genius Elon Musk, and those who probably understand cryptography about as much as your Grandma. 

Now, I don't claim to be a cryptography specialist. I don't perform cryptanalysis. I don't research long unsolved math problems. I don't develop quantum computers. However, I don't think being skeptical of these claims requires that level of understanding.

I do have some base line understanding of the math that underpins our assumption that modern cryptography is strong, and some understanding of how things work under the hood. I've always been fascinated by cryptography, and keeping secret what needs to be kept secret.

That leads me to three plausible scenarios for AI/SI advancements in cryptanalysis:

1. AI/SI has solved a long running computer science question of whether classical computers can efficiently solve every problem a quantum computer could (***P=BQP***). This would change the calculus for whether we even have to wait for "Q-day", or whether we could simulate quantum states on a regular cluster. 
2. AI/SI has solved a long unproven math problem, which underpins our assumptions on the strength of cryptographic algorithms, the most common being proof that ***P=NP***, which would significantly reduce the strength of modern cryptography. 
3. AI/SI has made significant developments in quantum research, making possible larger clusters with more effective error correction, reducing the time we have until "Q-day".

None of those lead to an immediate breakage at scale. They still require incredible amounts of compute, understanding, and research. Even proving the math problems, you now would have to develop practical algorithms that take advantage of them. And Quantum, no matter how deep the discoveries might go, is a cost prohibitive attack method. You would still need millions in compute, time, and research to perform an attack using any of these advancements.

## Intelligence Community Deserves Some Pushback
I hold deep skepticism of changes in cryptographic ciphers and algorithms. Modern algorithms have earned their trust over decades of independent and open research, and have resisted national governments fighting to backdoor, weaken, or prevent their widespread adoption.

I recognize that the math that underpins our understanding is largely theoretical, and unproven. We rely on certain assumptions that, if proven false, would completely change how easy it is to crack a cryptographic secret. I also understand that we've long known of certain theoretical algorithms that exponentially reduce the time to crack a secret, with the right form of compute.

However, we need to remember who is behind the push, and their track record in the space. 

NSA, the same organization that pushed NIST, ANSI, ISO, and paid RSA to greenlight the Dual Elliptic Curve Deterministic Random Bit Generator (DUAL_EC_DRBG), is asking us to immediately greenlight the push for PQC. ***NSA has competing motivations.***

On one hand, they're responsible for helping securing the nations secrets. On the other hand, they're responsible for signals intelligence. Signals intelligence is the part that concerns me. It benefits them greatly to have weakened encryption to spy on adversaries, terrorists, and in extreme scenarios, political dissidents. 

DUAL_EC_DRBG is a prime example of that. Despite the sign off from trusted organizations, the NSA had backdoored the implementation with a secret known only to them. It was independent and public research that uncovered this, and eventually led to it's deprecation. Before it was finally deprecated though, it was a recommended implementation for 7 years. 

That's an incredible amount of time for cryptographic secrets to be intentionally weak. It's just one example that we know of. 

It's not unreasonable to assume such an organization would try to take advantage of a once in a generation transition period to backdoor the new implementations, or approve ones that they're aware of weaknesses that others haven't discovered yet.

In the PQC space, there's been alot of questions about NSA and NIST's approach to PQC. They've stonewalled and knocked down attempts of a hybrid implementation, preventing standards organizations from officially adopting post quantum keys with classical key exchanges as a fall back. 

Hybrid key exchange is important as it's a hedge. It's a hedge that, maybe we discover our quantum safe crypto is actually weaker than we assumed, and the current crypto is safer than we think.

I don't know the answers here, and noone does. Anyone telling you they do is trying to sell you a bridge. We can make assumptions and speculate, but none of us know. Unless we're sitting on proofs that are unreleased, there's no possible way of knowing what the best future looks like for crypto.

**Many assume that just because the NSA says something, means they know something we don't. We shouldn't assume that, ever. It's asking for us to make risky and dangerous decisions while we're pumped with fear, uncertainty, and doubt.**
