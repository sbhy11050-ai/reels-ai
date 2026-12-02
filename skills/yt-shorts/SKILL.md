---
name: yt-shorts
description: >-
  Find the Shorts hiding inside a long video and write them, using the
  transcript to pick self-contained moments. Use for "cut this into shorts",
  "clip this", "repurpose this video", "what should I clip".
---

# yt-shorts

A Short cut out of a long video is not a clip of the best moment. It is a moment that **survives
without the video around it**, which is a much smaller set.

## Before anything: load the channel context

Read `../context-channel.md` first (the channel is "ازرعها صح"). Every hook, on-screen line and note
must follow its voice (Egyptian colloquial, no long greetings, no stock phrases), audience, and
thumbnail/visual identity. State in one line that you read it. If the file is missing, tell the user
and stop rather than guessing the channel's voice.

## Picking

Read the transcript (if none was provided, ask the user for it) and find spans of 20-55 seconds where all three are true:

1. It opens on a complete thought. If the first sentence needs the previous minute, it is not a Short.
2. There is a turn in it - a claim, then something that complicates or proves it.
3. It ends on a line, not a trail-off.

Rank the candidates and show the user the top five with their timecodes and first line, so they can
reject one without reading the whole transcript.

## Writing each one

- **A NEW first line.** The long video's line assumes context this viewer does not have. Write the
  replacement in the channel's voice and run it through `../yt-script/hookscore.py`. If that script
  is not available, say so and check the line against the hook rules in `context-channel.md` instead.
- **On-screen text for the first two seconds**, different words from the spoken line.
- **A loop point**: what the last line sets up so the first line answers it.
- Vertical framing note - what gets cropped out of a 16:9 frame and whether that matters.

## Quality check before showing anything

Check each Short against the three criteria in `context-channel.md` (sounds like the channel, strong
hook with zero filler, practical value that builds trust) and report pass/fail for each. Fix any
failure before showing the user.

## The gate

Nothing here publishes. This skill writes and you publish. Every output ends in a block the user
copies, and the last line of every run is the question: **ship it, or change it?**
