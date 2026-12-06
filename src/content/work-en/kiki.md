---
title: A Vietnamese voice assistant that gets numbers, dates and addresses right
client: Zalo Group (VNG)
summary: Two-way text normalization for Vietnamese speech recognition and speech synthesis, a better language model, and a more stable inference service on Kubernetes, for a virtual assistant with millions of users.
role: AI Engineer
period: 2019 – 2022
status: Launched
facts:
  - { value: "+12%", label: "speech recognition accuracy, from text normalization" }
  - { value: "−15%", label: "inference service errors in production" }
previewNote: "How one voice command is handled, from listening to the reply. The product belongs to the client, so the picture carries no original branding; the project's measured results are in the Results section."
prb:
  problem: "The voice assistant misread numbers, dates, times and addresses."
  built: "Two-way text normalisation for speech recognition and synthesis."
  result: "+12% ASR accuracy; −15% service errors."
---

## Context

Speech recognition returns the words exactly as spoken: "đặt báo thức sáu giờ ba mươi sáng mai" ("set an alarm for six thirty tomorrow morning"). But to understand and act on it, the assistant needs the written form: 06:30, tomorrow. To read an answer back aloud, it needs the reverse. Every conversion error in between becomes a wrong action or an awkward-sounding sentence.

## The AI system I worked on

- **Two-way text normalization for Vietnamese:** numbers, dates, times, units, abbreviations, loanwords.
  - After recognition: convert the spoken form to the written form.
  - Before speech synthesis: convert it back.
- **Approaches I tried and compared:**
  - Finite-state transducer (FST) rules.
  - Fine-tuned sequence-to-sequence models (mBART, BARTpho).
  - Punctuation and capitalization restoration with sequence labeling.
- **A language model for speech recognition.**
- **AI inference service on Kubernetes:** finding and fixing the sources of errors in production.
- **Data and evaluation:** collecting and cleaning data, evaluating models before every update.

## Measurement

Every change was evaluated with metrics before it went to production. Text normalization raised recognition accuracy by 12%. Optimizing the inference service cut production errors by 15%.

In the same period: second prize at VLSP 2019 (Vietnamese speech recognition) and winner of AI4VN 2019.

## What a business gets

A Vietnamese voicebot, automated call center or voice assistant that:
- Hears phone numbers, dates, times and addresses correctly.
- Acts only when it is confident enough, and asks again when it is unsure.
- Times every stage and tracks errors, so you know where it is slow and where it goes wrong.
