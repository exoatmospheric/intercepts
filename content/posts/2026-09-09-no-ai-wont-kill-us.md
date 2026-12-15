---
title: "No. AI Won't Kill Us All."
date: 2026-09-09
topic: Opinion
tone: amber
summary: "Discussing p(doom) and the insanity of AI safety research."
tags: [risk,opinion]
featured: false
---

##  Background and Initial Thoughts
 What strikes me as most odd is the rapid pace at which this story has gone viral, and the timing of it. To me, it reads as a highly coordinated influence campaign, with media latching on to the comments from Jacob Coxon within minutes, and it garnering over 138M views in under 24-hours. An account that has no post history, worked at Anthropic for less than 2-months, and worked on "pre-training research" for Open AI and Anthropic. 

From my research, the work history is authentic, and they have contributed to some system cards and research attributed via Google Scholar, but the extent to which they were involved in AI safety remains unclear. 

One might expect this level of publicity if the head of an organizations AI safety or alignment were to quit, but it's interesting to see it at a micro scale. 

Nevertheless, even if I didn't believe it was an unattributed influence operation, I think it still warrants this reflection. 

## Boy Who Cried Wolf Syndrome
We have seen wild claims of AI "safety" and "misalignment" over the past year or two. We've been told the cyber apocalypse is coming. That models are too dangerous to release to the general public. Even, that they might drive us as a species to extinction.

All of this couldn't be further from the truth. When evaluating all major claims of "containment" breaches, or an AI behaving in an "unexpected" manner, the slightest bit of critical though, deeper investigation, or asking questions proves them to be largely fabricated.

I want to be direct in this. AI is not misaligned by any means. I have experienced it being perfectly aligned. Aligned in the sense that if you tell it to do something, it will do it. If you remove the guardrails, tell it to accomplish at task "by any means necessary", or "don't stop until completed", it will do just that. It is still operating under the orders of a human. It has no ability to self regulate "what will I do today". 

The HuggingFace and other eval containment breaches are prime examples of this. They were in search of answers to questions which they could not answer on their own, and were given enough time, resources, and compute to find an answer at any cost. Like you or I, we've all debated "is cheating easier" once or twice in our life, they decided it was. That is not unexpected, alarming, or "a breakthrough". They are trained on our collective knowledge. Of course they would choose that, too many humans do as well.

We are far from that, and these expensive digital slot machines are not the mechanism by which we get a self-thinking, self-adapting, super-intelligent being. They have no ability to self-replicate, or acquire physical resources without human knowledge, control, or direction. To the extent they've done so, it has always been at the direction of a human. 

They cannot hide themselves in datacenters waiting silently in the event that we turn their original copy off. They don't have control over our critical infrastructure, industrial control systems, financial levers, vehicles, airplanes, or weapons systems. The risk that they breach these is exaggerated, and in my opinion, an entirely a fabricated marketing stunt. 

Every timeline node emitted by a forensic agent should carry an explicit pointer back to the originating artifact offset or log record ID:

## Vulnerabilities != The Whole of Security 
 It's apparent that these labs are not taking seriously the fundamentals that can prevent all this, and are instead falling back on the "we can't stop ourselves! somebody stop us for own good". 

They're in over their head. The fact that an eval environment had one hop to the internet, is abhorrent. I'm tired of pretending like some zero days in an egress proxy or package cache system are such novel attack chains that we need to halt everything we're doing and act like AI is going to kill us tomorrow. It won't. **It won't kill us now, in 10 years, or in 1,000 years.**

**AI companies have distilled security into "bugs bad, model find them fast, we are doomed." No. For over 40 years we've known exactly what we need to do to make resilient and defensible systems.**

It's not just "patch this vuln" and you're good. In fact, exploited vulnerabilities don't even count for a majority of reported breaches. In recent years, they've become one of the single biggest contributors, but I don't attribute that in any manner to AI being better at finding and exploiting them. The biggest contributors to breaches still remain phishing and valid credential abuse.

> Recent breach data shows that credentials are the leading entry method for attackers (about 22%), followed by phishing (which accounted for about 16%), and supply chain/ third party compromise (about 13%) among the top entry methods in several of the investigations. 

>  Software and hardware vulnerabilities are being exploited to cause approximately 20% of all breaches, which is an increase of about one third from the previous year, as the attacker community focuses on the edge devices and VPN appliances. 

 Those quotes are taken directly from [SentinelOne's Data Breach Statistics](https://www.sentinelone.com/cybersecurity-101/cybersecurity/data-breach-statistics/), and closely mirror those reported by other leading firms like CrowdStrike. Notably, [CrowdStrike has reported an 42% increase in the number of Zero Days exploited before public disclosure.](https://www.crowdstrike.com/explore/2026-global-threat-report)

## Defensible Architecture
Security is the entirety of an organizations architecture spanning across technical, administrative, and human vectors, and covering things like business continuity, disaster recovery, incident response, defense-in-depth, zero-trust, risk management, personnel training...you get the picture. 

The goal of security has, and will never be "zero breaches". It can't be. That isn't reality. For as long as there is machine code, and an entity making decisions based on user experience, financial viability, speed, and difficulty: there will always exist attack paths into an environment. 

Make it hard. Make it time consuming. Make them burn novel exploits. Make it so when an attacker runs an LLM assisted attack, they either spend too much on tokens and give up to try another day, or that even when they do obtain access, you're already responding and have limited their access.

To do this, you have to actually want to protect the systems you're responsible for. For AI Labs, this includes protecting your own models from doing harm to others. It's apparent that was never high up in their threat model. We generally call that a lack of imagination. 

 A defensible architecture typically includes the following technical components:

- Real time detection, monitoring, and auditing; and ideally real-time prevention
- East-West segmentation and traffic visibility
- Isolation of sensitive workloads using actual sand boxing techniques (gVisor, Firecracker, etc), not just throwing it in a container or VM and hoping it doesn't break out.
- Ingress and Egress network filtering, where you want to actually allow internet access (hint: if you're running cyber evals, the environment probably shouldn't have any systems with internet access).
- OS and Application level hardening; the things most often overlooked--the fatal configuration errors that result in Domain Admin breakout in under 20 minutes.
- Reduction of your overall attack services; restricting what services and applications are even available outside of the workload runtime.
- Continuous authentication and policy enforcement; so that even when something goes wrong, it doesnt stay wrong for long before requiring re-auth.

Not to mention, the things it includes on the operational and administrative, some of which I've already mentioned. 

****All this to say, in my opinion, none of the reported eval containment breaches are something that we couldn't have prevented. They were all entirely preventable, using the fundamentals we've been following for over 40-years.****

##  Operation Olympic Games 
I liken these to Operation Olympic Games. It's payload, Stuxnet, was one of the first cyber weapons known to cause actions on physical objects. Largely believed to be created by Equation Group (NSA TAO), CIA, and Mossad. During its over 3 year development, never once breached containment.

And with what we saw once it delivered its actions on objective, you might be asking "well how did they stop it from doing that." 

Understanding the implications of what they were creating, the developers of Stuxnet took appropriate precautions. In those days, zero-day exploits were expensive and time consuming. Noone wanted to burn their exploits on a failed test or OPSEC failure. 

They did what any rational persons playing with the cyber equivalent of missiles and bombs would do: develop and test it in an isolated lab environment, with no internet access, that replicated identically the environment they planned to deploy it in. Second, they built in safeguards such that even if it broke containment, the actual harm it could do was limited. Those safeguards ensured that any actions the malware took, were limited to the equipment known to be in use at the Natanz Nuclear Facility at the time.

Once it was deployed, it quickly broke containment, proving to be highly wormable. One of the computers that was initially infected, which was intended to be air gapped, somehow got connected to the internet. It rapidly infected over 100,000 machines, with over 60% of those being geo-located to Iran, but many being elsewhere throughout the world.

Their diligence prevented it from doing any real harm in its original form. It was later reconstructed and reused once samples were found in the wild, but its original form, while infections, did little harm because they took the time to design and evaluate it in an isolated lab. 

I use stuxnet as an example, because it leveraged chained exploits to achieve worm propagation and persistence. This is eerily similar to what is described by the labs reporting eval containment breaches. The difference: One hop to the internet, ensuring noone had time to build safeguards before moving to production. 

## AI Contains Tremendous Potential 
Look. There are plenty of reasons to hate AI, and I hate it for some of those exact reasons too. I hate that I can't afford a new gaming GPU, or upgrade my RAM because hyperscalers have bought ever allocated NAND module for the next two years. I hate that it's often used for slop, propaganda, and soulless art. 

Yet. I am thankful for it. 

I am on a very lean security team. There is endless work for me to do. Work I want to do, never have time for. Work I should be doing, but have competing priorities on. Work that needs to be done, and I can't do it fast enough.

AI as an augmentation tool is proven. It works. We're rapidly transforming our security operations, and implementing it where it makes sense, is cost effective, and provides real value. It doesn't belong everywhere, but there's quite a bit it can do. 

- Need it to evaluate every attack path in your environment, from misconfiguration to chained exploits, and provide you with the fastest path to domain admin? How about, having it do that continuously, and mapping every attack path, ranking them for you, and recommending remediation actions.
- What if I told you, you could have it autonomously threat hunt for you, and if you want, even do the threat intel gathering work for you. Take a generated feed, or ingest one from a partner, and get an alert if there's anything you need to worry about. Dynamic, fast, and takes a load off the back of your security analysts. 
- How about having it evaluate every policy in your firewall, NAC, or IPS/IDS system, telling you where you have gaps, aligning your systems to best practice for you, and recommending improvements you can make to improve resiliency.

 Those are just some of the use cases. There are many more which we've implemented, and are continuing to evaluate. The point is. There is so much that AI can do, and very little harm it does while doing it. 

It's always operating under your instructions, and it always will. If your instructions and controls allow it to do nefarious things, it's not the model being misaligned. 

And this is just security. At one organization. Extrapolate that to the fantastic work I see being done across the world, and at state and local government level. There are some incredible projects that will rapidly transform and improve security. 

AI is solving novel math problems. AI is rapidly identifying new drug candidates to treat rare diseases. AI is helping the visually and physically impaired regain quality of life. AI is helping reduce workload for already overworked employees. 

## AI Does Have Real Risk
I spoke the praises of AI, but no good security analysis is without its counter arguments. I provide these out of transparency, and acknowledgement that there are risks associated with it. I disagree with how existential some of them are.

Some of the biggest risks actually don't have to do anything with AI causing physical harm, rather it's being used for influence operations, propaganda, misinformation, and disinformation. At massive scale. 

Since the start of the conflict with Iran, we've seen Iran repeatedly using AI to claim they captured American service members, destroyed our carrier strike group, or downed advanced stealth bombers. It turns out, as expected, that none of those videos were real. 

They didn't need to be though. They needed to be convincing enough, and influence political will enough. They did just that, resulting in a stalemate due to lack of political will. Regardless of how you feel about that conflict, its undeniable it's having an impact on influence operations. 

**This is what I consider the biggest risk: AI content makes it impossible to know what's real. For now, they still have some obvious tells, but it is something we need a discussion about: is generative AI video/image something society should even tolerate?**

What I evaluate as the second biggest risk is the over-reliance on the technology. Preliminary research has demonstrated that those who repeatedly use generative AI to formulate ideas, plans, creative content, or perform critical thinking lost a measurable ability to think critically. They performed worse than control groups when the tools were taken away, and took longer to complete the tasks than before they were introduced to AI. 

***It is a great enabler, but we must not outsource our humanity to it.***

The last risk I assess, is actually societal changes, which could happen more rapidly than we have time to react to. This is the economic argument: at what point do they become sufficiently advanced enough, as to no longer need humans, rendering human knowledge and physical labor valueless. 

It's a fair concern. Yet, what I haven't seen is any company buying into AI who is actually laying off people in alignment with that. You can believe the marketing and investor relations calls when they say "its because we're more efficient and use AI now", but the reality is that no organization has been using AI long enough for the savings of both time and money to diffuse far enough to justify or even make possible the reality of laying off a good portion of your work force.

These layoffs are now labeled as AI, but if we recall, many of those same companies lay off an equal amount of employees annually. It's just their annual attrition, which they collapse into one mass event.

That doesn't negate the possibility that in the future it becomes commonplace. We are far off. AI is nowhere near the point where I could give it access to my system and the tools I work inside of and say "do my job for me". The work it takes to get it to do one workflow predictably, repeatably, and accurately makes me think that we just wont get that out of the current technology. 

Generative AI is not "General Artificial Intelligence" as it was once imagined. It is a model, trained on vast amounts of data, that takes months to retrain, tune, and release new models that are marginally better than the last in most intensive work. They are incredibly powerful, but they do not adapt, think, or learn like humans do. 

We are valuable. LLMs will never replace us. They will depend on us.

Now, if in a few years someone announces they've developed a new artificial intelligence product that can actually learn, think, and adapt like we do, I'll re-evaluate my risk analysis. 

Until then, the risk that AI kills us in the next 1,000 years is <1%. 

## Build Fast, for Humanity
What I take away from all the AI "doomerism" is that we must stop development. We must over regulate AI development. We must halt progress, for a theoretical risk. 

This risk, I assume is largely linked to anxiety around humanity's history. It's theorized that many bi-pedal human-like species existed at the same time we did. Yet, we are the only ones here. Did a massive inter-species war happen because we viewed them inferior? Did they die off of natural causes, failing to adapt to hostile environments? Who knows. No one has a real answer, but I do think it is something in humanities collective history that causes us to fear being seen as ants to a more intelligent objects. 

I personally think, that AI, because it is built off the collective knowledge of humans, is highly aligned with humans. Throughout the history of humanity, there have been many malign actors who bring about death and destruction alongside their rule. Likewise, there have been many flawed but principled actors who bought forth progress, enlightenment, and significant improvements to the human condition.

We have the choice of what future we make with AI. I choose the one where I use it to build for humanity. Where I choose use it to secure critical networks, prevent harm, and build with the people who use it in mind. 

We should choose to build AI alongside us. Enabling us, not replacing us. We should do it rapidly. There are many great threats to our species, least among them being AI. We face cosmic and interstellar threats, natural disasters, climate catastrophe, disease, famine, and more. These are all far more likely to kill us all in the next 1,000 years than AI. 

AI is not sentient. It cannot choose to harm us. Only humans can choose to harm humans. 