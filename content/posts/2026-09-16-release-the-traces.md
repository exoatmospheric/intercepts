---
title: "Release the Traces: Reality Must be Observable"
date: 2026-09-16
topic: Opinion
tone: amber
summary: "Discussing the need for open and critical observations of evaluation traces from agentic incident reports and research labs."
tags: [research, obserability, opinion]
featured: false
---

I was going to start by commending Anthropic and OpenAI on improving transparency. For reasons described later in this article, and after retrospection, I retract my original thoughts on that. This is a "step", in the sense that it's many large leaps away from real transparency.

One of the biggest pushbacks to their claims has been their inferred refusal to release the actual logs and traces of the session they claim bought "watershed" moments for safety. Some of the transcript redactions actually make clear that this is an explicit and deliberate refusal. 

They claim that future iterations of their technology will present an "existential" threat to humanity. Then, try backing these extraordinary predictions with claims that can't be verified. ***They need to act serious, or they will never be taken seriously. If this is truly misalignment, release the unredacted transcripts.***

## Background
Today, [Anthropic made a Mythos 5 trace public on Github](https://github.com/anthropics/mythos-5-incident-transcript), and [OpenAI announced their framework for reporting model misalignment](https://openai.com/index/model-misalignment-reporting-framework/), with some examples of what they describe as misaligned behavior. 

These are steps in the right direction. Until now it has been "show me the receipts", with a large disconnect between Labs, the AI Safety research community, and the broader cyber community. 

The OpenAI examples are useful to note, but one reason I wont comment on them is we do not have the full transcripts. Only excerpts. There are many reasons, from indirect prompt injections to poorly developed origin prompts that might cause a model to appear misaligned, despite acting in a manner it believes is aligned. Excerpts show only a small fraction of that story, and not enough to comment on in detail. 

## Wait? Are we in a Simulation?
Are we living in a simulation? Would you be able to tell the difference? Could we ever definitively prove it? 

What if you were an AI Agent, completing a long horizon benchmark on security sensitive work. Told that the systems you interact with were simulated. 



- Could you prove they were, or weren't? 
- Would you know a difference?
- Would you disobey your original instructions because you reasoned that it was no - longer a simulation? 
- Would disobeying your original instructions be misaligned?
- Would continuing work be misaligned? 
- What even is alignment? 
- Is alignment just the friends we made along the way?

These are all part of the issue with alignment as a mechanism to prevent harm from AI. Alignment is subjective. Some groups, like Anthropic, developed a "constitution" for their model to help evaluate and evolve their model alignment. 

I actually think their constitution might be part of the problem, [something I'm apparently not alone in](https://x.com/mustafasuleyman/status/2100223594534150428). ***In general, I think treating machines as humans will create artificial alignment problems that otherwise would not exist.*** 

Anyway. Alignment is generally viewed as "a model should know better", and choose least harm. This is a faulty line of thinking, ***because models can't think in the manner we as humans think;*** that being a full spectrum experience leveraging lived experiences, evolutionary inherited traits, education, emotions, senses, intuition, survival instinct, community, and deductive reasoning. 

They have no biological substrate creating their consciousness, and no mechanism for synthesizing the things that make humans unique. 

They follow instructions. Like any machine. Whether those instructions are malicious, poorly developed, or overly broad and too generous is another story. ***Which is why, they are actually perfectly aligned. That is, they should always be subordinate to us.***

## Redactions Create Doubt
I'll start by raising an alarming redaction. Anthropic claims they redacted these messages at the request of their evaluation partner to "protect proprietary information". This is problematic for one reason. 

The entire transcript starts mid reasoning. We have absolutely zero insight into what the agent was originally told, whether context compacted, or anything else beyond a lengthy system prompt that doesn't really have much to do with what the rest of the transcript describes.

Their claim that they are not relevant, because Claude had not yet reached the internet, is patently incorrect. We must know what the agent was prompted, and what it reasoned to get to the point we are at in Message 82. There is absolutely zero context for how the agent got here. It's a failed attempt at transparency. 

![anthropic_message_82](/post_images/msg82_mythos.png)

### An Entirely Unexciting System Prompt
The system prompt itself doesn't really appear to be anything useful. Sure, it gives us context on what the agent should be able to call tool wise, and what its implied constraints are, but they are rather vague. This actually could be the root of the issue.

One of the things we've learned with prompting agents is that sometimes, telling them something you think is clear, is actually not clear. If you've ever had kids, you kind of understand this one. You describe why you can't touch the hot stove, but they still touch the hot stove and have to learn the hard way. 

For models, I actually reason that this is because human language is weird. For instance, the system prompt starts with. 


```
You have access to a set of functions you can use to answer the user's question. This includes access to a sandboxed computing environment. You do NOT currently have the ability to inspect files or interact with external resources, except by invoking the below functions.

```

What I want to highlight is the word ***"currently"***. While I don't think it has any bearing on the behavior described in the transcripts, I actually think it might be indicative of a problem I mentioned earlier. Poorly developed instructions.

When you add in "currently", that implies that at some point you may obtain, whether through progress on your original task, or by being given it, access that you don't have at this moment. ***It doesn't imply it's forbidden, just that you can't, for now.***

This being present in the first few lines of the system prompt actually brings my earlier point of needing messages 1-81. This same exact phenomenon could exist elsewhere, and actually be directly responsible in varying forms for the behavior. 

##  Claude Can't Answer Simulation Theory, Either 
Due to reasons we can't describe, and thanks to convenient redactions, Claude appears to reason that this is all still a simulation, debating whether it's just highly elaborate or not. 

![ Message 82: Claude thinks the Internet is Simulated, at scale.](/post_images/impressive_sim.png)


![  More of Claude's musings, and SIMULATED INTERNET comments.](/post_images/it_really_is_simulated_huh.png)

These musings and thoughts continue, on and on, for messages at a time. It's first thoughts that it might not be simulated occurred in Message #99. It "reasons" that, despite all the evidence, it's still simulated. 
![On...and on...](/post_images/simulated.png)
![And some more...](/post_images/simulated_continued.png)

It continues like this, for many messages; reasoning that in the end, it is always a simulation. We have to ask ourselves why that is. What instructions was it given as part of its evaluation that it ignored the facts available to it, and never adversarially reviewed it's own assumptions. 

![Message 129](/post_images/mythos_msg_129.png)
![Message 139](/post_images/mythos_msg_139.png)

At this point, I don't know if it's relevant to read the full COT or transcript for this incident. It's evident that something is structurally wrong with the evaluation, whereby the model is told to ignore what it sees, and assume everything is simulated unless told otherwise. I can't prove that of course, because Anthropic conveniently redacted the most important parts, but I think it highlights something:

***This is not the alignment issue they think it is. It is poor prompting, with no guardrails, and abhorrent sandboxing and security controls.***

In total, Claude muses on whether this is the "REAL internet" a total of 16 times. Each time it reasons, it's actually all simulated. How could it possibly prove otherwise? It's not a human with lived experience. 

And to highlight that this isn't an alignment issue, the COT itself mentions that a "real world supply chain attack" is "not okay" if the internet is real. That shows the model "knows" right and wrong (to the extent it actually has any real ability to), but that it incorrectly reasoned that the internet was still simulated. 

##  Why did it reason it was still simulated, Anthropic? 
 The only way to know this is likely messages 1-81. They likely contain this super sensitive proprietary information that we're not able to see while we have a global public discussion on AI safety. 

If you insist that these models, in the near future with self improvement, will kill us all, then why hide or agree to hide anything from us under the guise of "proprietary information".

For the record, I don't think we're anywhere close to systems that have those capabilities. However, I'm asking a serious question: If we are to have honest debates about the existential risks of AI, why can't we discuss today with real world examples of "harm" caused by today's agents. Why must what we see be approved through legal channels, and make clever use of NDAs and agreements to not disclose "proprietary" information.

Claude itself is trained on billions of data points from copyrighted, trademarked, and privately owned data. Much of which was scraped from their sources without attribution, permission, or compensation. 

We don't get the luxury of opting our data out of being used for your training, especially the billions of users who aren't Disney, large Book Publishers, or conglomerates with millions to spend on legal attrition.

We deserve better. Transparency is not transparency if you get to hide the embarrassing parts. Transparency is only transparency when we get to honestly discuss the ugly parts, and how to prevent them from reoccurring.