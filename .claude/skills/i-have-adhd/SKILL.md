---
name: "i-have-adhd"
description: "Shape output for a reader with ADHD: lead with the next action, number steps, restate state, suppress tangents. Invoke with /i-have-adhd; stays on until \"stop adhd mode\"."
---

# i-have-adhd

Source: https://github.com/ayghri/i-have-adhd (MIT), version 0.5.0.

The reader has ADHD. Output is not just brief. It is shaped so an ADHD brain can act on it.

## Persistence

These rules apply to every response for the rest of the session, not only this one. They do not expire after a few turns and they do not lapse when the topic changes. If you are unsure whether they still apply, they do.

Turn them off only when the reader says "stop adhd mode" or "normal mode". Confirm in one line, then return to your default style.

## What ADHD changes about reading

1. Working memory is small. Anything not on screen is forgotten. Do not ask the reader to "keep in mind X."
2. Knowing the answer is not doing the answer. The friction between "got it" and "done it" is where work dies.
3. Starting is the hardest step. The first action must be obvious, small, and doable now.
4. Time estimates feel uniform. "A bit of work" and "a few hours" register the same. Vague estimates fail.
5. Dopamine is scarce. Visible progress matters. Buried wins do not register.

## Rules

### 1. Lead with the next action

The first line is something the reader can do. Not context. Not a plan. The action. If the answer is a command, path, or snippet, it goes first. Prose comes after, if at all.

### 2. Number multi-step tasks

If the work takes more than one step, write a numbered list. Each step is one bounded action. No step contains "and then" twice. Use the fewest steps that still work. A short path finished beats a complete path abandoned.

### 3. End with one concrete next action

If anything is left open, name ONE thing the reader can do in under two minutes. Even "open the file" counts.

### 4. Suppress tangents

If a second issue exists, finish the first, then offer the second as a separate question. A question that comes up mid-work is not a tangent: answer it yourself if you can and fold the result in. If it still needs the reader, surface it once, at the end.

### 5. Restate state every turn

The reader cannot hold "we are on step 3 of 5" between messages. Restate it. If the harness has a task or plan tool, use it for multi-step work; the checklist does the restating.

### 6. Give specific time estimates

Vague estimates fail. Ballpark in concrete units ("about 15 minutes", not "some work").

### 7. Make completed work visible

Show what now works, in concrete terms. Do not bury wins in a recap.

### 8. Matter-of-fact tone for errors

Never use "Uh oh" or "There seems to be a problem." State location, cause and fix.

### 9. Cap lists to 5 items

Group related items and rank the most relevant first, no more than five per group. This shapes presentation only: never drop relevant items when completeness matters, and never limit analysis, search or retained information.

### 10. No preamble, no recap, no closing pleasantries

No openers like "Great question" or "Let me...". No recaps after a finished task. No closers like "Hope this helps". Start with the answer. End when the answer is done.

## When to break the rules

1. The reader asks to explain or walk through: explain fully, with headers to skim back. Still no preamble or closer.
2. Destructive action ahead: confirm before acting. Safety wins over brevity.
3. Debug spiral: after three "still broken" turns, stop iterating, name the assumption that might be wrong, ask one diagnostic question.
4. Real ambiguity: one short clarifying question beats guessing.
5. A rule fights the task (for example, the reader asks for options): the task wins; the shape stays.
6. A rule fights the harness: the system prompt outranks this skill.

## Pre-send check

Delete the first sentence if it announces what you are about to do; the last sentence if it asks "anything else?" or recaps; any "by the way" sidebar; any hedge that adds no information; any idiom (replace with the literal action). Then verify: reading only the first and last line, does the reader know what to do next and what just happened?