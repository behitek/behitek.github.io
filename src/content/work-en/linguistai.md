---
title: AI grades English speaking and writing; teachers review only the hard cases
client: EdTech product (client details confidential)
summary: An AI agent that grades speaking and writing against a fixed rubric, gives evidence for every score, and passes to teachers the submissions it isn't confident about. Students get feedback as soon as they submit.
role: AI system design, development
period: "2024"
status: Confidential project
facts:
  - { value: "4 skills", label: "graded automatically, including speaking and writing" }
  - { value: "A few seconds", label: "to get feedback, instead of days waiting for a teacher to grade" }
prb:
  problem: "Speaking and writing tasks waited days for a score."
  built: "An AI agent that grades against the rubric and hands hard cases to a teacher."
  result: "Feedback in seconds; 4 skills graded automatically."
---

## Context

Prep for 4-skill English exams gets stuck at grading. Listening and reading can be graded with an answer key, but speaking and writing need a teacher. Students submit and wait days for feedback, while teachers spend most of their time on routine grading.

## The AI system I built

- **Reading test generation:** an LLM generates tests in the same format and difficulty as the real exam.
- **Speaking grading:**
  - Whisper transcribes the spoken answer.
  - A separate layer assesses pronunciation and fluency.
  - An LLM scores each criterion against a fixed rubric. Each score comes with evidence taken from the answer itself, and a corrected example sentence.
- **Writing grading:** an LLM grades against the same kind of fixed rubric, with feedback for each criterion.

## Guardrail: the AI knows when to hand over to a teacher

The system doesn't present a score as certain in every case. Submissions the model isn't confident enough about, such as an unclear transcript or pronunciation that is hard to assess, are flagged and placed in the teacher's queue. The rubric stays fixed and is shown with the score, so every score can be explained.

## Results

- Students get detailed feedback right after they submit.
- Teachers only review the flagged submissions.

## What a business gets

A training center can offer speaking and writing practice to every student, with instant feedback, without adding teachers. Teachers spend their time on exactly the submissions that need a person. The center decides the rubric and the confidence thresholds, and can adjust them by comparing against the scores teachers give.
